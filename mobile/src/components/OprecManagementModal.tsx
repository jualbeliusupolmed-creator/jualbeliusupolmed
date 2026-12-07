import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch } from "@/lib/api";
import { THEME } from "@/theme";

interface Oprec {
  id: string;
  title: string;
  status?: string;
  deadline?: string;
}

interface Submission {
  id: string;
  applicant_name: string;
  nim?: string | null;
  campus?: string | null;
  faculty?: string | null;
  division_1?: string | null;
  division_2?: string | null;
  reason?: string | null;
  status?: string;
  created_at?: string;
}

interface Props {
  oprec: Oprec;
  onClose: () => void;
  onChanged: () => void;
  onDeleted: () => void;
}

interface DetailResponse {
  submissions?: Submission[];
  stats?: { total: number; pending: number; diterima: number; ditolak: number };
  oprec?: Oprec;
}

export default function OprecManagementModal({
  oprec,
  onClose,
  onChanged,
  onDeleted,
}: Props) {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [status, setStatus] = useState(oprec.status || "active");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch<DetailResponse>(
        `/api/oprec/${encodeURIComponent(oprec.id)}?submissions=true`
      );
      setSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
      setStatus(data.oprec?.status || "active");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Data pendaftar tidak dapat dimuat."
      );
    } finally {
      setLoading(false);
    }
  }, [oprec.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateSubmission = async (
    submissionId: string,
    nextStatus: "reviewed" | "accepted" | "rejected"
  ) => {
    setBusy(true);
    setError("");
    try {
      await apiFetch(`/api/oprec/${encodeURIComponent(oprec.id)}`, {
        method: "PATCH",
        body: JSON.stringify({
          action: "update_submission_status",
          submission_id: submissionId,
          status: nextStatus,
          reviewer_note: note.trim(),
        }),
      });
      setNote("");
      await load();
      onChanged();
      if (nextStatus === "accepted" || nextStatus === "rejected") {
        Alert.alert(
          "Status diperbarui",
          "Status tersimpan. Pemberitahuan WhatsApp akan dikirim jika layanan tersedia."
        );
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Status pendaftar gagal diperbarui."
      );
    } finally {
      setBusy(false);
    }
  };

  const confirmSubmissionStatus = (
    submission: Submission,
    nextStatus: "reviewed" | "accepted" | "rejected"
  ) => {
    const sendsMessage = nextStatus === "accepted" || nextStatus === "rejected";
    Alert.alert(
      "Ubah status pendaftar?",
      sendsMessage
        ? `Status akan diubah dan pendaftar akan diberi tahu melalui WhatsApp.`
        : "Status pendaftar akan ditandai sudah ditinjau.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: nextStatus === "accepted" ? "Terima" : nextStatus === "rejected" ? "Tolak" : "Tandai",
          style: nextStatus === "rejected" ? "destructive" : "default",
          onPress: () => void updateSubmission(submission.id, nextStatus),
        },
      ]
    );
  };

  const toggleStatus = () => {
    const action = status === "active" ? "close_oprec" : "reopen_oprec";
    Alert.alert(
      status === "active" ? "Tutup Oprec?" : "Buka kembali Oprec?",
      status === "active"
        ? "Pendaftar baru tidak dapat mengirim lamaran setelah Oprec ditutup."
        : "Pendaftar dapat mengirim lamaran lagi.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: status === "active" ? "Tutup" : "Buka kembali",
          onPress: () => void changeOprecStatus(action),
        },
      ]
    );
  };

  const changeOprecStatus = async (action: "close_oprec" | "reopen_oprec") => {
    setBusy(true);
    setError("");
    try {
      await apiFetch(`/api/oprec/${encodeURIComponent(oprec.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      setStatus(action === "close_oprec" ? "closed" : "active");
      onChanged();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Status Oprec gagal diperbarui."
      );
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = () => {
    Alert.alert(
      "Hapus formulir Oprec?",
      "Formulir ini tidak akan terlihat lagi. Tindakan ini tidak dapat dibatalkan.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: () => void deleteOprec(),
        },
      ]
    );
  };

  const deleteOprec = async () => {
    setBusy(true);
    setError("");
    try {
      await apiFetch(`/api/oprec/${encodeURIComponent(oprec.id)}`, {
        method: "DELETE",
      });
      onDeleted();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Oprec gagal dihapus."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>Kelola pendaftaran</Text>
            <Text style={styles.title} numberOfLines={2}>{oprec.title}</Text>
            <Text style={styles.status}>
              Status: {status === "active" ? "Aktif" : "Ditutup"}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Tutup pengelolaan Oprec"
          >
            <Text style={styles.closeText}>Tutup</Text>
          </Pressable>
        </View>

        <View style={styles.actions}>
          <Pressable
            disabled={busy}
            onPress={toggleStatus}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryText}>
              {status === "active" ? "Tutup pendaftaran" : "Buka kembali"}
            </Text>
          </Pressable>
          <Pressable
            disabled={busy}
            onPress={confirmDelete}
            style={({ pressed }) => [
              styles.deleteButton,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.deleteText}>Hapus Oprec</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {error ? (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Text style={styles.errorText}>{error}</Text>
              <Pressable onPress={() => void load()} accessibilityRole="button">
                <Text style={styles.retryText}>Coba lagi</Text>
              </Pressable>
            </View>
          ) : null}
          <Text style={styles.sectionTitle}>Pendaftar</Text>
          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={THEME.emerald} />
              <Text style={styles.muted}>Memuat data pendaftar…</Text>
            </View>
          ) : error ? (
            <Text style={styles.empty}>
              Data pendaftar belum tersedia. Gunakan tombol coba lagi di atas.
            </Text>
          ) : submissions.length === 0 ? (
            <Text style={styles.empty}>
              Belum ada pendaftar. Data diperbarui langsung dari server.
            </Text>
          ) : (
            submissions.map((submission) => (
              <View key={submission.id} style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.applicant} numberOfLines={1}>
                    {submission.applicant_name}
                  </Text>
                  <Text style={styles.badge}>{statusLabel(submission.status)}</Text>
                </View>
                <Text style={styles.details}>
                  {[submission.nim, submission.campus, submission.faculty]
                    .filter(Boolean)
                    .join(" · ") || "Data profil belum diisi"}
                </Text>
                <Text style={styles.details}>
                  {[submission.division_1, submission.division_2]
                    .filter(Boolean)
                    .join(" / ") || "Pilihan divisi belum tersedia"}
                </Text>
                {submission.reason ? (
                  <Text style={styles.reason}>{submission.reason}</Text>
                ) : null}
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Catatan untuk keputusan (opsional)"
                  placeholderTextColor={THEME.textSubtle}
                  style={styles.noteInput}
                  accessibilityLabel={`Catatan untuk ${submission.applicant_name}`}
                />
                <View style={styles.rowActions}>
                  <ActionButton
                    label="Tinjau"
                    disabled={busy || submission.status === "reviewed"}
                    onPress={() => confirmSubmissionStatus(submission, "reviewed")}
                  />
                  <ActionButton
                    label="Terima"
                    disabled={busy || submission.status === "accepted"}
                    onPress={() => confirmSubmissionStatus(submission, "accepted")}
                  />
                  <ActionButton
                    label="Tolak"
                    disabled={busy || submission.status === "rejected"}
                    destructive
                    onPress={() => confirmSubmissionStatus(submission, "rejected")}
                  />
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

function ActionButton({
  label,
  disabled,
  onPress,
  destructive = false,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
  destructive?: boolean;
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        destructive && styles.actionButtonDestructive,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
    >
      <Text style={[styles.actionText, destructive && styles.deleteText]}>{label}</Text>
    </Pressable>
  );
}

function statusLabel(status?: string) {
  switch (status) {
    case "accepted":
      return "Diterima";
    case "rejected":
      return "Ditolak";
    case "reviewed":
      return "Ditinjau";
    default:
      return "Menunggu";
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bgCanvas },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  headerCopy: { flex: 1, gap: 4 },
  eyebrow: { color: THEME.emerald, fontSize: 12, fontWeight: "800" },
  title: { color: THEME.textInk, fontSize: 18, fontWeight: "800" },
  status: { color: THEME.textSubtle, fontSize: 12 },
  closeButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.bgSurface1,
  },
  closeText: { color: THEME.textInk, fontSize: 13, fontWeight: "700" },
  actions: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderHairline,
  },
  secondaryButton: {
    minHeight: 44,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emerald,
    paddingHorizontal: 10,
  },
  secondaryText: { color: THEME.textInverse, fontSize: 13, fontWeight: "700" },
  deleteButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.rose100,
    paddingHorizontal: 12,
  },
  deleteText: { color: THEME.rose600, fontSize: 13, fontWeight: "700" },
  content: { gap: 12, padding: 18, paddingBottom: 36 },
  sectionTitle: { color: THEME.textInk, fontSize: 16, fontWeight: "800" },
  center: { alignItems: "center", gap: 10, paddingVertical: 28 },
  muted: { color: THEME.textSubtle, fontSize: 13 },
  empty: { color: THEME.textSubtle, fontSize: 14, lineHeight: 20, paddingVertical: 18 },
  card: {
    gap: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    borderRadius: THEME.radius.lg,
    backgroundColor: THEME.bgSurface2,
  },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  applicant: { flex: 1, color: THEME.textInk, fontSize: 15, fontWeight: "800" },
  badge: {
    color: THEME.emerald,
    backgroundColor: THEME.emeraldLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radius.sm,
    fontSize: 11,
    fontWeight: "700",
  },
  details: { color: THEME.textSubtle, fontSize: 12, lineHeight: 17 },
  reason: { color: THEME.textInk, fontSize: 13, lineHeight: 19 },
  noteInput: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: THEME.radius.md,
    paddingHorizontal: 10,
    color: THEME.textInk,
    backgroundColor: THEME.bgCanvas,
    fontSize: 13,
  },
  rowActions: { flexDirection: "row", gap: 8 },
  actionButton: {
    minHeight: 44,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.emeraldLight,
    paddingHorizontal: 8,
  },
  actionButtonDestructive: { backgroundColor: THEME.rose100 },
  actionText: { color: THEME.emerald, fontSize: 12, fontWeight: "700" },
  errorBox: {
    gap: 8,
    borderWidth: 1,
    borderColor: THEME.rose600,
    backgroundColor: THEME.rose100,
    borderRadius: THEME.radius.md,
    padding: 12,
  },
  errorText: { color: THEME.rose600, fontSize: 13, lineHeight: 18 },
  retryText: { color: THEME.emerald, fontSize: 13, fontWeight: "800" },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.72 },
});
