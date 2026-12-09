"use client";

import { useState, useEffect, useRef, useCallback, Suspense, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Icon } from "@/components/Icons";
import { getSupabase } from "@/lib/supabase";
import { toast } from "sonner";
import { playChatSound, playSentSound } from "@/lib/sound";
import { hapticLight, hapticSuccess } from "@/lib/haptics";
import Link from "next/link";
import { useSesi } from "@/components/SesiProvider";
import { compressImage } from "@/lib/image";

function parseConsentMessage(m) {
  const isConsentSender =
    m?.sender_id === "system:consent_request" || m?.sender_id === "system:consent_revealed";
  const raw = String(m?.message || "").trim();
  if (!isConsentSender && !raw.startsWith('{"type":"consent_')) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.type === "consent_request" || parsed?.type === "consent_revealed") {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function waktuRelatif(iso) {
  if (!iso) return "";
  const detik = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (detik < 60) return "baru saja";
  if (detik < 3600) return `${Math.floor(detik / 60)}m lalu`;
  if (detik < 86400) return `${Math.floor(detik / 3600)}j lalu`;
  return `${Math.floor(detik / 86400)}h lalu`;
}

const ICEBREAKERS = [
  "Halo! Jurusan apa nih?",
  "Anak kos atau pp dari rumah?",
  "Lagi di kampus ga hari ini?",
  "Rekomendasi tempat makan murah dong",
];

const BASECAMP_SPOTS = [
  "Area publik yang ramai",
  "Perpustakaan kampus",
  "Kantin kampus",
  "Ruang terbuka kampus",
  "Titik temu yang disepakati",
];

function parseMessageContent(msg) {
  if (!msg) return { isImage: false, text: "" };
  const imgMatch = String(msg).match(/\[img\](.*?)\[\/img\]/);
  if (imgMatch) {
    const imgUrl = imgMatch[1];
    const text = String(msg).replace(imgMatch[0], "").trim();
    return { isImage: true, imgUrl, text };
  }
  return { isImage: false, text: String(msg) };
}

function ChatContent() {
  const [mounted, setMounted] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const roomQuery = searchParams.get("room");
  const anonView = searchParams.get("anon") === "1";
  const globalView = searchParams.get("global") === "1";

  // Desktop sub-view mode: "chat" (default transaksi) | "swipe" (teman)
  const [desktopMode, setDesktopMode] = useState(
    searchParams.get("mode") === "teman" ? "swipe" : "chat"
  );
  const { profil } = useSesi();
  const [preferredCampus, setPreferredCampus] = useState("");
  const [preferredProvince, setPreferredProvince] = useState("");
  const [sidebarFilter, setSidebarFilter] = useState("semua"); // "semua" | "teman" | "po" | "market"
  const [searchFilter, setSearchFilter] = useState("");
  const [kampusTersedia, setKampusTersedia] = useState([]);

  // Swipe Deck state (Profil Riil Teman Kampus)
  const [temanDeck, setTemanDeck] = useState([]);
  const [myTemanProfile, setMyTemanProfile] = useState(null);
  const [temanLoading, setTemanLoading] = useState(false);
  const [swipeIndex, setSwipeIndex] = useState(0);

  // Kotak Masuk Marketplace
  const [inboxRooms, setInboxRooms] = useState([]);
  const [inboxLoading, setInboxLoading] = useState(true);

  // Anon & Thread State
  const [ringkasAnon, setRingkasAnon] = useState(null);
  const [anonLoading, setAnonLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [utas, setUtas] = useState(null);
  const [utasLoading, setUtasLoading] = useState(true);

  const [globalRoomId, setGlobalRoomId] = useState(null);
  const [globalMessages, setGlobalMessages] = useState([]);
  const [globalLoading, setGlobalLoading] = useState(false);

  // Active Room State (?room=<id>)
  const [myWa, setMyWa] = useState(null);
  const [roomStatus, setRoomStatus] = useState(null); // 'active' | 'closed'
  const [roomType, setRoomType] = useState("marketplace"); // 'marketplace' | 'direct'
  const [partnerInfo, setPartnerInfo] = useState({ alias: "Anonim", faculty: "Umum", wa: "" });
  const [messages, setMessages] = useState([]);
  const [roomNotFound, setRoomNotFound] = useState(false);

  // Message input state
  const [inputMessage, setInputMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [partnerTyping, setPartnerTyping] = useState(null);

  // Direktori seluruh pengguna (/api/chat/users & /api/chat/direct/start)
  const [showUserDirectory, setShowUserDirectory] = useState(false);
  const [userQuery, setUserQuery] = useState("");
  const [directoryUsers, setDirectoryUsers] = useState([]);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [startingChatToken, setStartingChatToken] = useState(null);

  const messagesEndRef = useRef(null);
  const rtChannelRef = useRef(null);
  const messageCountRef = useRef(0);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const lastTypingSentRef = useRef(0);
  const loadingThreadRef = useRef(false);
  const pollingMatchRef = useRef(false);

  const scrollToBottom = (behavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    setMounted(true);
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.ok ? res.json() : null)
      .then((data) => setIsLoggedIn(Boolean(data?.loggedIn)))
      .catch(() => setIsLoggedIn(false))
      .finally(() => setAuthChecked(true));
    fetch("/api/kampus", { cache: "no-store" })
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (Array.isArray(data?.campuses) && data.campuses.length) setKampusTersedia(data.campuses);
      })
      .catch(() => { });

    try {
      const camp = localStorage.getItem("preferred_campus");
      const prov = localStorage.getItem("preferred_province");
      if (camp) setPreferredCampus(camp);
      if (prov) setPreferredProvince(prov);
    } catch { }

    const onCampusSync = (e) => {
      if (e.detail?.campus) setPreferredCampus(e.detail.campus);
      if (e.detail?.province) setPreferredProvince(e.detail.province);
    };
    window.addEventListener("campus:change", onCampusSync);
    return () => window.removeEventListener("campus:change", onCampusSync);
  }, []);

  // Sync desktopMode when URL changes
  useEffect(() => {
    const mode = searchParams.get("mode");
    if (mode === "teman") {
      setDesktopMode("swipe");
    } else if (roomQuery || anonView || !mode) {
      setDesktopMode("chat");
    }
  }, [searchParams, roomQuery, anonView]);

  // Muat profil teman kampus riil dari database saat mode swipe aktif
  const fetchTemanDeck = useCallback(async () => {
    setTemanLoading(true);
    try {
      const res = await fetch(`/api/teman/profiles?userId=${myWa || "anon"}&campus=Semua`);
      const data = await res.json();
      if (data.ok && Array.isArray(data.profiles)) {
        setTemanDeck(data.profiles);
        if (data.myProfile) setMyTemanProfile(data.myProfile);
      } else {
        setTemanDeck([]);
      }
    } catch (e) {
      console.warn("Gagal memuat profil teman:", e);
      setTemanDeck([]);
    } finally {
      setTemanLoading(false);
    }
  }, [myWa]);

  useEffect(() => {
    if (desktopMode === "swipe") {
      fetchTemanDeck();
    }
  }, [desktopMode, fetchTemanDeck]);

  // Scroll on new messages
  useEffect(() => {
    const totalMessages = anonView
      ? (utas?.segmen?.find((s) => s.roomId === utas?.aktifRoomId)?.pesan || []).length
      : messages.length;

    if (totalMessages > messageCountRef.current) {
      if (messageCountRef.current > 0) {
        const lastMsg = anonView
          ? (utas?.segmen?.find((s) => s.roomId === utas?.aktifRoomId)?.pesan || []).slice(-1)[0]
          : messages.slice(-1)[0];
        const isMe = lastMsg ? (anonView ? lastMsg.sender_id === utas?.myId : lastMsg.sender_id === myWa) : true;
        if (lastMsg && !isMe && lastMsg.sender_id !== "system") {
          playChatSound();
          hapticLight();
        }
      }
      messageCountRef.current = totalMessages;
      scrollToBottom();
    }
  }, [messages, utas, anonView, myWa]);

  // Load Marketplace Inbox
  const fetchInboxRooms = useCallback(async () => {
    try {
      setInboxLoading(true);
      const res = await fetch("/api/chat/marketplace/inbox");
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          setInboxRooms(data.rooms || []);
          if (data.myWa) setMyWa(data.myWa);
        }
      }
    } catch (e) {
      console.warn("Gagal memuat inbox:", e);
    } finally {
      setInboxLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authChecked || !isLoggedIn) return;
    fetchInboxRooms();
  }, [authChecked, isLoggedIn, fetchInboxRooms]);

  const fetchDirectoryUsers = useCallback(async (q = "") => {
    setDirectoryLoading(true);
    try {
      const res = await fetch(`/api/chat/users?q=${encodeURIComponent(q)}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setDirectoryUsers(Array.isArray(data.users) ? data.users : []);
      }
    } catch {
      // ignore transient search errors
    } finally {
      setDirectoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!showUserDirectory || !isLoggedIn) return;
    const t = setTimeout(() => {
      void fetchDirectoryUsers(userQuery);
    }, 220);
    return () => clearTimeout(t);
  }, [showUserDirectory, userQuery, isLoggedIn, fetchDirectoryUsers]);

  async function handleStartDirectChat(targetUser) {
    if (!targetUser?.targetToken || startingChatToken) return;
    setStartingChatToken(targetUser.targetToken);
    try {
      const res = await fetch("/api/chat/direct/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetToken: targetUser.targetToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.roomId) {
        throw new Error(data.error || "Gagal memulai obrolan.");
      }
      setShowUserDirectory(false);
      setDesktopMode("chat");
      await fetchInboxRooms();
      router.push(`/chat?room=${data.roomId}`);
    } catch (err) {
      toast.error(err?.message || "Gagal memulai obrolan.");
    } finally {
      setStartingChatToken(null);
    }
  }

  const fetchGlobalChat = useCallback(async () => {
    try {
      setGlobalLoading((prev) => (globalMessages.length === 0 ? true : prev));
      const res = await fetch("/api/chat/global", { cache: "no-store" });
      if (res.status === 401) return;
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        if (data.roomId) setGlobalRoomId(data.roomId);
        setGlobalMessages(Array.isArray(data.messages) ? data.messages : []);
      }
    } catch {
      // silent
    } finally {
      setGlobalLoading(false);
    }
  }, [globalMessages.length]);

  useEffect(() => {
    if (!authChecked || !isLoggedIn || !globalView) return;
    void fetchGlobalChat();
    const iv = setInterval(() => {
      void fetchGlobalChat();
    }, 10000);
    return () => clearInterval(iv);
  }, [authChecked, isLoggedIn, globalView, fetchGlobalChat]);

  useEffect(() => {
    if (!globalView || globalMessages.length === 0) return;
    scrollToBottom();
  }, [globalView, globalMessages.length]);

  // Kotak Masuk Anonim
  const refreshAnonInbox = useCallback(async () => {
    try {
      const res = await fetch("/api/chat/anon/inbox");
      if (res.status === 401) {
        setRingkasAnon(null);
        return;
      }
      const data = await res.json();
      if (data.ok) setRingkasAnon(data.utas || null);
    } catch {
      setRingkasAnon(null);
    } finally {
      setAnonLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authChecked || !isLoggedIn) {
      if (authChecked) setAnonLoading(false);
      return;
    }
    refreshAnonInbox();
    const iv = setInterval(() => {
      if (document.visibilityState === "visible") refreshAnonInbox();
    }, 60000);
    return () => clearInterval(iv);
  }, [authChecked, isLoggedIn, refreshAnonInbox]);

  // Utas Anonim (?anon=1)
  const muatUtas = useCallback(async () => {
    if (loadingThreadRef.current) return;
    loadingThreadRef.current = true;
    try {
      const res = await fetch("/api/chat/anon/thread", { cache: "no-store" });
      if (res.status === 401) {
        toast.error("Masuk dulu ya untuk membuka obrolan.");
        router.push("/dashboard/login?next=%2Fchat");
        return;
      }
      const data = await res.json();
      if (data.ok) {
        setUtas(data);
      }
    } catch {
      // silent
    } finally {
      loadingThreadRef.current = false;
      setUtasLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!anonView) return;
    setUtasLoading(true);
    muatUtas();
  }, [anonView, muatUtas]);

  // Polling Match antrean
  const menungguRoomId = anonView ? utas?.menungguRoomId : ringkasAnon?.menungguRoomId;
  useEffect(() => {
    if (!menungguRoomId) return;
    const iv = setInterval(async () => {
      if (document.visibilityState !== "visible" || pollingMatchRef.current) return;
      pollingMatchRef.current = true;
      try {
        const res = await fetch("/api/chat/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "poll", roomId: menungguRoomId }),
        });
        const data = await res.json();
        if (data.status === "not_found") {
          clearInterval(iv);
        } else if (data.isMatched) {
          clearInterval(iv);
          toast.success("Teman ditemukan!");
          playChatSound();
          hapticSuccess();
        } else {
          return;
        }
        if (anonView) muatUtas();
        else refreshAnonInbox();
      } catch {
        // silent
      } finally {
        pollingMatchRef.current = false;
      }
    }, 5000);
    return () => clearInterval(iv);
  }, [menungguRoomId, anonView, muatUtas, refreshAnonInbox]);

  // Active Room Data (?room=<id>)
  const fetchRoomData = useCallback(async (roomId) => {
    if (!roomId) return;
    try {
      const res = await fetch(`/api/chat/room/${roomId}`);
      const data = await res.json();
      if (res.status === 401) return;
      if (data.room) {
        setRoomStatus(data.room.status);
        setRoomType(data.room.type || "marketplace");
        if (data.myId) {
          setMyWa(data.myId);
          const akuUser1 = data.room.user1_id === data.myId;
          const aliasLawan = akuUser1 ? data.room.user2_alias : data.room.user1_alias;
          if (aliasLawan) {
            setPartnerInfo({
              alias: aliasLawan,
              faculty: (akuUser1 ? data.room.user2_faculty : data.room.user1_faculty) || "Umum",
              wa: akuUser1 ? data.room.user2_id : data.room.user1_id,
            });
          }
        }
        setMessages(data.messages || []);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    if (!roomQuery) {
      setRoomNotFound(false);
      return;
    }
    setRoomNotFound(false);
    (async () => {
      try {
        const res = await fetch(`/api/chat/room/${roomQuery}`);
        const data = await res.json();
        if (res.status === 401) {
          toast.error("Masuk dulu ya untuk membuka obrolan ini.");
          router.push("/dashboard/login?next=%2Fchat");
          return;
        }
        if (!res.ok || !data.room) {
          setRoomNotFound(true);
          return;
        }
        if (data.room.type === "random") {
          router.replace("/chat?anon=1");
          return;
        }
        setMyWa(data.myId);
        setRoomStatus(data.room.status);
        setRoomType(data.room.type || "marketplace");
        const akuUser1 = data.room.user1_id === data.myId;
        setPartnerInfo({
          alias: (akuUser1 ? data.room.user2_alias : data.room.user1_alias) || "Anonim",
          faculty: (akuUser1 ? data.room.user2_faculty : data.room.user1_faculty) || "Umum",
          wa: akuUser1 ? data.room.user2_id : data.room.user1_id,
        });
        setMessages(data.messages || []);
      } catch {
        setRoomNotFound(true);
      }
    })();
  }, [roomQuery, router]);

  // Realtime Broadcast
  const kanalRoomId = globalView
    ? globalRoomId
    : anonView
      ? utas?.aktifRoomId
      : roomStatus === "active"
        ? roomQuery
        : null;
  useEffect(() => {
    if (!kanalRoomId) return;
    let channel = null;
    let supa = null;
    try {
      supa = getSupabase();
      channel = supa
        .channel(`chat-room-${kanalRoomId}`)
        .on("broadcast", { event: "pesan" }, () => {
          if (globalView) void fetchGlobalChat();
          else if (anonView) muatUtas();
          else fetchRoomData(kanalRoomId);
        })
        .on("broadcast", { event: "typing" }, (payload) => {
          const sender = payload.payload?.senderId;
          const currentId = anonView ? utas?.myId : myWa;
          if (sender && sender !== currentId) {
            setPartnerTyping({ alias: payload.payload?.alias || "Lawan bicara" });
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = setTimeout(() => setPartnerTyping(null), 3000);
          }
        })
        .subscribe((status) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.warn("[chat] Realtime fallback polling active");
          }
        });
      rtChannelRef.current = channel;
    } catch (e) {
      console.warn("[chat] Realtime init error:", e?.message || e);
    }
    return () => {
      rtChannelRef.current = null;
      if (channel && supa) {
        try { supa.removeChannel(channel); } catch { }
      }
    };
  }, [kanalRoomId, globalView, anonView, fetchGlobalChat, muatUtas, fetchRoomData, myWa, utas?.myId]);

  // Handlers
  const handleFindPartner = async () => {
    if (!isLoggedIn) {
      toast.error("Masuk dulu untuk mulai mengobrol.");
      router.push("/dashboard/login?next=/chat");
      return;
    }
    setSearching(true);
    try {
      const res = await fetch("/api/chat/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "find" }),
      });
      const data = await res.json();

      if (res.status === 401) {
        toast.error("Masuk dulu ya untuk mulai mengobrol.");
        router.push("/dashboard/login?next=%2Fchat");
        return;
      }
      if (res.status === 403 || res.status === 429) {
        toast.error(data.error || "Belum bisa memulai obrolan sekarang.");
        return;
      }

      if (data.status === "matched") {
        toast.success("Berhasil terhubung dengan teman!", {
          icon: <Icon.HeartFilled className="h-4 w-4 text-emerald-600" />,
        });
        playChatSound();
        hapticSuccess();
      } else if (data.status === "waiting") {
        toast.info("Belum ada yang online: kamu masuk ke antrean pencarian.", {
          icon: <Icon.Search className="h-4 w-4 text-primary" />,
        });
      }
      if (anonView) muatUtas();
      else router.push("/chat?anon=1");
    } catch {
      toast.error("Gagal memulai pencarian teman.");
    } finally {
      setSearching(false);
    }
  };

  const handleCancelWaiting = async (waitingRoomId) => {
    try {
      await fetch("/api/chat/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", roomId: waitingRoomId }),
      });
      toast.info("Pencarian dibatalkan.");
    } catch { }
    if (anonView) muatUtas();
    else refreshAnonInbox();
  };

  const handleInputChange = (val) => {
    setInputMessage(val);
    const now = Date.now();
    if (val.trim() && now - lastTypingSentRef.current > 2000 && rtChannelRef.current) {
      lastTypingSentRef.current = now;
      const currentId = anonView ? utas?.myId : myWa;
      const myAlias = anonView
        ? utas?.segmen?.find((s) => s.roomId === utas.aktifRoomId)?.aliasKu || "Temanmu"
        : "Temanmu";
      try {
        rtChannelRef.current.send({
          type: "broadcast",
          event: "typing",
          payload: { senderId: currentId, alias: myAlias },
        });
      } catch { }
    }
  };

  const handleUploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Hanya file gambar/foto yang diperbolehkan.");
      return;
    }

    setUploadingImg(true);
    const toastId = toast.loading("Mengompres & mengunggah foto...");

    try {
      const compressed = await compressImage(file);
      const fd = new FormData();
      fd.append("file", compressed);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Gagal mengunggah foto");

      toast.dismiss(toastId);
      await handleSendMessage(`[img]${data.url}[/img]`);
      toast.success("Foto berhasil dikirim");
    } catch (err) {
      toast.dismiss(toastId);
      toast.error(err.message || "Gagal mengirim foto");
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSendMessage = async (customText) => {
    const text = (customText || inputMessage).trim();
    if (!text || sending) return;

    if (globalView) {
      setSending(true);
      setInputMessage("");
      try {
        const res = await fetch("/api/chat/global", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          toast.error(data.error || "Gagal mengirim pesan");
        } else {
          playSentSound();
          hapticLight();
          try {
            rtChannelRef.current?.send({ type: "broadcast", event: "pesan", payload: {} });
          } catch { }
        }
      } catch {
        toast.error("Gagal mengirim pesan");
      } finally {
        setSending(false);
        void fetchGlobalChat();
      }
      return;
    }

    const targetRoom = anonView ? utas?.aktifRoomId : roomQuery;
    const alias = anonView
      ? utas?.segmen?.find((s) => s.roomId === utas.aktifRoomId)?.aliasKu || "Anonim"
      : "Pengguna";
    if (!targetRoom) return;

    setSending(true);
    setInputMessage("");

    try {
      const res = await fetch(`/api/chat/room/${targetRoom}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderAlias: alias, message: text }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || "Gagal mengirim pesan");
      } else {
        playSentSound();
        hapticLight();
        try {
          rtChannelRef.current?.send({ type: "broadcast", event: "pesan", payload: {} });
        } catch { }
      }
    } catch {
      toast.error("Gagal mengirim pesan");
    } finally {
      setSending(false);
      if (anonView) muatUtas();
      else fetchRoomData(targetRoom);
    }
  };

  const handleExchangeContact = async (targetRoomId) => {
    const rId = targetRoomId || (anonView ? utas?.aktifRoomId : roomQuery);
    if (!rId) return;
    try {
      const res = await fetch(`/api/chat/room/${rId}/exchange-contact`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal mengajak tukar kontak");
        return;
      }
      if (data.status === "revealed") {
        toast.success("Saling setuju! Kontak DM Pribadi website terbuka.");
        playSentSound();
        hapticSuccess();
      } else if (data.status === "requested") {
        toast.info("Ajakan terkirim. Menunggu persetujuan lawan bicara...");
      } else if (data.status === "waiting_partner") {
        toast.info("Kamu sudah mengirim ajakan. Menunggu lawan bicara setuju.");
      }
      if (anonView) muatUtas();
      else fetchRoomData(rId);
    } catch {
      toast.error("Gagal mengirim permintaan tukar kontak");
    }
  };

  const handleLeaveChat = async () => {
    const targetRoom = anonView ? utas?.aktifRoomId : roomQuery;
    if (!targetRoom) return;
    await fetch(`/api/chat/room/${targetRoom}`, { method: "DELETE" });
    try {
      rtChannelRef.current?.send({ type: "broadcast", event: "pesan", payload: {} });
    } catch { }
    if (anonView) muatUtas();
    else router.push("/chat");
  };

  // Swipe Action (Profil Riil)
  const currentSwipeProfile = temanDeck.length > 0 ? temanDeck[swipeIndex % temanDeck.length] : null;

  const handleNextSwipe = async (action = "pass") => {
    if (!currentSwipeProfile) return;
    const target = currentSwipeProfile;
    setSwipeIndex((prev) => (prev + 1) % (temanDeck.length || 1));

    if (action === "super") {
      toast.success(`Menyimpan kontak ${target.display_name}!`);
      playChatSound();
      hapticSuccess();
    } else if (action === "like") {
      toast.success(`Ajakan kenalan terkirim ke ${target.display_name}!`);
      playChatSound();
      hapticSuccess();
    } else {
      hapticLight();
    }

    if (myTemanProfile?.id && target.id) {
      try {
        const res = await fetch("/api/teman/swipe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            swiper_id: myTemanProfile.id,
            target_id: target.id,
            action: action === "super" ? "superlike" : action,
          }),
        });
        const data = await res.json();
        if (data.matched) {
          toast.success(`Kalian MATCH dengan ${target.display_name}! Ruang chat dibuka di Kotak Masuk.`);
          fetchInboxRooms();
        }
      } catch (err) {
        console.warn("Gagal merekam swipe:", err);
      }
    }
  };

  // Filtered rooms in sidebar
  const filteredRooms = useMemo(() => {
    return inboxRooms.filter((r) => {
      const isDirect = r.type === "direct";
      const isUser1 = r.user1_id === myWa;
      const partnerAlias = (isUser1 ? r.user2_alias : r.user1_alias) || "";
      const listingTitle = r.listings?.title || "";
      const isPo = Boolean(r.listings?.is_po || r.listings?.type === "po");

      // Match category
      if (sidebarFilter === "anon") return false;
      if (sidebarFilter === "market" && (isDirect || isPo)) return false;
      if (sidebarFilter === "po" && !isPo) return false;
      if (sidebarFilter === "direct" && !isDirect) return false;

      // Match search
      if (searchFilter.trim()) {
        const query = searchFilter.toLowerCase();
        const matchesName = partnerAlias.toLowerCase().includes(query);
        const matchesTitle = listingTitle.toLowerCase().includes(query);
        return matchesName || matchesTitle;
      }
      return true;
    });
  }, [inboxRooms, sidebarFilter, searchFilter, myWa]);

  if (!mounted) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 animate-pulse motion-reduce:animate-none space-y-4">
        <div className="h-8 w-44 rounded-xl bg-gray-200 dark:bg-slate-800" />
        <div className="h-28 rounded-2xl bg-gray-100 dark:bg-slate-900" />
        <div className="h-64 rounded-2xl bg-gray-100 dark:bg-slate-900" />
      </div>
    );
  }

  // Active Anon Thread calculations
  const rawSegmen = utas?.segmen || [];
  const aktifRoomId = utas?.aktifRoomId || null;
  const isWaiting = !!utas?.menungguRoomId || searching;
  const segAktif = rawSegmen.find((s) => s.roomId === aktifRoomId) || null;
  const activeMessages = (segAktif?.pesan || []).filter(
    (m) => m.sender_id !== "system" || m.message?.startsWith("system:")
  );
  const realMsgCount = activeMessages.filter((m) => !m.sender_id.startsWith("system")).length;
  const activeCampusName = profil?.campus || profil?.marketplace_campus || preferredCampus || "";
  const isSemuaOrEmpty = !activeCampusName || activeCampusName === "Semua";
  const labelKampus = isSemuaOrEmpty ? "Semua Kampus" : activeCampusName;

  return (
    <div className="w-full flex-1 flex flex-col bg-surface font-sans antialiased text-slate-800 dark:text-slate-100 min-h-0 overflow-hidden">
      {/* ── TOP SUB-HEADER: MODE SWITCHER BANNER (from 16.html) ── */}
      <div className="w-full border-b border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-3 sm:px-6 py-2 shrink-0 z-30">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
          {/* Mode Switcher Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
            <button
              onClick={() => {
                setDesktopMode("chat");
                router.push("/chat");
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors ${desktopMode === "chat" || roomQuery || anonView
                ? "bg-emerald-700 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
            >
              <Icon.MessageCircle className="w-4 h-4" />
              <span>Obrolan Transaksi</span>
              {inboxRooms.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-white text-[10px] font-black">
                  {inboxRooms.length}
                </span>
              )}
            </button>
            <button
              onClick={() => {
                setDesktopMode("swipe");
                router.push("/chat?mode=teman");
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors ${desktopMode === "swipe" && !roomQuery && !anonView
                ? "bg-emerald-700 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
            >
              <Icon.Users className="w-4 h-4 text-emerald-300" />
              <span>Teman Kampus</span>
            </button>
          </div>

          {/* Right Live Indicator & Campus Tag */}
          <div className="flex items-center gap-2 text-xs">
            {authChecked && !isLoggedIn && (
              <Link
                href="/dashboard/login?next=/chat"
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 font-bold text-amber-800 ring-1 ring-amber-200 transition-colors hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800"
              >
                <Icon.Lock className="h-3.5 w-3.5" />
                <span>Masuk untuk mengobrol</span>
              </Link>
            )}
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold border border-emerald-200/60 dark:border-emerald-800/60">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse motion-reduce:animate-none" />
              <span>{isSemuaOrEmpty ? "Komunitas Lintas Kampus" : `Mahasiswa aktif di ${activeCampusName}`}</span>
            </span>
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-colors border border-slate-200 dark:border-slate-700"
            >
              <Icon.User className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Profil &amp; Preferensi</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTAINER ── */}
      {desktopMode === "swipe" && !roomQuery && !anonView ? (
        /* ══════════════════════════════════════════════════════════════════
            TAB 2: TEMAN KAMPUS (KENALAN MAHASISWA & OBROLAN ANONIM)
           ══════════════════════════════════════════════════════════════════ */
        <div className="flex-1 max-w-[1400px] w-full mx-auto flex flex-col overflow-hidden relative min-h-0 h-full">
          {/* Header Atas: Swipe & Cari Teman Kampus */}
          <header className="px-4 md:px-6 py-3 bg-white dark:bg-slate-900 shadow-xs flex items-center justify-between gap-3 shrink-0 border-b border-slate-200 dark:border-slate-800 z-10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-700 to-teal-500 text-white flex items-center justify-center shadow-xs shrink-0">
                <Icon.Users className="w-5 h-5 text-emerald-200" />
              </div>
              <div className="min-w-0 flex flex-col">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                    Cari Teman &amp; Swipe Kenalan Kampus
                  </h2>
                  <span className="px-2 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse motion-reduce:animate-none" />
                    <span>Live {labelKampus}</span>
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-600 dark:text-slate-300 truncate">
                  Temukan partner nugas, praktikum, teman nongkrong, atau tim lomba
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs">
                <Icon.Compass className="w-3.5 h-3.5 text-emerald-700" />
                <span className="font-bold text-slate-900 dark:text-white">Kampus: {labelKampus}</span>
              </div>
              <button
                onClick={() => handleNextSwipe("pass")}
                className="px-3 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Icon.ArrowRight className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Lewati Profil</span>
              </button>
            </div>
          </header>

          {/* Main Swipe Viewport */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col lg:flex-row gap-6 items-start justify-start lg:justify-center scrollbar-none [scrollbar-width:none] pb-24 md:pb-8">
            {/* Kartu Swipe Utama (Pusat Perhatian) */}
            <div className="flex-1 flex flex-col items-center justify-start max-w-xl mx-auto w-full pt-1">
              {temanLoading ? (
                <div className="w-full bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md p-8 flex flex-col items-center justify-center text-center animate-pulse motion-reduce:animate-none min-h-[380px]">
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 mb-4" />
                  <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded w-1/2 mb-2" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/3 mb-4" />
                  <div className="h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl w-full max-w-sm" />
                </div>
              ) : !currentSwipeProfile || temanDeck.length === 0 ? (
                <div className="w-full bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md p-8 flex flex-col items-center justify-center text-center min-h-[380px]">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-4">
                    <Icon.Users className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white mb-2">
                    Belum Ada Profil Teman di Sekitarmu
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm mb-6">
                    Belum ada mahasiswa yang memasang profil Teman Kampus. Pasang profilmu sekarang agar teman sefakultas atau seangkatan bisa mengajakmu kolaborasi atau belajar bareng!
                  </p>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shadow-md  transition-colors"
                  >
                    <Icon.Plus className="w-4 h-4" />
                    <span>Pasang Profil Teman Kampus</span>
                  </Link>
                </div>
              ) : (
                <div className="w-full bg-white dark:bg-slate-800 rounded-3xl border border-emerald-500/20 shadow-md p-6 flex flex-col justify-between transition-colors relative overflow-hidden">
                  {/* Top verified banner */}
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-1">
                        <Icon.CheckCircle className="w-3.5 h-3.5" />
                        Mahasiswa {currentSwipeProfile.campus || "Kampus"}
                      </span>
                      {currentSwipeProfile.intent && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                          {currentSwipeProfile.intent}
                        </span>
                      )}
                    </div>
                    {currentSwipeProfile.batch && (
                      <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                        Stambuk {currentSwipeProfile.batch}
                      </span>
                    )}
                  </div>

                  {/* Profile body */}
                  <div className="py-5 flex flex-col md:flex-row items-center md:items-start gap-5">
                    <div className="relative shrink-0">
                      {currentSwipeProfile.photo_url ? (
                        <img
                          src={currentSwipeProfile.photo_url}
                          alt={currentSwipeProfile.display_name}
                          className="w-24 h-24 rounded-2xl object-cover shadow-md"
                        />
                      ) : (
                        <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-emerald-700 to-teal-500 text-white flex items-center justify-center text-3xl font-black shadow-md">
                          {(currentSwipeProfile.display_name || "AK").slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-700 ring-2 ring-white dark:ring-black flex items-center justify-center text-[12px] text-white font-bold">
                        ✓
                      </span>
                    </div>

                    <div className="flex-1 text-center md:text-left min-w-0">
                      <h3 className="text-xl font-black text-slate-900 dark:text-white">
                        {currentSwipeProfile.display_name}
                      </h3>
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 dark:text-emerald-400 font-bold flex items-center justify-center md:justify-start gap-1 mb-3 mt-0.5">
                        <Icon.BookOpen className="w-3.5 h-3.5" />
                        <span>
                          {currentSwipeProfile.faculty || "Umum"} · {currentSwipeProfile.campus || "Kampus"}
                        </span>
                      </p>

                      <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl mb-3 border border-slate-100 dark:border-slate-800">
                        <p className="text-xs text-slate-700 dark:text-slate-300 italic leading-relaxed">
                          “{currentSwipeProfile.bio || "Mencari teman untuk belajar bareng, nugas, atau diskusi santai di kampus."}”
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1 border border-emerald-200/60 dark:border-emerald-800/60">
                          <Icon.MapPin className="w-3.5 h-3.5 text-emerald-600" />
                          Kampus: {currentSwipeProfile.campus || "Kampus"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action buttons panel */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-4">
                    <button
                      onClick={() => handleNextSwipe("pass")}
                      className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-600 dark:text-slate-300 hover:text-rose-500 flex items-center justify-center transition-colors shadow-xs active:translate-y-px motion-reduce:transition-none"
                      title="Lewati (Next Profil)"
                    >
                      <Icon.X className="w-6 h-6" />
                    </button>
                    <button
                      onClick={() => handleNextSwipe("super")}
                      className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white flex items-center justify-center transition-colors shadow-xs active:translate-y-px motion-reduce:transition-none"
                      title="Simpan Teman"
                    >
                      <Icon.StarFilled className="w-6 h-6 text-emerald-600 group-hover:text-white" />
                    </button>
                    <button
                      onClick={() => handleNextSwipe("like")}
                      className="px-6 py-3 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black flex items-center gap-2 shadow-md  transition-colors active:translate-y-px motion-reduce:transition-none"
                      title="Ajak Kenalan Sekarang"
                    >
                      <Icon.HeartFilled className="w-4 h-4 text-emerald-200" />
                      <span>Ajak Kenalan &amp; Mulai Chat</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sisi Kanan: Obrolan Anonim, Panduan Kenalan Aman & Basecamp Favorit */}
            <div className="w-full lg:w-80 xl:w-96 shrink-0 flex flex-col gap-4 pb-12 lg:pb-0">
              {/* Card 1: Obrolan Anonim 1-on-1 */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 dark:text-emerald-300 flex items-center justify-center">
                    <Icon.MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      Obrolan Anonim 1-on-1
                    </h4>
                    <p className="text-[10px] text-slate-600 dark:text-slate-300">Ngobrol rahasia &amp; santai</p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
                  Mau curhat atau ngobrol seru tanpa memperlihatkan nama dan profilmu ke mahasiswa lain?
                </p>
                {ringkasAnon?.partnerAktif ? (
                  <button
                    onClick={() => router.push("/chat?anon=1")}
                    className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <Icon.MessageCircle className="w-3.5 h-3.5" />
                    <span>Lanjut Sesi ({ringkasAnon.partnerAktif})</span>
                  </button>
                ) : (
                  <button
                    onClick={handleFindPartner}
                    disabled={searching}
                    className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
                  >
                    {searching ? (
                      <span>Mencari Teman...</span>
                    ) : (
                      <>
                        <Icon.MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Mulai Chat Anonim</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Card 2: Panduan Kenalan Aman */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
                <h4 className="text-xs font-black text-slate-900 dark:text-white  mb-2 flex items-center gap-1.5">
                  <Icon.ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Panduan Kenalan Aman
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed mb-2.5">
                  Teman Kampus menghubungkan sesama mahasiswa aktif untuk partner belajar, tugas kelompok, atau kolaborasi lomba.
                </p>
                <ul className="text-[10px] text-slate-500 dark:text-slate-600 dark:text-slate-300 space-y-1.5">
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-600 font-bold">•</span>
                    <span>Selalu janjian bertemu di area publik kampus yang ramai.</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-600 font-bold">•</span>
                    <span>Jangan membagikan data pribadi sensitif atau rekening bank.</span>
                  </li>
                </ul>
              </div>

              {/* Card 3: Basecamp & Titik Temu Favorit */}
              <div className="bg-slate-100 dark:bg-slate-900/60 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5 mb-1.5">
                  <Icon.MapPin className="w-4 h-4 text-emerald-600" />
                  Titik Temu &amp; Basecamp Favorit
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-600 dark:text-slate-300 mb-2.5 leading-relaxed">
                  Rekomendasi spot aman dan nyaman untuk ketemuan pertama kali:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {BASECAMP_SPOTS.map((spot, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-semibold border border-slate-200 dark:border-slate-700 shadow-2xs"
                    >
                      {spot}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ══════════════════════════════════════════════════════════════════
            TAB 1: OBROLAN TRANSAKSI (MURNI WHATSAPP WEB STYLE)
           ══════════════════════════════════════════════════════════════════ */
        <div className="flex-1 max-w-[1400px] w-full mx-auto flex flex-col md:flex-row overflow-hidden relative min-h-0 h-full">
          {/* PANEL KIRI (SIDEBAR): DAFTAR PESAN & MATCH BARU */}
          <aside
            className={`w-full md:w-[350px] lg:w-[380px] flex-1 md:flex-initial md:shrink-0 bg-white dark:bg-slate-900 flex flex-col h-full min-h-0 overflow-hidden border-r border-slate-200 dark:border-slate-800 ${(roomQuery || anonView || globalView) ? "hidden md:flex" : "flex"
              }`}
          >
            {/* Header & Search */}
            <div className="p-3.5 pb-2.5 flex flex-col gap-2.5 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                    Kotak Masuk
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                    {filteredRooms.length} Obrolan
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowUserDirectory(true)}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-700 hover:bg-emerald-800 px-2.5 py-1 text-[11px] font-bold text-white transition-colors"
                  >
                    <Icon.Plus className="w-3 h-3" />
                    <span>Chat User</span>
                  </button>
                  <Link
                    href="/jual-beli"
                    className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <span>Marketplace</span>
                    <Icon.ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              {/* Search Input */}
              <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800/80 rounded-xl text-slate-500 focus-within:bg-white dark:focus-within:bg-slate-800 focus-within:ring-2 focus-within:ring-emerald-500/30 transition-colors border border-transparent focus-within:border-emerald-500/40">
                <Icon.Search className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Cari pesan, penjual, barang..."
                  className="w-full bg-transparent border-0 outline-none text-xs text-slate-900 dark:text-white placeholder:text-slate-600 dark:text-slate-300"
                />
                {searchFilter && (
                  <button onClick={() => setSearchFilter("")} className="text-slate-600 dark:text-slate-300 hover:text-slate-600">
                    <Icon.X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Segmented Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 scrollbar-none [scrollbar-width:none]">
                {[
                  { id: "semua", label: "Semua" },
                  { id: "anon", label: "Anonim" },
                  { id: "market", label: "Marketplace" },
                  { id: "po", label: "Open PO" },
                  { id: "direct", label: "Pribadi" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setSidebarFilter(tab.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors shrink-0 ${sidebarFilter === tab.id
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900"
                      }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat List Scroll Area */}
            <div className="flex-1 overflow-y-auto divide-y-0 p-2 pb-20 md:pb-2 space-y-1.5 scrollbar-none [scrollbar-width:none]">
              {/* Pinned Label */}
              <div className="px-2 pt-2 pb-0.5 flex items-center justify-between text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-600 dark:text-slate-300">
                  <Icon.Clock className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Daftar Percakapan</span>
                </div>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">
                  {filteredRooms.length + (sidebarFilter === "semua" || sidebarFilter === "anon" ? 1 : 0)} Pesan
                </span>
              </div>

              {/* ── PINNED GLOBAL CHAT ROOM CARD ── */}
              {(sidebarFilter === "semua" || sidebarFilter === "direct") &&
                (!searchFilter.trim() ||
                  "obrolan global kampus semua user publik".includes(searchFilter.toLowerCase())) && (
                  <article
                    onClick={() => {
                      setDesktopMode("chat");
                      router.push("/chat?global=1");
                    }}
                    className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-colors border ${globalView
                      ? "bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 shadow-xs"
                      : "bg-white dark:bg-slate-900/90 border-slate-200/80 dark:border-slate-800 hover:bg-emerald-50/50 dark:hover:bg-slate-800"
                      }`}
                  >
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Icon.Users className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h3 className="text-[13px] font-black text-slate-900 dark:text-white truncate">
                            Obrolan Global Kampus
                          </h3>
                          <span className="px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[9px] font-bold shrink-0">
                            Publik
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-300 truncate">
                        Satu ruang obrolan bersama seluruh user Kampus Kita
                      </p>
                    </div>
                  </article>
                )}

              {/* ── PERMANENT TELEGRAM-STYLE ANONYMOUS BOT CHAT CARD ── */}
              {(sidebarFilter === "semua" || sidebarFilter === "anon") &&
                (!searchFilter.trim() ||
                  "chat anonim obrolan rahasia bot telegram partner".includes(searchFilter.toLowerCase()) ||
                  ringkasAnon?.partnerAktif?.toLowerCase().includes(searchFilter.toLowerCase())) && (
                  <article
                    onClick={() => {
                      setDesktopMode("chat");
                      router.push("/chat?anon=1");
                    }}
                    className={`p-3 rounded-2xl flex items-start gap-3 cursor-pointer transition-colors duration-150 border relative select-none ${anonView
                      ? "bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent dark:from-emerald-950/50 dark:via-teal-950/30 border-emerald-500 shadow-sm ring-1 ring-emerald-500/30"
                      : "bg-white dark:bg-slate-900/80 border-slate-200/90 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-800 hover:bg-emerald-50/30 dark:hover:bg-slate-800/40"
                      }`}
                  >
                    {/* Bot Avatar Icon */}
                    <div className="relative shrink-0">
                      <div className="w-11 h-11 rounded-2xl bg-[#134e35] text-white flex items-center justify-center font-black">
                        <Icon.Bot className="w-6 h-6" />
                      </div>
                      {/* Status Pulse Indicator */}
                      {ringkasAnon?.partnerAktif ? (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900 animate-pulse motion-reduce:animate-none" />
                      ) : searching || isWaiting ? (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-amber-400 ring-2 ring-white dark:ring-slate-900 animate-ping motion-reduce:animate-none" />
                      ) : (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400/80 ring-2 ring-white dark:ring-slate-900" />
                      )}
                    </div>

                    {/* Content & Status */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                            <span>Chat Anonim Kampus</span>
                            <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.2 rounded">Semat</span>
                          </span>
                        </div>
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#f5f5f7] dark:bg-[#272729] text-[#134e35] dark:text-[#34d399] shrink-0 border border-black/10 dark:border-white/10">
                          {ringkasAnon?.partnerAktif ? "Terhubung" : "Bot"}
                        </span>
                      </div>

                      <p className="text-[10.5px] font-medium text-slate-500 dark:text-slate-600 dark:text-slate-300 truncate mb-1">
                        {ringkasAnon?.partnerAktif ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1">
                            <Icon.MessageCircle className="w-3 h-3 shrink-0" />
                            <span>{ringkasAnon.partnerAktif}: {ringkasAnon.pesanTerakhir?.teks || "Sesi aktif"}</span>
                          </span>
                        ) : searching || isWaiting ? (
                          <span className="text-amber-700 dark:text-amber-400 font-semibold animate-pulse motion-reduce:animate-none flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                            <span>Sedang mencari partner obrolan...</span>
                          </span>
                        ) : (
                          <span>Obrolan 1-on-1 rahasia ala Telegram Bot</span>
                        )}
                      </p>

                      <div className="flex items-center justify-between text-[9.5px]">
                        <span className="text-slate-600 dark:text-slate-300 dark:text-slate-500 flex items-center gap-1">
                          <Icon.ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span>Identitas &amp; WA rahasia</span>
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline">
                          {anonView ? "Sedang aktif" : "Mulai Chat →"}
                        </span>
                      </div>
                    </div>
                  </article>
                )}

              {/* Real Marketplace & Direct DM Rooms */}
              {inboxLoading ? (
                <div className="py-8 text-center text-xs text-slate-600 dark:text-slate-300">Memuat percakapan...</div>
              ) : filteredRooms.length === 0 && sidebarFilter !== "semua" && sidebarFilter !== "anon" ? (
                <div className="py-12 px-4 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 dark:text-slate-500 mx-auto flex items-center justify-center">
                    <Icon.MessageCircle className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Belum ada obrolan</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 dark:text-slate-500 max-w-[200px] mx-auto leading-relaxed">
                    Percakapan pada filter ini akan masuk di sini.
                  </p>
                </div>
              ) : filteredRooms.length === 0 && sidebarFilter === "semua" ? (
                <div className="py-8 px-4 text-center space-y-1.5 border-t border-slate-100 dark:border-slate-800/60 mt-2">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-600 dark:text-slate-300">Belum ada obrolan transaksi</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 dark:text-slate-500 max-w-[220px] mx-auto leading-relaxed">
                    Chat dari pembeli atau penjual marketplace akan muncul di bawah sini.
                  </p>
                </div>
              ) : (
                filteredRooms.map((room) => {
                  const isDirect = room.type === "direct";
                  const isUser1 = room.user1_id === myWa;
                  const partnerAlias = (isUser1 ? room.user2_alias : room.user1_alias) || "Anak Kampus";
                  const partnerFaculty = (isUser1 ? room.user2_faculty : room.user1_faculty) || "Umum";
                  const listing = room.listings;
                  const isSelected = roomQuery === room.id;

                  return (
                    <article
                      key={room.id}
                      onClick={() => {
                        setDesktopMode("chat");
                        router.push(`/chat?room=${room.id}`);
                      }}
                      className={`p-2.5 rounded-xl flex items-start gap-3 cursor-pointer transition-colors border ${isSelected
                        ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 shadow-sm"
                        : "bg-white dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        }`}
                    >
                      <div className="relative shrink-0">
                        {isDirect ? (
                          <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                            {partnerAlias[0]?.toUpperCase() || "T"}
                          </div>
                        ) : listing?.image_url ? (
                          <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden border border-slate-200 dark:border-slate-700">
                            <img src={listing.image_url} alt={listing.title} className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-emerald-700/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold text-sm">
                            <Icon.Package className="w-5 h-5" />
                          </div>
                        )}
                        {room.status === "active" && (
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-black" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {partnerAlias}
                            </span>
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 truncate shrink-0">
                              {partnerFaculty}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-600 dark:text-slate-300 shrink-0 font-medium">
                            {waktuRelatif(room.updated_at)}
                          </span>
                        </div>

                        {listing?.title && (
                          <div className="flex items-center gap-1 mb-1">
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[9.5px] font-bold">
                              <Icon.Tag className="w-3 h-3" />
                              <span className="truncate max-w-[130px]">{listing.title}</span>
                            </span>
                          </div>
                        )}

                        <p className="text-[11px] text-slate-500 dark:text-slate-600 dark:text-slate-300 truncate">
                          {isDirect ? "Obrolan personal mahasiswa" : `Transaksi produk: ${listing?.title || "Barang"}`}
                        </p>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </aside>

          {/* ══════════════════════════════════════════════════════════════════
              PANEL KANAN (CHAT AREA): ACTIVE ROOM OR WHATSAPP EMPTY STATE
              ══════════════════════════════════════════════════════════════════ */}
          <section
            className={`flex-1 flex flex-col h-full min-h-0 bg-slate-50 dark:bg-black relative min-w-0 overflow-hidden ${(!roomQuery && !anonView && !globalView) ? "hidden md:flex" : "flex"
              }`}
          >

            {/* ── SUB-VIEW A2: OBROLAN GLOBAL KAMPUS (?global=1) ── */}
            {globalView && (
              <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 overflow-hidden">
                <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 p-3 sm:px-4 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => router.push("/chat")}
                      aria-label="Kembali ke daftar obrolan"
                      className="inline-flex items-center gap-1 px-2 py-1.5 -ml-1 text-xs font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 rounded-full transition-colors"
                      title="Kembali"
                    >
                      <Icon.ChevronLeft className="w-5 h-5 md:w-4 md:h-4" />
                      <span className="hidden md:inline">Kembali</span>
                    </button>
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shrink-0">
                      <Icon.Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-black text-slate-900 dark:text-white truncate">
                        Obrolan Global Kampus
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        Ruang chat bersama seluruh pengguna Kampus Kita
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                    Live Publik
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 bg-slate-50 dark:bg-black/40">
                  {globalLoading && globalMessages.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">Memuat obrolan global...</div>
                  ) : globalMessages.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      Belum ada pesan di ruang global. Mulai sapa mahasiswa lainnya!
                    </div>
                  ) : (
                    globalMessages.map((m) => {
                      const isImg = typeof m.message === "string" && m.message.startsWith("[IMG]");
                      const imgUrl = isImg ? m.message.slice(5) : null;
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${m.isMine ? "items-end" : "items-start"}`}
                        >
                          {!m.isMine && (
                            <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-0.5 px-1">
                              {m.sender_alias}
                            </span>
                          )}
                          <div
                            className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-2xs ${
                              m.isMine
                                ? "bg-emerald-700 text-white rounded-br-sm"
                                : "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-sm"
                            }`}
                          >
                            {isImg && imgUrl ? (
                              <img
                                src={imgUrl}
                                alt="Foto chat"
                                onClick={() => setPreviewImage(imgUrl)}
                                className="max-h-56 rounded-xl cursor-pointer object-cover"
                              />
                            ) : (
                              <p className="whitespace-pre-wrap break-words">{m.message}</p>
                            )}
                            <span
                              className={`block text-[9px] mt-1 text-right ${
                                m.isMine ? "text-emerald-100/80" : "text-slate-400"
                              }`}
                            >
                              {waktuRelatif(m.created_at)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 pb-20 md:pb-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadPhoto}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImg || sending}
                    title="Kirim Foto"
                    className="w-10 h-10 shrink-0 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center active:translate-y-px transition-colors text-sm disabled:opacity-50"
                  >
                    {uploadingImg ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" /> : <Icon.Camera className="h-4 w-4" />}
                  </button>
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleSendMessage(); }}
                    placeholder="Sapa semua pengguna di Obrolan Global..."
                    className="flex-1 min-w-0 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-full px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                  <button
                    onClick={() => handleSendMessage()}
                    disabled={!inputMessage.trim() || sending || uploadingImg}
                    className="w-10 h-10 shrink-0 rounded-full bg-emerald-700 disabled:opacity-40 text-white flex items-center justify-center active:translate-y-px transition-colors shadow-xs"
                  >
                    <Icon.ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ── SUB-VIEW B: UTAS ANONIM (?anon=1) ── */}
            {anonView && (
              <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 overflow-hidden">
                {/* Header Utas Anonim */}
                <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 p-3 sm:px-4 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => router.push("/chat")}
                      aria-label="Kembali ke daftar obrolan"
                      className="inline-flex items-center gap-1 px-2 py-1.5 -ml-1 text-xs font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 rounded-full transition-colors"
                      title="Kembali"
                    >
                      <Icon.ChevronLeft className="w-5 h-5 md:w-4 md:h-4" />
                      <span className="hidden md:inline">Kembali</span>
                    </button>

                    <div className="relative shrink-0">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-emerald-700 to-teal-500 text-white flex items-center justify-center font-bold shadow-xs">
                        <Icon.MessageCircle className="w-5 h-5" />
                      </div>
                      {aktifRoomId && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-black animate-pulse motion-reduce:animate-none" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {aktifRoomId ? (segAktif ? segAktif.alias : "Partner Anonim") : "Bot Obrolan Anonim"}
                        </p>
                        {aktifRoomId && segAktif?.faculty && (
                          <span className="text-[9px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full shrink-0">
                            {segAktif.faculty}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-600 dark:text-slate-300 truncate">
                        {aktifRoomId ? "Sedang terhubung langsung" : isWaiting ? "Sedang mencari partner..." : `Mahasiswa ${labelKampus}`}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {aktifRoomId ? (
                      <>
                        <button
                          onClick={() => handleExchangeContact(aktifRoomId)}
                          title="Ajak lanjut mengobrol di DM Pribadi"
                          className="flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 px-3 py-1.5 rounded-full text-xs font-bold hover:bg-emerald-100 transition-colors shadow-2xs"
                        >
                          <Icon.CheckCircle className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Tukar Kontak</span>
                        </button>
                        <button
                          onClick={handleFindPartner}
                          title="Ganti Lawan Obrolan"
                          className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-white rounded-full bg-slate-100 dark:bg-slate-800"
                        >
                          <Icon.Refresh className="w-4 h-4" />
                        </button>
                        <button
                          onClick={handleLeaveChat}
                          title="Akhiri Obrolan"
                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-rose-500 rounded-full"
                        >
                          <Icon.X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={handleFindPartner}
                        disabled={searching || isWaiting}
                        className="flex items-center gap-1.5 bg-emerald-700 text-white px-3.5 py-1.5 rounded-full text-xs font-bold shadow-xs hover:bg-emerald-800 active:translate-y-px transition-colors disabled:opacity-50"
                      >
                        {searching ? "Mencari..." : <><Icon.Users className="w-3.5 h-3.5" aria-hidden="true" /><span>Cari Baru</span></>}
                      </button>
                    )}
                  </div>
                </div>

                {/* Chat Canvas Area */}
                <div className="flex-1 p-4 overflow-y-auto space-y-4">
                  {utasLoading ? (
                    <div className="flex flex-col items-center justify-center h-full py-16 text-center space-y-3">
                      <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">Menghubungkan ke Cari Teman...</p>
                    </div>
                  ) : rawSegmen.length === 0 && !isWaiting ? (
                    <div className="flex flex-col items-center justify-center h-full py-12 text-center px-4 space-y-4">
                      <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-3xl shadow-xs border border-emerald-500/20">
                        <Icon.MessageCircle className="w-8 h-8 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5 max-w-sm">
                        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                          Obrolan Anonim {labelKampus}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-600 dark:text-slate-300 leading-relaxed">
                          Ngobrol santai 1-on-1 secara anonim &amp; rahasia dengan sesama mahasiswa kampus. Ketuk tombol di bawah untuk mulai!
                        </p>
                      </div>
                      <button
                        onClick={handleFindPartner}
                        disabled={searching}
                        className="px-6 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shadow-xs active:translate-y-px transition-colors flex items-center gap-2"
                      >
                        {searching ? "Mencari Teman..." : <><Icon.Users className="w-4 h-4" aria-hidden="true" /><span>Mulai Obrolan Sekarang</span></>}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {rawSegmen.map((seg, sIdx) => (
                        <div key={seg.roomId || sIdx} className="space-y-3">
                          {/* Session Banner */}
                          <div className="flex items-center justify-center my-2">
                            <div className="bg-slate-100 dark:bg-slate-800 px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 text-center shadow-2xs">
                              <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 justify-center">
                                <Icon.Users className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Terhubung dengan {seg.alias}</span>
                                {seg.faculty && (
                                  <span className="text-[9px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-semibold">
                                    {seg.faculty}
                                  </span>
                                )}
                                {seg.mulai && (
                                  <span className="text-slate-600 dark:text-slate-300 font-normal text-[10px]">
                                    · {waktuRelatif(seg.mulai)}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          {/* Messages */}
                          {seg.pesan.map((m, idx) => {
                            const consent = parseConsentMessage(m);
                            if (consent?.type === "consent_request") {
                              const isMyRequest = consent.requesterId === utas?.myId;
                              return (
                                <div key={m.id || idx} className="flex justify-center my-2">
                                  <div className="max-w-sm w-full rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/90 dark:bg-amber-950/30 p-3 text-center space-y-2">
                                    <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                                      {isMyRequest
                                        ? "Kamu mengajak bertukar kontak. Menunggu persetujuan lawan bicara…"
                                        : `${consent.requesterAlias || "Lawan bicara"} mengajak bertukar kontak & membuka Obrolan Pribadi.`}
                                    </p>
                                    {!isMyRequest && (
                                      <button
                                        type="button"
                                        onClick={() => handleExchangeContact(seg.roomId)}
                                        className="px-4 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
                                      >
                                        Setujui Tukar Kontak
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            }
                            if (consent?.type === "consent_revealed") {
                              return (
                                <div key={m.id || idx} className="flex justify-center my-2">
                                  <div className="max-w-sm w-full rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/90 dark:bg-emerald-950/30 p-3 text-center space-y-2">
                                    <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                                      Saling setuju! Kontak pribadi terbuka ({consent.user1_alias} &amp; {consent.user2_alias}).
                                    </p>
                                    {consent.directRoomId && (
                                      <button
                                        type="button"
                                        onClick={() => router.push(`/chat?room=${consent.directRoomId}`)}
                                        className="px-4 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
                                      >
                                        Buka Obrolan Pribadi →
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            }

                            const isMe = m.sender_id === utas?.myId;
                            const parsed = parseMessageContent(m.message);

                            return (
                              <div key={m.id || idx} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                                <div
                                  className={`max-w-[85%] text-xs leading-relaxed ${parsed.isImage
                                    ? isMe
                                      ? "bg-emerald-700 text-white p-1 rounded-2xl rounded-br-sm shadow-xs"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white p-1 rounded-2xl rounded-bl-sm"
                                    : isMe
                                      ? "bg-emerald-700 text-white px-3.5 py-2 rounded-2xl rounded-br-sm shadow-xs"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2 rounded-2xl rounded-bl-sm"
                                    }`}
                                >
                                  {parsed.isImage ? (
                                    <div className="space-y-1">
                                      <img
                                        src={parsed.imgUrl}
                                        alt="Foto"
                                        onClick={() => setPreviewImage(parsed.imgUrl)}
                                        className="rounded-xl max-h-60 object-cover cursor-pointer hover:opacity-95"
                                      />
                                      {parsed.text && <p className="px-2 pt-1 text-xs">{parsed.text}</p>}
                                    </div>
                                  ) : (
                                    parsed.text
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </div>

                {/* Icebreakers for new chat */}
                {aktifRoomId && realMsgCount <= 1 && (
                  <div className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
                    {ICEBREAKERS.map((prompt, i) => (
                      <button
                        key={i}
                        onClick={() => handleSendMessage(prompt)}
                        className="px-3 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap hover:bg-slate-50 active:translate-y-px transition-colors motion-reduce:transition-none shadow-2xs"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}

                {/* Bottom Input */}
                {aktifRoomId ? (
                  <div className="p-3.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadPhoto}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImg || sending}
                      title="Kirim Foto"
                      className="w-10 h-10 shrink-0 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center active:translate-y-px transition-colors motion-reduce:transition-none text-sm disabled:opacity-50"
                    >
                      {uploadingImg ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" /> : <Icon.Camera className="h-4 w-4" />}
                    </button>
                    <input
                      type="text"
                      value={inputMessage}
                      onChange={(e) => handleInputChange(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") handleSendMessage(); }}
                      placeholder="Ketik pesan santai..."
                      className="flex-1 min-w-0 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-full px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-600 dark:text-slate-300 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <button
                      onClick={() => handleSendMessage()}
                      disabled={!inputMessage.trim() || sending || uploadingImg}
                      className="w-10 h-10 shrink-0 rounded-full bg-emerald-700 disabled:opacity-40 text-white flex items-center justify-center active:translate-y-px transition-colors motion-reduce:transition-none shadow-xs"
                    >
                      <Icon.ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3">
                    <button
                      onClick={handleFindPartner}
                      disabled={searching}
                      className="w-full py-2.5 rounded-full bg-emerald-700 text-white text-xs font-black shadow-xs hover:bg-emerald-800 active:translate-y-px transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {searching ? "Mencari Teman..." : <><Icon.Users className="w-4 h-4" aria-hidden="true" /><span>Cari Teman Baru</span></>}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ── SUB-VIEW C: ACTIVE ROOM (?room=<id>) ── */}
            {roomQuery && (
              <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 overflow-hidden">
                {roomNotFound ? (
                  <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center">
                      <Icon.Search className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Obrolan tidak ditemukan</p>
                    <button
                      onClick={() => router.push("/chat")}
                      className="px-4 py-1.5 rounded-full bg-emerald-700 text-white text-xs font-bold shadow-xs active:translate-y-px transition-colors motion-reduce:transition-none"
                    >
                      Kembali
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Top Room Header */}
                    <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 p-3 sm:px-4 flex items-center justify-between shrink-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => router.push("/chat")}
                          aria-label="Kembali ke daftar obrolan"
                          className="inline-flex items-center gap-1 px-2 py-1.5 -ml-1 text-xs font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 rounded-full transition-colors"
                          title="Kembali"
                        >
                          <Icon.ChevronLeft className="w-5 h-5 md:w-4 md:h-4" />
                          <span className="hidden md:inline">Kembali</span>
                        </button>

                        <div className="relative shrink-0">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${roomType === "direct"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-[#f5f5f7] text-[#134e35] dark:bg-[#272729] dark:text-[#34d399]"
                              }`}
                          >
                            {roomType === "direct" ? <Icon.Users className="w-4 h-4" /> : <Icon.Package className="w-4 h-4" />}
                          </div>
                          {roomStatus === "active" && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-black" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {partnerInfo.alias}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-600 dark:text-slate-300 truncate">
                            {roomType === "direct" ? `Teman Kampus · ${partnerInfo.faculty}` : `Marketplace · ${partnerInfo.faculty}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {partnerInfo.wa && (
                          <a
                            href={`https://wa.me/${String(partnerInfo.wa).replace(/^0/, "62")}?text=${encodeURIComponent("Halo, saya dari obrolan Kampus Kita ")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-400 px-3 py-1.5 rounded-full text-xs font-bold transition-colors"
                          >
                            <Icon.Phone className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">WhatsApp</span>
                          </a>
                        )}
                        <button
                          onClick={handleLeaveChat}
                          title="Tutup Obrolan"
                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-rose-500 rounded-full"
                        >
                          <Icon.X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Messages Feed */}
                    <div className="flex-1 p-4 overflow-y-auto space-y-3">
                      {messages.map((m, idx) => {
                        const isMe = m.sender_id === myWa;
                        const parsed = parseMessageContent(m.message);

                        return (
                          <div key={m.id || idx} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                            <div
                              className={`max-w-[85%] text-xs leading-relaxed ${parsed.isImage
                                ? isMe
                                  ? "bg-emerald-700 text-white p-1 rounded-2xl rounded-br-sm shadow-xs"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white p-1 rounded-2xl rounded-bl-sm"
                                : isMe
                                  ? "bg-emerald-700 text-white px-3.5 py-2 rounded-2xl rounded-br-sm shadow-xs"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2 rounded-2xl rounded-bl-sm"
                                }`}
                            >
                              {parsed.isImage ? (
                                <div className="space-y-1">
                                  <img
                                    src={parsed.imgUrl}
                                    alt="Foto"
                                    onClick={() => setPreviewImage(parsed.imgUrl)}
                                    className="rounded-xl max-h-60 object-cover cursor-pointer hover:opacity-95"
                                  />
                                  {parsed.text && <p className="px-2 pt-1 text-xs">{parsed.text}</p>}
                                </div>
                              ) : (
                                parsed.text
                              )}
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Room Input Bar */}
                    {roomStatus === "active" && (
                      <div className="p-3.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleUploadPhoto}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingImg || sending}
                          title="Kirim Foto"
                          className="w-10 h-10 shrink-0 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center active:translate-y-px transition-colors motion-reduce:transition-none text-sm disabled:opacity-50"
                        >
                          {uploadingImg ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" /> : <Icon.Camera className="h-4 w-4" />}
                        </button>
                        <input
                          type="text"
                          value={inputMessage}
                          onChange={(e) => handleInputChange(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") handleSendMessage(); }}
                          placeholder="Ketik pesan..."
                          className="flex-1 min-w-0 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-full px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-600 dark:text-slate-300 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                        <button
                          onClick={() => handleSendMessage()}
                          disabled={!inputMessage.trim() || sending || uploadingImg}
                          className="w-10 h-10 shrink-0 rounded-full bg-emerald-700 disabled:opacity-40 text-white flex items-center justify-center active:translate-y-px transition-colors motion-reduce:transition-none shadow-xs"
                        >
                          <Icon.ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* ── SUB-VIEW D: KOTAK MASUK OBROLAN TRANSAKSI (Default saat buka /chat) ── */}
            {desktopMode === "chat" && !roomQuery && !anonView && !globalView && (
              <div className="flex-1 flex flex-col items-center justify-center h-full bg-slate-50/50 dark:bg-black/30 p-8 text-center select-none">
                <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800/60 flex items-center justify-center text-slate-300 dark:text-slate-600 mb-3">
                  <Icon.MessageCircle className="w-7 h-7" />
                </div>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Pilih percakapan
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 dark:text-slate-500 mt-1 max-w-xs leading-relaxed">
                  Pilih salah satu obrolan di bilah sisi kiri untuk mulai membaca dan membalas pesan.
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* MODAL CARI & CHAT SELURUH PENGGUNA */}
      {showUserDirectory && (
        <div
          onClick={() => setShowUserDirectory(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Mulai Obrolan Baru
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Cari nama, username, atau kampus pengguna Kampus Kita
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUserDirectory(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Tutup"
              >
                <Icon.X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800">
                <Icon.Search className="w-4 h-4 text-slate-500 shrink-0" />
                <input
                  type="text"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Ketik nama, slug, atau kampus..."
                  className="w-full bg-transparent text-xs text-slate-900 dark:text-white outline-none placeholder:text-slate-500"
                  autoFocus
                />
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {directoryLoading ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Memuat daftar pengguna...
                </div>
              ) : directoryUsers.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Tidak ada pengguna yang cocok.
                </div>
              ) : (
                directoryUsers.map((u) => (
                  <div
                    key={u.targetToken}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {u.avatar_url ? (
                        <img
                          src={u.avatar_url}
                          alt={u.name}
                          className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-emerald-700 text-white flex items-center justify-center text-xs font-bold shrink-0">
                          {(u.name?.[0] || "U").toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {u.name}
                          </span>
                          {(u.student_verified || u.trusted_seller) && (
                            <Icon.CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {u.campus || "Kampus Kita"}{u.slug ? ` • @${u.slug}` : ""}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={startingChatToken === u.targetToken}
                      onClick={() => handleStartDirectChat(u)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shrink-0 disabled:opacity-50"
                    >
                      {startingChatToken === u.targetToken ? "Membuka..." : "Chat"}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX PREVIEW FOTO */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div className="relative max-w-2xl w-full max-h-[90vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-10 right-0 p-1.5 text-white/80 hover:text-white rounded-full bg-white/10"
              title="Tutup"
            >
              <Icon.X className="w-5 h-5" />
            </button>
            <img
              src={previewImage}
              alt="Preview"
              className="max-h-[80vh] w-auto object-contain rounded-[18px] border border-white/10"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-600 dark:text-slate-300">Memuat Obrolan Kampus...</div>}>
      <ChatContent />
    </Suspense>
  );
}
