import Link from "next/link";
import { StatusBadge } from "@/components/uis/status-badge";
import { SwitchSsoAccountButton } from "@/features/auths/components/switch-sso-account-button";
import { getAuthSession } from "@/libs/auth";
import { getDefaultDashboardByRole, safeReturnPath } from "@/utils/safe-return";

export const dynamic = "force-dynamic";

interface AksesDitolakPageProps {
  searchParams: Promise<{ from?: string; error?: string }>;
}

const SSO_ERROR_MESSAGES: Record<string, string> = {
  Configuration:
    "Konfigurasi NextAuth / SSO di server belum lengkap (periksa NEXTAUTH_SECRET, NEXTAUTH_URL, SSO_CLIENT_ID, dan SSO_CLIENT_SECRET).",
  AccessDenied:
    "Akun SSO Anda tidak memiliki izin akses atau role tidak terdaftar untuk Modul Magang.",
  OAuthSignin:
    "Gagal memulai otorisasi ke server SSO SACIBIRU. Periksa konfigurasi SSO_URL dan SSO_CLIENT_ID.",
  OAuthCallback:
    "Gagal memproses callback dari SSO SACIBIRU. Pastikan SSO_REDIRECT_URI dan NEXTAUTH_URL sesuai dengan domain Vercel serta terdaftar di SSO.",
};

export default async function AksesDitolakPage({
  searchParams,
}: AksesDitolakPageProps) {
  const params = await searchParams;
  const session = await getAuthSession().catch(() => null);

  const hasActiveModuleSession = Boolean(
    session?.user && session.error !== "RefreshAccessTokenError",
  );
  const roleDashboardHref =
    hasActiveModuleSession && session?.user
      ? getDefaultDashboardByRole(session.user.role)
      : safeReturnPath(params.from, "/mahasiswa");

  const ssoErrorCode = params.error?.trim() ?? "";
  const ssoErrorDetail = ssoErrorCode
    ? (SSO_ERROR_MESSAGES[ssoErrorCode] ??
      `Terjadi kendala autentikasi SSO (${ssoErrorCode}).`)
    : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-8 sm:py-12">
      <section className="rounded-2xl border border-transparent bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <StatusBadge tone="danger">
          {ssoErrorDetail ? "Gagal Autentikasi SSO" : "403 · Akses Ditolak"}
        </StatusBadge>
        <h1 className="mt-4 font-heading text-xl font-bold text-brand-ink sm:text-2xl dark:text-slate-100">
          {ssoErrorDetail
            ? "Proses masuk SSO SACIBIRU belum berhasil"
            : "Peran akun tidak diizinkan untuk halaman ini"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-brand-muted dark:text-slate-400">
          {ssoErrorDetail ??
            "Modul Magang hanya dapat diakses sesuai hak peran masing-masing (Mahasiswa, Dosen, Kaprodi, atau Admin). Jika browser Anda masih menyimpan sesi akun lain di SSO SACIBIRU, silakan ganti akun terlebih dahulu."}
        </p>

        {ssoErrorCode ? (
          <p className="mt-3 break-all rounded-xl bg-slate-100 px-3 py-2 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Kode error: {ssoErrorCode}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {hasActiveModuleSession ? (
            <Link
              href={roleDashboardHref}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#010199] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 sm:w-auto"
            >
              Buka Ruang Kerja Peran Saya
            </Link>
          ) : (
            <Link
              href="/sso/login"
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#010199] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 sm:w-auto"
            >
              Coba Login Ulang
            </Link>
          )}

          <SwitchSsoAccountButton className="w-full sm:w-auto" />
        </div>
      </section>
    </main>
  );
}
