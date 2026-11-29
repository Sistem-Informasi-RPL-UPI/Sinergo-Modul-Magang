import { SsoSyncIcon } from "@/components/layouts/nav-icons";

export function SsoStatusCard() {
  return (
    <div className="w-full rounded-[18px] bg-brand-soft p-4 text-left">
      <div className="mb-3 flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-brand-gold text-brand-ink">
        <SsoSyncIcon />
      </div>
      <p className="text-[13.5px] font-bold leading-snug text-brand-ink">
        Terintegrasi SSO
      </p>
      <p className="mt-1 text-[11.5px] leading-[1.45] text-brand-muted">
        Data akademik tersinkron otomatis dengan Modul Utama.
      </p>
      <div className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#065F46]">
        <span
          className="h-[7px] w-[7px] rounded-full bg-[#10B981]"
          aria-hidden="true"
        />
        <span>Tersinkron</span>
      </div>
    </div>
  );
}
