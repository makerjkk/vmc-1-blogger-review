import { z } from 'zod';

/**
 * 캠페인 스키마
 * - 체험단 목록 조회 시 반환되는 데이터 구조
 */
export const CampaignSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  benefits: z.string(),
  mission: z.string(),
  recruit_count: z.number().int().positive(),
  start_date: z.string(),
  end_date: z.string(),
  status: z.enum(['recruiting', 'closed', 'completed']),
  created_at: z.string(),
  updated_at: z.string(),
  advertiser_id: z.string().uuid(),
});

export type Campaign = z.infer<typeof CampaignSchema>;

/**
 * 캠페인 목록 응답 스키마
 */
export const CampaignListResponseSchema = z.object({
  campaigns: z.array(CampaignSchema),
});

export type CampaignListResponse = z.infer<typeof CampaignListResponseSchema>;

/**
 * 캠페인 상세 응답 스키마
 */
export const CampaignDetailResponseSchema = z.object({
  campaign: CampaignSchema,
});

export type CampaignDetailResponse = z.infer<typeof CampaignDetailResponseSchema>;

/**
 * 에러 코드
 */
export const CAMPAIGN_FETCH_ERROR = 'CAMPAIGN_FETCH_ERROR';
export const CAMPAIGN_NOT_FOUND = 'CAMPAIGN_NOT_FOUND';

