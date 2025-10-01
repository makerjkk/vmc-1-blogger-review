import { z } from 'zod';

/**
 * 휴대폰번호 정규식 (010-XXXX-XXXX)
 */
const PHONE_REGEX = /^010-\d{4}-\d{4}$/;

/**
 * 사용자 역할 Enum
 */
export const USER_ROLES = ['influencer', 'advertiser'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/**
 * 회원가입 요청 스키마
 * - 이름, 휴대폰, 이메일, 비밀번호, 역할, 약관동의
 */
export const SignupRequestSchema = z
  .object({
    name: z
      .string()
      .min(2, '이름은 최소 2자 이상이어야 합니다.')
      .max(50, '이름은 최대 50자까지 입력 가능합니다.'),
    phone: z
      .string()
      .regex(PHONE_REGEX, '휴대폰번호는 010-XXXX-XXXX 형식이어야 합니다.'),
    email: z.string().email('올바른 이메일 형식이 아닙니다.'),
    password: z.string().min(8, '비밀번호는 최소 8자 이상이어야 합니다.'),
    role: z.enum(['influencer', 'advertiser'], {
      errorMap: () => ({
        message: '역할은 인플루언서 또는 광고주 중 하나를 선택해야 합니다.',
      }),
    }),
    agreeToTerms: z.boolean(),
  })
  .refine((data) => data.agreeToTerms === true, {
    message: '약관에 동의해야 회원가입이 가능합니다.',
    path: ['agreeToTerms'],
  });

export type SignupRequest = z.infer<typeof SignupRequestSchema>;

/**
 * 회원가입 응답 스키마
 * - 생성된 사용자 정보 반환
 */
export const SignupResponseSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  role: z.enum(['influencer', 'advertiser']),
  requiresVerification: z.boolean(),
});

export type SignupResponse = z.infer<typeof SignupResponseSchema>;

/**
 * profiles 테이블 Row 스키마
 * - DB 조회 결과 매핑용
 */
export const ProfileRowSchema = z.object({
  user_id: z.string().uuid(),
  name: z.string(),
  phone: z.string(),
  email: z.string(),
  role: z.enum(['influencer', 'advertiser']),
  created_at: z.string(),
  updated_at: z.string(),
});

export type ProfileRow = z.infer<typeof ProfileRowSchema>;

