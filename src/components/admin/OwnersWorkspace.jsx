"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, LoaderCircle, Pencil, Plus, Search, ShieldCheck, UserRound, UserRoundX, Users, X } from "lucide-react";
import { useAdmin } from "./AdminProvider";

const EMPTY = {
  account: "",
  displayName: "",
  scopes: [],
  marketplace: [],
  reports: [],
  po: [],
  users: [],
  finance: [],
  analytics: [],
  content: [],
  whatsapp: [],
  social: [],
  distribution: [],
  organization: [],
  admin_requests: [],
};
const MODULES = [
  { key: "marketplace", label: "Marketplace", actions: [["read", "Lihat data cakupan"], ["review", "Review iklan pending"], ["manage", "Tangguhkan atau pulihkan"]] },
  { key: "users", label: "Pengguna", actions: [["read", "Lihat akun tersamarkan"], ["manage", "Batasi akun"]] },
  { key: "reports", label: "Laporan", actions: [["read", "Lihat laporan cakupan"], ["manage", "Tandai laporan selesai"]] },
  { key: "po", label: "Open PO", actions: [["read", "Lihat batch cakupan"], ["manage", "Kelola batch dan pesanan"]] },
  { key: "finance", label: "Keuangan", actions: [["read", "Lihat transaksi cakupan"], ["manage", "Kelola saldo & pencairan"]] },
  { key: "analytics", label: "Analitik", actions: [["read", "Lihat ringkasan cakupan"]] },
  { key: "content", label: "Konten", actions: [["read", "Lihat artikel cakupan"], ["review", "Review artikel cakupan"], ["manage", "Sunting artikel cakupan"]] },
  { key: "whatsapp", label: "WhatsApp", actions: [["read", "Lihat status dan antrean"], ["manage", "Kelola antrean operasional"]] },
  { key: "social", label: "Instagram & Sosmed", actions: [["read", "Lihat akun sosial"], ["manage", "Kelola akun & siaran"]] },
  { key: "distribution", label: "Distribusi Omnichannel", actions: [["read", "Lihat status distribusi"], ["manage", "Kelola siaran produk"]] },
  { key: "organization", label: "Struktur Wilayah", actions: [["read", "Lihat struktur wilayah"], ["manage", "Kelola kampus & unit"]] },
  { key: "admin_requests", label: "Permintaan Admin Kampus", actions: [["read", "Lihat permintaan"], ["manage", "Setujui/tolak permintaan"]] },
];

function requestJson(url, options) {
  return fetch(url, options).then(async (response) => {
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "Permintaan gagal.");
    return body;
  });
}

export default function OwnersWorkspace() {
  const { confirmThen } = useAdmin();
  const [data, setData] = useState({ owners: [], campuses: [], provinces: [] });
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  async function load() {
    setLoading(true);
    try { setData(await requestJson("/api/admin/owners", { cache: "no-store" })); }
    catch (error) { setMessage({ type: "error", text: error.message }); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  const owners = useMemo(() => data.owners.filter((owner) => `${owner.display_name} ${owner.email}`.toLowerCase().includes(query.toLowerCase())), [data.owners, query]);

  function startEdit(owner) {
    const modules = owner.permissions || {};
    setEditing(owner.user_id);
    setForm({
      account: owner.email === "Akun Auth" ? owner.user_id : owner.email,
      displayName: owner.display_name,
      scopes: (owner.scopes || []).map((scope) => `${scope.scope_type}:${scope.scope_id}`),
      marketplace: Array.isArray(modules.marketplace) ? modules.marketplace : [],
      reports: Array.isArray(modules.reports) ? modules.reports : [],
      po: Array.isArray(modules.po) ? modules.po : [],
      users: Array.isArray(modules.users) ? modules.users : [],
      finance: Array.isArray(modules.finance) ? modules.finance : [],
      analytics: Array.isArray(modules.analytics) ? modules.analytics : [],
      content: Array.isArray(modules.content) ? modules.content : [],
      whatsapp: Array.isArray(modules.whatsapp) ? modules.whatsapp : [],
      social: Array.isArray(modules.social) ? modules.social : [],
      distribution: Array.isArray(modules.distribution) ? modules.distribution : [],
      organization: Array.isArray(modules.organization) ? modules.organization : [],
      admin_requests: Array.isArray(modules.admin_requests) ? modules.admin_requests : [],
    });
    setMessage(null);
  }

  function applyProvincePreset() {
    const fullPermissions = Object.fromEntries(
      MODULES.map(({ key, actions }) => [key, actions.map(([action]) => action)])
    );
    setForm((current) => ({ ...current, ...fullPermissions }));
  }

  function resetPermissions() {
    const emptyPermissions = Object.fromEntries(MODULES.map(({ key }) => [key, []]));
    setForm((current) => ({ ...current, ...emptyPermissions }));
  }

  function toggleScope(value) {
    setForm((current) => ({ ...current, scopes: current.scopes.includes(value) ? current.scopes.filter((item) => item !== value) : [...current.scopes, value] }));
  }
  function toggleModule(module, action) {
    setForm((current) => {
      const selected = current[module].includes(action);
      const next = action === "read" && selected
        ? []
        : selected ? current[module].filter((value) => value !== action) : [...current[module], action];
      if (action !== "read" && !selected && !next.includes("read")) next.push("read");
      return { ...current, [module]: next };
    });
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    const scopes = form.scopes.map((entry) => { const [type, ...id] = entry.split(":"); return { type, id: id.join(":") }; });
    try {
      const permissions = Object.fromEntries(MODULES.map(({ key }) => [key, form[key]]));
      const result = await requestJson("/api/admin/owners", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ account: form.account, displayName: form.displayName, scopes, permissions }) });
      setMessage({ type: "success", text: result.invitationSent ? "Undangan aktivasi dikirim dan akses admin sudah disiapkan." : "Akses admin tersimpan." });
      setForm(EMPTY);
      setEditing(null);
      await load();
    } catch (error) { setMessage({ type: "error", text: error.message }); }
    finally { setSaving(false); }
  }

  async function changeStatus(owner) {
    const status = owner.status === "active" ? "suspended" : "active";
    confirmThen({ title: status === "suspended" ? "Hentikan akses owner?" : "Aktifkan akses owner?", message: `${status === "suspended" ? "Hentikan sementara" : "Aktifkan kembali"} akses ${owner.display_name}?`, danger: status === "suspended", confirmLabel: status === "suspended" ? "Hentikan akses" : "Aktifkan" }, async () => {
      try {
        await requestJson("/api/admin/owners", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: owner.user_id, status }) });
        await load();
        setMessage({ type: "success", text: status === "active" ? "Akses owner diaktifkan." : "Akses owner dihentikan sementara." });
      } catch (error) { setMessage({ type: "error", text: error.message }); }
    });
  }

  async function removeOwner(owner) {
    confirmThen({ title: "Cabut akses owner?", message: `Cabut seluruh akses workspace ${owner.display_name}?`, danger: true, confirmLabel: "Cabut akses" }, async () => {
      try {
        await requestJson("/api/admin/owners", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: owner.user_id }) });
        await load();
        setMessage({ type: "success", text: "Akses owner dicabut." });
      } catch (error) { setMessage({ type: "error", text: error.message }); }
    });
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#134e35]">Pengelolaan akses</p><h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#101f15]">Admin & cakupan</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#404943]">Tentukan siapa yang mengelola tiap provinsi atau universitas dan menu apa yang boleh dibuka. Satu admin dapat memegang beberapa cakupan.</p></div><span className="inline-flex min-h-9 items-center gap-2 self-start rounded-full bg-[#e6f8e8] px-3 text-xs font-extrabold text-[#003622] sm:self-auto"><ShieldCheck className="h-4 w-4" />Superadmin</span></header>
      {message ? <div role="status" className={`rounded-xl border px-4 py-3 text-sm font-semibold ${message.type === "error" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-[#c8ecd0] bg-[#e6f8e8] text-[#003622]"}`}>{message.text}</div> : null}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,.85fr)]">
        <section className="overflow-hidden rounded-3xl border border-[#e2f0e6] bg-white shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)]">
          <div className="flex flex-col gap-3 border-b border-[#e2f0e6] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h3 className="text-sm font-extrabold text-[#101f15]">Admin terdaftar</h3><p className="mt-1 text-xs text-[#707972]">{data.owners.length} akun memiliki akses</p></div><label className="relative block w-full sm:max-w-[240px]"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9db8a2]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama atau akun" className="h-10 w-full rounded-xl border border-[#e2f0e6] bg-[#f4faf5] pl-9 pr-3 text-xs outline-none focus:border-[#134e35]" /></label></div>
          {loading ? <div className="grid min-h-48 place-items-center text-slate-400"><LoaderCircle className="h-5 w-5 animate-spin" /></div> : owners.length ? <div className="divide-y divide-slate-100">{owners.map((owner) => { const grantedModules = MODULES.filter(({ key }) => owner.permissions?.[key]?.length).map(({ label }) => label); return <article key={owner.user_id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600"><UserRound className="h-5 w-5" /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="truncate text-sm font-extrabold">{owner.display_name}</p><span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${owner.status === "active" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>{owner.status === "active" ? "Aktif" : "Nonaktif"}</span></div><p className="mt-0.5 truncate text-xs text-slate-500">{owner.email}</p><div className="mt-2 flex flex-wrap gap-1.5">{owner.scopes.map((scope) => { const province = data.provinces.find((item) => item.id === scope.scope_id); const campus = data.campuses.find((item) => item.id === scope.scope_id || item.shortName.toLowerCase() === scope.scope_id.toLowerCase()); const label = scope.scope_type === "province" ? `Provinsi: ${province?.name || scope.scope_id}` : `Universitas: ${campus?.name || scope.scope_id}`; return <span key={`${scope.scope_type}:${scope.scope_id}`} className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">{label}</span>; })}{grantedModules.map((module) => <span key={module} className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800">{module}</span>)}</div></div><div className="flex items-center gap-1 self-end sm:self-auto"><button onClick={() => startEdit(owner)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Ubah izin"><Pencil className="h-4 w-4" /></button><button onClick={() => changeStatus(owner)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-800" title={owner.status === "active" ? "Hentikan akses sementara" : "Aktifkan kembali"}><UserRoundX className="h-4 w-4" /></button><button onClick={() => removeOwner(owner)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700" title="Cabut akses"><X className="h-4 w-4" /></button></div></article>; })}</div> : <div className="grid min-h-48 place-items-center px-5 text-center"><div><Users className="mx-auto h-6 w-6 text-slate-300" /><p className="mt-3 text-sm font-bold text-slate-600">Belum ada admin tambahan</p><p className="mt-1 text-xs text-slate-400">Tambahkan atau undang admin melalui formulir di samping.</p></div></div>}
        </section>

        <form onSubmit={save} className="space-y-4 rounded-3xl border border-[#e2f0e6] bg-white p-4 shadow-[0_4px_20px_-4px_rgba(19,78,53,0.06)] sm:p-5">
          <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-[#134e35]">{editing ? "Ubah admin" : "Admin baru"}</p><h3 className="mt-1 text-base font-extrabold text-[#101f15]">{editing ? "Atur ulang akses" : "Tambah admin"}</h3></div>{editing ? <button type="button" onClick={() => { setEditing(null); setForm(EMPTY); }} className="rounded-lg p-2 text-[#707972] hover:bg-[#f4faf5]" aria-label="Batalkan edit"><X className="h-4 w-4" /></button> : null}</div>
          <label className="block text-xs font-bold text-slate-700">Email penanggung jawab<input required type={editing ? "text" : "email"} value={form.account} onChange={(event) => setForm({ ...form, account: event.target.value })} placeholder="nama@email.com" disabled={!!editing} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-emerald-600 disabled:text-slate-400" /><span className="mt-1 block text-[10px] leading-relaxed text-slate-400">Jika belum punya akun, tautan aktivasi akan dikirim ke email ini. ID Auth lama juga masih bisa dipakai.</span></label>
          <label className="block text-xs font-bold text-slate-700">Nama tampilan<input required maxLength={80} value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} placeholder="Nama admin" className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-emerald-600" /></label>

          <fieldset className="rounded-xl border border-slate-200 p-3"><legend className="px-1 text-xs font-extrabold">Wilayah kerja</legend><p className="mb-3 text-[10px] leading-relaxed text-slate-500">Pilih provinsi untuk mengatur seluruh universitas di wilayah itu. Pilih universitas tertentu jika admin hanya mengelola satu atau beberapa kampus.</p><div className="space-y-3">{data.provinces.length ? <div><p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wide text-slate-400">Admin provinsi</p>{data.provinces.map((province) => { const value = `province:${province.id}`; return <label key={value} className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={form.scopes.includes(value)} onChange={() => toggleScope(value)} className="h-4 w-4 accent-emerald-700" />{province.name}</label>; })}</div> : null}<div><p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wide text-slate-400">Admin universitas tertentu</p><div className="grid gap-x-3 sm:grid-cols-2">{data.campuses.map((campus) => { const value = `campus:${campus.id.toLowerCase()}`; const province = data.provinces.find((item) => item.id === campus.provinceId); const parent = campus.parentCampusId ? data.campuses.find((item) => item.id === campus.parentCampusId) : null; return <label key={value} className="flex min-h-9 cursor-pointer items-start gap-2 py-1 text-xs font-semibold"><input type="checkbox" checked={form.scopes.includes(value)} onChange={() => toggleScope(value)} className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-700" /><span><span className="block">{campus.shortName} · {campus.name}</span><span className="mt-0.5 block text-[10px] font-medium text-slate-400">{province?.name || "Provinsi tidak diketahui"}{parent ? ` · Cabang ${parent.shortName}` : " · Kampus induk"}</span></span></label>; })}</div></div></div></fieldset>

          <fieldset className="rounded-xl border border-slate-200 p-3">
            <legend className="px-1 text-xs font-extrabold">Izin modul</legend>
            <p className="mb-2 text-[10px] leading-relaxed text-slate-500">Akses data mengikuti kampus dan provinsi yang dipilih. Pengaturan platform tetap khusus superadmin; WhatsApp dapat diberikan kepada operator terpercaya.</p>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={applyProvincePreset} className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100">
                Pilih Semua Standar Admin Provinsi
              </button>
              <button type="button" onClick={resetPermissions} className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-slate-200">
                Kosongkan Izin
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {MODULES.map(({ key, label, actions }) => (
                <div key={key} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-extrabold">{label}</p>
                  {actions.map(([action, description], index) => (
                    <label key={action} className={`flex min-h-8 cursor-pointer items-center gap-2 text-xs font-medium ${index === 0 ? "mt-2" : ""}`}>
                      <input type="checkbox" checked={form[key].includes(action)} onChange={() => toggleModule(key, action)} className="h-4 w-4 accent-emerald-700" />
                      {description}
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </fieldset>

          <div className="flex gap-2 pt-1"><button disabled={saving} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#003622] px-4 text-xs font-extrabold text-white hover:bg-[#134e35] disabled:opacity-60">{saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : editing ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{saving ? "Menyimpan…" : editing ? "Simpan perubahan" : "Tambah admin"}</button></div>
        </form>
      </div>
    </div>
  );
}
