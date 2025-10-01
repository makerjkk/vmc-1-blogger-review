'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Calendar, CheckCircle, XCircle, Clock, Filter, Home } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser-client';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';

type ApplicationStatus = 'pending' | 'selected' | 'rejected';

type Application = {
  id: string;
  motivation: string;
  visit_date: string;
  status: ApplicationStatus;
  created_at: string;
  campaign_id: string;
  campaigns: {
    id: string;
    title: string;
    description: string;
    status: string;
    start_date: string;
    end_date: string;
  };
};

type ApplicationsResponse = {
  applications: Application[];
};

/**
 * 지원 상태 한글 매핑
 */
const STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: '신청완료',
  selected: '선정',
  rejected: '반려',
};

/**
 * 지원 상태 색상 매핑
 */
const STATUS_VARIANTS: Record<ApplicationStatus, 'default' | 'secondary' | 'destructive'> = {
  pending: 'secondary',
  selected: 'default',
  rejected: 'destructive',
};

/**
 * 지원 상태 아이콘
 */
const getStatusIcon = (status: ApplicationStatus) => {
  switch (status) {
    case 'pending':
      return <Clock className="h-4 w-4" />;
    case 'selected':
      return <CheckCircle className="h-4 w-4" />;
    case 'rejected':
      return <XCircle className="h-4 w-4" />;
  }
};

/**
 * 내 지원 목록 페이지 (인플루언서 전용)
 * - 본인이 지원한 체험단 목록 표시
 * - 지원일 최신순 정렬
 * - 상태별 Badge 표시
 */
export default function ApplicationsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useCurrentUser();
  const { toast } = useToast();

  const [applications, setApplications] = useState<Application[]>([]);
  const [filteredApplications, setFilteredApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');
  const [userRole, setUserRole] = useState<string | null>(null);

  // 사용자 역할 확인
  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const fetchUserRole = async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data: profileData } = await (supabase
          .from('profiles') as any)
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle();

        if (profileData) {
          setUserRole(profileData.role);
        }
      } catch (error) {
        console.error('[Applications] Failed to fetch user role:', error);
      }
    };

    fetchUserRole();
  }, [isAuthenticated, user]);

  // 권한 확인 및 리디렉션
  useEffect(() => {
    if (isAuthLoading) return;

    if (!isAuthenticated || !user) {
      toast({
        title: '로그인 필요',
        description: '내 지원 목록을 보기 위해 로그인이 필요합니다.',
        variant: 'destructive',
      });
      router.replace('/login?redirectTo=/applications');
      return;
    }

    // 광고주는 접근 불가
    if (userRole === 'advertiser') {
      toast({
        title: '접근 불가',
        description: '광고주는 접근할 수 없는 페이지입니다.',
        variant: 'destructive',
      });
      router.replace('/');
    }
  }, [isAuthenticated, user, isAuthLoading, userRole, router, toast]);

  // 지원 목록 로드 - Supabase Browser Client 직접 사용
  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const fetchApplications = async () => {
      try {
        setIsLoading(true);
        setError(null);

        console.log('[Applications] Fetching my applications...');
        const supabase = getSupabaseBrowserClient();

        // 인플루언서 프로필 조회
        const { data: influencerProfile } = await (supabase
          .from('influencer_profiles') as any)
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle();

        if (!influencerProfile) {
          setError('인플루언서 프로필을 먼저 등록해주세요.');
          setIsLoading(false);
          return;
        }

        // 지원 목록 조회 (campaigns와 JOIN)
        const { data: applications, error } = await (supabase
          .from('applications') as any)
          .select(`
            id,
            motivation,
            visit_date,
            status,
            created_at,
            campaign_id,
            campaigns (
              id,
              title,
              description,
              status,
              start_date,
              end_date
            )
          `)
          .eq('influencer_id', influencerProfile.id)
          .order('created_at', { ascending: false });

        if (error) {
          throw new Error(error.message || '지원 목록을 불러오는 중 오류가 발생했습니다.');
        }

        console.log('[Applications] Applications loaded:', applications?.length || 0);
        const loadedApplications = applications || [];
        setApplications(loadedApplications);
        setFilteredApplications(loadedApplications);
      } catch (err) {
        console.error('[Applications] Failed to load applications:', err);
        const errorMessage =
          err instanceof Error ? err.message : '지원 목록을 불러오는 중 오류가 발생했습니다.';
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    fetchApplications();
  }, [isAuthenticated, user]);

  // 상태 필터 적용
  useEffect(() => {
    if (statusFilter === 'all') {
      setFilteredApplications(applications);
    } else {
      setFilteredApplications(applications.filter((app) => app.status === statusFilter));
    }
  }, [statusFilter, applications]);

  // 필터 변경 핸들러
  const handleFilterChange = useCallback((filter: ApplicationStatus | 'all') => {
    setStatusFilter(filter);
  }, []);

  // 홈으로 이동
  const handleGoHome = useCallback(() => {
    router.push('/');
  }, [router]);

  // 로딩 상태
  if (isAuthLoading || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500">로딩 중...</p>
      </div>
    );
  }

  // 로그인 안 됨 (리디렉션 중)
  if (!isAuthenticated || !user) {
    return null;
  }

  // 에러 상태 - 프로필 미등록
  if (error && error.includes('프로필')) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
        <p className="text-slate-700">{error}</p>
        <Button onClick={() => router.push('/onboarding/influencer')}>
          프로필 등록하러 가기
        </Button>
      </div>
    );
  }

  // 기타 에러
  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
        <p className="text-red-500">{error}</p>
        <Button onClick={() => window.location.reload()} variant="outline">
          다시 시도
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="mx-auto max-w-6xl px-6 py-8">
        {/* 헤더 */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">내 지원 목록</h1>
              <p className="mt-2 text-slate-600">
                내가 지원한 체험단의 현황을 확인하세요
              </p>
            </div>
            <Button onClick={handleGoHome} variant="outline" size="lg">
              <Home className="mr-2 h-5 w-5" />
              홈으로
            </Button>
          </div>
        </div>

        {/* 상태 필터 */}
        {applications.length > 0 && (
          <Card className="mb-6 border-slate-200">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-sm text-slate-600 mb-3">
                <Filter className="h-4 w-4" />
                <span className="font-medium">상태별 필터</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => handleFilterChange('all')}
                  variant={statusFilter === 'all' ? 'default' : 'outline'}
                  size="sm"
                >
                  전체 ({applications.length})
                </Button>
                <Button
                  onClick={() => handleFilterChange('pending')}
                  variant={statusFilter === 'pending' ? 'default' : 'outline'}
                  size="sm"
                >
                  신청완료 ({applications.filter((a) => a.status === 'pending').length})
                </Button>
                <Button
                  onClick={() => handleFilterChange('selected')}
                  variant={statusFilter === 'selected' ? 'default' : 'outline'}
                  size="sm"
                >
                  선정 ({applications.filter((a) => a.status === 'selected').length})
                </Button>
                <Button
                  onClick={() => handleFilterChange('rejected')}
                  variant={statusFilter === 'rejected' ? 'default' : 'outline'}
                  size="sm"
                >
                  반려 ({applications.filter((a) => a.status === 'rejected').length})
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 빈 목록 (전체) */}
        {applications.length === 0 && (
          <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
            <p className="text-slate-500">아직 지원한 체험단이 없습니다</p>
            <Button onClick={handleGoHome}>
              체험단 둘러보기
            </Button>
          </div>
        )}

        {/* 빈 목록 (필터링 결과) */}
        {applications.length > 0 && filteredApplications.length === 0 && (
          <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
            <Filter className="h-12 w-12 text-slate-300" />
            <p className="text-slate-500">해당 상태의 지원이 없습니다</p>
            <Button onClick={() => handleFilterChange('all')} variant="outline">
              전체 보기
            </Button>
          </div>
        )}

        {/* 지원 목록 */}
        {filteredApplications.length > 0 && (
          <div className="space-y-4">
            {filteredApplications.map((application) => {
              const campaign = application.campaigns;
              const applicationDate = new Date(application.created_at);
              const visitDate = new Date(application.visit_date);

              return (
                <Link
                  key={application.id}
                  href={`/campaigns/${campaign.id}`}
                  className="block transition-transform hover:scale-[1.01]"
                >
                  <Card className="border-slate-200 shadow-sm transition-shadow hover:shadow-md">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-xl">
                            {campaign.title}
                          </CardTitle>
                          <CardDescription className="mt-1">
                            {campaign.description}
                          </CardDescription>
                        </div>
                        <Badge
                          variant={STATUS_VARIANTS[application.status]}
                          className="ml-4 flex items-center gap-1"
                        >
                          {getStatusIcon(application.status)}
                          {STATUS_LABELS[application.status]}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {/* 지원일 */}
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Calendar className="h-4 w-4" />
                        <span>
                          지원일: {format(applicationDate, 'yyyy년 MM월 dd일', { locale: ko })}
                        </span>
                      </div>

                      {/* 방문 예정일 */}
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Calendar className="h-4 w-4" />
                        <span>
                          방문 예정일: {format(visitDate, 'yyyy년 MM월 dd일', { locale: ko })}
                        </span>
                      </div>

                      {/* 각오 한마디 */}
                      <div className="rounded-md bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-slate-700">각오 한마디</p>
                        <p className="mt-1 text-sm text-slate-600 line-clamp-2">
                          {application.motivation}
                        </p>
                      </div>

                      {/* 선정 시 추가 안내 */}
                      {application.status === 'selected' && (
                        <div className="rounded-md bg-green-50 border border-green-200 p-3">
                          <p className="text-sm font-semibold text-green-800">
                            🎉 축하합니다! 체험단에 선정되었습니다
                          </p>
                          <p className="mt-1 text-xs text-green-700">
                            방문 예정일에 맞춰 체험하시고 리뷰를 작성해주세요
                          </p>
                        </div>
                      )}

                      {/* 반려 시 안내 */}
                      {application.status === 'rejected' && (
                        <div className="rounded-md bg-red-50 border border-red-200 p-3">
                          <p className="text-sm text-red-700">
                            아쉽게도 이번에는 선정되지 않았습니다
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}

        {/* 통계 정보 */}
        {applications.length > 0 && (
          <Card className="mt-8 border-blue-200 bg-blue-50">
            <CardContent className="pt-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-900">
                    {applications.length}
                  </p>
                  <p className="text-sm text-blue-700">총 지원</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-700">
                    {applications.filter((a) => a.status === 'selected').length}
                  </p>
                  <p className="text-sm text-green-600">선정</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-slate-600">
                    {applications.filter((a) => a.status === 'pending').length}
                  </p>
                  <p className="text-sm text-slate-500">대기 중</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

