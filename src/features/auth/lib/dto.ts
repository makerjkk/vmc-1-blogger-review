/**
 * 프론트엔드에서 사용할 DTO 재노출
 * - Backend Schema를 재사용하여 중복 방지
 */

export {
  SignupRequestSchema,
  SignupResponseSchema,
  type SignupRequest,
  type SignupResponse,
  type UserRole,
  USER_ROLES,
} from '../backend/schema';


