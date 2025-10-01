import type { Hono } from 'hono';
import { failure, respond, type ErrorResult } from '@/backend/http/response';
import {
  getLogger,
  getSupabase,
  type AppEnv,
} from '@/backend/hono/context';
import { CreateProfileRequestSchema } from './schema';
import { createAdvertiserProfile } from './service';
import { ADVERTISER_INVALID_REQUEST, ADVERTISER_UNAUTHORIZED } from './error';

/**
 * Advertiser 관련 라우트 등록
 * - POST /advertiser/profile: 광고주 프로필 생성
 */
export const registerAdvertiserRoutes = (app: Hono<AppEnv>) => {
  /**
   * 광고주 프로필 생성 엔드포인트
   * - 요청 데이터 검증 후 Service 레이어 호출
   * - 인증된 사용자만 접근 가능
   */
  app.post('/advertiser/profile', async (c) => {
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 사용자 인증 확인
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      logger.warn('Unauthorized advertiser profile creation attempt');
      return respond(
        c,
        failure(401, ADVERTISER_UNAUTHORIZED, '로그인이 필요합니다.'),
      );
    }

    // 요청 본문 파싱
    const body = await c.req.json();

    // Zod 스키마 검증
    const parsedBody = CreateProfileRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      logger.warn(
        'Advertiser profile creation validation failed',
        parsedBody.error.format(),
      );
      return respond(
        c,
        failure(
          400,
          ADVERTISER_INVALID_REQUEST,
          '입력 정보가 올바르지 않습니다.',
          parsedBody.error.format(),
        ),
      );
    }

    // 프로필 생성 처리
    const result = await createAdvertiserProfile(
      supabase,
      user.id,
      parsedBody.data,
    );

    // 로깅
    if (!result.ok) {
      const errorResult = result as ErrorResult<string, unknown>;
      logger.error(
        `Advertiser profile creation failed: ${errorResult.error.code}`,
        errorResult.error.message,
      );
      return respond(c, result);
    }

    logger.info(
      `Advertiser profile created successfully: ${result.data.advertiserId}`,
    );
    return respond(c, result);
  });
};


