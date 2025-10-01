'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Plus, Calendar, Users, Home } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/remote/api-client';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser-client';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import type { Campaign } from '@/features/campaigns/lib/dto';
import Link from 'next/link';

type MyCampaignsResponse = {
  campaigns: Campaign[];
};

/**
 * 캠페인 생성 폼 스키마
 */
const CreateCampaignFormSchema = z.object({
  title: z
    .string()
    .min(5, '제목은 최소 5자 이상이어야 합니다.')
    .max(100, '제목은 최대 100자까지 입력 가능합니다.'),
  description: z
    .string()
    .min(10, '설명은 최소 10자 이상이어야 합니다.')
    .max(2000, '설명은 최대 2000자까지 입력 가능합니다.'),
  benefits: z
    .string()
    .min(10, '혜택은 최소 10자 이상이어야 합니다.')
    .max(500, '혜택은 최대 500자까지 입력 가능합니다.'),
  mission: z
    .string()
    .min(10, '미션은 최소 10자 이상이어야 합니다.')
    .max(500, '미션은 최대 500자까지 입력 가능합니다.'),
  recruitCount: z
    .number({ invalid_type_error: '숫자를 입력해주세요.' })
    .int('정수를 입력해주세요.')
    .positive('1명 이상이어야 합니다.'),
  startDate: z.string().min(1, '시작일을 선택해주세요.'),
  endDate: z.string().min(1, '종료일을 선택해주세요.'),
}).refine(
  (data) => {
    if (!data.startDate || !data.endDate) return true;
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    return end >= start;
  },
  {
    message: '종료일은 시작일과 같거나 이후여야 합니다.',
    path: ['endDate'],
  }
);

type CreateCampaignFormData = z.infer<typeof CreateCampaignFormSchema>;

/**
 * 상태 한글 매핑
 */
const STATUS_LABELS: Record<string, string> = {
  recruiting: '모집 중',
  closed: '모집 종료',
  completed: '선정 완료',
};

/**
 * 상태 색상 매핑
 */
const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'outline'> = {
  recruiting: 'default',
  closed: 'secondary',
  completed: 'outline',
};

/**
 * 광고주 체험단 관리 페이지
 * - 내가 등록한 체험단 목록 표시
 * - 신규 체험단 등록 (Dialog)
 * - 광고주 전용
 */
export default function CampaignManagePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useCurrentUser();
  const { toast } = useToast();

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [applicationStatsByCampaign, setApplicationStatsByCampaign] = useState<Record<string, { pending: number; selected: number; rejected: number }>>({});

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm<CreateCampaignFormData>({
    resolver: zodResolver(CreateCampaignFormSchema),
    mode: 'onChange',
    defaultValues: {
      title: '',
      description: '',
      benefits: '',
      mission: '',
      recruitCount: 1,
      startDate: '',
      endDate: '',
    },
  });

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
        console.error('[Campaign Manage] Failed to fetch user role:', error);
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
        description: '체험단 관리를 위해 로그인이 필요합니다.',
        variant: 'destructive',
      });
      router.replace('/login?redirectTo=/campaigns/manage');
      return;
    }

    // 인플루언서는 접근 불가
    if (userRole === 'influencer') {
      toast({
        title: '접근 불가',
        description: '인플루언서는 접근할 수 없는 페이지입니다.',
        variant: 'destructive',
      });
      router.replace('/');
    }
  }, [isAuthenticated, user, isAuthLoading, userRole, router, toast]);

  // 캠페인 목록 로드 (Browser Client 직접 사용)
  const fetchCampaigns = useCallback(async () => {
    if (!isAuthenticated || !user) return;

    try {
      setIsLoading(true);
      setError(null);

      console.log('[Campaign Manage] Fetching my campaigns...');
      const supabase = getSupabaseBrowserClient();

      // 1. 광고주 프로필 조회
      const { data: advertiserProfile, error: profileError } = await (supabase
        .from('advertiser_profiles') as any)
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profileError) {
        throw new Error(profileError.message || '광고주 프로필 조회 중 오류가 발생했습니다.');
      }

      if (!advertiserProfile) {
        throw new Error('광고주 프로필이 등록되지 않았습니다.');
      }

      // 2. 해당 광고주의 캠페인 목록 조회
      const { data: campaigns, error: campaignsError } = await (supabase
        .from('campaigns') as any)
        .select('*')
        .eq('advertiser_id', advertiserProfile.id)
        .order('created_at', { ascending: false });

      if (campaignsError) {
        throw new Error(campaignsError.message || '체험단 목록을 불러오는 중 오류가 발생했습니다.');
      }

      console.log('[Campaign Manage] Campaigns loaded:', campaigns?.length || 0);
      const list = campaigns || [];
      setCampaigns(list);

      // 3. 각 캠페인별 지원자 상태 집계 로드
      if (list.length > 0) {
        const ids = list.map((c) => c.id);
        const { data: apps, error: appsError } = await (supabase
          .from('applications') as any)
          .select('campaign_id, status')
          .in('campaign_id', ids);

        if (appsError) {
          throw new Error(appsError.message || '지원 현황을 불러오는 중 오류가 발생했습니다.');
        }

        const stats: Record<string, { pending: number; selected: number; rejected: number }> = {};
        (apps || []).forEach((a: { campaign_id: string; status: string }) => {
          if (!stats[a.campaign_id]) {
            stats[a.campaign_id] = { pending: 0, selected: 0, rejected: 0 };
          }
          if (a.status === 'pending') stats[a.campaign_id].pending += 1;
          else if (a.status === 'selected') stats[a.campaign_id].selected += 1;
          else if (a.status === 'rejected') stats[a.campaign_id].rejected += 1;
        });
        setApplicationStatsByCampaign(stats);
      } else {
        setApplicationStatsByCampaign({});
      }
    } catch (err) {
      console.error('[Campaign Manage] Failed to load campaigns:', err);
      const errorMessage =
        err instanceof Error ? err.message : '체험단 목록을 불러오는 중 오류가 발생했습니다.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  // 홈으로 이동
  const handleGoHome = useCallback(() => {
    router.push('/');
  }, [router]);

  // Dialog 열기
  const handleOpenDialog = useCallback(() => {
    reset();
    setShowCreateDialog(true);
  }, [reset]);

  // Dialog 닫기
  const handleCloseDialog = useCallback(() => {
    setShowCreateDialog(false);
    reset();
  }, [reset]);

  // 체험단 등록 (Browser Client 직접 사용)
  const onSubmit = useCallback(
    async (data: CreateCampaignFormData) => {
      if (!user) {
        toast({
          variant: 'destructive',
          title: '로그인이 필요합니다',
          description: '다시 로그인해 주세요.',
        });
        router.push('/login');
        return;
      }

      try {
        setIsSubmitting(true);

        console.log('[Campaign Manage] Creating campaign:', data);
        const supabase = getSupabaseBrowserClient();

        // 1. 광고주 프로필 조회
        const { data: advertiserProfile, error: profileError } = await (supabase
          .from('advertiser_profiles') as any)
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle();

        if (profileError) {
          throw new Error(profileError.message || '광고주 프로필 조회 중 오류가 발생했습니다.');
        }

        if (!advertiserProfile) {
          throw new Error('광고주 프로필을 먼저 등록해주세요.');
        }

        // 2. 캠페인 생성
        const { error: insertError } = await (supabase
          .from('campaigns') as any)
          .insert({
            advertiser_id: advertiserProfile.id,
            title: data.title,
            description: data.description,
            benefits: data.benefits,
            mission: data.mission,
            recruit_count: data.recruitCount,
            start_date: data.startDate,
            end_date: data.endDate,
            status: 'recruiting',
          });

        if (insertError) {
          throw new Error(insertError.message || '체험단 등록 중 오류가 발생했습니다.');
        }

        toast({
          title: '체험단 등록 완료! 🎉',
          description: '새로운 체험단이 등록되었습니다.',
        });

        // Dialog 닫고 목록 갱신
        handleCloseDialog();
        fetchCampaigns();
      } catch (error) {
        console.error('[Campaign Manage] Campaign creation failed:', error);
        const errorMessage =
          error instanceof Error ? error.message : '체험단 등록 중 오류가 발생했습니다.';

        toast({
          title: '등록 실패',
          description: errorMessage,
          variant: 'destructive',
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [user, toast, router, handleCloseDialog, fetchCampaigns],
  );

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

  // 에러 상태 - 그래도 페이지는 보여주기
  // (광고주 프로필 미등록 또는 인증 실패일 수 있음)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="mx-auto max-w-6xl px-6 py-8">
        {/* 헤더 */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">체험단 관리</h1>
              <p className="mt-2 text-slate-600">
                내가 등록한 체험단을 관리하세요
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleGoHome} variant="outline" size="lg">
                <Home className="mr-2 h-5 w-5" />
                홈으로
              </Button>
              <Button onClick={handleOpenDialog} size="lg">
                <Plus className="mr-2 h-5 w-5" />
                신규 체험단 등록
              </Button>
            </div>
          </div>
        </div>

        {/* 에러 메시지 (있는 경우) */}
        {error && (
          <Card className="border-red-200 bg-red-50 mb-6">
            <CardContent className="pt-6">
              <p className="text-sm text-red-900">
                ⚠️ {error}
              </p>
              <p className="mt-2 text-xs text-red-700">
                광고주 프로필 등록이 필요할 수 있습니다. 체험단은 등록하실 수 있습니다.
              </p>
            </CardContent>
          </Card>
        )}

        {/* 빈 목록 */}
        {campaigns.length === 0 && !error && (
          <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
            <p className="text-slate-500">아직 등록한 체험단이 없습니다</p>
            <Button onClick={handleOpenDialog} size="lg">
              <Plus className="mr-2 h-5 w-5" />
              체험단 등록하기
            </Button>
          </div>
        )}
        
        {/* 에러 있고 목록 없을 때 */}
        {campaigns.length === 0 && error && (
          <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
            <p className="text-slate-500">먼저 광고주 프로필을 등록하거나, 체험단을 등록해보세요</p>
            <div className="flex gap-3">
              <Button onClick={() => window.location.href = '/onboarding/advertiser'} variant="outline">
                프로필 등록
              </Button>
              <Button onClick={handleOpenDialog} size="lg">
                <Plus className="mr-2 h-5 w-5" />
                체험단 등록하기
              </Button>
            </div>
          </div>
        )}

        {/* 체험단 목록 */}
        {campaigns.length > 0 && (
          <div className="space-y-4">
            {campaigns.map((campaign) => {
              const startDate = new Date(campaign.start_date);
              const endDate = new Date(campaign.end_date);

              return (
                <Link
                  key={campaign.id}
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
                          <CardDescription className="mt-1 line-clamp-2">
                            {campaign.description}
                          </CardDescription>
                        </div>
                        <Badge
                          variant={STATUS_VARIANTS[campaign.status] || 'secondary'}
                          className="ml-4"
                        >
                          {STATUS_LABELS[campaign.status] || campaign.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-3">
                      {/* 모집 기간 */}
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Calendar className="h-4 w-4" />
                        <div>
                          <p className="text-xs text-slate-500">모집 기간</p>
                          <p>
                            {format(startDate, 'yyyy.MM.dd', { locale: ko })} ~{' '}
                            {format(endDate, 'yyyy.MM.dd', { locale: ko })}
                          </p>
                        </div>
                      </div>

                      {/* 모집 인원 */}
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Users className="h-4 w-4" />
                        <div>
                          <p className="text-xs text-slate-500">모집 인원</p>
                          <p>{campaign.recruit_count}명</p>
                        </div>
                      </div>

                      {/* 지원 현황 */}
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Users className="h-4 w-4" />
                        <div>
                          <p className="text-xs text-slate-500">지원 현황</p>
                          <p>
                            대기 {applicationStatsByCampaign[campaign.id]?.pending ?? 0} · 선정 {applicationStatsByCampaign[campaign.id]?.selected ?? 0} · 반려 {applicationStatsByCampaign[campaign.id]?.rejected ?? 0}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}

        {/* 신규 체험단 등록 Dialog */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>신규 체험단 등록</DialogTitle>
              <DialogDescription>
                새로운 체험단 정보를 입력해주세요
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* 제목 */}
              <div className="space-y-2">
                <Label htmlFor="title">체험단 제목 *</Label>
                <Input
                  id="title"
                  placeholder="예: 강남 신규 오픈 레스토랑 체험단"
                  {...register('title')}
                  className={errors.title ? 'border-red-500' : ''}
                />
                {errors.title && (
                  <p className="text-xs text-red-500">{errors.title.message}</p>
                )}
              </div>

              {/* 설명 */}
              <div className="space-y-2">
                <Label htmlFor="description">체험단 설명 *</Label>
                <Textarea
                  id="description"
                  placeholder="체험단에 대한 상세 설명을 입력하세요"
                  rows={4}
                  {...register('description')}
                  className={errors.description ? 'border-red-500' : ''}
                />
                {errors.description && (
                  <p className="text-xs text-red-500">{errors.description.message}</p>
                )}
              </div>

              {/* 제공 혜택 */}
              <div className="space-y-2">
                <Label htmlFor="benefits">제공 혜택 *</Label>
                <Textarea
                  id="benefits"
                  placeholder="예: 2인 코스 요리 무료 제공"
                  rows={3}
                  {...register('benefits')}
                  className={errors.benefits ? 'border-red-500' : ''}
                />
                {errors.benefits && (
                  <p className="text-xs text-red-500">{errors.benefits.message}</p>
                )}
              </div>

              {/* 미션 */}
              <div className="space-y-2">
                <Label htmlFor="mission">미션 내용 *</Label>
                <Textarea
                  id="mission"
                  placeholder="예: 방문 후 블로그/인스타 리뷰 작성"
                  rows={3}
                  {...register('mission')}
                  className={errors.mission ? 'border-red-500' : ''}
                />
                {errors.mission && (
                  <p className="text-xs text-red-500">{errors.mission.message}</p>
                )}
              </div>

              {/* 모집 인원 */}
              <div className="space-y-2">
                <Label htmlFor="recruitCount">모집 인원 *</Label>
                <Input
                  id="recruitCount"
                  type="number"
                  min="1"
                  placeholder="1"
                  {...register('recruitCount', { valueAsNumber: true })}
                  className={errors.recruitCount ? 'border-red-500' : ''}
                />
                {errors.recruitCount && (
                  <p className="text-xs text-red-500">{errors.recruitCount.message}</p>
                )}
              </div>

              {/* 모집 기간 */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="startDate">모집 시작일 *</Label>
                  <Input
                    id="startDate"
                    type="date"
                    {...register('startDate')}
                    className={errors.startDate ? 'border-red-500' : ''}
                  />
                  {errors.startDate && (
                    <p className="text-xs text-red-500">{errors.startDate.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="endDate">모집 종료일 *</Label>
                  <Input
                    id="endDate"
                    type="date"
                    {...register('endDate')}
                    className={errors.endDate ? 'border-red-500' : ''}
                  />
                  {errors.endDate && (
                    <p className="text-xs text-red-500">{errors.endDate.message}</p>
                  )}
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseDialog}
                  disabled={isSubmitting}
                >
                  취소
                </Button>
                <Button type="submit" disabled={!isValid || isSubmitting}>
                  {isSubmitting ? '등록 중...' : '등록'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

