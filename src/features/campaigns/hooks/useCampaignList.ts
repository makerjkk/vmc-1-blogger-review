import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import type { CampaignListResponse } from '../lib/dto';

/**
 * 캠페인 목록 조회 훅
 * - 모집 중인 캠페인만 조회
 * - 최신순 정렬
 * - React Query를 사용한 서버 상태 관리
 */
export const useCampaignList = () => {
  return useQuery({
    queryKey: ['campaigns'],
    queryFn: async () => {
      console.log('[useCampaignList] Fetching campaigns...');
      const { data } = await apiClient.get<CampaignListResponse>('/campaigns');
      console.log('[useCampaignList] Campaigns fetched:', data);
      return data;
    },
  });
};

