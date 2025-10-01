/**
 * 프론트엔드에서 사용할 DTO 재노출
 * - Backend Schema를 재사용하여 중복 방지
 */

export {
  CreateProfileRequestSchema,
  CreateProfileResponseSchema,
  ChannelSchema,
  type CreateProfileRequest,
  type CreateProfileResponse,
  type Channel,
  type ChannelType,
  CHANNEL_TYPES,
  calculateAge,
} from '../backend/schema';


