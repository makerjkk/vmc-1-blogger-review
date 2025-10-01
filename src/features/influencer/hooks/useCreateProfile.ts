'use client';

import { useMutation } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from '@/lib/remote/api-client';
import {
  CreateProfileResponseSchema,
  type CreateProfileRequest,
} from '@/features/influencer/lib/dto';

/**
 * 인플루언서 프로필 생성 API 호출 함수
 * - POST /influencer/profile (baseURL이 /api로 설정되어 있어 최종 경로는 /api/influencer/profile)
 * - 성공 시 프로필 정보 반환
 * - 실패 시 에러 메시지 추출하여 throw
 */
const createProfile = async (data: CreateProfileRequest) => {
  try {
    const { data: responseData } = await apiClient.post(
      '/influencer/profile',
      data,
    );
    return CreateProfileResponseSchema.parse(responseData);
  } catch (error) {
    const message = extractApiErrorMessage(
      error,
      '프로필 생성 중 오류가 발생했습니다.',
    );
    throw new Error(message);
  }
};

/**
 * 인플루언서 프로필 생성 React Query Hook
 * - useMutation을 사용하여 프로필 생성 요청 처리
 * - 로딩 상태, 에러 상태, 성공 콜백 제공
 */
export const useCreateProfile = () =>
  useMutation({
    mutationFn: createProfile,
  });


