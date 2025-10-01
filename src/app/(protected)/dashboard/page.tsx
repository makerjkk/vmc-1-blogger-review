"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/features/auth/hooks/useCurrentUser";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Store, Home } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";

type DashboardPageProps = {
  params: Promise<Record<string, never>>;
};

/**
 * 대시보드 페이지
 * - 역할별 메뉴 표시
 */
export default function DashboardPage({ params }: DashboardPageProps) {
  void params;
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useCurrentUser();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isLoadingRole, setIsLoadingRole] = useState(true);

  // 사용자 역할 조회 (Supabase Browser Client 사용)
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setIsLoadingRole(false);
      return;
    }

    const fetchRole = async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle<{ role: string }>();

        if (error || !data) {
          console.error('Failed to fetch role:', error);
          setUserRole(null);
        } else {
          setUserRole(data.role);
        }
      } catch (error) {
        console.error('Error fetching role:', error);
        setUserRole(null);
      } finally {
        setIsLoadingRole(false);
      }
    };

    fetchRole();
  }, [isAuthenticated, user]);

  const handleGoToLogin = useCallback(() => {
    router.push('/login');
  }, [router]);

  if (isLoading || isLoadingRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500">로딩 중...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
        <p className="text-slate-600">로그인이 필요합니다</p>
        <Button onClick={handleGoToLogin}>로그인하기</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="mx-auto max-w-4xl px-6 py-16">
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">대시보드</h1>
              <p className="text-slate-600">
                {user.email} 님, 환영합니다.
              </p>
            </div>
            <Button onClick={() => router.push('/')} variant="outline" size="lg">
              <Home className="mr-2 h-5 w-5" />
              홈으로
            </Button>
          </div>
        </header>

        {/* 역할을 확인할 수 없는 경우 - 두 메뉴 모두 표시 */}
        {!userRole && (
          <>
            <div className="grid gap-6 md:grid-cols-2">
              <Link href="/applications">
                <Card className="cursor-pointer border-slate-200 shadow-sm transition-all hover:scale-105 hover:shadow-md">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-blue-100 p-3">
                        <Users className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <CardTitle>내 지원 목록</CardTitle>
                        <CardDescription>인플루언서 메뉴</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-slate-600">
                      내가 지원한 체험단의 현황을 확인하세요
                    </p>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/campaigns/manage">
                <Card className="cursor-pointer border-slate-200 shadow-sm transition-all hover:scale-105 hover:shadow-md">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-green-100 p-3">
                        <Store className="h-6 w-6 text-green-600" />
                      </div>
                      <div>
                        <CardTitle>체험단 관리</CardTitle>
                        <CardDescription>광고주 메뉴</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-slate-600">
                      내가 등록한 체험단을 관리하세요
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </div>

            <Card className="mt-8 border-blue-200 bg-blue-50">
              <CardContent className="pt-6">
                <p className="text-sm text-blue-900">
                  💡 <strong>Tip:</strong> 인플루언서는 &ldquo;내 지원 목록&rdquo;을, 광고주는 &ldquo;체험단 관리&rdquo;를 사용하세요.
                </p>
              </CardContent>
            </Card>
          </>
        )}

        {/* 인플루언서 전용 메뉴 */}
        {userRole === 'influencer' && (
          <>
            <Link href="/applications">
              <Card className="cursor-pointer border-blue-200 shadow-md transition-all hover:scale-105 hover:shadow-lg">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-blue-100 p-4">
                      <Users className="h-8 w-8 text-blue-600" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl">내 지원 목록</CardTitle>
                      <CardDescription>인플루언서 대시보드</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-700">
                    내가 지원한 체험단의 현황을 확인하고 관리하세요
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Card className="mt-8 border-blue-200 bg-blue-50">
              <CardContent className="pt-6">
                <p className="text-sm text-blue-900">
                  💡 <strong>Tip:</strong> 모집 중인 체험단은 홈 페이지에서 확인할 수 있습니다.
                </p>
              </CardContent>
            </Card>
          </>
        )}

        {/* 광고주 전용 메뉴 */}
        {userRole === 'advertiser' && (
          <>
            <Link href="/campaigns/manage">
              <Card className="cursor-pointer border-green-200 shadow-md transition-all hover:scale-105 hover:shadow-lg">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-green-100 p-4">
                      <Store className="h-8 w-8 text-green-600" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl">체험단 관리</CardTitle>
                      <CardDescription>광고주 대시보드</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-700">
                    내가 등록한 체험단을 관리하고 지원자를 선정하세요
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Card className="mt-8 border-green-200 bg-green-50">
              <CardContent className="pt-6">
                <p className="text-sm text-green-900">
                  💡 <strong>Tip:</strong> 신규 체험단 등록, 모집 종료, 체험단 선정 기능을 사용하실 수 있습니다.
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
