import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CreateProfileRequest,
  CreateProfileResponse,
} from './schema';
import { calculateAge } from './schema';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import {
  INFLUENCER_PROFILE_ALREADY_EXISTS,
  INFLUENCER_CHANNEL_URL_DUPLICATE,
  INFLUENCER_UNDERAGE,
  INFLUENCER_PROFILE_CREATION_FAILED,
  INFLUENCER_CHANNEL_CREATION_FAILED,
  INFLUENCER_INTERNAL_ERROR,
} from './error';

/**
 * URL 정규화 - 프로토콜 보정 및 트레일링 슬래시 제거
 */
const normalizeUrl = (url: string): string => {
  let normalized = url.trim();
  
  if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
    normalized = `https://${normalized}`;
  }
  
  if (normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }
  
  return normalized;
};

/**
 * 인플루언서 프로필 생성
 *
 * 처리 순서:
 * 1. 프로필 중복 확인 (user_id 기준)
 * 2. 나이 검증 (만 19세 이상)
 * 3. 채널 URL 중복 확인
 * 4. URL 정규화
 * 5. influencer_profiles INSERT
 * 6. influencer_channels INSERT (각 채널)
 * 7. 실패 시 프로필 롤백
 *
 * @param client - Supabase 서비스 클라이언트
 * @param userId - 사용자 ID
 * @param data - 프로필 생성 요청 데이터
 * @returns 성공 시 프로필 정보, 실패 시 에러 정보
 */
export const createInfluencerProfile = async (
  client: SupabaseClient,
  userId: string,
  data: CreateProfileRequest,
): Promise<HandlerResult<CreateProfileResponse, string>> => {
  try {
    // 1. 프로필 중복 확인
    const { data: existingProfile, error: checkProfileError } = await client
      .from('influencer_profiles')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();

    if (checkProfileError) {
      return failure(
        500,
        INFLUENCER_INTERNAL_ERROR,
        '프로필 중복 확인 중 오류가 발생했습니다.',
      );
    }

    if (existingProfile) {
      return failure(
        400,
        INFLUENCER_PROFILE_ALREADY_EXISTS,
        '이미 등록된 인플루언서 프로필이 있습니다.',
      );
    }

    // 2. 나이 검증 (만 19세 이상)
    const age = calculateAge(data.birthDate);
    if (age < 19) {
      return failure(400, INFLUENCER_UNDERAGE, '만 19세 이상만 가입 가능합니다.');
    }

    // 3. 채널 URL 중복 확인
    const normalizedUrls = data.channels.map((ch) => normalizeUrl(ch.url));
    
    const { data: existingChannels, error: checkChannelError } = await client
      .from('influencer_channels')
      .select('url')
      .in('url', normalizedUrls);

    if (checkChannelError) {
      return failure(
        500,
        INFLUENCER_INTERNAL_ERROR,
        '채널 중복 확인 중 오류가 발생했습니다.',
      );
    }

    if (existingChannels && existingChannels.length > 0) {
      return failure(
        400,
        INFLUENCER_CHANNEL_URL_DUPLICATE,
        '이미 등록된 채널 URL이 있습니다.',
      );
    }

    // 4. influencer_profiles INSERT
    const { data: profileData, error: profileError } = await client
      .from('influencer_profiles')
      .insert({
        user_id: userId,
        birth_date: data.birthDate,
      })
      .select('id, user_id, birth_date')
      .single();

    if (profileError || !profileData) {
      return failure(
        500,
        INFLUENCER_PROFILE_CREATION_FAILED,
        '프로필 생성 중 오류가 발생했습니다.',
      );
    }

    const influencerId = profileData.id;

    // 5. influencer_channels INSERT (각 채널)
    const channelInserts = data.channels.map((channel) => ({
      influencer_id: influencerId,
      channel_type: channel.channelType,
      channel_name: channel.channelName.trim(),
      url: normalizeUrl(channel.url),
      verification_status: 'pending' as const,
    }));

    const { data: channelsData, error: channelsError } = await client
      .from('influencer_channels')
      .insert(channelInserts)
      .select('id, channel_type, channel_name, url, verification_status');

    if (channelsError || !channelsData) {
      // 채널 생성 실패 시 프로필 삭제 (롤백)
      await client.from('influencer_profiles').delete().eq('id', influencerId);
      return failure(
        500,
        INFLUENCER_CHANNEL_CREATION_FAILED,
        '채널 정보 저장 중 오류가 발생했습니다.',
      );
    }

    // 6. 성공 응답 반환
    return success(
      {
        influencerId,
        birthDate: data.birthDate,
        channels: channelsData.map((ch) => ({
          id: ch.id,
          channelType: ch.channel_type,
          channelName: ch.channel_name,
          url: ch.url,
          verificationStatus: ch.verification_status as 'pending' | 'verified' | 'failed',
        })),
      },
      201,
    );
  } catch (error) {
    return failure(
      500,
      INFLUENCER_INTERNAL_ERROR,
      '프로필 생성 중 예상치 못한 오류가 발생했습니다.',
    );
  }
};


