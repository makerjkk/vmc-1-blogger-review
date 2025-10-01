'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import {
  ArrowLeft,
  Calendar,
  Users,
  Gift,
  Target,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser-client';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import type { Campaign } from '@/features/campaigns/lib/dto';

type ManagePageProps = {
  params: Promise<{ id: string }>;
};

type Application = {
  id: string;
  motivation: string;
  visit_date: string;
  status: 'pending' | 'selected' | 'rejected';
  created_at: string;
  influencer_id: string;
  influencer_profiles: {
    user_id: string;
    profiles: {
      name: string;
      email: string;
    };
  };
};

type ManageResponse = {
  campaign: Campaign;
  applications: Application[];
};

/**
 * 상태 한글 매핑
 */
const STATUS_LABELS: Record<string, string> = {
  pending: '대기 중',
  selected: '선정',
  rejected: '반려',
};

/**
 * 상태 아이콘
 */
const getStatusIcon = (status: string) => {
  switch (status) {
    case 'pending':
      return <Clock className="h-4 w-4" />;
    case 'selected':
      return <CheckCircle className="h-4 w-4" />;
    case 'rejected':
      return <XCircle className="h-4 w-4" />;
    default:
      return null;
  }
};

/**
 * 광고주 체험단 상세 관리 페이지
 * - 체험단 정보 + 지원자 목록
 * - 모집 종료 기능
 * - 체험단 선정 기능
 */
export default function CampaignManagePage({ params }: ManagePageProps) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useCurrentUser();
  const { toast } = useToast();

  const [campaignId, setCampaignId] = useState<string>('');
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 모집 종료 Dialog
  const [showCloseDialog, setShowCloseDialog] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // 선정 Dialog
  const [showSelectDialog, setShowSelectDialog] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isSelecting, setIsSelecting] = useState(false);

  // params 비동기 처리
  useEffect(() => {
    params.then((p) => {
      setCampaignId(p.id);
    });
  }, [params]);

  // 권한 확인
  useEffect(() => {
    if (isAuthLoading) return;

    if (!isAuthenticated || !user) {
      toast({
        title: '로그인 필요',
        description: '체험단 관리를 위해 로그인이 필요합니다.',
        variant: 'destructive',
      });
      router.replace('/login?redirectTo=/campaigns/manage');
    }
  }, [isAuthenticated, user, isAuthLoading, router, toast]);

  // 데이터 로드
  const fetchData = useCallback(async () => {
    if (!campaignId || !isAuthenticated || !user) return;

    try {
      setIsLoading(true);
      setError(null);

      console.log('[Campaign Manage] Fetching campaign and applications (browser client):', campaignId);
      const supabase = getSupabaseBrowserClient();

      // 1) 광고주 프로필 확인
      const { data: advertiserProfile, error: profileError } = await (supabase
        .from('advertiser_profiles') as any)
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profileError) throw new Error(profileError.message);
      if (!advertiserProfile) {
        throw new Error('광고주 프로필이 필요합니다.');
      }

      // 2) 캠페인 권한 확인 포함 조회
      const { data: campaignRow, error: campaignError } = await (supabase
        .from('campaigns') as any)
        .select('*')
        .eq('id', campaignId)
        .eq('advertiser_id', advertiserProfile.id)
        .maybeSingle();

      if (campaignError) throw new Error(campaignError.message);
      if (!campaignRow) {
        throw new Error('체험단을 찾을 수 없거나 권한이 없습니다.');
      }

      // 3) 지원자 목록 (프로필 조인)
      const { data: apps, error: appsError } = await (supabase
        .from('applications') as any)
        .select(`
          id,
          motivation,
          visit_date,
          status,
          created_at,
          influencer_id,
          influencer_profiles!inner (
            user_id,
            profiles!inner (
              name,
              email
            )
          )
        `)
        .eq('campaign_id', campaignId)
        .order('created_at', { ascending: false });

      if (appsError) throw new Error(appsError.message);

      setCampaign(campaignRow);
      setApplications(apps || []);
    } catch (err) {
      console.error('[Campaign Manage] Failed to load data (browser):', err);
      const errorMessage =
        err instanceof Error ? err.message : '데이터를 불러오는 중 오류가 발생했습니다.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [campaignId, isAuthenticated, user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 뒤로가기
  const handleGoBack = useCallback(() => {
    router.push('/campaigns/manage');
  }, [router]);

  // 모집 종료
  const handleCloseCampaign = useCallback(async () => {
    if (!campaignId || !user) return;

    try {
      setIsClosing(true);
      const supabase = getSupabaseBrowserClient();

      // status가 recruiting인 경우에만 업데이트
      const { error: updateError } = await (supabase
        .from('campaigns') as any)
        .update({ status: 'closed' })
        .eq('id', campaignId)
        .eq('status', 'recruiting');

      if (updateError) throw new Error(updateError.message);

      toast({ title: '모집 종료 완료', description: '체험단 모집이 종료되었습니다.' });
      setShowCloseDialog(false);
      fetchData();
    } catch (error) {
      console.error('[Campaign Manage] Failed to close campaign (browser):', error);
      const errorMessage =
        error instanceof Error ? error.message : '모집 종료 처리 중 오류가 발생했습니다.';

      toast({ title: '모집 종료 실패', description: errorMessage, variant: 'destructive' });
    } finally {
      setIsClosing(false);
    }
  }, [campaignId, user, toast, fetchData]);

  // 체험단 선정
  const handleSelectApplications = useCallback(async () => {
    if (!campaignId || !campaign) return;

    if (selectedIds.length !== campaign.recruit_count) {
      toast({
        title: '선정 인원 오류',
        description: `모집 인원(${campaign.recruit_count}명)만큼 정확히 선택해주세요.`,
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsSelecting(true);
      const supabase = getSupabaseBrowserClient();

      // 1) 선정된 지원자 업데이트
      const { error: selectedError } = await (supabase
        .from('applications') as any)
        .update({ status: 'selected' })
        .in('id', selectedIds)
        .eq('campaign_id', campaignId)
        .eq('status', 'pending');
      if (selectedError) throw new Error(selectedError.message);

      // 2) 나머지 pending → rejected (uuid 리스트는 따옴표 없이 전달)
      const idList = selectedIds.join(',');
      const { error: rejectedError } = await (supabase
        .from('applications') as any)
        .update({ status: 'rejected' })
        .eq('campaign_id', campaignId)
        .eq('status', 'pending')
        .not('id', 'in', `(${idList})`);
      if (rejectedError) throw new Error(rejectedError.message);

      // 3) 캠페인 상태 완료
      const { error: campaignUpdateError } = await (supabase
        .from('campaigns') as any)
        .update({ status: 'completed' })
        .eq('id', campaignId);
      if (campaignUpdateError) throw new Error(campaignUpdateError.message);

      toast({ title: '선정 완료! 🎉', description: '체험단 선정이 완료되었습니다.' });
      setShowSelectDialog(false);
      setSelectedIds([]);
      fetchData();
    } catch (error) {
      console.error('[Campaign Manage] Failed to select applications (browser):', error);
      const errorMessage =
        error instanceof Error ? error.message : '선정 처리 중 오류가 발생했습니다.';
      toast({ title: '선정 실패', description: errorMessage, variant: 'destructive' });
    } finally {
      setIsSelecting(false);
    }
  }, [campaignId, campaign, selectedIds, toast, fetchData]);

  // 선택 토글
  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  // 로딩 상태
  if (isAuthLoading || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500">로딩 중...</p>
      </div>
    );
  }

  // 로그인 안 됨
  if (!isAuthenticated || !user) {
    return null;
  }

  // 에러 상태
  if (error || !campaign) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
        <p className="text-red-500">{error || '체험단을 찾을 수 없습니다.'}</p>
        <Button onClick={handleGoBack} variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          목록으로 돌아가기
        </Button>
      </div>
    );
  }

  const startDate = new Date(campaign.start_date);
  const endDate = new Date(campaign.end_date);
  const pendingApplications = applications.filter((a) => a.status === 'pending');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="mx-auto max-w-6xl px-6 py-8">
        {/* 뒤로가기 버튼 */}
        <Button onClick={handleGoBack} variant="ghost" className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          체험단 관리로 돌아가기
        </Button>

        <div className="space-y-6">
          {/* 헤더 카드 */}
          <Card className="border-slate-200 shadow-md">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-3xl font-bold text-slate-900">
                    {campaign.title}
                  </CardTitle>
                  <CardDescription className="mt-2 text-base">
                    {campaign.description}
                  </CardDescription>
                </div>
                {campaign.status === 'recruiting' && (
                  <Badge variant="default" className="ml-4">
                    모집 중
                  </Badge>
                )}
                {campaign.status === 'closed' && (
                  <Badge variant="secondary" className="ml-4">
                    모집 종료
                  </Badge>
                )}
                {campaign.status === 'completed' && (
                  <Badge variant="outline" className="ml-4">
                    선정 완료
                  </Badge>
                )}
              </div>
            </CardHeader>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            {/* 모집 정보 */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">모집 정보</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <Calendar className="mt-1 h-5 w-5 text-slate-500" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-700">모집 기간</p>
                    <p className="text-slate-600">
                      {format(startDate, 'yyyy년 MM월 dd일', { locale: ko })} ~<br />
                      {format(endDate, 'yyyy년 MM월 dd일', { locale: ko })}
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="flex items-start gap-3">
                  <Users className="mt-1 h-5 w-5 text-slate-500" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-700">모집 인원</p>
                    <p className="text-slate-600">{campaign.recruit_count}명</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 지원 현황 */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">지원 현황</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">총 지원자</span>
                  <span className="font-semibold">{applications.length}명</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">대기 중</span>
                  <span className="font-semibold text-slate-700">{pendingApplications.length}명</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">선정됨</span>
                  <span className="font-semibold text-green-600">
                    {applications.filter((a) => a.status === 'selected').length}명
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">반려됨</span>
                  <span className="font-semibold text-red-600">
                    {applications.filter((a) => a.status === 'rejected').length}명
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* 제공 혜택 */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Gift className="h-5 w-5 text-blue-600" />
                  제공 혜택
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-slate-700">{campaign.benefits}</p>
              </CardContent>
            </Card>

            {/* 미션 */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Target className="h-5 w-5 text-orange-600" />
                  미션
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-slate-700">{campaign.mission}</p>
              </CardContent>
            </Card>
          </div>

          {/* 지원자 목록 */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">지원자 목록</CardTitle>
                <div className="flex gap-2">
                  {/* 모집 종료 버튼 */}
                  {campaign.status === 'recruiting' && (
                    <Button
                      onClick={() => setShowCloseDialog(true)}
                      variant="outline"
                    >
                      모집 종료
                    </Button>
                  )}

                  {/* 체험단 선정 버튼 */}
                  {campaign.status === 'closed' && pendingApplications.length > 0 && (
                    <Button onClick={() => setShowSelectDialog(true)}>
                      체험단 선정
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {applications.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  아직 지원자가 없습니다
                </div>
              ) : (
                <div className="space-y-3">
                  {applications.map((application) => {
                    const profile = application.influencer_profiles.profiles;
                    const applicationDate = new Date(application.created_at);
                    const visitDate = new Date(application.visit_date);

                    return (
                      <div
                        key={application.id}
                        className="rounded-lg border border-slate-200 p-4 hover:bg-slate-50"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-slate-900">{profile.name}</p>
                              <Badge
                                variant={
                                  application.status === 'selected'
                                    ? 'default'
                                    : application.status === 'rejected'
                                    ? 'destructive'
                                    : 'secondary'
                                }
                                className="flex items-center gap-1"
                              >
                                {getStatusIcon(application.status)}
                                {STATUS_LABELS[application.status]}
                              </Badge>
                            </div>
                            
                            <p className="text-sm text-slate-600">{profile.email}</p>
                            
                            <div className="flex gap-4 text-xs text-slate-500">
                              <span>
                                지원일: {format(applicationDate, 'yyyy.MM.dd', { locale: ko })}
                              </span>
                              <span>
                                방문 예정: {format(visitDate, 'yyyy.MM.dd', { locale: ko })}
                              </span>
                            </div>

                            <div className="rounded-md bg-slate-100 p-2">
                              <p className="text-xs font-semibold text-slate-700">각오 한마디</p>
                              <p className="mt-1 text-sm text-slate-600">
                                {application.motivation}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* 모집 종료 확인 Dialog */}
        <Dialog open={showCloseDialog} onOpenChange={setShowCloseDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>모집 종료 확인</DialogTitle>
              <DialogDescription>
                모집을 종료하시겠습니까? 종료 후에는 새로운 지원을 받을 수 없습니다.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="text-sm text-slate-600">
                현재 지원자: <span className="font-semibold">{applications.length}명</span>
              </p>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowCloseDialog(false)}
                disabled={isClosing}
              >
                취소
              </Button>
              <Button onClick={handleCloseCampaign} disabled={isClosing}>
                {isClosing ? '처리 중...' : '모집 종료'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 체험단 선정 Dialog */}
        <Dialog open={showSelectDialog} onOpenChange={setShowSelectDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>체험단 선정</DialogTitle>
              <DialogDescription>
                모집 인원({campaign.recruit_count}명)만큼 선정해주세요
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-4">
              <div className="rounded-lg bg-blue-50 p-3">
                <p className="text-sm text-blue-900">
                  선택한 인원: <span className="font-bold">{selectedIds.length}</span> /{' '}
                  {campaign.recruit_count}명
                </p>
              </div>

              <div className="space-y-2">
                {pendingApplications.map((application) => {
                  const profile = application.influencer_profiles.profiles;
                  const isSelected = selectedIds.includes(application.id);

                  return (
                    <div
                      key={application.id}
                      className={`cursor-pointer rounded-lg border p-3 transition ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                      onClick={() => handleToggleSelect(application.id)}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => handleToggleSelect(application.id)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <p className="font-semibold text-slate-900">{profile.name}</p>
                          <p className="text-sm text-slate-600 line-clamp-2">
                            {application.motivation}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {pendingApplications.length === 0 && (
                <p className="py-8 text-center text-slate-500">선정 가능한 지원자가 없습니다</p>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowSelectDialog(false);
                  setSelectedIds([]);
                }}
                disabled={isSelecting}
              >
                취소
              </Button>
              <Button
                onClick={handleSelectApplications}
                disabled={
                  isSelecting ||
                  selectedIds.length !== campaign.recruit_count ||
                  pendingApplications.length === 0
                }
              >
                {isSelecting ? '처리 중...' : '선정 완료'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

