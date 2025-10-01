import type { Hono } from 'hono';
import { z } from 'zod';
import { respond, failure, success } from '@/backend/http/response';
import { getLogger, getSupabase, type AppEnv } from '@/backend/hono/context';
import { listCampaigns, getCampaignById } from './service';

/**
 * 캠페인 생성 요청 스키마 (inline)
 */
const CreateCampaignRequestSchema = z.object({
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
  recruitCount: z.number().int().positive('모집 인원은 1명 이상이어야 합니다.'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜는 YYYY-MM-DD 형식이어야 합니다.'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜는 YYYY-MM-DD 형식이어야 합니다.'),
}).refine(
  (data) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    return end >= start;
  },
  {
    message: '모집 종료일은 시작일과 같거나 이후여야 합니다.',
    path: ['endDate'],
  }
);

/**
 * 선정 요청 스키마 (inline)
 */
const SelectApplicationsRequestSchema = z.object({
  selectedApplicationIds: z
    .array(z.string().uuid())
    .min(1, '최소 1명 이상 선택해야 합니다.'),
});

/**
 * Campaign 관련 라우트 등록
 * - GET /campaigns: 모집 중인 캠페인 목록 조회
 * - GET /campaigns/:id: 캠페인 상세 조회
 * - GET /campaigns/my: 내가 등록한 캠페인 목록 조회
 * - POST /campaigns: 신규 캠페인 등록
 * - GET /campaigns/:id/manage: 체험단 상세 관리 (지원자 포함)
 * - PATCH /campaigns/:id/close: 모집 종료
 * - POST /campaigns/:id/select: 체험단 선정
 */
export const registerCampaignRoutes = (app: Hono<AppEnv>) => {
  console.log('[Campaign Routes] Registering campaign routes...');

  /**
   * 내가 등록한 캠페인 목록 조회 엔드포인트
   * - 광고주 전용
   * - advertiser_id로 필터링
   * - ⚠️ 주의: /campaigns/:id보다 먼저 등록되어야 함!
   */
  app.get('/campaigns/my', async (c) => {
    console.log('[Campaign Routes] GET /campaigns/my called');
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 사용자 인증 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      logger.warn('Unauthorized my campaigns access');
      return respond(c, failure(401, 'UNAUTHORIZED', '로그인이 필요합니다.'));
    }

    // 광고주 프로필 조회
    const { data: advertiserProfile, error: profileError } = await supabase
      .from('advertiser_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError) {
      logger.error('Failed to fetch advertiser profile', profileError);
      return respond(
        c,
        failure(500, 'INTERNAL_ERROR', '프로필 조회 중 오류가 발생했습니다.'),
      );
    }

    if (!advertiserProfile) {
      logger.warn('Advertiser profile not found for user:', user.id);
      return respond(
        c,
        failure(403, 'PROFILE_REQUIRED', '광고주 프로필 등록이 필요합니다.'),
      );
    }

    // 내 캠페인 목록 조회
    const { data: campaigns, error: campaignsError } = await supabase
      .from('campaigns')
      .select('*')
      .eq('advertiser_id', advertiserProfile.id)
      .order('created_at', { ascending: false });

    if (campaignsError) {
      logger.error('Failed to fetch my campaigns', campaignsError);
      return respond(
        c,
        failure(500, 'INTERNAL_ERROR', '캠페인 목록 조회 중 오류가 발생했습니다.'),
      );
    }

    logger.info(`My campaigns fetched: ${campaigns?.length || 0} items`);
    return respond(c, success({ campaigns: campaigns || [] }));
  });

  /**
   * 캠페인 목록 조회 엔드포인트
   * - 모집 중인 캠페인만 반환 (status='recruiting')
   * - 최신순 정렬
   * - 최대 20개 제한
   */
  app.get('/campaigns', async (c) => {
    console.log('[Campaign Routes] GET /campaigns called');
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 캠페인 목록 조회
    const result = await listCampaigns(supabase);

    if (!result.ok) {
      logger.error('Failed to fetch campaigns');
      return respond(c, result);
    }

    logger.info(`Campaigns fetched successfully: ${result.data.campaigns.length} items`);
    return respond(c, result);
  });

  /**
   * 캠페인 상세 조회 엔드포인트
   * - 특정 캠페인의 상세 정보 반환
   */
  app.get('/campaigns/:id', async (c) => {
    const id = c.req.param('id');
    console.log('[Campaign Routes] GET /campaigns/:id called', { id });
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 캠페인 상세 조회
    const result = await getCampaignById(supabase, id);

    if (!result.ok) {
      logger.error('Failed to fetch campaign');
      return respond(c, result);
    }

    logger.info(`Campaign fetched successfully: ${result.data.campaign.id}`);
    return respond(c, result);
  });

  /**
   * 캠페인 등록 엔드포인트
   * - 광고주 전용
   * - status='recruiting'으로 자동 설정
   */
  app.post('/campaigns', async (c) => {
    console.log('[Campaign Routes] POST /campaigns called');
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 사용자 인증 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      logger.warn('Unauthorized campaign creation');
      return respond(c, failure(401, 'UNAUTHORIZED', '로그인이 필요합니다.'));
    }

    // 요청 본문 파싱
    const body = await c.req.json();

    // Zod 스키마 검증
    const parsedBody = CreateCampaignRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      logger.warn('Campaign creation validation failed', parsedBody.error.format());
      return respond(
        c,
        failure(
          400,
          'INVALID_REQUEST',
          '입력 정보가 올바르지 않습니다.',
          parsedBody.error.format(),
        ),
      );
    }

    // 광고주 프로필 조회
    const { data: advertiserProfile, error: profileError } = await supabase
      .from('advertiser_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError) {
      logger.error('Failed to fetch advertiser profile', profileError);
      return respond(
        c,
        failure(500, 'INTERNAL_ERROR', '프로필 조회 중 오류가 발생했습니다.'),
      );
    }

    if (!advertiserProfile) {
      logger.warn('Advertiser profile not found for user:', user.id);
      return respond(
        c,
        failure(403, 'PROFILE_REQUIRED', '광고주 프로필 등록이 필요합니다.'),
      );
    }

    const {
      title,
      description,
      benefits,
      mission,
      recruitCount,
      startDate,
      endDate,
    } = parsedBody.data;

    // 캠페인 생성
    const { data: campaignData, error: insertError } = await supabase
      .from('campaigns')
      .insert({
        advertiser_id: advertiserProfile.id,
        title: title.trim(),
        description: description.trim(),
        benefits: benefits.trim(),
        mission: mission.trim(),
        recruit_count: recruitCount,
        start_date: startDate,
        end_date: endDate,
        status: 'recruiting',
      })
      .select('id, title, status, created_at')
      .single();

    if (insertError || !campaignData) {
      logger.error('Failed to create campaign', insertError);
      return respond(
        c,
        failure(500, 'CAMPAIGN_CREATION_FAILED', '체험단 등록 중 오류가 발생했습니다.'),
      );
    }

    logger.info(`Campaign created successfully: ${campaignData.id}`);
    return respond(
      c,
      success(
        {
          campaignId: campaignData.id,
          title: campaignData.title,
          status: campaignData.status,
        },
        201,
      ),
    );
  });

  /**
   * 체험단 상세 관리 조회 엔드포인트 (지원자 포함)
   * - 광고주 전용
   * - 본인이 등록한 체험단만 접근 가능
   */
  app.get('/campaigns/:id/manage', async (c) => {
    const id = c.req.param('id');
    console.log('[Campaign Routes] GET /campaigns/:id/manage called', { id });
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 사용자 인증 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return respond(c, failure(401, 'UNAUTHORIZED', '로그인이 필요합니다.'));
    }

    // 광고주 프로필 조회
    const { data: advertiserProfile, error: profileError } = await supabase
      .from('advertiser_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError || !advertiserProfile) {
      logger.error('Failed to fetch advertiser profile');
      return respond(c, failure(403, 'PROFILE_REQUIRED', '광고주 프로필이 필요합니다.'));
    }

    // 체험단 조회 (권한 확인)
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .select('*')
      .eq('id', id)
      .eq('advertiser_id', advertiserProfile.id)
      .maybeSingle();

    if (campaignError) {
      logger.error('Failed to fetch campaign', campaignError);
      return respond(c, failure(500, 'INTERNAL_ERROR', '체험단 조회 중 오류가 발생했습니다.'));
    }

    if (!campaign) {
      logger.warn('Campaign not found or unauthorized:', id);
      return respond(c, failure(404, 'CAMPAIGN_NOT_FOUND', '체험단을 찾을 수 없거나 권한이 없습니다.'));
    }

    // 지원자 목록 조회 (프로필 정보 포함)
    const { data: applications, error: applicationsError } = await supabase
      .from('applications')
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
      .eq('campaign_id', id)
      .order('created_at', { ascending: false });

    if (applicationsError) {
      logger.error('Failed to fetch applications', applicationsError);
      return respond(c, failure(500, 'INTERNAL_ERROR', '지원자 조회 중 오류가 발생했습니다.'));
    }

    logger.info(`Campaign manage data fetched: ${applications?.length || 0} applications`);
    return respond(
      c,
      success({
        campaign,
        applications: applications || [],
      }),
    );
  });

  /**
   * 모집 종료 엔드포인트
   * - recruiting → closed
   */
  app.patch('/campaigns/:id/close', async (c) => {
    const id = c.req.param('id');
    console.log('[Campaign Routes] PATCH /campaigns/:id/close called', { id });
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 사용자 인증 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return respond(c, failure(401, 'UNAUTHORIZED', '로그인이 필요합니다.'));
    }

    // 광고주 프로필 조회
    const { data: advertiserProfile, error: profileError } = await supabase
      .from('advertiser_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError || !advertiserProfile) {
      return respond(c, failure(403, 'PROFILE_REQUIRED', '광고주 프로필이 필요합니다.'));
    }

    // 체험단 상태 확인 및 업데이트
    const { data: campaign, error: updateError } = await supabase
      .from('campaigns')
      .update({ status: 'closed' })
      .eq('id', id)
      .eq('advertiser_id', advertiserProfile.id)
      .eq('status', 'recruiting')
      .select('id, status')
      .maybeSingle();

    if (updateError) {
      logger.error('Failed to close campaign', updateError);
      return respond(c, failure(500, 'INTERNAL_ERROR', '모집 종료 처리 중 오류가 발생했습니다.'));
    }

    if (!campaign) {
      logger.warn('Campaign not found or already closed:', id);
      return respond(c, failure(400, 'INVALID_STATUS', '모집 종료할 수 없는 상태입니다.'));
    }

    logger.info(`Campaign closed: ${campaign.id}`);
    return respond(c, success({ campaignId: campaign.id, status: campaign.status }));
  });

  /**
   * 체험단 선정 엔드포인트
   * - closed → completed
   * - 지원자 상태 업데이트 (selected/rejected)
   */
  app.post('/campaigns/:id/select', async (c) => {
    const id = c.req.param('id');
    console.log('[Campaign Routes] POST /campaigns/:id/select called', { id });
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 사용자 인증 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return respond(c, failure(401, 'UNAUTHORIZED', '로그인이 필요합니다.'));
    }

    // 요청 본문 파싱
    const body = await c.req.json();
    const parsedBody = SelectApplicationsRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      return respond(
        c,
        failure(400, 'INVALID_REQUEST', '선택한 지원자 정보가 올바르지 않습니다.'),
      );
    }

    const { selectedApplicationIds } = parsedBody.data;

    // 광고주 프로필 조회
    const { data: advertiserProfile, error: profileError } = await supabase
      .from('advertiser_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError || !advertiserProfile) {
      return respond(c, failure(403, 'PROFILE_REQUIRED', '광고주 프로필이 필요합니다.'));
    }

    // 체험단 조회 (권한 확인)
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .select('id, status, recruit_count')
      .eq('id', id)
      .eq('advertiser_id', advertiserProfile.id)
      .maybeSingle();

    if (campaignError || !campaign) {
      logger.error('Failed to fetch campaign');
      return respond(c, failure(404, 'CAMPAIGN_NOT_FOUND', '체험단을 찾을 수 없습니다.'));
    }

    if (campaign.status !== 'closed') {
      return respond(c, failure(400, 'INVALID_STATUS', '모집 종료 상태에서만 선정할 수 있습니다.'));
    }

    // 선정 인원 검증
    if (selectedApplicationIds.length !== campaign.recruit_count) {
      return respond(
        c,
        failure(
          400,
          'INVALID_COUNT',
          `모집 인원(${campaign.recruit_count}명)만큼 정확히 선택해야 합니다.`,
        ),
      );
    }

    // 트랜잭션 시작 (선정된 지원자 → selected)
    const { error: selectedError } = await supabase
      .from('applications')
      .update({ status: 'selected' })
      .in('id', selectedApplicationIds)
      .eq('campaign_id', id)
      .eq('status', 'pending');

    if (selectedError) {
      logger.error('Failed to update selected applications', selectedError);
      return respond(c, failure(500, 'INTERNAL_ERROR', '선정 처리 중 오류가 발생했습니다.'));
    }

    // 선정되지 않은 지원자 → rejected
    const { error: rejectedError } = await supabase
      .from('applications')
      .update({ status: 'rejected' })
      .eq('campaign_id', id)
      .eq('status', 'pending')
      .not('id', 'in', `(${selectedApplicationIds.map((id) => `"${id}"`).join(',')})`);

    if (rejectedError) {
      logger.error('Failed to update rejected applications', rejectedError);
      // 롤백은 수동으로 처리하지 않음 (간소화)
    }

    // 캠페인 상태 → completed
    const { error: campaignUpdateError } = await supabase
      .from('campaigns')
      .update({ status: 'completed' })
      .eq('id', id);

    if (campaignUpdateError) {
      logger.error('Failed to update campaign status', campaignUpdateError);
      return respond(c, failure(500, 'INTERNAL_ERROR', '선정 완료 처리 중 오류가 발생했습니다.'));
    }

    logger.info(`Campaign selection completed: ${id}`);
    return respond(c, success({ campaignId: id, status: 'completed' }));
  });

  console.log('[Campaign Routes] Campaign routes registered successfully');
};

