"use client";

import { useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { useCurrentUser } from "@/features/auth/hooks/useCurrentUser";
import { CampaignList } from "@/features/campaigns/components/campaign-list";

export default function Home() {
  const { user, isAuthenticated, isLoading, refresh } = useCurrentUser();
  const router = useRouter();

  const handleSignOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    await refresh();
    router.replace("/");
  }, [refresh, router]);

  const authActions = useMemo(() => {
    if (isLoading) {
      return (
        <span className="text-sm text-slate-300">세션 확인 중...</span>
      );
    }

    if (isAuthenticated && user) {
    return (
      <div className="flex items-center gap-3 text-sm text-slate-700">
        <span className="truncate">{user.email ?? "알 수 없는 사용자"}</span>
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard"
            className="rounded-md border border-slate-300 px-3 py-1 transition hover:border-slate-400 hover:bg-slate-50"
          >
            대시보드
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1 text-white transition hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            로그아웃
          </button>
        </div>
      </div>
    );
    }

    return (
      <div className="flex items-center gap-3 text-sm">
        <Link
          href="/login"
          className="rounded-md border border-slate-300 px-3 py-1 text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
        >
          로그인
        </Link>
        <Link
          href="/signup"
          className="rounded-md bg-slate-900 px-3 py-1 text-white transition hover:bg-slate-800"
        >
          회원가입
        </Link>
      </div>
    );
  }, [handleSignOut, isAuthenticated, isLoading, user]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-16">
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <div className="text-sm font-medium text-slate-700">
            블로그 체험단 플랫폼
          </div>
          {authActions}
        </div>
        <header className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
            모집 중인 체험단
          </h1>
          <p className="max-w-3xl text-base text-slate-600 md:text-lg">
            다양한 체험단에 지원하고 새로운 경험을 만들어보세요.
          </p>
        </header>

        <section>
          <CampaignList />
        </section>
      </div>
    </main>
  );
}
