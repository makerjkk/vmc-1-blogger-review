"use client";

import { useEffect, useMemo, useState } from 'react';
import { useCampaignList } from '../hooks/useCampaignList';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Calendar, Users } from 'lucide-react';
import Link from 'next/link';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser-client';

/**
 * 캠페인 목록 컴포넌트
 * - 모집 중인 체험단 목록 표시
 * - 카드 형태로 렌더링
 * - 로딩, 에러, 빈 목록 상태 처리
 */
export function CampaignList() {
  const { data, isLoading, isError } = useCampaignList();
  const { user, isAuthenticated } = useCurrentUser();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [advertiserProfileId, setAdvertiserProfileId] = useState<string | null>(null);
  const [applicationStatsByCampaign, setApplicationStatsByCampaign] = useState<Record<string, { pending: number; selected: number; rejected: number }>>({});

  // 역할 로드 (광고주면 지원 현황 집계 표시)
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setUserRole(null);
      setAdvertiserProfileId(null);
      return;
    }

    const run = async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data: profile } = await (supabase.from('profiles') as any)
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle();
        const role = profile?.role ?? null;
        setUserRole(role);

        // 광고주라면 advertiser_profile id도 조회
        if (role === 'advertiser') {
          const { data: adv } = await (supabase
            .from('advertiser_profiles') as any)
            .select('id')
            .eq('user_id', user.id)
            .maybeSingle();
          setAdvertiserProfileId(adv?.id ?? null);
        } else {
          setAdvertiserProfileId(null);
        }
      } catch (e) {
        setUserRole(null);
        setAdvertiserProfileId(null);
      }
    };
    run();
  }, [isAuthenticated, user]);

  // 캠페인별 지원 현황 집계 (로그인 여부와 무관하게 표시)
  useEffect(() => {
    // 광고주라면 본인 글만 노출
    const base = data?.campaigns ?? [];
    const campaigns = userRole === 'advertiser' && advertiserProfileId
      ? base.filter((c: any) => c.advertiser_id === advertiserProfileId)
      : base;
    if (campaigns.length === 0) {
      setApplicationStatsByCampaign({});
      return;
    }

    const run = async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const ids = campaigns.map((c) => c.id);
        const { data: apps } = await (supabase.from('applications') as any)
          .select('campaign_id, status')
          .in('campaign_id', ids);

        const stats: Record<string, { pending: number; selected: number; rejected: number }> = {};
        (apps || []).forEach((a: { campaign_id: string; status: string }) => {
          if (!stats[a.campaign_id]) stats[a.campaign_id] = { pending: 0, selected: 0, rejected: 0 };
          if (a.status === 'pending') stats[a.campaign_id].pending += 1;
          else if (a.status === 'selected') stats[a.campaign_id].selected += 1;
          else if (a.status === 'rejected') stats[a.campaign_id].rejected += 1;
        });
        setApplicationStatsByCampaign(stats);
      } catch (e) {
        setApplicationStatsByCampaign({});
      }
    };
    run();
  }, [data?.campaigns, isAuthenticated, user, userRole, advertiserProfileId]);

  // 로딩 상태
  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-slate-500">로딩 중...</p>
      </div>
    );
  }

  // 에러 상태
  if (isError) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-red-500">캠페인 목록을 불러오는 중 오류가 발생했습니다.</p>
      </div>
    );
  }

  // 빈 목록
  if (!data?.campaigns || data.campaigns.length === 0) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-slate-500">현재 모집 중인 체험단이 없습니다.</p>
      </div>
    );
  }

  // 메모이제이션이 필요할 정도로 비용이 크지 않으므로 단순 계산으로 처리 (Hook 순서 안정)
  const campaignsToRender = ((): any[] => {
    const list = data?.campaigns ?? [];
    if (userRole === 'advertiser' && advertiserProfileId) {
      return list.filter((c: any) => c.advertiser_id === advertiserProfileId);
    }
    return list;
  })();

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {campaignsToRender.map((campaign) => {
        const startDate = new Date(campaign.start_date);
        const endDate = new Date(campaign.end_date);
        
        return (
          <Link 
            key={campaign.id} 
            href={`/campaigns/${campaign.id}`}
            className="transition-transform hover:scale-105"
          >
            <Card className="h-full cursor-pointer border-slate-200 shadow-sm transition-shadow hover:shadow-md">
              <CardHeader>
                <CardTitle className="line-clamp-2 text-lg">
                  {campaign.title}
                </CardTitle>
                <CardDescription className="line-clamp-2">
                  {campaign.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* 모집 기간 */}
                <div className="flex items-start gap-2 text-sm text-slate-600">
                  <Calendar className="mt-0.5 h-4 w-4 flex-shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500">모집 기간</span>
                    <span>
                      {format(startDate, 'yyyy.MM.dd', { locale: ko })} ~ {format(endDate, 'yyyy.MM.dd', { locale: ko })}
                    </span>
                  </div>
                </div>

                {/* 모집 인원 */}
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Users className="h-4 w-4 flex-shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500">모집 인원</span>
                    <span>{campaign.recruit_count}명</span>
                  </div>
                </div>

                {/* 지원 현황 (로그인/역할 무관하게 표시) */}
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Users className="h-4 w-4 flex-shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500">지원 현황</span>
                    <span>
                      대기 {applicationStatsByCampaign[campaign.id]?.pending ?? 0} · 선정 {applicationStatsByCampaign[campaign.id]?.selected ?? 0} · 반려 {applicationStatsByCampaign[campaign.id]?.rejected ?? 0}
                    </span>
                  </div>
                </div>

                {/* 혜택 */}
                <div className="rounded-md bg-blue-50 p-2">
                  <p className="text-xs text-blue-700">
                    <span className="font-semibold">혜택: </span>
                    <span className="line-clamp-2">{campaign.benefits}</span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}

