'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Send } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/remote/api-client';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser-client';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';

type ApplyPageProps = {
  params: Promise<{ id: string }>;
};

type Campaign = {
  id: string;
  title: string;
  description: string;
  status: string;
  start_date: string;
  end_date: string;
};

/**
 * 체험단 지원 폼 스키마
 */
const ApplyFormSchema = z.object({
  motivation: z
    .string()
    .min(10, '각오 한마디는 최소 10자 이상이어야 합니다.')
    .max(500, '각오 한마디는 최대 500자까지 입력 가능합니다.'),
  visitDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, '날짜는 YYYY-MM-DD 형식이어야 합니다.')
    .refine(
      (date) => {
        const visitDate = new Date(date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return visitDate >= today;
      },
      { message: '방문 예정일은 오늘 이후 날짜여야 합니다.' }
    ),
});

type ApplyFormData = z.infer<typeof ApplyFormSchema>;

/**
 * 체험단 지원 페이지
 * - 각오 한마디, 방문 예정일자 입력
 * - 인플루언서만 접근 가능
 * - 중복 지원 방지
 */
export default function ApplyPage({ params }: ApplyPageProps) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useCurrentUser();
  const { toast } = useToast();

  const [campaignId, setCampaignId] = useState<string>('');
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [isLoadingCampaign, setIsLoadingCampaign] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<ApplyFormData>({
    resolver: zodResolver(ApplyFormSchema),
    mode: 'onChange',
    defaultValues: {
      motivation: '',
      visitDate: '',
    },
  });

  // params 비동기 처리
  useEffect(() => {
    params.then((p) => {
      setCampaignId(p.id);
    });
  }, [params]);

  // 권한 확인 및 리디렉션
  useEffect(() => {
    if (isAuthLoading) return;

    if (!isAuthenticated || !user) {
      toast({
        title: '로그인 필요',
        description: '체험단 지원을 위해 로그인이 필요합니다.',
        variant: 'destructive',
      });
      router.replace(`/login?redirectTo=/campaigns/${campaignId}/apply`);
    }
  }, [isAuthenticated, user, isAuthLoading, router, campaignId, toast]);

  // 캠페인 정보 로드 - Browser Client 직접 사용
  useEffect(() => {
    if (!campaignId) return;

    const fetchCampaign = async () => {
      try {
        setIsLoadingCampaign(true);
        
        console.log('[Apply Page] Fetching campaign:', campaignId);
        const supabase = getSupabaseBrowserClient();

        const { data: campaign, error: campaignError } = await (supabase
          .from('campaigns') as any)
          .select('id, title, description, status, start_date, end_date')
          .eq('id', campaignId)
          .maybeSingle();

        if (campaignError) {
          throw new Error(campaignError.message || '체험단을 불러오는 중 오류가 발생했습니다.');
        }

        if (!campaign) {
          throw new Error('체험단을 찾을 수 없습니다.');
        }

        console.log('[Apply Page] Campaign loaded:', campaign);
        setCampaign(campaign);
      } catch (error) {
        console.error('[Apply Page] Failed to load campaign:', error);
        const errorMessage = error instanceof Error ? error.message : '체험단 정보를 불러오는 중 오류가 발생했습니다.';
        toast({
          title: '오류',
          description: errorMessage,
          variant: 'destructive',
        });
        router.replace('/');
      } finally {
        setIsLoadingCampaign(false);
      }
    };

    fetchCampaign();
  }, [campaignId, router, toast]);

  // 뒤로가기
  const handleGoBack = useCallback(() => {
    router.back();
  }, [router]);

  // 폼 제출
  const onSubmit = useCallback(
    async (data: ApplyFormData) => {
      if (!campaignId) return;

      try {
        setIsSubmitting(true);

        console.log('[Apply Page] Submitting application:', {
          campaignId,
          motivation: data.motivation,
          visitDate: data.visitDate,
        });

        await apiClient.post('/applications', {
          campaignId,
          motivation: data.motivation,
          visitDate: data.visitDate,
        });

        toast({
          title: '지원 완료! 🎉',
          description: '체험단 지원이 성공적으로 완료되었습니다.',
        });

        // 1초 후 내 지원 목록으로 이동
        setTimeout(() => {
          router.push('/applications');
        }, 1000);
      } catch (error) {
        console.error('[Apply Page] Application failed:', error);
        const errorMessage =
          error instanceof Error ? error.message : '지원 처리 중 오류가 발생했습니다.';

        toast({
          title: '지원 실패',
          description: errorMessage,
          variant: 'destructive',
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [campaignId, router, toast],
  );

  // 로딩 상태
  if (isAuthLoading || isLoadingCampaign) {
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

  // 캠페인 정보 없음
  if (!campaign) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
        <p className="text-red-500">체험단 정보를 불러올 수 없습니다.</p>
        <Button onClick={handleGoBack} variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          돌아가기
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="mx-auto max-w-2xl px-6 py-8">
        {/* 뒤로가기 버튼 */}
        <Button onClick={handleGoBack} variant="ghost" className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          상세 페이지로 돌아가기
        </Button>

        <div className="space-y-6">
          {/* 헤더 */}
          <div className="text-center">
            <h1 className="text-3xl font-bold text-slate-900">체험단 지원</h1>
            <p className="mt-2 text-slate-600">
              {campaign.title}
            </p>
          </div>

          {/* 지원 폼 */}
          <Card className="border-slate-200 shadow-md">
            <CardHeader>
              <CardTitle>지원 정보 입력</CardTitle>
              <CardDescription>
                체험단에 지원하기 위한 정보를 입력해주세요
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                {/* 각오 한마디 */}
                <div className="space-y-2">
                  <Label htmlFor="motivation">
                    각오 한마디 *
                  </Label>
                  <Textarea
                    id="motivation"
                    placeholder="체험단에 대한 각오나 다짐을 자유롭게 작성해주세요 (최소 10자)"
                    rows={5}
                    {...register('motivation')}
                    className={errors.motivation ? 'border-red-500' : ''}
                  />
                  {errors.motivation && (
                    <p className="text-xs text-red-500">{errors.motivation.message}</p>
                  )}
                  <p className="text-xs text-slate-500">
                    10자 이상, 500자 이하로 작성해주세요
                  </p>
                </div>

                {/* 방문 예정일자 */}
                <div className="space-y-2">
                  <Label htmlFor="visitDate">
                    방문 예정일자 *
                  </Label>
                  <Input
                    id="visitDate"
                    type="date"
                    {...register('visitDate')}
                    className={errors.visitDate ? 'border-red-500' : ''}
                  />
                  {errors.visitDate && (
                    <p className="text-xs text-red-500">{errors.visitDate.message}</p>
                  )}
                  <p className="text-xs text-slate-500">
                    오늘 이후 날짜를 선택해주세요
                  </p>
                </div>

                {/* 제출 버튼 */}
                <Button
                  type="submit"
                  disabled={!isValid || isSubmitting}
                  size="lg"
                  className="w-full"
                >
                  <Send className="mr-2 h-5 w-5" />
                  {isSubmitting ? '지원 중...' : '지원하기'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* 안내 사항 */}
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="pt-6">
              <div className="space-y-2 text-sm text-blue-900">
                <p className="font-semibold">📌 지원 전 확인사항</p>
                <ul className="list-inside list-disc space-y-1 text-blue-800">
                  <li>지원 후에는 수정이나 취소가 불가능합니다</li>
                  <li>방문 예정일은 실제 방문 가능한 날짜를 선택해주세요</li>
                  <li>각오 한마디는 광고주에게 전달됩니다</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

