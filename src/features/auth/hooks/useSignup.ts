'use client';

import { useMutation } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from '@/lib/remote/api-client';
import { SignupResponseSchema, type SignupRequest } from '@/features/auth/lib/dto';

/**
 * 회원가입 API 호출 함수
 * - POST /auth/signup (baseURL이 /api로 설정되어 있어 최종 경로는 /api/auth/signup)
 * - 성공 시 사용자 정보 반환
 * - 실패 시 에러 메시지 추출하여 throw
 */
const signup = async (data: SignupRequest) => {
  try {
    console.log('회원가입 요청 시작:', { email: data.email, role: data.role });
    const response = await apiClient.post('/auth/signup', data);
    console.log('회원가입 API 응답:', response);
    
    // API 응답이 success 형식인지 확인
    const responseData = response.data?.data || response.data;
    console.log('파싱할 데이터:', responseData);
    
    const parsedData = SignupResponseSchema.parse(responseData);
    console.log('회원가입 성공:', parsedData);
    return parsedData;
  } catch (error) {
    console.error('회원가입 API 에러:', error);
    const message = extractApiErrorMessage(error, '회원가입 중 오류가 발생했습니다.');
    throw new Error(message);
  }
};

/**
 * 회원가입 React Query Hook
 * - useMutation을 사용하여 회원가입 요청 처리
 * - 로딩 상태, 에러 상태, 성공 콜백 제공
 */
export const useSignup = () =>
  useMutation({
    mutationFn: signup,
  });


