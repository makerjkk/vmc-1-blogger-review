'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser-client';
import {
  CreateProfileRequestSchema,
  type CreateProfileRequest,
  type ChannelType,
  CHANNEL_TYPES,
} from '@/features/influencer/lib/dto';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

type InfluencerOnboardingPageProps = {
  params: Promise<Record<string, never>>;
};

/**
 * 채널 유형 한글 매핑
 */
const CHANNEL_TYPE_LABELS: Record<ChannelType, string> = {
  instagram: 'Instagram',
  youtube: 'YouTube',
  blog: 'Blog',
  tiktok: 'TikTok',
  twitter: 'Twitter',
};

/**
 * 인플루언서 정보 등록 페이지
 * - 생년월일 입력
 * - SNS 채널 정보 (1-5개)
 * - react-hook-form + Zod 스키마 검증
 * - 동적 채널 추가/삭제
 * - 성공 시 홈으로 리디렉션
 */
export default function InfluencerOnboardingPage({
  params,
}: InfluencerOnboardingPageProps) {
  void params;
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useCurrentUser();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [existingProfileId, setExistingProfileId] = useState<string | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<CreateProfileRequest>({
    resolver: zodResolver(CreateProfileRequestSchema),
    mode: 'onChange',
    defaultValues: {
      birthDate: '',
      channels: [
        {
          channelType: 'instagram',
          channelName: '',
          url: '',
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'channels',
  });

  /**
   * 인증되지 않은 사용자는 로그인 페이지로 리디렉션
   */
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  /**
   * 기존 프로필 로드
   */
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setIsLoadingProfile(false);
      return;
    }

    const loadExistingProfile = async () => {
      try {
        const supabase = getSupabaseBrowserClient();

        // 프로필 조회
        const { data: profile } = await (supabase
          .from('influencer_profiles') as any)
          .select('id, birth_date')
          .eq('user_id', user.id)
          .maybeSingle();

        if (profile) {
          setExistingProfileId(profile.id);
          setValue('birthDate', profile.birth_date);

          // 채널 정보 조회
          const { data: channels } = await (supabase
            .from('influencer_channels') as any)
            .select('channel_type, channel_name, url')
            .eq('influencer_id', profile.id)
            .order('created_at', { ascending: true });

          if (channels && channels.length > 0) {
            setValue('channels', channels.map((ch: any) => ({
              channelType: ch.channel_type,
              channelName: ch.channel_name,
              url: ch.url,
            })));
          }
        }
      } catch (error) {
        console.error('[Influencer Onboarding] Failed to load profile:', error);
      } finally {
        setIsLoadingProfile(false);
      }
    };

    loadExistingProfile();
  }, [isAuthenticated, user, setValue]);

  /**
   * 채널 추가 핸들러
   */
  const handleAddChannel = useCallback(() => {
    if (fields.length < 5) {
      append({
        channelType: 'instagram',
        channelName: '',
        url: '',
      });
    }
  }, [fields.length, append]);

  /**
   * 폼 제출 핸들러 - Supabase Browser Client 직접 사용
   */
  const onSubmit = useCallback(
    async (data: CreateProfileRequest) => {
      if (!user) {
        toast({
          title: '오류',
          description: '로그인이 필요합니다.',
          variant: 'destructive',
        });
        return;
      }

      try {
        setIsSubmitting(true);
        const supabase = getSupabaseBrowserClient();

        if (existingProfileId) {
          // 기존 프로필 수정
          // 1. 프로필 업데이트
          const { error: profileError } = await (supabase
            .from('influencer_profiles') as any)
            .update({
              birth_date: data.birthDate,
            })
            .eq('id', existingProfileId);

          if (profileError) {
            throw new Error(profileError?.message || '프로필 수정 중 오류가 발생했습니다.');
          }

          // 2. 기존 채널 삭제
          await (supabase
            .from('influencer_channels') as any)
            .delete()
            .eq('influencer_id', existingProfileId);

          // 3. 새 채널 추가
          const channelInserts = data.channels.map((channel) => ({
            influencer_id: existingProfileId,
            channel_type: channel.channelType,
            channel_name: channel.channelName.trim(),
            url: channel.url.trim(),
            verification_status: 'pending' as const,
          }));

          const { error: channelsError } = await (supabase
            .from('influencer_channels') as any)
            .insert(channelInserts);

          if (channelsError) {
            throw new Error(channelsError.message || '채널 정보 저장 중 오류가 발생했습니다.');
          }

          toast({
            title: '프로필 수정 완료! 🎉',
            description: '인플루언서 프로필이 성공적으로 수정되었습니다.',
          });
        } else {
          // 신규 프로필 생성
          // 1. 프로필 생성
          const { data: profileData, error: profileError } = await (supabase
            .from('influencer_profiles') as any)
            .insert({
              user_id: user.id,
              birth_date: data.birthDate,
            })
            .select('id')
            .single();

          if (profileError || !profileData) {
            throw new Error(profileError?.message || '프로필 생성 중 오류가 발생했습니다.');
          }

          // 2. 채널 정보 생성
          const channelInserts = data.channels.map((channel) => ({
            influencer_id: profileData.id,
            channel_type: channel.channelType,
            channel_name: channel.channelName.trim(),
            url: channel.url.trim(),
            verification_status: 'pending' as const,
          }));

          const { error: channelsError } = await (supabase
            .from('influencer_channels') as any)
            .insert(channelInserts);

          if (channelsError) {
            // 롤백: 프로필 삭제
            await supabase.from('influencer_profiles').delete().eq('id', profileData.id);
            throw new Error(channelsError.message || '채널 정보 저장 중 오류가 발생했습니다.');
          }

          toast({
            title: '프로필 등록 완료! 🎉',
            description: '인플루언서 프로필이 성공적으로 등록되었습니다.',
          });
        }

        setTimeout(() => {
          router.push('/');
        }, 1000);
      } catch (error) {
        console.error('[Influencer Onboarding] Profile creation failed:', error);
        toast({
          title: '프로필 등록 실패',
          description:
            error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.',
          variant: 'destructive',
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [user, toast, router, existingProfileId],
  );

  if (isLoading || !isAuthenticated || isLoadingProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-slate-500">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-3 text-center">
        <h1 className="text-3xl font-semibold">
          {existingProfileId ? '인플루언서 프로필 수정' : '인플루언서 정보 등록'}
        </h1>
        <p className="text-slate-500">
          {existingProfileId 
            ? '프로필 정보를 수정하실 수 있습니다.'
            : '생년월일과 SNS 채널 정보를 등록하여 체험단 지원을 시작하세요.'
          }
        </p>
      </header>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-6 rounded-xl border border-slate-200 bg-white p-8 shadow-sm"
      >
        {/* 생년월일 입력 */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="birthDate">생년월일 *</Label>
          <Input
            id="birthDate"
            type="date"
            {...register('birthDate')}
            className={errors.birthDate ? 'border-red-500' : ''}
          />
          {errors.birthDate && (
            <p className="text-xs text-red-500">{errors.birthDate.message}</p>
          )}
          <p className="text-xs text-slate-500">
            만 19세 이상만 인플루언서로 활동 가능합니다.
          </p>
        </div>

        {/* SNS 채널 정보 */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <Label>SNS 채널 정보 *</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddChannel}
              disabled={fields.length >= 5}
            >
              <Plus className="mr-1 h-4 w-4" />
              채널 추가 ({fields.length}/5)
            </Button>
          </div>

          {fields.map((field, index) => (
            <div
              key={field.id}
              className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">
                  채널 {index + 1}
                </span>
                {fields.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => remove(index)}
                    className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              {/* 채널 유형 */}
              <div className="flex flex-col gap-2">
                <Label htmlFor={`channels.${index}.channelType`}>
                  채널 유형
                </Label>
                <Select
                  value={watch(`channels.${index}.channelType`)}
                  onValueChange={(value) =>
                    setValue(`channels.${index}.channelType`, value as ChannelType, {
                      shouldValidate: true,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="채널 유형 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {CHANNEL_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {CHANNEL_TYPE_LABELS[type]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.channels?.[index]?.channelType && (
                  <p className="text-xs text-red-500">
                    {errors.channels[index]?.channelType?.message}
                  </p>
                )}
              </div>

              {/* 채널명 */}
              <div className="flex flex-col gap-2">
                <Label htmlFor={`channels.${index}.channelName`}>채널명</Label>
                <Input
                  id={`channels.${index}.channelName`}
                  placeholder="예: 맛집탐방러"
                  {...register(`channels.${index}.channelName`)}
                  className={
                    errors.channels?.[index]?.channelName ? 'border-red-500' : ''
                  }
                />
                {errors.channels?.[index]?.channelName && (
                  <p className="text-xs text-red-500">
                    {errors.channels[index]?.channelName?.message}
                  </p>
                )}
              </div>

              {/* 채널 URL */}
              <div className="flex flex-col gap-2">
                <Label htmlFor={`channels.${index}.url`}>채널 URL</Label>
                <Input
                  id={`channels.${index}.url`}
                  type="url"
                  placeholder="https://instagram.com/username"
                  {...register(`channels.${index}.url`)}
                  className={errors.channels?.[index]?.url ? 'border-red-500' : ''}
                />
                {errors.channels?.[index]?.url && (
                  <p className="text-xs text-red-500">
                    {errors.channels[index]?.url?.message}
                  </p>
                )}
              </div>
            </div>
          ))}

          {errors.channels && typeof errors.channels === 'object' && 'message' in errors.channels && (
            <p className="text-xs text-red-500">{errors.channels.message as string}</p>
          )}
        </div>

        {/* 안내 메시지 */}
        <div className="rounded-md bg-blue-50 p-4">
          <p className="text-sm text-blue-800">
            ℹ️ 채널 정보는 검증 후 체험단 지원 시 사용됩니다. 정확한 정보를 입력해주세요.
          </p>
        </div>

        {/* 제출 버튼 */}
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/')}
            className="flex-1"
          >
            나중에 하기
          </Button>
          <Button
            type="submit"
            disabled={!isValid || isSubmitting}
            className="flex-1"
          >
            {isSubmitting 
              ? (existingProfileId ? '수정 중...' : '등록 중...')
              : (existingProfileId ? '프로필 수정' : '프로필 등록')
            }
          </Button>
        </div>
      </form>
    </div>
  );
}
