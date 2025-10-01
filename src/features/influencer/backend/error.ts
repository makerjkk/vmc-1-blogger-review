/**
 * Influencer 관련 에러 코드 정의
 * - 모든 에러 코드는 INFLUENCER_ 접두사로 시작
 */

/**
 * 요청 데이터 유효성 검증 실패
 */
export const INFLUENCER_INVALID_REQUEST = 'INFLUENCER_INVALID_REQUEST';

/**
 * 이미 존재하는 프로필로 재등록 시도
 */
export const INFLUENCER_PROFILE_ALREADY_EXISTS =
  'INFLUENCER_PROFILE_ALREADY_EXISTS';

/**
 * 중복된 채널 URL 등록 시도
 */
export const INFLUENCER_CHANNEL_URL_DUPLICATE =
  'INFLUENCER_CHANNEL_URL_DUPLICATE';

/**
 * 만 19세 미만 미성년자
 */
export const INFLUENCER_UNDERAGE = 'INFLUENCER_UNDERAGE';

/**
 * 프로필 생성 실패
 */
export const INFLUENCER_PROFILE_CREATION_FAILED =
  'INFLUENCER_PROFILE_CREATION_FAILED';

/**
 * 채널 생성 실패
 */
export const INFLUENCER_CHANNEL_CREATION_FAILED =
  'INFLUENCER_CHANNEL_CREATION_FAILED';

/**
 * 사용자 인증 정보 없음
 */
export const INFLUENCER_UNAUTHORIZED = 'INFLUENCER_UNAUTHORIZED';

/**
 * 알 수 없는 내부 오류
 */
export const INFLUENCER_INTERNAL_ERROR = 'INFLUENCER_INTERNAL_ERROR';


