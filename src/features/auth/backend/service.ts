import type { SupabaseClient } from '@supabase/supabase-js';
import type { SignupRequest, SignupResponse } from './schema';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import {
  AUTH_EMAIL_ALREADY_EXISTS,
  AUTH_CREATION_FAILED,
  AUTH_PROFILE_CREATION_FAILED,
  AUTH_TERMS_AGREEMENT_FAILED,
  AUTH_INTERNAL_ERROR,
} from './error';

/**
 * 회원가입 처리 - Supabase Auth 계정 생성 및 프로필 저장
 *
 * 처리 순서:
 * 1. 이메일 중복 확인
 * 2. Supabase Auth 계정 생성
 * 3. profiles 테이블에 레코드 삽입
 * 4. terms_agreements 테이블에 약관 동의 이력 저장
 * 5. 실패 시 롤백 처리 (Supabase Auth는 수동 삭제)
 *
 * @param client - Supabase 서비스 클라이언트
 * @param data - 회원가입 요청 데이터
 * @returns 성공 시 사용자 정보, 실패 시 에러 정보
 */
export const createUserWithProfile = async (
  client: SupabaseClient,
  data: SignupRequest,
): Promise<HandlerResult<SignupResponse, string>> => {
  try {
    // 1. 이메일 중복 확인
    const { data: existingProfile, error: checkError } = await client
      .from('profiles')
      .select('email, role')
      .eq('email', data.email)
      .maybeSingle();

    if (checkError) {
      return failure(500, AUTH_INTERNAL_ERROR, '이메일 중복 확인 중 오류가 발생했습니다.');
    }

    if (existingProfile) {
      const roleText = existingProfile.role === 'influencer' ? '인플루언서' : '광고주';
      return failure(
        400, 
        AUTH_EMAIL_ALREADY_EXISTS, 
        `이미 ${roleText}로 가입된 이메일입니다. 로그인 페이지에서 로그인해주세요.`
      );
    }

    // 2. Supabase Auth 계정 생성
    // 이메일 확인 비활성화 (즉시 로그인 가능하도록)
    console.log('[Auth Service] Creating Supabase Auth user:', { email: data.email, role: data.role });
    const { data: authData, error: authError } = await client.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        emailRedirectTo: undefined,
        data: {
          name: data.name,
          phone: data.phone,
          role: data.role,
        },
      },
    });

    if (authError || !authData.user) {
      console.error('[Auth Service] Auth user creation failed:', {
        error: authError,
        message: authError?.message,
        code: authError?.code,
        status: authError?.status,
      });
      return failure(
        400,
        AUTH_CREATION_FAILED,
        authError?.message || '회원가입 처리 중 오류가 발생했습니다.',
      );
    }

    console.log('[Auth Service] Auth user created successfully:', { userId: authData.user.id });

    const userId = authData.user.id;
    
    // 이메일 확인 필요 여부 체크
    // 프로덕션: authData.user.email_confirmed_at === null
    // 개발: 항상 true (Dialog UI 테스트용)
    const requiresEmailConfirmation = true; // authData.user.email_confirmed_at === null;

    // Auth 사용자가 실제로 생성되었는지 재확인 (타이밍 이슈 방지)
    const { data: authUserCheck } = await client.auth.admin.getUserById(userId);
    if (!authUserCheck.user) {
      console.error('[Auth Service] Auth user not found after creation:', userId);
      return failure(500, AUTH_INTERNAL_ERROR, '사용자 생성 확인 중 오류가 발생했습니다.');
    }

    // 3. profiles 테이블에 레코드 삽입
    console.log('[Auth Service] Inserting profile:', { userId, email: data.email, role: data.role });
    const { error: profileError } = await client.from('profiles').insert({
      user_id: userId,
      name: data.name,
      phone: data.phone,
      email: data.email,
      role: data.role,
    });

    if (profileError) {
      console.error('[Auth Service] Profile creation failed:', {
        error: profileError,
        message: profileError.message,
        code: profileError.code,
        details: profileError.details,
      });
      // 프로필 생성 실패 시 Auth 계정 삭제 (롤백)
      await client.auth.admin.deleteUser(userId);
      return failure(
        500,
        AUTH_PROFILE_CREATION_FAILED,
        '프로필 생성 중 오류가 발생했습니다.',
      );
    }

    console.log('[Auth Service] Profile created successfully');

    // 4. terms_agreements 테이블에 약관 동의 이력 저장
    const { error: termsError } = await client.from('terms_agreements').insert({
      user_id: userId,
    });

    if (termsError) {
      // 약관 동의 저장 실패 시 프로필 및 Auth 계정 삭제 (롤백)
      await client.from('profiles').delete().eq('user_id', userId);
      await client.auth.admin.deleteUser(userId);
      return failure(
        500,
        AUTH_TERMS_AGREEMENT_FAILED,
        '약관 동의 처리 중 오류가 발생했습니다.',
      );
    }

    // 5. 성공 응답 반환
    return success(
      {
        userId,
        email: data.email,
        role: data.role,
        requiresVerification: requiresEmailConfirmation,
      },
      201,
    );
  } catch (error) {
    return failure(
      500,
      AUTH_INTERNAL_ERROR,
      '회원가입 처리 중 예상치 못한 오류가 발생했습니다.',
    );
  }
};


