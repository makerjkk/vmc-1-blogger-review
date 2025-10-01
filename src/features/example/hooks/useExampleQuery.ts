'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from '@/lib/remote/api-client';
import { ExampleResponseSchema } from '@/features/example/lib/dto';

/**
 * Example 데이터 조회 API 호출 함수
 * - GET /example/:id (baseURL이 /api로 설정되어 있어 최종 경로는 /api/example/:id)
 * - 성공 시 Example 데이터 반환
 * - 실패 시 에러 메시지 추출하여 throw
 */
const fetchExample = async (id: string) => {
  try {
    const { data } = await apiClient.get(`/example/${id}`);
    return ExampleResponseSchema.parse(data);
  } catch (error) {
    const message = extractApiErrorMessage(error, 'Failed to fetch example.');
    throw new Error(message);
  }
};

export const useExampleQuery = (id: string) =>
  useQuery({
    queryKey: ['example', id],
    queryFn: () => fetchExample(id),
    enabled: Boolean(id),
    staleTime: 60 * 1000,
  });
