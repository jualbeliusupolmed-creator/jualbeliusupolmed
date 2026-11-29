"use client";

import { CATEGORIES as DEFAULT_CATEGORIES } from "@/lib/constants";
import { Icon } from "@/components/Icons";

const getCategoryIcon = (slug) => {
  const s = (slug || "").toLowerCase();
  switch (s) {
    case "all": return <Icon.Grid className="h-4 w-4" aria-hidden="true" />;
    case "elektronik": return <Icon.Laptop className="h-4 w-4" aria-hidden="true" />;
    case "fashion": return <Icon.Shirt className="h-4 w-4" aria-hidden="true" />;
    case "buku": return <Icon.Book className="h-4 w-4" aria-hidden="true" />;
    case "makanan": return <Icon.Coffee className="h-4 w-4" aria-hidden="true" />;
    case "kos": return <Icon.Home className="h-4 w-4" aria-hidden="true" />;
    case "buku-kuliah": return <Icon.BookOpen className="h-4 w-4" aria-hidden="true" />;
    case "praktikum":
    case "alat-praktikum": return <Icon.Briefcase className="h-4 w-4" aria-hidden="true" />;
    case "jasa": return <Icon.Briefcase className="h-4 w-4" aria-hidden="true" />;
    default: return <Icon.Package className="h-4 w-4" aria-hidden="true" />;
  }
};

export default function CategoryFilter({ active, onChange, categories }) {
  const list = categories && categories.length ? categories : DEFAULT_CATEGORIES;
  const all = list.some((category) => category.slug === "all")
    ? list
    : [{ name: "Semua", slug: "all" }, ...list];
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden no-tap-highlight">
      {all.map((c) => (
        <button
          key={c.slug}
          type="button"
          onClick={() => onChange(c.slug)}
          className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-[#003622] disabled:opacity-50 ${
            active === c.slug
              ? "bg-[#134e35] text-white shadow-xs dark:bg-[#134e35] text-white dark:bg-[#10b981] dark:text-[#003622]"
              : "bg-white text-[#404943] hover:bg-[var(--bg-surface-2)] hover:text-[#003622] border border-[#e2f0e6] dark:bg-[var(--bg-surface-1)] dark:text-[#9db8a2] dark:border-white/10 dark:hover:bg-white/5"
          }`}
        >
          <span className={active === c.slug ? "text-[#ceeb7a] dark:text-[#003622]" : "text-[#59645c] dark:text-[#9db8a2]"}>
            {getCategoryIcon(c.slug)}
          </span>
          {c.name}
        </button>
      ))}
    </div>
  );
}
