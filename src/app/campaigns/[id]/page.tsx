'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Calendar, Users, Gift, Target, ArrowLeft, LogIn } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { apiClient } from '@/lib/remote/api-client';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser-client';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import type { CampaignDetailResponse } from '@/features/campaigns/lib/dto';

type CampaignDetailPageProps = {
  params: Promise<{ id: string }>;
};

/**
 * 체험단 상세 페이지
 * - 체험단의 상세 정보 표시
 * - 사용자 권한에 따른 버튼 상태 제어
 * - 로딩, 에러, 404 상태 처리
 */
export default function CampaignDetailPage({ params }: CampaignDetailPageProps) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useCurrentUser();
  
  const [campaignId, setCampaignId] = useState<string>('');
  const [campaign, setCampaign] = useState<CampaignDetailResponse['campaign'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [hasInfluencerProfile, setHasInfluencerProfile] = useState<boolean>(false);
  const [hasAlreadyApplied, setHasAlreadyApplied] = useState<boolean>(false);

  // params 비동기 처리
  useEffect(() => {
    params.then((p) => {
      setCampaignId(p.id);
    });
  }, [params]);

  // 사용자 역할 및 프로필 확인 (Browser Client 직접 사용)
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setUserRole(null);
      setHasInfluencerProfile(false);
      return;
    }

    const fetchUserProfile = async () => {
      try {
        const supabase = getSupabaseBrowserClient();

        // profiles 테이블에서 역할 조회
        const { data: profileData, error: profileError } = await (supabase
          .from('profiles') as any)
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle();

        if (profileError || !profileData) {
          console.error('[Campaign Detail] Failed to load profile:', profileError);
          return;
        }

        setUserRole(profileData.role);

        // 인플루언서인 경우 프로필 존재 여부 확인
        if (profileData.role === 'influencer') {
          const { data: influencerProfile } = await (supabase
            .from('influencer_profiles') as any)
            .select('id')
            .eq('user_id', user.id)
            .maybeSingle();

          setHasInfluencerProfile(!!influencerProfile);

          // 인플루언서 프로필이 있고 campaignId가 있으면 지원 여부 확인
          if (influencerProfile && campaignId) {
            const { data: existingApplication } = await (supabase
              .from('applications') as any)
              .select('id')
              .eq('campaign_id', campaignId)
              .eq('influencer_id', influencerProfile.id)
              .maybeSingle();

            setHasAlreadyApplied(!!existingApplication);
          }
        }
      } catch (error) {
        console.error('[Campaign Detail] Failed to load user profile:', error);
      }
    };

    fetchUserProfile();
  }, [isAuthenticated, user, campaignId]);

  // 캠페인 데이터 로드 (Browser Client 직접 사용)
  useEffect(() => {
    if (!campaignId) return;

    const fetchCampaign = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        console.log('[Campaign Detail] Fetching campaign:', campaignId);
        const supabase = getSupabaseBrowserClient();

        const { data: campaign, error: campaignError } = await (supabase
          .from('campaigns') as any)
          .select('*')
          .eq('id', campaignId)
          .maybeSingle();

        if (campaignError) {
          throw new Error(campaignError.message || '캠페인을 불러오는 중 오류가 발생했습니다.');
        }

        if (!campaign) {
          throw new Error('캠페인을 찾을 수 없습니다.');
        }
        
        console.log('[Campaign Detail] Campaign loaded:', campaign);
        setCampaign(campaign);
      } catch (err) {
        console.error('[Campaign Detail] Failed to load campaign:', err);
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('캠페인을 불러오는 중 오류가 발생했습니다.');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchCampaign();
  }, [campaignId]);

  // 뒤로가기
  const handleGoBack = () => {
    router.back();
  };

  // 로그인 페이지로 이동
  const handleGoToLogin = () => {
    router.push(`/login?redirectTo=/campaigns/${campaignId}`);
  };

  // 광고주용 관리 페이지로 이동
  const handleGoToManage = () => {
    router.push(`/campaigns/${campaignId}/manage`);
  };

  // 지원하기 페이지로 이동
  const handleApply = () => {
    router.push(`/campaigns/${campaignId}/apply`);
  };

  // 인플루언서 프로필 등록 페이지로 이동
  const handleGoToProfile = () => {
    router.push('/onboarding/influencer');
  };

  // 로딩 상태
  if (isLoading || isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500">로딩 중...</p>
      </div>
    );
  }

  // 에러 상태
  if (error || !campaign) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
        <p className="text-red-500">{error || '캠페인을 찾을 수 없습니다.'}</p>
        <Button onClick={handleGoBack} variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          돌아가기
        </Button>
      </div>
    );
  }

  const startDate = new Date(campaign.start_date);
  const endDate = new Date(campaign.end_date);
  const isRecruiting = campaign.status === 'recruiting';

  // 버튼 렌더링 로직
  const renderActionButton = () => {
    // 모집 종료
    if (!isRecruiting) {
      return (
        <div className="rounded-lg bg-slate-100 p-4 text-center">
          <p className="text-slate-600">모집이 종료되었습니다</p>
        </div>
      );
    }

    // 로그인 안 함
    if (!isAuthenticated || !user) {
      return (
        <Button onClick={handleGoToLogin} size="lg" className="w-full">
          <LogIn className="mr-2 h-5 w-5" />
          로그인하고 지원하기
        </Button>
      );
    }

    // 광고주인 경우: 관리 페이지로 안내
    if (userRole === 'advertiser') {
      return (
        <div className="space-y-3">
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-center">
            <p className="text-amber-700">광고주는 체험단에 지원할 수 없습니다</p>
            <p className="mt-1 text-sm text-amber-700">지원자 상태는 관리 페이지에서 확인할 수 있습니다</p>
          </div>
          <Button onClick={handleGoToManage} size="lg" className="w-full" variant="outline">
            지원자 현황 보러가기
          </Button>
        </div>
      );
    }

    // 인플루언서 + 프로필 미등록
    if (userRole === 'influencer' && !hasInfluencerProfile) {
      return (
        <div className="space-y-3">
          <div className="rounded-lg bg-blue-50 border border-blue-200 p-4 text-center">
            <p className="text-sm text-blue-700">
              체험단 지원을 위해 인플루언서 프로필 등록이 필요합니다
            </p>
          </div>
          <Button onClick={handleGoToProfile} size="lg" className="w-full" variant="outline">
            프로필 등록하러 가기
          </Button>
        </div>
      );
    }

    // 인플루언서 + 프로필 등록 완료 + 이미 지원함
    if (userRole === 'influencer' && hasInfluencerProfile && hasAlreadyApplied) {
      return (
        <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-center">
          <p className="text-green-700 font-medium">✅ 이미 지원한 체험단입니다</p>
          <p className="mt-1 text-sm text-green-600">내 지원 목록에서 상태를 확인하세요</p>
        </div>
      );
    }

    // 인플루언서 + 프로필 등록 완료 + 미지원
    if (userRole === 'influencer' && hasInfluencerProfile && !hasAlreadyApplied) {
      return (
        <Button onClick={handleApply} size="lg" className="w-full">
          지원하기
        </Button>
      );
    }

    // 기본 (역할 로딩 중)
    return (
      <div className="rounded-lg bg-slate-100 p-4 text-center">
        <p className="text-slate-500">권한 확인 중...</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="mx-auto max-w-4xl px-6 py-8">
        {/* 뒤로가기 버튼 */}
        <Button onClick={handleGoBack} variant="ghost" className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          목록으로 돌아가기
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
                {isRecruiting && (
                  <div className="ml-4 rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
                    모집 중
                  </div>
                )}
                {!isRecruiting && (
                  <div className="ml-4 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600">
                    모집 종료
                  </div>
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
                {/* 모집 기간 */}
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

                {/* 모집 인원 */}
                <div className="flex items-start gap-3">
                  <Users className="mt-1 h-5 w-5 text-slate-500" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-700">모집 인원</p>
                    <p className="text-slate-600">{campaign.recruit_count}명</p>
                  </div>
                </div>
              </CardContent>
            </Card>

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
          </div>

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

          {/* 액션 버튼 */}
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="pt-6">
              {renderActionButton()}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

