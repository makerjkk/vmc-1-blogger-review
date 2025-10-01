import type { Hono } from 'hono';
import { z } from 'zod';
import { failure, respond, success } from '@/backend/http/response';
import { getLogger, getSupabase, type AppEnv } from '@/backend/hono/context';

/**
 * 체험단 지원 요청 스키마 (inline)
 */
const CreateApplicationRequestSchema = z.object({
  campaignId: z.string().uuid('올바른 체험단 ID가 아닙니다.'),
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

/**
 * Applications 관련 라우트 등록
 * - POST /applications: 체험단 지원
 * - GET /applications: 내 지원 목록 조회
 */
export const registerApplicationRoutes = (app: Hono<AppEnv>) => {
  console.log('[Application Routes] Registering application routes...');

  /**
   * 내 지원 목록 조회 엔드포인트
   * - 인증된 인플루언서의 지원 목록 반환
   * - campaigns 테이블과 JOIN하여 체험단 정보 포함
   */
  app.get('/applications', async (c) => {
    console.log('[Application Routes] GET /applications called');
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 사용자 인증 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      logger.warn('Unauthorized applications list access');
      return respond(c, failure(401, 'UNAUTHORIZED', '로그인이 필요합니다.'));
    }

    // 인플루언서 프로필 조회
    const { data: influencerProfile, error: profileError } = await supabase
      .from('influencer_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError) {
      logger.error('Failed to fetch influencer profile', profileError);
      return respond(
        c,
        failure(500, 'INTERNAL_ERROR', '프로필 조회 중 오류가 발생했습니다.'),
      );
    }

    if (!influencerProfile) {
      logger.warn('Influencer profile not found for user:', user.id);
      return respond(
        c,
        failure(403, 'PROFILE_REQUIRED', '인플루언서 프로필이 필요합니다.'),
      );
    }

    // 내 지원 목록 조회 (campaigns와 JOIN)
    const { data: applications, error: applicationsError } = await supabase
      .from('applications')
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

    if (applicationsError) {
      logger.error('Failed to fetch applications', applicationsError);
      return respond(
        c,
        failure(500, 'INTERNAL_ERROR', '지원 목록 조회 중 오류가 발생했습니다.'),
      );
    }

    logger.info(`Applications fetched: ${applications?.length || 0} items`);
    return respond(c, success({ applications: applications || [] }));
  });

  /**
   * 체험단 지원 엔드포인트
   * - 인증된 인플루언서만 접근 가능
   * - 중복 지원 방지
   * - 모집 기간 확인
   */
  app.post('/applications', async (c) => {
    console.log('[Application Routes] POST /applications called');
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 사용자 인증 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      logger.warn('Unauthorized application attempt');
      return respond(c, failure(401, 'UNAUTHORIZED', '로그인이 필요합니다.'));
    }

    // 요청 본문 파싱
    const body = await c.req.json();

    // Zod 스키마 검증
    const parsedBody = CreateApplicationRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      logger.warn('Application request validation failed', parsedBody.error.format());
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

    const { campaignId, motivation, visitDate } = parsedBody.data;

    // 인플루언서 프로필 조회
    const { data: influencerProfile, error: profileError } = await supabase
      .from('influencer_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError) {
      logger.error('Failed to fetch influencer profile', profileError);
      return respond(
        c,
        failure(500, 'INTERNAL_ERROR', '프로필 조회 중 오류가 발생했습니다.'),
      );
    }

    if (!influencerProfile) {
      logger.warn('Influencer profile not found for user:', user.id);
      return respond(
        c,
        failure(403, 'PROFILE_REQUIRED', '인플루언서 프로필 등록이 필요합니다.'),
      );
    }

    const influencerId = influencerProfile.id;

    // 체험단 존재 및 모집 상태 확인
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .select('id, status, start_date, end_date')
      .eq('id', campaignId)
      .maybeSingle();

    if (campaignError) {
      logger.error('Failed to fetch campaign', campaignError);
      return respond(
        c,
        failure(500, 'INTERNAL_ERROR', '체험단 조회 중 오류가 발생했습니다.'),
      );
    }

    if (!campaign) {
      logger.warn('Campaign not found:', campaignId);
      return respond(c, failure(404, 'CAMPAIGN_NOT_FOUND', '체험단을 찾을 수 없습니다.'));
    }

    // 모집 상태 확인
    if (campaign.status !== 'recruiting') {
      logger.warn('Campaign not recruiting:', campaignId);
      return respond(
        c,
        failure(400, 'CAMPAIGN_CLOSED', '모집이 종료된 체험단입니다.'),
      );
    }

    // 중복 지원 확인
    const { data: existingApplication, error: checkError } = await supabase
      .from('applications')
      .select('id')
      .eq('campaign_id', campaignId)
      .eq('influencer_id', influencerId)
      .maybeSingle();

    if (checkError) {
      logger.error('Failed to check duplicate application', checkError);
      return respond(
        c,
        failure(500, 'INTERNAL_ERROR', '지원 중복 확인 중 오류가 발생했습니다.'),
      );
    }

    if (existingApplication) {
      logger.warn('Duplicate application attempt:', { campaignId, influencerId });
      return respond(
        c,
        failure(400, 'DUPLICATE_APPLICATION', '이미 지원한 체험단입니다.'),
      );
    }

    // 지원 정보 저장
    const { data: applicationData, error: insertError } = await supabase
      .from('applications')
      .insert({
        campaign_id: campaignId,
        influencer_id: influencerId,
        motivation: motivation.trim(),
        visit_date: visitDate,
        status: 'pending',
      })
      .select('id, campaign_id, motivation, visit_date, status, created_at')
      .single();

    if (insertError || !applicationData) {
      logger.error('Failed to create application', insertError);
      return respond(
        c,
        failure(500, 'APPLICATION_FAILED', '지원 처리 중 오류가 발생했습니다.'),
      );
    }

    logger.info(`Application created successfully: ${applicationData.id}`);
    return respond(
      c,
      success(
        {
          applicationId: applicationData.id,
          status: applicationData.status,
        },
        201,
      ),
    );
  });

  console.log('[Application Routes] Application routes registered successfully');
};

