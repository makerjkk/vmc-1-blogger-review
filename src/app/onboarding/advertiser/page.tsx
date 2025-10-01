'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser-client';
import {
  CreateProfileRequestSchema,
  type CreateProfileRequest,
  type BusinessCategory,
  BUSINESS_CATEGORIES,
  formatBusinessNumber,
  normalizeBusinessNumber,
} from '@/features/advertiser/lib/dto';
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

type AdvertiserOnboardingPageProps = {
  params: Promise<Record<string, never>>;
};

const CATEGORY_LABELS: Record<BusinessCategory, string> = {
  restaurant: '음식점',
  cafe: '카페',
  beauty: '뷰티',
  fashion: '패션',
  lifestyle: '라이프스타일',
  etc: '기타',
};

export default function AdvertiserOnboardingPage({
  params,
}: AdvertiserOnboardingPageProps) {
  void params;
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useCurrentUser();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [existingProfileId, setExistingProfileId] = useState<string | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<CreateProfileRequest>({
    resolver: zodResolver(CreateProfileRequestSchema),
    mode: 'onChange',
    defaultValues: {
      businessName: '',
      location: '',
      category: 'restaurant',
      businessNumber: '',
    },
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setIsLoadingProfile(false);
      return;
    }

    const loadExistingProfile = async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data: profile, error } = await (supabase
          .from('advertiser_profiles') as any)
          .select('id, business_name, location, category, business_number')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) {
          console.error('Failed to load profile:', error);
        }

        if (profile) {
          setExistingProfileId(profile.id);
          setValue('businessName', profile.business_name);
          setValue('location', profile.location);
          setValue('category', profile.category as BusinessCategory);
          setValue('businessNumber', formatBusinessNumber(profile.business_number));
        }
      } catch (err) {
        console.error('Error loading profile:', err);
      } finally {
        setIsLoadingProfile(false);
      }
    };

    loadExistingProfile();
  }, [isAuthenticated, user, setValue]);

  const businessNumber = watch('businessNumber');
  useEffect(() => {
    if (businessNumber) {
      const normalized = normalizeBusinessNumber(businessNumber);
      const formatted = formatBusinessNumber(normalized);
      if (formatted !== businessNumber) {
        setValue('businessNumber', formatted, { shouldValidate: true });
      }
    }
  }, [businessNumber, setValue]);

  const onSubmit = useCallback(
    async (data: CreateProfileRequest) => {
      if (!user) {
        toast({
          variant: 'destructive',
          title: '로그인이 필요합니다',
          description: '다시 로그인해 주세요.',
        });
        router.push('/login');
        return;
      }

      try {
        setIsSubmitting(true);
        const supabase = getSupabaseBrowserClient();
        const normalizedBusinessNumber = normalizeBusinessNumber(data.businessNumber);

        if (existingProfileId) {
          const { error: profileError } = await (supabase
            .from('advertiser_profiles') as any)
            .update({
              business_name: data.businessName,
              location: data.location,
              category: data.category,
              business_number: normalizedBusinessNumber,
            })
            .eq('id', existingProfileId);

          if (profileError) {
            throw new Error(profileError.message || '프로필 수정 중 오류가 발생했습니다.');
          }

          toast({
            title: '프로필 수정 완료! 🎉',
            description: '광고주 프로필이 성공적으로 수정되었습니다.',
          });
        } else {
          const { error: profileError } = await (supabase
            .from('advertiser_profiles') as any)
            .insert({
              user_id: user.id,
              business_name: data.businessName,
              location: data.location,
              category: data.category,
              business_number: normalizedBusinessNumber,
            });

          if (profileError) {
            throw new Error(profileError.message || '프로필 등록 중 오류가 발생했습니다.');
          }

          toast({
            title: '프로필 등록 완료! 🎉',
            description: '광고주 프로필이 성공적으로 등록되었습니다.',
          });
        }

        setTimeout(() => {
          router.push('/');
        }, 1000);
      } catch (error) {
        console.error('Profile submission error:', error);
        toast({
          variant: 'destructive',
          title: existingProfileId ? '프로필 수정 실패' : '프로필 등록 실패',
          description: error instanceof Error ? error.message : '프로필 처리 중 오류가 발생했습니다.',
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [user, toast, router, existingProfileId],
  );

  if (isLoading || isLoadingProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">로딩 중...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md space-y-6 rounded-lg bg-white p-8 shadow-lg">
        <h1 className="text-3xl font-semibold">
          {existingProfileId ? '광고주 프로필 수정' : '광고주 정보 등록'}
        </h1>
        <p className="text-slate-600">
          {existingProfileId
            ? '업체 정보를 수정하세요'
            : '체험단을 진행하기 위해 업체 정보를 등록하세요'}
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="businessName">업체명</Label>
            <Input
              id="businessName"
              placeholder="예: 맛있는 레스토랑"
              {...register('businessName')}
            />
            {errors.businessName && (
              <p className="text-sm text-red-600">{errors.businessName.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">위치</Label>
            <Input
              id="location"
              placeholder="예: 서울특별시 강남구"
              {...register('location')}
            />
            {errors.location && (
              <p className="text-sm text-red-600">{errors.location.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">업종</Label>
            <Select
              value={watch('category')}
              onValueChange={(value: BusinessCategory) => setValue('category', value, { shouldValidate: true })}
            >
              <SelectTrigger>
                <SelectValue placeholder="업종 선택" />
              </SelectTrigger>
              <SelectContent>
                {BUSINESS_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && (
              <p className="text-sm text-red-600">{errors.category.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="businessNumber">사업자등록번호</Label>
            <Input
              id="businessNumber"
              placeholder="예: 123-45-67890"
              {...register('businessNumber')}
            />
            {errors.businessNumber && (
              <p className="text-sm text-red-600">{errors.businessNumber.message}</p>
            )}
            <p className="text-xs text-slate-500">
              하이픈(-)은 자동으로 입력됩니다
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              className="flex-1"
            >
              취소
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
    </div>
  );
}

