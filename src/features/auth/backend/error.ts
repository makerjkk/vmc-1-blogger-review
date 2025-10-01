/**
 * Auth 관련 에러 코드 정의
 * - 모든 에러 코드는 AUTH_ 접두사로 시작
 */

/**
 * 요청 데이터 유효성 검증 실패
 */
export const AUTH_INVALID_REQUEST = 'AUTH_INVALID_REQUEST';

/**
 * 이미 존재하는 이메일로 가입 시도
 */
export const AUTH_EMAIL_ALREADY_EXISTS = 'AUTH_EMAIL_ALREADY_EXISTS';

/**
 * Supabase Auth 계정 생성 실패
 */
export const AUTH_CREATION_FAILED = 'AUTH_CREATION_FAILED';

/**
 * profiles 테이블 레코드 생성 실패
 */
export const AUTH_PROFILE_CREATION_FAILED = 'AUTH_PROFILE_CREATION_FAILED';

/**
 * terms_agreements 테이블 레코드 생성 실패
 */
export const AUTH_TERMS_AGREEMENT_FAILED = 'AUTH_TERMS_AGREEMENT_FAILED';

/**
 * 알 수 없는 내부 오류
 */
export const AUTH_INTERNAL_ERROR = 'AUTH_INTERNAL_ERROR';


