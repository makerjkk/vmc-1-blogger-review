/**
 * Advertiser 관련 에러 코드 정의
 * - 모든 에러 코드는 ADVERTISER_ 접두사로 시작
 */

/**
 * 요청 데이터 유효성 검증 실패
 */
export const ADVERTISER_INVALID_REQUEST = 'ADVERTISER_INVALID_REQUEST';

/**
 * 이미 존재하는 프로필로 재등록 시도
 */
export const ADVERTISER_PROFILE_ALREADY_EXISTS =
  'ADVERTISER_PROFILE_ALREADY_EXISTS';

/**
 * 중복된 사업자등록번호 등록 시도
 */
export const ADVERTISER_BUSINESS_NUMBER_DUPLICATE =
  'ADVERTISER_BUSINESS_NUMBER_DUPLICATE';

/**
 * 프로필 생성 실패
 */
export const ADVERTISER_PROFILE_CREATION_FAILED =
  'ADVERTISER_PROFILE_CREATION_FAILED';

/**
 * 사용자 인증 정보 없음
 */
export const ADVERTISER_UNAUTHORIZED = 'ADVERTISER_UNAUTHORIZED';

/**
 * 알 수 없는 내부 오류
 */
export const ADVERTISER_INTERNAL_ERROR = 'ADVERTISER_INTERNAL_ERROR';


