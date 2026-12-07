import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch } from "@/lib/api";
import { THEME } from "@/theme";

const PAGE_SIZE = 15;
const CATEGORIES = ["Semua", "Seminar", "Workshop", "Lomba", "Kegiatan Mahasiswa"] as const;

interface CampusEvent {
  id: string | number;
  title?: string | null;
  content?: string | null;
  created_at?: string | null;
  location?: string | null;
  faculty?: string | null;
  sender_name?: string | null;
}

interface RegistrationForm {
  participant_name: string;
  participant_contact: string;
  faculty_or_unit: string;
}

interface RegistrationResponse {
  registration?: {
    id: string;
    event_id: string;
    event_title: string;
  };
}

const EMPTY_FORM: RegistrationForm = {
  participant_name: "",
  participant_contact: "",
  faculty_or_unit: "",
};

function eventTitle(event: CampusEvent): string {
  return event.title?.trim() || event.content?.trim().slice(0, 100) || "Pengumuman kegiatan";
}

function formatPublishedDate(value?: string | null): string {
  if (!value) return "Tanggal publikasi tidak tersedia";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal publikasi tidak tersedia";
  return `Diumumkan ${date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })}`;
}

export default function AgendaScreen() {
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Semua");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [moreError, setMoreError] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<CampusEvent | null>(null);
  const [registeredIds, setRegisteredIds] = useState<Record<string, boolean>>({});
  const [registrationNotice, setRegistrationNotice] = useState("");
  const [registrationError, setRegistrationError] = useState("");
  const [registrationForm, setRegistrationForm] =
    useState<RegistrationForm>({ ...EMPTY_FORM });
  const [submitting, setSubmitting] = useState(false);
  const pageRef = useRef(1);
  const hasMoreRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const generationRef = useRef(0);

  const loadEvents = useCallback(
    async (mode: "initial" | "refresh" | "more" = "initial") => {
      if (mode === "more" && (loadingMoreRef.current || !hasMoreRef.current)) return;

      const append = mode === "more";
      const generation = append ? generationRef.current : generationRef.current + 1;
      if (!append) generationRef.current = generation;
      const nextPage = append ? pageRef.current + 1 : 1;

      if (append) {
        loadingMoreRef.current = true;
        setLoadingMore(true);
        setMoreError("");
      } else {
        loadingMoreRef.current = false;
        setLoadingMore(false);
        if (mode === "refresh") setRefreshing(true);
        else setLoading(true);
        setLoadError("");
      }

      try {
        const response = await apiFetch<{
          posts?: CampusEvent[];
          page?: number;
          totalPages?: number;
        }>(`/api/mading?type=event&page=${nextPage}&limit=${PAGE_SIZE}`);
        if (!Array.isArray(response.posts)) {
          throw new Error("Respons agenda tidak valid.");
        }
        if (generation !== generationRef.current) return;

        const loadedPage =
          typeof response.page === "number" && Number.isSafeInteger(response.page)
            ? response.page
            : nextPage;
        const moreAvailable =
          typeof response.totalPages === "number" && Number.isFinite(response.totalPages)
            ? loadedPage < response.totalPages
            : response.posts.length === PAGE_SIZE;
        pageRef.current = loadedPage;
        hasMoreRef.current = moreAvailable;
        setHasMore(moreAvailable);
        const loadedEvents = response.posts;
        setEvents((current) => {
          if (!append) return loadedEvents;
          const knownIds = new Set(current.map((event) => String(event.id)));
          const uniqueEvents = loadedEvents.filter((event) => {
            const id = String(event.id);
            if (knownIds.has(id)) return false;
            knownIds.add(id);
            return true;
          });
          return [...current, ...uniqueEvents];
        });
      } catch (error) {
        if (generation === generationRef.current) {
          const message =
            error instanceof Error ? error.message : "Pengumuman kegiatan belum dapat dimuat.";
          if (append) setMoreError(message);
          else setLoadError(message);
        }
      } finally {
        if (generation === generationRef.current) {
          if (append) {
            loadingMoreRef.current = false;
            setLoadingMore(false);
          } else {
            setLoading(false);
            setRefreshing(false);
          }
        }
      }
    },
    []
  );

  useEffect(() => {
    void loadEvents();
    return () => {
      generationRef.current += 1;
    };
  }, [loadEvents]);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    const categoryTerm =
      category === "Kegiatan Mahasiswa" ? "kegiatan" : category.toLocaleLowerCase("id-ID");

    return events.filter((event) => {
      const searchableText = [
        event.title,
        event.content,
        event.location,
        event.sender_name,
        event.faculty,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("id-ID");
      if (category !== "Semua" && !searchableText.includes(categoryTerm)) return false;
      return !query || searchableText.includes(query);
    });
  }, [category, events, search]);

  const submitRegistration = async () => {
    if (!selectedEvent) return;
    if (registeredIds[String(selectedEvent.id)]) return;
    setRegistrationError("");
    if (!registrationForm.participant_name.trim() || !registrationForm.participant_contact.trim()) {
      setRegistrationError("Nama peserta dan kontak wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await apiFetch<RegistrationResponse>("/api/jelajahi/agenda", {
        method: "POST",
        body: JSON.stringify({
          event_id: String(selectedEvent.id),
          event_title: eventTitle(selectedEvent),
          ...registrationForm,
          participant_name: registrationForm.participant_name.trim(),
          participant_contact: registrationForm.participant_contact.trim(),
          faculty_or_unit: registrationForm.faculty_or_unit.trim(),
        }),
      });
      if (!response.registration) {
        throw new Error("Pendaftaran belum berhasil disimpan.");
      }

      setRegisteredIds((current) => ({
        ...current,
        [String(selectedEvent.id)]: true,
      }));
      setRegistrationNotice(`Terdaftar untuk kegiatan: ${response.registration.event_title}`);
      setSelectedEvent(null);
      setRegistrationForm({ ...EMPTY_FORM });
    } catch (error) {
      setRegistrationError(
        error instanceof Error ? error.message : "Pendaftaran gagal disimpan."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetFilters = () => {
    setCategory("Semua");
    setSearch("");
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={filteredEvents}
        keyExtractor={(event) => String(event.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadEvents("refresh")}
            tintColor={THEME.emerald}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.intro}>
              <Text style={styles.heading}>Agenda Kampus</Text>
              <Text style={styles.subtitle}>
                Pengumuman kegiatan dari Mading Kampus Kita.
              </Text>
            </View>

            {registrationNotice ? (
              <View style={styles.notice} accessibilityLiveRegion="polite">
                <Ionicons name="checkmark-circle-outline" size={18} color={THEME.emerald} />
                <Text style={styles.noticeText}>{registrationNotice}</Text>
                <Pressable
                  onPress={() => setRegistrationNotice("")}
                  accessibilityRole="button"
                  accessibilityLabel="Tutup pemberitahuan pendaftaran"
                  hitSlop={8}
                >
                  <Ionicons name="close" size={18} color={THEME.textSubtle} />
                </Pressable>
              </View>
            ) : null}

            <View style={styles.searchField}>
              <Ionicons name="search" size={18} color={THEME.textSubtle} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Cari kegiatan atau penyelenggara"
                placeholderTextColor={THEME.textSubtle}
                style={styles.searchInput}
                accessibilityLabel="Cari judul, lokasi, atau penyelenggara agenda"
                returnKeyType="search"
              />
              {search ? (
                <Pressable
                  onPress={() => setSearch("")}
                  accessibilityRole="button"
                  accessibilityLabel="Hapus pencarian"
                  hitSlop={8}
                >
                  <Ionicons name="close-circle" size={18} color={THEME.textSubtle} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRow}
            >
              {CATEGORIES.map((item) => {
                const active = category === item;
                return (
                  <Pressable
                    key={item}
                    style={[styles.categoryChip, active && styles.categoryChipActive]}
                    onPress={() => setCategory(item)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.categoryText, active && styles.categoryTextActive]}>
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {loadError ? (
              <View style={styles.errorCard} accessibilityRole="alert">
                <Text style={styles.errorText}>{loadError}</Text>
                <Pressable
                  onPress={() => void loadEvents()}
                  accessibilityRole="button"
                  accessibilityLabel="Coba muat ulang agenda"
                >
                  <Text style={styles.retryText}>Coba lagi</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={styles.emptyState} color={THEME.emerald} />
          ) : !loadError ? (
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={30} color={THEME.textSubtle} />
              <Text style={styles.emptyTitle}>
                {events.length ? "Tidak ada agenda yang cocok" : "Belum ada pengumuman kegiatan"}
              </Text>
              <Text style={styles.muted}>
                {events.length
                  ? "Coba ubah kata kunci atau kategori."
                  : "Kegiatan baru yang dipublikasikan di Mading akan muncul di sini."}
              </Text>
              {events.length > 0 && (search || category !== "Semua") ? (
                <Pressable
                  onPress={resetFilters}
                  accessibilityRole="button"
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>Reset filter</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const registered = Boolean(registeredIds[String(item.id)]);
          return (
            <View style={styles.eventCard}>
              <Pressable
                onPress={() => setSelectedEvent(item)}
                accessibilityRole="button"
                accessibilityLabel={`Baca detail kegiatan ${eventTitle(item)}`}
              >
                <View style={styles.eventMeta}>
                  <Text style={styles.eventLabel}>Kegiatan kampus</Text>
                  <Text style={styles.publishedDate}>{formatPublishedDate(item.created_at)}</Text>
                </View>
                <Text style={styles.eventTitle}>{eventTitle(item)}</Text>
                <Text style={styles.eventContent} numberOfLines={3}>
                  {item.content || "Buka detail untuk informasi kegiatan."}
                </Text>
                {item.location || item.sender_name ? (
                  <Text style={styles.eventSource}>
                    {[item.location, item.sender_name].filter(Boolean).join(" · ")}
                  </Text>
                ) : null}
              </Pressable>
              <View style={styles.eventActions}>
                <Pressable
                  style={[styles.primaryButton, registered && styles.registeredButton]}
                  onPress={() => {
                    setRegistrationError("");
                    setSelectedEvent(item);
                  }}
                  disabled={registered}
                  accessibilityRole="button"
                  accessibilityLabel={registered ? "Sudah terdaftar" : "Daftar hadir"}
                  accessibilityState={{ disabled: registered }}
                >
                  <Text style={[styles.primaryButtonText, registered && styles.registeredText]}>
                    {registered ? "Terdaftar" : "Daftar hadir"}
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.detailButton}
                  onPress={() => setSelectedEvent(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Lihat detail ${eventTitle(item)}`}
                >
                  <Text style={styles.detailButtonText}>Detail</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          loadingMore || moreError || hasMore ? (
            <View style={styles.footer}>
              {moreError ? (
                <Text style={styles.errorText} accessibilityRole="alert">{moreError}</Text>
              ) : null}
              {hasMore ? (
                <Pressable
                  style={styles.loadMoreButton}
                  onPress={() => void loadEvents("more")}
                  disabled={loadingMore}
                  accessibilityRole="button"
                >
                  {loadingMore ? (
                    <ActivityIndicator color={THEME.emerald} />
                  ) : (
                    <Text style={styles.secondaryButtonText}>
                      {moreError ? "Coba muat lagi" : "Muat kegiatan lainnya"}
                    </Text>
                  )}
                </Pressable>
              ) : null}
            </View>
          ) : null
        }
      />

      <Modal
        visible={Boolean(selectedEvent)}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!submitting) setSelectedEvent(null);
        }}
      >
        {selectedEvent ? (
          <View style={styles.modalBackdrop}>
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalHeading}>Detail kegiatan</Text>
                <Pressable
                  onPress={() => {
                    if (!submitting) setSelectedEvent(null);
                  }}
                  disabled={submitting}
                  accessibilityRole="button"
                  accessibilityLabel="Tutup detail kegiatan"
                  hitSlop={8}
                >
                  <Ionicons name="close" size={22} color={THEME.textInk} />
                </Pressable>
              </View>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.detailContent}
              >
                <Text style={styles.eventTitle}>{eventTitle(selectedEvent)}</Text>
                <Text style={styles.publishedDate}>
                  {formatPublishedDate(selectedEvent.created_at)}
                </Text>
                <Text style={styles.detailDescription}>
                  {selectedEvent.content || "Informasi kegiatan belum ditambahkan."}
                </Text>
                {selectedEvent.location ? (
                  <Text style={styles.detailFact}>Lokasi: {selectedEvent.location}</Text>
                ) : null}
                {selectedEvent.sender_name ? (
                  <Text style={styles.detailFact}>Penyelenggara: {selectedEvent.sender_name}</Text>
                ) : null}
                {selectedEvent.faculty ? (
                  <Text style={styles.detailFact}>Unit: {selectedEvent.faculty}</Text>
                ) : null}
                <View style={styles.divider} />
                {registeredIds[String(selectedEvent.id)] ? (
                  <View style={styles.notice}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={THEME.emerald} />
                    <Text style={styles.noticeText}>Kamu sudah terdaftar untuk kegiatan ini.</Text>
                  </View>
                ) : (
                  <>
                    <Text style={styles.formHeading}>Daftar kehadiran</Text>
                    <Text style={styles.muted}>
                      Isi nama dan kontak yang dapat dihubungi oleh penyelenggara.
                    </Text>
                    <Text style={styles.fieldLabel}>Nama peserta</Text>
                    <TextInput
                      value={registrationForm.participant_name}
                      onChangeText={(participant_name) =>
                        setRegistrationForm((form) => ({ ...form, participant_name }))
                      }
                      placeholder="Nama lengkap"
                      placeholderTextColor={THEME.textSubtle}
                      maxLength={80}
                      style={styles.input}
                      accessibilityLabel="Nama peserta"
                    />
                    <Text style={styles.fieldLabel}>Kontak WhatsApp atau email</Text>
                    <TextInput
                      value={registrationForm.participant_contact}
                      onChangeText={(participant_contact) =>
                        setRegistrationForm((form) => ({ ...form, participant_contact }))
                      }
                      placeholder="Nomor WhatsApp atau email"
                      placeholderTextColor={THEME.textSubtle}
                      maxLength={80}
                      autoCapitalize="none"
                      style={styles.input}
                      accessibilityLabel="Kontak WhatsApp atau email"
                    />
                    <Text style={styles.fieldLabel}>Fakultas atau unit, opsional</Text>
                    <TextInput
                      value={registrationForm.faculty_or_unit}
                      onChangeText={(faculty_or_unit) =>
                        setRegistrationForm((form) => ({ ...form, faculty_or_unit }))
                      }
                      placeholder="Fakultas atau unit"
                      placeholderTextColor={THEME.textSubtle}
                      maxLength={80}
                      style={styles.input}
                      accessibilityLabel="Fakultas atau unit, opsional"
                    />
                    {registrationError ? (
                      <Text style={styles.errorText} accessibilityRole="alert">
                        {registrationError}
                      </Text>
                    ) : null}
                    <Pressable
                      style={[styles.primaryButton, submitting && styles.disabledButton]}
                      onPress={() => void submitRegistration()}
                      disabled={submitting}
                      accessibilityRole="button"
                    >
                      <Text style={styles.primaryButtonText}>
                        {submitting ? "Mendaftarkan..." : "Konfirmasi daftar"}
                      </Text>
                    </Pressable>
                  </>
                )}
              </ScrollView>
            </View>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: THEME.bgCanvas },
  listContent: { padding: 14, paddingBottom: 30, gap: 12 },
  header: { gap: 14, marginBottom: 2 },
  intro: { gap: 4, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: THEME.borderHairline },
  heading: { color: THEME.textInk, fontSize: 22, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { color: THEME.textSubtle, fontSize: 12, lineHeight: 17 },
  notice: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emeraldSoft,
  },
  noticeText: { flex: 1, color: THEME.emerald, fontSize: 11, fontWeight: "600" },
  searchField: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  searchInput: { flex: 1, minHeight: 44, padding: 0, color: THEME.textInk, fontSize: 12 },
  categoryRow: { gap: 7, paddingRight: 4 },
  categoryChip: {
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 13,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  categoryChipActive: { backgroundColor: THEME.textInk, borderColor: THEME.textInk },
  categoryText: { color: THEME.textSubtle, fontSize: 11, fontWeight: "600" },
  categoryTextActive: { color: THEME.textInverse },
  eventCard: {
    gap: 12,
    padding: 15,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  eventMeta: { gap: 5, marginBottom: 8 },
  eventLabel: { color: THEME.emerald, fontSize: 10, fontWeight: "700" },
  publishedDate: { color: THEME.textSubtle, fontSize: 10.5 },
  eventTitle: { color: THEME.textInk, fontSize: 15, fontWeight: "700" },
  eventContent: { marginTop: 6, color: THEME.textSubtle, fontSize: 11.5, lineHeight: 17 },
  eventSource: { marginTop: 7, color: THEME.textMuted, fontSize: 10.5 },
  eventActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  primaryButton: {
    minHeight: 44,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: THEME.radius.pill,
    backgroundColor: THEME.emerald,
  },
  primaryButtonText: { color: THEME.textInverse, fontSize: 11, fontWeight: "700" },
  registeredButton: { backgroundColor: THEME.bgSurface3 },
  registeredText: { color: THEME.emerald },
  detailButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface2,
  },
  detailButtonText: { color: THEME.textInk, fontSize: 11, fontWeight: "600" },
  emptyState: { minHeight: 180, alignItems: "center", justifyContent: "center", gap: 8, padding: 18 },
  emptyTitle: { color: THEME.textInk, fontSize: 13, fontWeight: "700", textAlign: "center" },
  muted: { color: THEME.textSubtle, fontSize: 11, lineHeight: 16 },
  errorCard: {
    gap: 8,
    padding: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.rose100,
    backgroundColor: THEME.bgSurface1,
  },
  errorText: { color: THEME.rose600, fontSize: 11, lineHeight: 16 },
  retryText: { color: THEME.emerald, fontSize: 11, fontWeight: "700" },
  secondaryButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  secondaryButtonText: { color: THEME.textInk, fontSize: 11, fontWeight: "600" },
  footer: { alignItems: "center", gap: 8, paddingVertical: 10 },
  loadMoreButton: {
    minHeight: 44,
    minWidth: 180,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: THEME.radius.pill,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  modalSheet: {
    maxHeight: "92%",
    padding: 16,
    borderTopLeftRadius: THEME.radius.xl,
    borderTopRightRadius: THEME.radius.xl,
    backgroundColor: THEME.bgCanvas,
  },
  modalHeader: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  modalHeading: { color: THEME.textInk, fontSize: 15, fontWeight: "700" },
  detailContent: { gap: 10, paddingBottom: 14 },
  detailDescription: { color: THEME.textMuted, fontSize: 12, lineHeight: 19 },
  detailFact: { color: THEME.textSubtle, fontSize: 11, lineHeight: 16 },
  divider: { height: 1, marginVertical: 4, backgroundColor: THEME.borderHairline },
  formHeading: { color: THEME.textInk, fontSize: 13, fontWeight: "700" },
  fieldLabel: { marginTop: 2, color: THEME.textSubtle, fontSize: 10.5, fontWeight: "600" },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    backgroundColor: THEME.bgSurface1,
    color: THEME.textInk,
    fontSize: 12,
  },
  disabledButton: { opacity: 0.55 },
});
