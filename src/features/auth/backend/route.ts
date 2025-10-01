import type { Hono } from 'hono';
import { failure, respond, success, type ErrorResult } from '@/backend/http/response';
import {
  getLogger,
  getSupabase,
  type AppEnv,
} from '@/backend/hono/context';
import { SignupRequestSchema } from './schema';
import { createUserWithProfile } from './service';
import { AUTH_INVALID_REQUEST } from './error';

/**
 * Auth 관련 라우트 등록
 * - POST /auth/signup: 회원가입
 * - GET /auth/profile: 현재 사용자 프로필 조회
 */
export const registerAuthRoutes = (app: Hono<AppEnv>) => {
  console.log('[Auth Routes] Registering auth routes...');
  
  /**
   * 현재 사용자 프로필 조회 엔드포인트
   * - 로그인한 사용자의 역할 정보 반환
   */
  app.get('/auth/profile', async (c) => {
    const logger = getLogger(c);
    const supabase = getSupabase(c);

    // 사용자 인증 확인
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return respond(c, failure(401, 'UNAUTHORIZED', '로그인이 필요합니다.'));
    }

    // profiles 테이블에서 역할 조회
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error || !profile) {
      logger.error('Failed to fetch user profile');
      return respond(c, failure(404, 'PROFILE_NOT_FOUND', '프로필을 찾을 수 없습니다.'));
    }

    return respond(c, success({ role: profile.role }));
  });
  
  /**
   * 회원가입 엔드포인트
   * - 요청 데이터 검증 후 Service 레이어 호출
   */
  app.post('/auth/signup', async (c) => {
    console.log('[Auth Routes] POST /auth/signup called');
    const logger = getLogger(c);

    // 요청 본문 파싱
    const body = await c.req.json();

    // Zod 스키마 검증
    const parsedBody = SignupRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      logger.warn('Signup request validation failed', parsedBody.error.format());
      return respond(
        c,
        failure(
          400,
          AUTH_INVALID_REQUEST,
          '입력 정보가 올바르지 않습니다.',
          parsedBody.error.format(),
        ),
      );
    }

    // Supabase 클라이언트 가져오기
    const supabase = getSupabase(c);

    // 회원가입 처리
    const result = await createUserWithProfile(supabase, parsedBody.data);

    // 로깅
    if (!result.ok) {
      const errorResult = result as ErrorResult<string, unknown>;
      logger.error(`User creation failed: ${errorResult.error.code}`, errorResult.error.message);
      return respond(c, result);
    }

    logger.info(`User created successfully: ${result.data.userId}`);
    return respond(c, result);
  });
  
  console.log('[Auth Routes] Auth routes registered successfully');
};

