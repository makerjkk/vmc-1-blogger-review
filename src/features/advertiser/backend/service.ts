import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CreateProfileRequest,
  CreateProfileResponse,
} from './schema';
import { normalizeBusinessNumber, formatBusinessNumber } from './schema';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import {
  ADVERTISER_PROFILE_ALREADY_EXISTS,
  ADVERTISER_BUSINESS_NUMBER_DUPLICATE,
  ADVERTISER_PROFILE_CREATION_FAILED,
  ADVERTISER_INTERNAL_ERROR,
} from './error';

/**
 * 광고주 프로필 생성
 *
 * 처리 순서:
 * 1. 프로필 중복 확인 (user_id 기준)
 * 2. 사업자등록번호 중복 확인
 * 3. 사업자등록번호 정규화 (하이픈 제거)
 * 4. advertiser_profiles INSERT
 *
 * @param client - Supabase 서비스 클라이언트
 * @param userId - 사용자 ID
 * @param data - 프로필 생성 요청 데이터
 * @returns 성공 시 프로필 정보, 실패 시 에러 정보
 */
export const createAdvertiserProfile = async (
  client: SupabaseClient,
  userId: string,
  data: CreateProfileRequest,
): Promise<HandlerResult<CreateProfileResponse, string>> => {
  try {
    // 1. 프로필 중복 확인
    const { data: existingProfile, error: checkProfileError } = await client
      .from('advertiser_profiles')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();

    if (checkProfileError) {
      return failure(
        500,
        ADVERTISER_INTERNAL_ERROR,
        '프로필 중복 확인 중 오류가 발생했습니다.',
      );
    }

    if (existingProfile) {
      return failure(
        400,
        ADVERTISER_PROFILE_ALREADY_EXISTS,
        '이미 등록된 광고주 프로필이 있습니다.',
      );
    }

    // 2. 사업자등록번호 정규화 (하이픈 제거)
    const normalizedBusinessNumber = normalizeBusinessNumber(data.businessNumber);

    // 3. 사업자등록번호 중복 확인
    const { data: existingBusiness, error: checkBusinessError } = await client
      .from('advertiser_profiles')
      .select('id')
      .eq('business_number', normalizedBusinessNumber)
      .maybeSingle();

    if (checkBusinessError) {
      return failure(
        500,
        ADVERTISER_INTERNAL_ERROR,
        '사업자등록번호 중복 확인 중 오류가 발생했습니다.',
      );
    }

    if (existingBusiness) {
      return failure(
        400,
        ADVERTISER_BUSINESS_NUMBER_DUPLICATE,
        '이미 등록된 사업자등록번호입니다.',
      );
    }

    // 4. advertiser_profiles INSERT
    const { data: profileData, error: profileError } = await client
      .from('advertiser_profiles')
      .insert({
        user_id: userId,
        business_name: data.businessName.trim(),
        location: data.location.trim(),
        category: data.category,
        business_number: normalizedBusinessNumber,
      })
      .select('id, business_name, location, category, business_number')
      .single();

    if (profileError || !profileData) {
      return failure(
        500,
        ADVERTISER_PROFILE_CREATION_FAILED,
        '프로필 생성 중 오류가 발생했습니다.',
      );
    }

    // 5. 성공 응답 반환 (사업자번호는 포맷팅하여 반환)
    return success(
      {
        advertiserId: profileData.id,
        businessName: profileData.business_name,
        location: profileData.location,
        category: profileData.category,
        businessNumber: formatBusinessNumber(profileData.business_number),
      },
      201,
    );
  } catch (error) {
    return failure(
      500,
      ADVERTISER_INTERNAL_ERROR,
      '프로필 생성 중 예상치 못한 오류가 발생했습니다.',
    );
  }
};


