"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CalendarClock, Check, CirclePlus, Copy, ImagePlus, LoaderCircle, MapPin, Package, Pause, Play, RefreshCw, Share2, ShoppingBag, X } from "lucide-react";
import { rupiah } from "@/lib/fees";
import { compressImage, validateImageFile } from "@/lib/image";
import { uploadMedia } from "@/lib/upload";
import DownloadPosterButton from "@/components/DownloadPosterButton";

const CATEGORIES = ["Makanan", "Minuman", "Danus Kampus", "Merchandise", "Jastip", "Lainnya"];
const EMPTY_FORM = { name: "", title: "", description: "", category: "Makanan", unit: "pcs", campus: "", price: "", quota: "", closesAt: "", pickupPoint: "", pickupNote: "", imageUrl: "", shareContact: false };

function localDateTime(daysAhead = 1) {
  const date = new Date(Date.now() + daysAhead * 864e5);
  date.setHours(18, 0, 0, 0);
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function safeDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

function statusStyle(status) {
  if (status === "pending") return "bg-amber-100 text-amber-950 dark:bg-amber-950/60 dark:text-amber-200";
  if (status === "confirmed") return "bg-sky-100 text-sky-950 dark:bg-sky-950/60 dark:text-sky-200";
  if (status === "fulfilled") return "bg-emerald-100 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200";
  if (status === "open") return "bg-lime-100 text-emerald-950 dark:bg-lime-950/60 dark:text-lime-200";
  return "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200";
}

function statusLabel(status) {
  return {
    pending: "Menunggu konfirmasi",
    confirmed: "Diterima penjual",
    fulfilled: "Selesai",
    cancelled: "Dibatalkan",
    open: "Buka",
    closed: "Ditutup",
  }[status] || status;
}

function buildSellerWaMessage(order, batch, product, title) {
  const unit = product.unit || "pcs";
  const pickup = batch.pickup_point || "sesuai detail batch";
  const summary = `${order.quantity} ${unit}, total ${rupiah(order.total_idr)}`;
  if (order.status === "confirmed") {
    return `Halo ${order.buyer_name}, pesanan Open PO *${title}* (${summary}) sudah dikonfirmasi! Pengambilan di: ${pickup}.`;
  }
  if (order.status === "fulfilled") {
    return `Halo ${order.buyer_name}, terima kasih sudah mengambil pesanan Open PO *${title}* (${summary}).`;
  }
  if (order.status === "cancelled") {
    return `Halo ${order.buyer_name}, mohon maaf pesanan Open PO *${title}* (${summary}) tidak dapat diproses dan telah dibatalkan.`;
  }
  return `Halo ${order.buyer_name}, mengenai pesanan Open PO *${title}* (${summary}) dengan pengambilan di ${pickup}.`;
}

function buildBatchPromoText(batch, product) {
  const title = batch.title || product.name || "Open PO Kampus";
  const unit = product.unit || "unit";
  const pickup = batch.pickup_point || "sesuai detail batch";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const url = `${origin}/open-po?batch=${encodeURIComponent(batch.id)}`;
  return [
    `[Open PO] *${title}*`,
    `Harga: ${rupiah(batch.price_idr)}/${unit}`,
    `Titik pickup: ${pickup}`,
    `Tutup PO: ${safeDate(batch.closes_at)}`,
    `Pesan di sini: ${url}`,
  ].join("\n");
}

function OrderRow({ order, kind, onStatus, busy }) {
  const batch = order.batch || {};
  const product = batch.product || {};
  const isSeller = kind === "incoming";
  const contact = isSeller ? order.buyer_wa : order.seller_wa;
  const title = batch.title || product.name || "Open PO";
  const waHref = contact && isSeller
    ? `https://wa.me/${contact}?text=${encodeURIComponent(buildSellerWaMessage(order, batch, product, title))}`
    : contact
      ? `https://wa.me/${contact}`
      : "";
  const actionsClass =
    "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-bold transition-colors active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-emerald-950/10 bg-white p-4 dark:border-white/10 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="min-w-0 break-words text-sm font-extrabold text-slate-950 dark:text-white">
            {title}
          </h3>
          <span className={`rounded-md px-2 py-1 text-xs font-bold ${statusStyle(order.status)}`}>
            {statusLabel(order.status)}
          </span>
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-800 dark:text-slate-200">
          {isSeller ? `Pembeli: ${order.buyer_name}` : `Jumlah: ${order.quantity} ${product.unit || "unit"}`}
          {" · "}
          {order.quantity} × {rupiah(order.unit_price_idr)}
          {" · "}
          <strong>{rupiah(order.total_idr)}</strong>
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-700 dark:text-slate-300">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{batch.pickup_point || "Titik pengambilan mengikuti detail batch"}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={order.created_at}>{safeDate(order.created_at)}</time>
        </p>
        {contact ? (
          <a
            className="mt-2 inline-flex min-h-11 items-center font-bold text-emerald-900 underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:text-emerald-300"
            href={waHref}
            target="_blank"
            rel="noreferrer"
          >
            Hubungi {isSeller ? "pembeli" : "penjual"} di WhatsApp
          </a>
        ) : (
          <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            Nomor WhatsApp tidak dibagikan.
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {isSeller && order.status === "pending" ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => onStatus(order.id, "confirmed")}
              className={`${actionsClass} bg-[#134e35] text-white hover:bg-[#0a2e1f]`}
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Terima Pesanan
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onStatus(order.id, "cancelled")}
              className={`${actionsClass} border border-slate-400 text-slate-900 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800`}
            >
              Tolak
            </button>
          </>
        ) : null}
        {isSeller && order.status === "confirmed" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatus(order.id, "fulfilled")}
            className={`${actionsClass} bg-emerald-100 text-emerald-950 hover:bg-emerald-200 dark:bg-emerald-950 dark:text-emerald-100 dark:hover:bg-emerald-900`}
          >
            Tandai Selesai
          </button>
        ) : null}
        {!isSeller && ["pending", "confirmed"].includes(order.status) ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatus(order.id, "cancelled")}
            className={`${actionsClass} border border-slate-400 text-slate-900 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800`}
          >
            Batalkan
          </button>
        ) : null}
      </div>
    </article>
  );
}

export default function UserOpenPoWorkspace({ embedded = false }) {
  const [activeTab, setActiveTab] = useState("batches");
  const [profile, setProfile] = useState(null);
  const [batches, setBatches] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [form, setForm] = useState({ ...EMPTY_FORM, closesAt: localDateTime() });
  const [showCreate, setShowCreate] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [stepError, setStepError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sessionBlocked, setSessionBlocked] = useState(false);
  const [sessionStatus, setSessionStatus] = useState(0);
  const [linkPhone, setLinkPhone] = useState("");
  const [linkOtp, setLinkOtp] = useState("");
  const [linkOtpSent, setLinkOtpSent] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkMsg, setLinkMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [copiedRecap, setCopiedRecap] = useState(false);
  const [justPublished, setJustPublished] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), []);

  async function copyBatchLink(batch) {
    if (typeof window === "undefined" || !batch?.id) return;
    const url = `${window.location.origin}/open-po?batch=${encodeURIComponent(batch.id)}`;
    try {
      await navigator.clipboard?.writeText(url);
      setCopiedId(batch.id);
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(""), 2000);
    } catch {
      setError("Gagal menyalin link Open PO.");
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("create") === "1") {
      setShowCreate(true);
      setActiveTab("batches");
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [mineResponse, campusResponse] = await Promise.all([
        fetch("/api/open-po/mine", { cache: "no-store" }),
        fetch("/api/kampus", { cache: "no-store" }),
      ]);
      const mine = await mineResponse.json().catch(() => ({}));
      const campusData = await campusResponse.json().catch(() => ({}));
      if (!mineResponse.ok) {
        setSessionBlocked(mineResponse.status === 401 || mineResponse.status === 403);
        setSessionStatus(mineResponse.status);
        setShowCreate(false);
        throw new Error(mine.error || "Data PO gagal dimuat.");
      }
      setSessionBlocked(false);
      setSessionStatus(0);
      setProfile(mine.profile);
      setBatches(mine.batches || []);
      setIncoming(mine.incoming || []);
      setOutgoing(mine.outgoing || []);
      const options = Array.isArray(campusData.campuses) ? campusData.campuses : [];
      setCampuses(options);
      setForm((current) => ({ ...current, campus: current.campus || mine.profile?.campus || options[0]?.shortName || "" }));
    } catch (cause) { setError(cause.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openBatches = useMemo(() => batches.filter((batch) => batch.status === "open"), [batches]);

  async function requestInlineWaOtp() {
    if (!linkPhone.trim()) return;
    setLinkBusy(true);
    setLinkMsg("");
    try {
      const response = await fetch("/api/auth/phone-link/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: linkPhone }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Kode verifikasi belum dapat dikirim.");
      setLinkOtpSent(true);
      setLinkMsg("Kode OTP dikirim ke WhatsApp Anda.");
    } catch (cause) {
      setLinkMsg(cause.message || "Gagal mengirim kode OTP.");
    } finally {
      setLinkBusy(false);
    }
  }

  async function verifyInlineWaOtp(event) {
    event.preventDefault();
    if (!linkPhone.trim() || linkOtp.length !== 6) return;
    setLinkBusy(true);
    setLinkMsg("");
    try {
      const response = await fetch("/api/auth/phone-link/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: linkPhone, otp: linkOtp }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "WhatsApp belum dapat ditautkan.");
      setLinkPhone("");
      setLinkOtp("");
      setLinkOtpSent(false);
      setNotice("WhatsApp berhasil dihubungkan! Sekarang Anda bisa mengelola Open PO.");
      await load();
    } catch (cause) {
      setLinkMsg(cause.message || "Gagal memverifikasi OTP.");
    } finally {
      setLinkBusy(false);
    }
  }

  async function handleImageUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImageError("");
    const err = validateImageFile(file);
    if (err) {
      setImageError(err);
      return;
    }
    setUploadingImage(true);
    try {
      const webpFile = await compressImage(file);
      const [url] = await uploadMedia([{ file: webpFile }]);
      if (!url) throw new Error("Upload foto gagal.");
      setForm((current) => ({ ...current, imageUrl: url }));
    } catch (cause) {
      setImageError(cause.message || "Gagal mengunggah foto.");
    } finally {
      setUploadingImage(false);
    }
  }

  function applyQuickTemplate(tpl) {
    setForm((current) => ({
      ...current,
      category: tpl.category,
      unit: tpl.unit,
      description: current.description.trim() ? current.description : tpl.description,
      pickupPoint: current.pickupPoint.trim() ? current.pickupPoint : tpl.pickupPoint,
    }));
  }

  async function copyIncomingRecap() {
    if (!incoming.length || typeof navigator === "undefined") return;
    const activeOrders = incoming.filter((o) => o.status !== "cancelled");
    const totalQty = activeOrders.reduce((s, o) => s + Number(o.quantity || 0), 0);
    const totalIdr = activeOrders.reduce((s, o) => s + Number(o.total_idr || 0), 0);
    const lines = [
      `📋 *REKAP PESANAN OPEN PO*`,
      `Total aktif: ${activeOrders.length} pesanan · ${totalQty} item · ${rupiah(totalIdr)}`,
      ``,
      ...incoming.map((o, idx) => {
        const pName = o.batch?.product?.name || o.batch?.title || "Open PO";
        const unit = o.batch?.product?.unit || "pcs";
        const code = String(o.id || "").split("-")[0] || "-";
        return `${idx + 1}. ${o.buyer_name || "Pembeli"} — ${pName} (${o.quantity} ${unit}, ${rupiah(o.total_idr)}) [${statusLabel(o.status)}] #${code}`;
      }),
    ];
    try {
      await navigator.clipboard?.writeText(lines.join("\n"));
      setCopiedRecap(true);
      window.setTimeout(() => setCopiedRecap(false), 2200);
    } catch {
      setError("Gagal menyalin rekap pesanan.");
    }
  }

  function downloadIncomingCsv() {
    if (!incoming.length || typeof window === "undefined") return;
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["No", "Kode", "Pembeli", "WA Pembeli", "Produk", "Jumlah", "Total (Rp)", "Status", "Waktu Pesan"];
    const rows = incoming.map((o, idx) => [
      idx + 1,
      String(o.id || "").split("-")[0] || "",
      o.buyer_name || "",
      o.buyer_wa || "",
      o.batch?.product?.name || o.batch?.title || "Open PO",
      o.quantity || 0,
      o.total_idr || 0,
      statusLabel(o.status),
      safeDate(o.created_at),
    ]);
    const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-open-po-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function openNewWizard() {
    setWizardStep(1);
    setStepError("");
    setShowCreate(true);
    setActiveTab("batches");
  }

  function duplicateBatch(batch) {
    const product = batch.product || {};
    setForm({
      name: product.name || batch.title || "",
      title: batch.title || product.name || "",
      description: product.description || "",
      category: product.category || "Makanan",
      unit: product.unit || "pcs",
      campus: product.campus || profile?.campus || campuses[0]?.shortName || "",
      price: String(batch.price_idr ?? ""),
      quota: String(batch.quota ?? ""),
      closesAt: localDateTime(1),
      pickupPoint: batch.pickup_point || "",
      pickupNote: batch.pickup_note || "",
      imageUrl: product.image_url || "",
      shareContact: true,
    });
    setWizardStep(1);
    setStepError("");
    setShowCreate(true);
    setActiveTab("batches");
    setNotice("Data PO sebelumnya disalin ke formulir. Periksa batas pemesanan lalu terbitkan.");
  }

  function validateStep(step) {
    if (step === 1) {
      if (form.name.trim().length < 2) return "Nama produk wajib diisi minimal 2 karakter.";
      const priceNum = Number(form.price);
      if (form.price === "" || !Number.isFinite(priceNum) || priceNum < 0) return "Masukkan harga produk dalam angka Rupiah yang valid.";
      if (!form.unit.trim()) return "Satuan produk wajib diisi (contoh: pcs, cup, box).";
      return "";
    }
    if (step === 2) {
      if (!form.campus) return "Pilih kampus tempat pengambilan Open PO.";
      const quotaNum = Number(form.quota);
      if (!Number.isInteger(quotaNum) || quotaNum < 1) return "Kuota pemesanan minimal 1.";
      const closeDate = new Date(form.closesAt);
      if (Number.isNaN(closeDate.getTime()) || closeDate <= new Date()) return "Batas pemesanan harus lebih dari waktu sekarang.";
      if (form.pickupPoint.trim().length < 2) return "Lokasi & jadwal pengambilan wajib diisi.";
      return "";
    }
    return "";
  }

  function goNextStep() {
    const err = validateStep(wizardStep);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError("");
    setWizardStep((s) => Math.min(3, s + 1));
  }

  async function createBatch(event) {
    event.preventDefault();
    if (wizardStep < 3) {
      goNextStep();
      return;
    }
    const err1 = validateStep(1);
    const err2 = validateStep(2);
    if (err1 || err2) {
      setStepError(err1 || err2);
      setWizardStep(err1 ? 1 : 2);
      return;
    }
    setSaving(true);
    setError("");
    setStepError("");
    setNotice("");
    try {
      const resolvedTitle = form.title.trim() || form.name.trim();
      const response = await fetch("/api/open-po", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          title: resolvedTitle,
          closesAt: new Date(form.closesAt).toISOString(),
          price: Number(form.price),
          quota: Number(form.quota),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Open PO gagal diterbitkan.");
      const createdBatch = result.batch || {
        id: result.batchId || result.id || "",
        title: resolvedTitle,
        price_idr: Number(form.price),
        quota: Number(form.quota),
        closes_at: new Date(form.closesAt).toISOString(),
        pickup_point: form.pickupPoint,
        product: {
          name: form.name.trim(),
          unit: form.unit.trim() || "pcs",
          campus: form.campus,
          category: form.category,
        },
      };
      setJustPublished(createdBatch);
      setForm({ ...EMPTY_FORM, campus: form.campus, closesAt: localDateTime() });
      setWizardStep(1);
      setShowCreate(false);
      setNotice("Open PO berhasil diterbitkan dan sudah tampil di katalog!");
      await load();
    } catch (cause) { setError(cause.message); }
    finally { setSaving(false); }
  }

  async function setBatchStatus(batch, status) {
    setBusyId(batch.id);
    setError("");
    try {
      const response = await fetch("/api/open-po/mine", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: batch.id, status }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Status Open PO gagal diperbarui.");
      setNotice(status === "closed" ? "Open PO berhasil ditutup." : "Open PO dibuka kembali.");
      await load();
    } catch (cause) { setError(cause.message); }
    finally { setBusyId(""); }
  }

  async function changeOrderStatus(orderId, status) {
    setBusyId(orderId);
    setError("");
    try {
      const response = await fetch("/api/open-po/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, status }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Status pesanan gagal diperbarui.");
      const label = statusLabel(status);
      setNotice(`Status pesanan diperbarui menjadi "${label}".`);
      await load();
    } catch (cause) { setError(cause.message); }
    finally { setBusyId(""); }
  }

  const tabs = [
    ["batches", `PO Saya (${batches.length})`],
    ["incoming", `Pesanan Masuk (${incoming.length})`],
    ["outgoing", `Saya Memesan (${outgoing.length})`],
  ];
  const fieldClass =
    "mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:border-slate-600 dark:bg-slate-800 dark:text-white";
  const labelClass = "block text-sm font-bold text-slate-900 dark:text-slate-100";

  return (
    <section className={embedded ? "space-y-5 py-2 text-slate-950 dark:text-slate-100" : "min-h-screen space-y-5 bg-[var(--bg-canvas)] px-4 py-5 pb-24 text-slate-950 dark:bg-slate-950 dark:text-slate-100 sm:px-7 sm:py-8"}>
      {!embedded ? (
        <Link
          href="/open-po"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold text-emerald-950 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:text-emerald-300"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke etalase PO
        </Link>
      ) : null}
      <div className="mx-auto max-w-6xl space-y-5">
        <header className="flex flex-col gap-5 rounded-2xl border border-emerald-950/10 bg-[#0a2e1f] p-5 text-white sm:flex-row sm:items-end sm:justify-between sm:p-7">
          <div className="min-w-0">
            <p className="text-xs font-bold text-lime-200">Dashboard Open PO</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Kelola PO &amp; Pesanan
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50">
              {profile?.name || "Akun Kampus Kita"}
              {profile?.campus ? ` · ${profile.campus}` : ""}. Buka pre-order baru dan proses pesanan masuk dari satu tempat.
            </p>
            <Link
              href="/keranjang?tab=po"
              className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-white underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Lihat Pesanan Saya
            </Link>
          </div>
          {!sessionBlocked ? (
            <button
              type="button"
              onClick={() => {
                if (showCreate) setShowCreate(false);
                else openNewWizard();
              }}
              aria-expanded={showCreate}
              aria-controls={showCreate ? "open-po-create-form" : undefined}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 self-start rounded-full bg-white px-5 text-sm font-extrabold text-[#0a2e1f] transition-colors hover:bg-lime-200 active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 sm:self-auto"
            >
              <CirclePlus className="h-4 w-4" aria-hidden="true" />
              {showCreate ? "Tutup Formulir" : "Buat Open PO"}
            </button>
          ) : null}
        </header>

        {!loading && !sessionBlocked ? (
          <section aria-label="Ringkasan Open PO" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "PO Aktif", value: openBatches.length, Icon: Play },
              { label: "Total Pesanan", value: incoming.length, Icon: Package },
              {
                label: "Perlu Diproses",
                value: incoming.filter((order) => order.status === "pending" || order.status === "confirmed").length,
                Icon: CalendarClock,
              },
              {
                label: "Pesanan Selesai",
                value: incoming.filter((order) => order.status === "fulfilled").length,
                Icon: Check,
              },
            ].map(({ label, value, Icon }) => (
              <div
                key={label}
                className="flex min-h-20 items-center gap-3 rounded-2xl border border-emerald-950/10 bg-white p-3.5 sm:p-4 dark:border-white/10 dark:bg-slate-900"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xl sm:text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                    {value}
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">{label}</p>
                </div>
              </div>
            ))}
          </section>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="space-y-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-950 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span>{error}</span>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {sessionStatus === 403 ? (
                  <Link
                    href="/dashboard?tab=profil#tautkan-wa"
                    className="inline-flex min-h-10 items-center justify-center rounded-lg border border-emerald-700/30 bg-white px-3 text-xs font-bold text-emerald-900 hover:bg-emerald-50 dark:bg-slate-900 dark:text-emerald-300"
                  >
                    Buka Profil
                  </Link>
                ) : sessionStatus === 401 ? (
                  <Link
                    href="/dashboard/login?next=%2Fdashboard%3Ftab%3Dopen-po"
                    className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#134e35] px-4 text-xs font-extrabold text-white hover:bg-[#0a2e1f] transition-colors"
                  >
                    Masuk kembali
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={load}
                  className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 font-bold underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Coba lagi
                </button>
              </div>
            </div>

            {sessionStatus === 403 ? (
              <form
                onSubmit={verifyInlineWaOtp}
                className="flex flex-col gap-2 border-t border-rose-200 pt-3 dark:border-rose-800/60 sm:flex-row sm:items-center"
              >
                <input
                  type="tel"
                  inputMode="tel"
                  value={linkPhone}
                  onChange={(e) => {
                    setLinkPhone(e.target.value);
                    setLinkOtpSent(false);
                    setLinkOtp("");
                  }}
                  placeholder="Nomor WhatsApp (08...)"
                  aria-label="Nomor WhatsApp"
                  disabled={linkBusy}
                  className="min-h-10 flex-1 rounded-lg border border-rose-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                {!linkOtpSent ? (
                  <button
                    type="button"
                    onClick={requestInlineWaOtp}
                    disabled={linkBusy || !linkPhone.trim()}
                    className="min-h-10 shrink-0 rounded-lg bg-[#134e35] px-4 text-xs font-extrabold text-white hover:bg-[#0a2e1f] disabled:opacity-50"
                  >
                    {linkBusy ? "Mengirim…" : "Kirim OTP WA"}
                  </button>
                ) : (
                  <>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={linkOtp}
                      onChange={(e) => setLinkOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="Kode 6 digit"
                      aria-label="Kode OTP WhatsApp"
                      disabled={linkBusy}
                      className="min-h-10 w-full rounded-lg border border-rose-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:w-32"
                    />
                    <button
                      type="submit"
                      disabled={linkBusy || linkOtp.length !== 6}
                      className="min-h-10 shrink-0 rounded-lg bg-[#134e35] px-4 text-xs font-extrabold text-white hover:bg-[#0a2e1f] disabled:opacity-50"
                    >
                      {linkBusy ? "Memverifikasi…" : "Hubungkan WhatsApp"}
                    </button>
                  </>
                )}
                {linkMsg ? (
                  <p className="text-xs font-semibold text-rose-800 dark:text-rose-200 sm:ml-2">{linkMsg}</p>
                ) : null}
              </form>
            ) : null}
          </div>
        ) : null}
        {justPublished ? (
          <div
            role="status"
            className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 sm:p-5 dark:border-emerald-800 dark:bg-emerald-950/50"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#134e35] dark:text-emerald-300">
                  Open PO Siap Disebar!
                </p>
                <h3 className="mt-0.5 text-base font-extrabold text-slate-950 dark:text-white">
                  {justPublished.product?.name || justPublished.title} sudah tayang di katalog
                </h3>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                  Bagikan langsung ke grup WA angkatan / HMJ agar teman kampus bisa langsung pesan lewat link.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJustPublished(null)}
                className="text-xs font-bold text-slate-600 hover:text-slate-900 dark:text-slate-300"
              >
                Tutup
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(buildBatchPromoText(justPublished, justPublished.product || {}))}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[#134e35] px-4 text-xs font-extrabold text-white hover:bg-[#0a2e1f]"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                Bagikan Promo ke Grup WA
              </a>
              {justPublished.id ? (
                <button
                  type="button"
                  onClick={() => copyBatchLink(justPublished)}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-emerald-700/30 bg-white px-4 text-xs font-bold text-[#134e35] hover:bg-emerald-50 dark:bg-slate-900 dark:text-emerald-300"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {copiedId === justPublished.id ? "Tautan Tersalin!" : "Salin Tautan PO"}
                </button>
              ) : null}
            </div>
          </div>
        ) : notice ? (
          <div
            role="status"
            className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100"
          >
            {notice}
          </div>
        ) : null}

        {showCreate ? (
          <form
            id="open-po-create-form"
            onSubmit={createBatch}
            className="space-y-5 rounded-2xl border border-emerald-950/10 bg-white p-4 dark:border-white/10 dark:bg-slate-900 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                  Langkah {wizardStep} dari 3
                </p>
                <h3 className="mt-1 text-xl font-extrabold text-slate-950 dark:text-white">
                  {wizardStep === 1
                    ? "Informasi Produk"
                    : wizardStep === 2
                      ? "Pengaturan Pemesanan"
                      : "Preview & Terbitkan Open PO"}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {wizardStep === 1
                    ? "Lengkapi detail produk dan foto agar pembeli langsung paham."
                    : wizardStep === 2
                      ? "Atur kampus, kuota, batas waktu, serta lokasi pengambilan."
                      : "Periksa tampilan produk sebelum diterbitkan ke katalog Open PO."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-slate-300 px-4 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>

            {/* Progress Indicator 3 Langkah */}
            <ol aria-label="Tahapan pembuatan Open PO" className="grid grid-cols-3 gap-2">
              {[
                { num: 1, label: "Info Produk" },
                { num: 2, label: "Pemesanan" },
                { num: 3, label: "Preview" },
              ].map((step) => {
                const active = wizardStep === step.num;
                const done = wizardStep > step.num;
                return (
                  <li key={step.num}>
                    <button
                      type="button"
                      onClick={() => {
                        if (step.num < wizardStep) {
                          setStepError("");
                          setWizardStep(step.num);
                        }
                      }}
                      className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${
                        active
                          ? "border-[#134e35] bg-emerald-50 text-[#134e35] dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200"
                          : done
                            ? "border-emerald-200 bg-white text-emerald-800 dark:border-emerald-900 dark:bg-slate-900 dark:text-emerald-300"
                            : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                          active || done
                            ? "bg-[#134e35] text-white"
                            : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {done ? "✓" : step.num}
                      </span>
                      <span className="truncate">{step.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>

            {stepError ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200"
              >
                {stepError}
              </div>
            ) : null}

            {/* LANGKAH 1: INFORMASI PRODUK */}
            {wizardStep === 1 && (
              <fieldset className="space-y-3">
                {/* Template Cepat 1-Klik */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mr-1">
                    Isi cepat:
                  </span>
                  {[
                    {
                      label: "Makanan / Minuman",
                      category: "Makanan",
                      unit: "porsi",
                      description: "Fresh dibuat pagi hari, cocok buat sarapan/ngemil di kampus.",
                      pickupPoint: "Pintu 1 USU / depan fakultas",
                    },
                    {
                      label: "Merch / Baju",
                      category: "Danus Kampus",
                      unit: "pcs",
                      description: "Bahan nyaman dipakai harian. Tulis ukuran (M/L/XL) saat konfirmasi WA.",
                      pickupPoint: "Sekretariat / area kampus",
                    },
                    {
                      label: "Buku / Modul",
                      category: "Buku",
                      unit: "eks",
                      description: "Cetak rapi & jelas, cocok untuk kebutuhan kuliah semester ini.",
                      pickupPoint: "Perpustakaan / area fakultas",
                    },
                  ].map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => applyQuickTemplate(tpl)}
                      className="rounded-full border border-emerald-700/25 bg-emerald-50/70 px-3 py-1 text-[11px] font-bold text-[#134e35] hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300"
                    >
                      + {tpl.label}
                    </button>
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={`${labelClass} sm:col-span-2`}>
                    Nama produk
                    <input
                      required
                      maxLength={100}
                      value={form.name}
                      onChange={(event) => setForm({ ...form, name: event.target.value })}
                      placeholder="Contoh: Roti Bakar Cokelat Lumer"
                      className={fieldClass}
                    />
                  </label>
                  <label className={labelClass}>
                    Kategori
                    <select
                      value={form.category}
                      onChange={(event) => setForm({ ...form, category: event.target.value })}
                      className={`${fieldClass} cursor-pointer`}
                    >
                      {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                  <label className={labelClass}>
                    Satuan
                    <input
                      required
                      maxLength={30}
                      value={form.unit}
                      onChange={(event) => setForm({ ...form, unit: event.target.value })}
                      placeholder="pcs, cup, box, porsi"
                      className={fieldClass}
                    />
                  </label>
                  <label className={`${labelClass} sm:col-span-2`}>
                    Harga per satuan (Rp)
                    <input
                      required
                      type="number"
                      min="0"
                      max="100000000"
                      step="1"
                      value={form.price}
                      onChange={(event) => setForm({ ...form, price: event.target.value })}
                      placeholder="15000"
                      className={fieldClass}
                    />
                  </label>
                  <label className={`${labelClass} sm:col-span-2`}>
                    Deskripsi produk
                    <textarea
                      maxLength={2000}
                      rows={3}
                      value={form.description}
                      onChange={(event) => setForm({ ...form, description: event.target.value })}
                      placeholder="Jelaskan rasa, varian, ukuran, atau isi paket agar pembeli tidak perlu bertanya lagi"
                      className={`${fieldClass} py-2.5`}
                    />
                  </label>
                  <div className={`${labelClass} sm:col-span-2`}>
                    <span>Foto produk (otomatis dikonversi ke WebP)</span>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      {form.imageUrl ? (
                        <div className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
                          <img src={form.imageUrl} alt="Preview produk Open PO" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, imageUrl: "" })}
                            aria-label="Hapus foto produk"
                            className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : null}
                      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-emerald-700/40 bg-emerald-50/50 px-4 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200">
                        {uploadingImage ? (
                          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <ImagePlus className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>{uploadingImage ? "Mengunggah…" : form.imageUrl ? "Ganti foto" : "Pilih foto dari perangkat"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingImage || saving}
                          onChange={handleImageUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                    {imageError ? (
                      <p className="mt-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">{imageError}</p>
                    ) : null}
                  </div>
                </div>
              </fieldset>
            )}

            {/* LANGKAH 2: PENGATURAN PEMESANAN */}
            {wizardStep === 2 && (
              <fieldset className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={labelClass}>
                    Kampus
                    <select
                      required
                      value={form.campus}
                      onChange={(event) => setForm({ ...form, campus: event.target.value })}
                      className={`${fieldClass} cursor-pointer`}
                    >
                      <option value="">Pilih kampus</option>
                      {campuses.map((campus) => (
                        <option key={campus.id || campus.shortName} value={campus.shortName}>
                          {campus.shortName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={labelClass}>
                    Kuota tersedia
                    <input
                      required
                      type="number"
                      min="1"
                      max="100000"
                      step="1"
                      value={form.quota}
                      onChange={(event) => setForm({ ...form, quota: event.target.value })}
                      placeholder="30"
                      className={fieldClass}
                    />
                  </label>
                  <label className={`${labelClass} sm:col-span-2`}>
                    Batas pemesanan (tutup pada)
                    <input
                      required
                      type="datetime-local"
                      min={localDateTime(0)}
                      value={form.closesAt}
                      onChange={(event) => setForm({ ...form, closesAt: event.target.value })}
                      className={fieldClass}
                    />
                  </label>
                  <label className={`${labelClass} sm:col-span-2`}>
                    Lokasi &amp; jadwal pengambilan
                    <input
                      required
                      maxLength={180}
                      value={form.pickupPoint}
                      onChange={(event) => setForm({ ...form, pickupPoint: event.target.value })}
                      placeholder="Contoh: Depan Perpustakaan USU, Jumat 12.00–14.00 WIB"
                      className={fieldClass}
                    />
                  </label>
                  <label className={`${labelClass} sm:col-span-2`}>
                    Catatan tambahan (opsional)
                    <input
                      maxLength={500}
                      value={form.pickupNote}
                      onChange={(event) => setForm({ ...form, pickupNote: event.target.value })}
                      placeholder="Contoh: Bayar tunai/QRIS saat pengambilan"
                      className={fieldClass}
                    />
                  </label>
                </div>

                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs sm:text-sm leading-relaxed text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
                  <input
                    type="checkbox"
                    checked={form.shareContact}
                    onChange={(event) => setForm({ ...form, shareContact: event.target.checked })}
                    className="mt-1 h-4 w-4 shrink-0 accent-emerald-700"
                  />
                  <span>
                    Bagikan nomor WhatsApp saya ke pembeli setelah mereka membuat pesanan agar mudah koordinasi pengambilan.
                  </span>
                </label>
              </fieldset>
            )}

            {/* LANGKAH 3: PREVIEW & TERBITKAN */}
            {wizardStep === 3 && (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60">
                  {form.imageUrl ? (
                    <div className="aspect-[16/9] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                      <img src={form.imageUrl} alt={form.name || "Preview produk"} className="h-full w-full object-cover" />
                    </div>
                  ) : null}
                  <div className="p-4 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#134e35] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {form.category}
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                        {form.campus}
                      </span>
                    </div>
                    <h4 className="text-lg font-extrabold text-slate-950 dark:text-white">
                      {form.name}
                    </h4>
                    <p className="text-xl font-extrabold text-[#134e35] dark:text-emerald-300">
                      {rupiah(Number(form.price || 0))}{" "}
                      <span className="text-xs font-medium text-slate-500">/ {form.unit || "pcs"}</span>
                    </p>
                    {form.description ? (
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                        {form.description}
                      </p>
                    ) : null}
                    <div className="grid gap-2 border-t border-slate-200 pt-3 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300 sm:grid-cols-2">
                      <p><strong>Kuota:</strong> {form.quota} {form.unit || "pcs"}</p>
                      <p><strong>Tutup:</strong> {safeDate(form.closesAt)}</p>
                      <p className="sm:col-span-2"><strong>Pengambilan:</strong> {form.pickupPoint}</p>
                      {form.pickupNote ? (
                        <p className="sm:col-span-2"><strong>Catatan:</strong> {form.pickupNote}</p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Navigasi Bawah Wizard */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
              {wizardStep > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setStepError("");
                    setWizardStep((s) => Math.max(1, s - 1));
                  }}
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-300 px-5 text-sm font-bold text-slate-900 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  Kembali
                </button>
              ) : (
                <span />
              )}

              {wizardStep < 3 ? (
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={goNextStep}
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#134e35] px-6 text-sm font-extrabold text-white hover:bg-[#0a2e1f] disabled:opacity-50"
                >
                  Lanjutkan
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#134e35] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#0a2e1f] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
                  ) : (
                    <CirclePlus className="h-4 w-4" aria-hidden="true" />
                  )}
                  {saving ? "Menerbitkan…" : "Terbitkan Open PO"}
                </button>
              )}
            </div>
          </form>
        ) : null}

        <section
          aria-label="Data pengelolaan Open PO"
          className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white dark:border-white/10 dark:bg-slate-900"
        >
          <div className="flex flex-col gap-3 border-b border-slate-200 p-3 dark:border-slate-700 sm:flex-row sm:items-center sm:p-4">
            <div
              role="group"
              aria-label="Tampilkan data Open PO"
              className="flex min-w-0 gap-2 overflow-x-auto"
            >
              {tabs.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={activeTab === key}
                  onClick={() => setActiveTab(key)}
                  className={`min-h-11 shrink-0 cursor-pointer rounded-lg px-3 text-sm font-bold transition-colors active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                    activeTab === key
                      ? "bg-[#134e35] text-white"
                      : "bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={load}
              disabled={loading}
              aria-label="Segarkan data Open PO"
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-lg border border-slate-400 px-3 text-sm font-bold text-slate-900 transition-colors hover:bg-slate-100 active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800 sm:ml-auto sm:self-auto"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Segarkan
            </button>
          </div>

          {loading ? (
            <div
              role="status"
              aria-live="polite"
              className="grid min-h-52 place-items-center gap-2 p-6 text-center text-sm text-slate-700 dark:text-slate-300"
            >
              <LoaderCircle className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
              Memuat Open PO dan pesanan…
            </div>
          ) : activeTab === "batches" ? (
            batches.length ? (
              <div className="divide-y divide-slate-200 dark:divide-slate-700">
                {batches.map((batch) => {
                  const product = batch.product || {};
                  const busy = busyId === batch.id;
                  const quota = Math.max(0, Number(batch.quota) || 0);
                  const reserved = Math.max(0, Number(batch.reserved_count) || 0);
                  const remaining = Math.max(0, quota - reserved);
                  const progress = quota ? Math.min(100, Math.round((reserved / quota) * 100)) : 0;
                  return (
                    <article
                      key={batch.id}
                      className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-words text-base font-extrabold text-slate-950 dark:text-white">
                            {product.name || batch.title}
                          </h3>
                          <span className={`rounded-md px-2 py-1 text-xs font-bold ${statusStyle(batch.status)}`}>
                            {statusLabel(batch.status)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-950 dark:bg-emerald-950 dark:text-emerald-200">
                            <MapPin className="h-4 w-4" aria-hidden="true" />
                            {product.campus || "Kampus"}
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                          {rupiah(batch.price_idr)} per {product.unit || "pcs"}
                        </p>
                        <div className="mt-3 max-w-xl">
                          <div
                            role="progressbar"
                            aria-label={`${reserved} dari ${quota} kuota sudah dipesan`}
                            aria-valuemin={0}
                            aria-valuemax={Math.max(quota, 1)}
                            aria-valuenow={Math.min(reserved, quota)}
                            className="h-2 overflow-hidden rounded-full bg-emerald-100 dark:bg-emerald-950"
                          >
                            <span
                              className="block h-full rounded-full bg-[#134e35]"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {reserved} dari {quota} kuota terpesan, {remaining} tersisa
                          </p>
                        </div>
                        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-700 dark:text-slate-300">
                          <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                          Tutup {safeDate(batch.closes_at)}
                          <span aria-hidden="true">·</span>
                          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {batch.pickup_point}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                        <Link
                          href={`/open-po?batch=${encodeURIComponent(batch.id)}`}
                          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-900 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                          Lihat
                        </Link>
                        <button
                          type="button"
                          onClick={() => duplicateBatch(batch)}
                          className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-emerald-700/30 bg-emerald-50/70 px-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200"
                        >
                          <CirclePlus className="h-3.5 w-3.5" aria-hidden="true" />
                          Duplikasi PO
                        </button>
                        <button
                          type="button"
                          onClick={() => copyBatchLink(batch)}
                          aria-label={copiedId === batch.id ? `Tautan ${product.name || batch.title} tersalin` : `Salin tautan ${product.name || batch.title}`}
                          className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                          {copiedId === batch.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                              Tersalin!
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              Salin Tautan
                            </>
                          )}
                        </button>
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(buildBatchPromoText(batch, product))}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Bagikan ${product.name || batch.title} ke WhatsApp`}
                          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#134e35] px-3 text-xs font-bold text-white transition-colors hover:bg-[#0a2e1f]"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Bagikan WA
                        </a>
                        <DownloadPosterButton
                          badge={product.category === "Danus Kampus" ? "DANUS KAMPUS" : "OPEN PO"}
                          title={product.name || batch.title || "Open PO"}
                          priceText={rupiah(batch.price_idr)}
                          metaLine={`Pengambilan: ${batch.pickup_point || "Kampus"} · ${product.campus || "Kampus Kita"}`}
                          sellerName={profile?.name || ""}
                          imageUrl={product.image_url || ""}
                          linkPath={`/open-po?batch=${batch.id}`}
                          filename={`poster-po-${batch.id}.png`}
                          label="Poster"
                          className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
                        />
                        {batch.status === "open" || batch.status === "closed" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setBatchStatus(batch, batch.status === "open" ? "closed" : "open")}
                            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
                          >
                            {batch.status === "open" ? (
                              <>
                                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                                Tutup PO
                              </>
                            ) : (
                              <>
                                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                Buka Lagi
                              </>
                            )}
                          </button>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <Empty
                title="Belum ada Open PO"
                detail={sessionBlocked ? "Open PO memerlukan nomor WhatsApp pada akun." : "Buat Open PO pertamamu dalam 3 langkah singkat agar teman kampus bisa memesan."}
                action={sessionBlocked ? null : openNewWizard}
                actionHref={sessionStatus === 403 ? "/dashboard?tab=profil#tautkan-wa" : sessionStatus === 401 ? "/dashboard/login?next=%2Fdashboard%3Ftab%3Dopen-po" : ""}
                actionLabel={sessionStatus === 403 ? "Hubungkan WhatsApp" : sessionStatus === 401 ? "Masuk kembali" : ""}
              />
            )
          ) : activeTab === "incoming" ? (
            incoming.length ? (
              <div className="space-y-3 p-3 sm:p-4">
                {(() => {
                  const activeIncoming = incoming.filter((o) => o.status !== "cancelled");
                  const totalQty = activeIncoming.reduce((s, o) => s + Number(o.quantity || 0), 0);
                  const totalIdr = activeIncoming.reduce((s, o) => s + Number(o.total_idr || 0), 0);
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Rekap Aktif:{" "}
                        <span className="text-[#134e35] dark:text-emerald-300">
                          {activeIncoming.length} pesanan · {totalQty} item · {rupiah(totalIdr)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={copyIncomingRecap}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#134e35] px-3.5 text-[11px] font-extrabold text-white hover:bg-[#0a2e1f]"
                        >
                          {copiedRecap ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Rekap Tersalin!
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              Salin Rekap WA
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={downloadIncomingCsv}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 text-[11px] font-bold text-slate-900 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                        >
                          Unduh CSV
                        </button>
                      </div>
                    </div>
                  );
                })()}
                {incoming.map((order) => (
                  <OrderRow
                    key={order.id}
                    kind="incoming"
                    order={order}
                    onStatus={changeOrderStatus}
                    busy={busyId === order.id}
                  />
                ))}
              </div>
            ) : (
              <Empty title="Belum ada pesanan masuk" detail="Reservasi pembeli akan muncul di sini." />
            )
          ) : outgoing.length ? (
            <div className="space-y-3 p-3 sm:p-4">
              {outgoing.map((order) => (
                <OrderRow
                  key={order.id}
                  kind="outgoing"
                  order={order}
                  onStatus={changeOrderStatus}
                  busy={busyId === order.id}
                />
              ))}
            </div>
          ) : (
            <Empty title="Belum ada pesanan" detail="Pesanan PO yang Anda buat akan muncul di sini." />
          )}
        </section>
      </div>
    </section>
  );
}

function Empty({ title, detail, action, actionHref = "", actionLabel = "" }) {
  return (
    <div className="grid min-h-52 place-items-center px-5 py-9 text-center">
      <div>
        <ShoppingBag className="mx-auto h-7 w-7 text-emerald-900 dark:text-emerald-300" aria-hidden="true" />
        <p className="mt-3 text-base font-extrabold text-slate-950 dark:text-white">{title}</p>
        <p className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-300">{detail}</p>
        {action ? (
          <button
            type="button"
            onClick={action}
            className="mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-[#134e35] px-5 text-sm font-extrabold text-white transition-colors hover:bg-[#0a2e1f]"
          >
            Buat Open PO
          </button>
        ) : actionHref ? (
          <Link
            href={actionHref}
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-[#134e35] px-4 text-sm font-extrabold text-white transition-colors hover:bg-[#0a2e1f]"
          >
            {actionLabel || "Lanjutkan"}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
