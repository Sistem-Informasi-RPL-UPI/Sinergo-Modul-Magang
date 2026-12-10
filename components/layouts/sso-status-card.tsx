import { SsoSyncIcon } from "@/components/layouts/nav-icons";

export function SsoStatusCard() {
  return (
    <div className="relative mt-[15px] w-full rounded-[18px] border border-transparent bg-[linear-gradient(161.83deg,#EFF8FF_7.735%,#F4F1FF_92.265%)] px-[13px] pb-[13px] pt-[24px] text-left transition-colors duration-300 dark:border dark:border-slate-700/50 dark:bg-slate-800/40 dark:bg-none dark:text-slate-400">
      <div className="absolute -top-[15px] left-[13px] flex h-[34px] w-[34px] items-center justify-center rounded-[11px] bg-[#FFCE55] text-[#0300B7] dark:bg-[#FFD60A] dark:text-slate-950 dark:shadow-[0_6px_16px_rgba(255,214,10,0.22)]">
        <SsoSyncIcon className="h-[18px] w-[18px]" />
      </div>
      <p className="text-[11px] font-bold leading-[16.5px] text-[#14213D] dark:text-slate-100">
        Terintegrasi SSO
      </p>
      <p className="mt-1.5 text-[9.5px] leading-[13.95px] text-[#71809B] dark:text-slate-400">
        Data akademik tersinkron otomatis dengan Modul Utama.
      </p>
      <div className="mt-2.5 inline-flex items-center gap-1.5 text-[9.5px] font-bold leading-[13.5px] text-[#2B9B71] dark:text-[#30D158]">
        <span className="relative flex h-[6px] w-[6px]" aria-hidden="true">
          <span className="sso-sync-ping absolute inline-flex h-full w-full rounded-full bg-[#2B9B71] dark:bg-[#30D158]" />
          <span className="relative inline-flex h-[6px] w-[6px] rounded-full bg-[#2B9B71] shadow-[0_0_0_3px_rgba(43,155,113,0.12)] dark:bg-[#30D158] dark:shadow-[0_0_0_3px_rgba(48,209,88,0.18)]" />
        </span>
        <span>Tersinkron</span>
      </div>
    </div>
  );
}
