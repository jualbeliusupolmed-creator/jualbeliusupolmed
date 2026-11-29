"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import ConfirmModal from "@/components/ConfirmModal";
import InputModal from "@/components/InputModal";

const AdminContext = createContext();

export function AdminProvider({ children }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [inputState, setInputState] = useState(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  async function action(body, okMsg) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Aksi gagal");
      if (data.warning) setToast({ type: "err", msg: data.warning });
      else setToast({ type: "ok", msg: okMsg || "Berhasil" });
      router.refresh();
      return true;
    } catch (e) {
      setToast({ type: "err", msg: e.message });
      return false;
    } finally {
      setBusy(false);
    }
  }

  function confirmThen(opts, fn) {
    setConfirmState({ ...opts, onConfirm: fn });
  }

  function promptThen(opts, fn) {
    setInputState({ ...opts, onConfirm: fn });
  }

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.refresh();
  }

  return (
    <AdminContext.Provider value={{ busy, action, confirmThen, promptThen, logout, setToast, demo: false }}>
      {children}
      
      <ConfirmModal
        open={!!confirmState}
        title={confirmState?.title}
        message={confirmState?.message}
        danger={confirmState?.danger}
        confirmLabel={confirmState?.confirmLabel}
        onConfirm={() => confirmState?.onConfirm?.()}
        onClose={() => setConfirmState(null)}
      />

      <InputModal
        open={!!inputState}
        title={inputState?.title}
        label={inputState?.label}
        defaultValue={inputState?.defaultValue}
        placeholder={inputState?.placeholder}
        hint={inputState?.hint}
        confirmLabel={inputState?.confirmLabel}
        allowEmpty={inputState?.allowEmpty}
        onConfirm={(value) => inputState?.onConfirm?.(value)}
        onClose={() => setInputState(null)}
      />

      {/* Roti bakar Google: kotak gelap di KIRI bawah, bukan kanan — di sana
          ia tidak menutupi tombol aksi yang biasanya duduk di kanan bawah. */}
      {toast && <div className={`g-toast${toast.type === "err" ? " is-bad" : ""}`}>{toast.msg}</div>}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}
