"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Suspense, useEffect, useRef } from "react";
import { safeReturnPath } from "@/utils/safe-return";

function SsoAutoRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasTriggeredRef = useRef(false);

  const errorParam = searchParams.get("error");
  const callbackUrl = safeReturnPath(searchParams.get("callbackUrl"), "/");

  useEffect(() => {
    if (hasTriggeredRef.current) {
      return;
    }
    hasTriggeredRef.current = true;

    if (errorParam) {
      router.replace(`/akses-ditolak?error=${encodeURIComponent(errorParam)}`);
      return;
    }

    void signIn("sacibiru", { callbackUrl });
  }, [callbackUrl, errorParam, router]);

  return <main className="min-h-dvh bg-brand-canvas dark:bg-slate-950" />;
}

export default function SsoLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-dvh bg-brand-canvas dark:bg-slate-950" />
      }
    >
      <SsoAutoRedirectContent />
    </Suspense>
  );
}
