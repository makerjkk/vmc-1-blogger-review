import { z } from 'zod';

/**
 * 사업자 카테고리
 */
export const BUSINESS_CATEGORIES = [
  'restaurant',
  'cafe',
  'beauty',
  'fashion',
  'lifestyle',
  'etc',
] as const;

export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

/**
 * 사업자등록번호 정규식 (XXX-XX-XXXXX)
 */
const businessNumberRegex = /^\d{3}-\d{2}-\d{5}$/;

/**
 * 사업자등록번호 정규화 - 하이픈 제거
 */
export const normalizeBusinessNumber = (businessNumber: string): string => {
  return businessNumber.replace(/-/g, '');
};

/**
 * 사업자등록번호 포맷팅 - 하이픈 추가 (XXX-XX-XXXXX)
 */
export const formatBusinessNumber = (businessNumber: string): string => {
  const numbers = businessNumber.replace(/\D/g, '');
  if (numbers.length <= 3) return numbers;
  if (numbers.length <= 5) return `${numbers.slice(0, 3)}-${numbers.slice(3)}`;
  return `${numbers.slice(0, 3)}-${numbers.slice(3, 5)}-${numbers.slice(5, 10)}`;
};

/**
 * 광고주 프로필 생성 요청 스키마
 */
export const CreateProfileRequestSchema = z.object({
  businessName: z
    .string()
    .min(2, '업체명은 최소 2자 이상이어야 합니다.')
    .max(100, '업체명은 최대 100자까지 입력 가능합니다.'),
  location: z
    .string()
    .min(5, '위치는 최소 5자 이상이어야 합니다.')
    .max(200, '위치는 최대 200자까지 입력 가능합니다.'),
  category: z.enum(
    ['restaurant', 'cafe', 'beauty', 'fashion', 'lifestyle', 'etc'],
    {
      errorMap: () => ({ message: '올바른 카테고리를 선택해주세요.' }),
    }
  ),
  businessNumber: z
    .string()
    .regex(
      businessNumberRegex,
      '사업자등록번호는 XXX-XX-XXXXX 형식이어야 합니다.'
    ),
});

export type CreateProfileRequest = z.infer<typeof CreateProfileRequestSchema>;

/**
 * 광고주 프로필 생성 응답 스키마
 */
export const CreateProfileResponseSchema = z.object({
  advertiserId: z.string().uuid(),
  businessName: z.string(),
  location: z.string(),
  category: z.string(),
  businessNumber: z.string(),
});

export type CreateProfileResponse = z.infer<
  typeof CreateProfileResponseSchema
>;

/**
 * advertiser_profiles 테이블 Row 스키마
 */
export const AdvertiserProfileRowSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  business_name: z.string(),
  location: z.string(),
  category: z.string(),
  business_number: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type AdvertiserProfileRow = z.infer<typeof AdvertiserProfileRowSchema>;


