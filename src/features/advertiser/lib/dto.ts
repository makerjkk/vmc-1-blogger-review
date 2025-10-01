/**
 * 프론트엔드에서 사용할 DTO 재노출
 * - Backend Schema를 재사용하여 중복 방지
 */

export {
  CreateProfileRequestSchema,
  CreateProfileResponseSchema,
  type CreateProfileRequest,
  type CreateProfileResponse,
  type BusinessCategory,
  BUSINESS_CATEGORIES,
  formatBusinessNumber,
  normalizeBusinessNumber,
} from '../backend/schema';


