import type { Hono } from 'hono';
import { failure, respond, success, type ErrorResult } from '@/backend/http/response';
import {
  getLogger,
  getSupabase,
  type AppEnv,
} from '@/backend/hono/context';
import { CreateProfileRequestSchema } from './schema';
import { createInfluencerProfile } from './service';
import { INFLUENCER_INVALID_REQUEST, INFLUENCER_UNAUTHORIZED } from './error';

/**
 * Influencer 관련 라우트 등록
 * - POST /influencer/profile: 인플루언서 프로필 생성
 * - GET /influencer/profile/check: 인플루언서 프로필 존재 여부 확인
 */
export const registerInfluencerRoutes = (app: Hono<AppEnv>) => {
  /**
   * 인플루언서 프로필 존재 여부 확인 엔드포인트
   * - 로그인한 사용자의 인플루언서 프로필이 있는지 확인
   */
  app.get('/influencer/profile/check', async (c) => {
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 사용자 인증 확인
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return respond(c, failure(401, INFLUENCER_UNAUTHORIZED, '로그인이 필요합니다.'));
    }

    // 인플루언서 프로필 존재 여부 확인
    const { data: profile, error } = await supabase
      .from('influencer_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      logger.error('Failed to check influencer profile');
      return respond(c, failure(500, 'INTERNAL_ERROR', '프로필 확인 중 오류가 발생했습니다.'));
    }

    return respond(c, success({ hasProfile: !!profile }));
  });

  /**
   * 인플루언서 프로필 생성 엔드포인트
   * - 요청 데이터 검증 후 Service 레이어 호출
   * - 인증된 사용자만 접근 가능
   */
  app.post('/influencer/profile', async (c) => {
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 사용자 인증 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      logger.warn('Unauthorized influencer profile creation attempt');
      return respond(
        c,
        failure(401, INFLUENCER_UNAUTHORIZED, '로그인이 필요합니다.'),
      );
    }

    // 요청 본문 파싱
    const body = await c.req.json();

    // Zod 스키마 검증
    const parsedBody = CreateProfileRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      logger.warn(
        'Influencer profile creation validation failed',
        parsedBody.error.format(),
      );
      return respond(
        c,
        failure(
          400,
          INFLUENCER_INVALID_REQUEST,
          '입력 정보가 올바르지 않습니다.',
          parsedBody.error.format(),
        ),
      );
    }

    // 프로필 생성 처리
    const result = await createInfluencerProfile(
      supabase,
      user.id,
      parsedBody.data,
    );

    // 로깅
    if (!result.ok) {
      const errorResult = result as ErrorResult<string, unknown>;
      logger.error(
        `Influencer profile creation failed: ${errorResult.error.code}`,
        errorResult.error.message,
      );
      return respond(c, result);
    }

    logger.info(`Influencer profile created successfully: ${result.data.influencerId}`);
    return respond(c, result);
  });
};


