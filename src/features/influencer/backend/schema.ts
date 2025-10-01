import { z } from 'zod';

/**
 * SNS 채널 유형
 */
export const CHANNEL_TYPES = [
  'instagram',
  'youtube',
  'blog',
  'tiktok',
  'twitter',
] as const;

export type ChannelType = (typeof CHANNEL_TYPES)[number];

/**
 * 채널 검증 상태
 */
export const VERIFICATION_STATUS = ['pending', 'verified', 'failed'] as const;

/**
 * 생년월일 검증 - YYYY-MM-DD 형식
 */
const birthDateRegex = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 만 나이 계산 함수
 */
export const calculateAge = (birthDate: string): number => {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age;
};

/**
 * SNS 채널 스키마
 */
export const ChannelSchema = z.object({
  channelType: z.enum(['instagram', 'youtube', 'blog', 'tiktok', 'twitter'], {
    errorMap: () => ({ message: '올바른 채널 유형을 선택해주세요.' }),
  }),
  channelName: z
    .string()
    .min(2, '채널명은 최소 2자 이상이어야 합니다.')
    .max(100, '채널명은 최대 100자까지 입력 가능합니다.'),
  url: z.string().url('올바른 URL 형식이 아닙니다.'),
});

export type Channel = z.infer<typeof ChannelSchema>;

/**
 * 인플루언서 프로필 생성 요청 스키마
 */
export const CreateProfileRequestSchema = z.object({
  birthDate: z
    .string()
    .regex(birthDateRegex, '생년월일은 YYYY-MM-DD 형식이어야 합니다.')
    .refine(
      (date) => {
        const age = calculateAge(date);
        return age >= 19;
      },
      { message: '만 19세 이상만 가입 가능합니다.' }
    ),
  channels: z
    .array(ChannelSchema)
    .min(1, '최소 1개 이상의 SNS 채널을 등록해야 합니다.')
    .max(5, '최대 5개까지 등록 가능합니다.'),
});

export type CreateProfileRequest = z.infer<typeof CreateProfileRequestSchema>;

/**
 * 채널 응답 스키마
 */
export const ChannelResponseSchema = z.object({
  id: z.string().uuid(),
  channelType: z.string(),
  channelName: z.string(),
  url: z.string(),
  verificationStatus: z.enum(['pending', 'verified', 'failed']),
});

export type ChannelResponse = z.infer<typeof ChannelResponseSchema>;

/**
 * 인플루언서 프로필 생성 응답 스키마
 */
export const CreateProfileResponseSchema = z.object({
  influencerId: z.string().uuid(),
  birthDate: z.string(),
  channels: z.array(ChannelResponseSchema),
});

export type CreateProfileResponse = z.infer<typeof CreateProfileResponseSchema>;

/**
 * influencer_profiles 테이블 Row 스키마
 */
export const InfluencerProfileRowSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  birth_date: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type InfluencerProfileRow = z.infer<typeof InfluencerProfileRowSchema>;

/**
 * influencer_channels 테이블 Row 스키마
 */
export const InfluencerChannelRowSchema = z.object({
  id: z.string().uuid(),
  influencer_id: z.string().uuid(),
  channel_type: z.string(),
  channel_name: z.string(),
  url: z.string(),
  verification_status: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type InfluencerChannelRow = z.infer<typeof InfluencerChannelRowSchema>;


