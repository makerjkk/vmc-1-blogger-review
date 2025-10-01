import type { SupabaseClient } from '@supabase/supabase-js';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import type { CampaignListResponse, CampaignDetailResponse } from './schema';
import { CAMPAIGN_FETCH_ERROR, CAMPAIGN_NOT_FOUND } from './schema';

/**
 * 모집 중인 캠페인 목록 조회
 * 
 * @param client - Supabase 서비스 클라이언트
 * @returns 성공 시 캠페인 목록, 실패 시 에러 정보
 */
export const listCampaigns = async (
  client: SupabaseClient,
): Promise<HandlerResult<CampaignListResponse, string>> => {
  try {
    console.log('[Campaign Service] Fetching recruiting campaigns...');

    // 0) 마감일이 지난 모집중 캠페인 자동 종료 처리
    try {
      const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
      const { error: autoCloseError } = await client
        .from('campaigns')
        .update({ status: 'closed' })
        .lt('end_date', today)
        .eq('status', 'recruiting')
        .select('id');

      if (autoCloseError) {
        console.warn('[Campaign Service] Auto-close expired campaigns failed:', autoCloseError);
      }
    } catch (e) {
      console.warn('[Campaign Service] Auto-close guard error:', e);
    }
    
    // 모집 중인 캠페인 조회 (최신순, 20개 제한)
    const { data: campaigns, error } = await client
      .from('campaigns')
      .select('*')
      .eq('status', 'recruiting')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      console.error('[Campaign Service] Failed to fetch campaigns:', error);
      return failure(500, CAMPAIGN_FETCH_ERROR, '캠페인 목록을 불러오는 중 오류가 발생했습니다.');
    }

    console.log(`[Campaign Service] Found ${campaigns.length} campaigns`);

    return success({
      campaigns: campaigns || [],
    });
  } catch (error) {
    console.error('[Campaign Service] Unexpected error:', error);
    return failure(500, CAMPAIGN_FETCH_ERROR, '캠페인 목록을 불러오는 중 예상치 못한 오류가 발생했습니다.');
  }
};

/**
 * 캠페인 상세 조회
 * 
 * @param client - Supabase 서비스 클라이언트
 * @param id - 캠페인 ID
 * @returns 성공 시 캠페인 상세 정보, 실패 시 에러 정보
 */
export const getCampaignById = async (
  client: SupabaseClient,
  id: string,
): Promise<HandlerResult<CampaignDetailResponse, string>> => {
  try {
    console.log('[Campaign Service] Fetching campaign by id:', id);
    
    // 캠페인 조회
    const { data: campaign, error } = await client
      .from('campaigns')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('[Campaign Service] Failed to fetch campaign:', error);
      return failure(500, CAMPAIGN_FETCH_ERROR, '캠페인을 불러오는 중 오류가 발생했습니다.');
    }

    if (!campaign) {
      console.log('[Campaign Service] Campaign not found:', id);
      return failure(404, CAMPAIGN_NOT_FOUND, '캠페인을 찾을 수 없습니다.');
    }

    console.log('[Campaign Service] Campaign found:', campaign.id);

    // 상세 조회 시에도 마감일 경과했다면 상태를 closed로 보정
    try {
      const today = new Date().toISOString().slice(0, 10);
      if (campaign.status === 'recruiting' && campaign.end_date < today) {
        const { data: updated, error: updateError } = await client
          .from('campaigns')
          .update({ status: 'closed' })
          .eq('id', id)
          .select('*')
          .maybeSingle();
        if (!updateError && updated) {
          return success({ campaign: updated });
        }
      }
    } catch (e) {
      console.warn('[Campaign Service] Auto-close on detail failed:', e);
    }

    return success({ campaign });
  } catch (error) {
    console.error('[Campaign Service] Unexpected error:', error);
    return failure(500, CAMPAIGN_FETCH_ERROR, '캠페인을 불러오는 중 예상치 못한 오류가 발생했습니다.');
  }
};

