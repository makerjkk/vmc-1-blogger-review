'use client';

import { useCallback, useEffect, useState, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import { useSignup } from '@/features/auth/hooks/useSignup';
import {
  SignupRequestSchema,
  type SignupRequest,
  type UserRole,
  USER_ROLES,
} from '@/features/auth/lib/dto';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type SignupPageProps = {
  params: Promise<Record<string, never>>;
};

/**
 * 회원가입 페이지 내부 컴포넌트 (useSearchParams 사용)
 */
function SignupFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, refresh } = useCurrentUser();
  const { toast } = useToast();
  const signupMutation = useSignup();
  const [showEmailConfirmDialog, setShowEmailConfirmDialog] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('influencer');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<SignupRequest>({
    resolver: zodResolver(SignupRequestSchema),
    mode: 'onChange',
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      password: '',
      role: 'influencer',
      agreeToTerms: false,
    },
  });

  const selectedRole = watch('role');
  const agreeToTerms = watch('agreeToTerms');

  /**
   * 인증된 사용자는 홈으로 리디렉션
   * 에러 발생 시에도 회원가입 페이지는 정상 작동
   */
  useEffect(() => {
    try {
      if (isAuthenticated) {
        const redirectedFrom = searchParams.get('redirectedFrom') ?? '/';
        router.replace(redirectedFrom);
      }
    } catch (error) {
      console.error('Authentication check failed:', error);
    }
  }, [isAuthenticated, router, searchParams]);

  /**
   * 휴대폰번호 자동 포맷팅 (010-XXXX-XXXX)
   */
  const formatPhoneNumber = useCallback((value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 3) return numbers;
    if (numbers.length <= 7) return `${numbers.slice(0, 3)}-${numbers.slice(3)}`;
    return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7, 11)}`;
  }, []);

  /**
   * 휴대폰번호 입력 핸들러
   */
  const handlePhoneChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const formatted = formatPhoneNumber(e.target.value);
      setValue('phone', formatted, { shouldValidate: true });
    },
    [formatPhoneNumber, setValue],
  );

  /**
   * 폼 제출 핸들러
   * - 회원가입 성공 시 이메일 확인 안내 또는 로그인 페이지로 리디렉션
   */
  const onSubmit = useCallback(
    async (data: SignupRequest) => {
      try {
        const result = await signupMutation.mutateAsync(data);

        // 역할 저장 (Dialog에서 사용)
        setUserRole(result.role);

        if (result.requiresVerification) {
          // 이메일 확인이 필요한 경우 - Dialog 표시
          setRegisteredEmail(data.email);
          setShowEmailConfirmDialog(true);
        } else {
          // 이메일 확인이 필요 없는 경우 - 역할별 온보딩 페이지로 이동
          toast({
            title: '회원가입이 완료되었습니다! 🎉',
            description: '추가 정보를 입력해주세요.',
          });

          // 1.5초 후 역할별 온보딩 페이지로 리디렉션
          const redirectPath = result.role === 'influencer'
            ? '/onboarding/influencer'
            : '/onboarding/advertiser';
          
          setTimeout(() => {
            router.push(redirectPath);
          }, 1500);
        }
      } catch (error) {
        console.error('회원가입 에러:', error);
        const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
        
        // 이미 가입된 이메일인 경우 정보성 메시지로 표시
        if (errorMessage.includes('이미') && errorMessage.includes('가입된')) {
          toast({
            title: '안내',
            description: errorMessage,
            variant: 'default',
          });
          
          // 2초 후 로그인 페이지로 이동
          setTimeout(() => {
            router.push('/login');
          }, 2000);
        } else {
          // 그 외 에러는 destructive로 표시
          toast({
            title: '회원가입 실패',
            description: errorMessage,
            variant: 'destructive',
          });
        }
      }
    },
    [signupMutation, toast, router],
  );

  /**
   * 이메일 확인 Dialog에서 역할별 온보딩 페이지로 이동
   */
  const handleGoToOnboarding = useCallback(() => {
    setShowEmailConfirmDialog(false);
    
    // 역할별 온보딩 페이지로 이동
    const redirectPath = userRole === 'influencer'
      ? '/onboarding/influencer'
      : '/onboarding/advertiser';
    
    router.push(redirectPath);
  }, [router, userRole]);

  if (isAuthenticated) {
    return null;
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col items-center justify-center gap-10 px-6 py-16">
      {/* 우측 상단 홈 버튼 */}
      <div className="w-full -mt-6 mb-2 flex justify-end">
        <Link
          href="/"
          className="rounded-md border border-slate-300 px-3 py-1 text-sm text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
        >
          홈으로
        </Link>
      </div>
      <header className="flex flex-col items-center gap-3 text-center">
        <h1 className="text-3xl font-semibold">회원가입</h1>
        <p className="text-slate-500">
          블로그 체험단 플랫폼에 가입하고 다양한 혜택을 경험하세요.
        </p>
      </header>

      <div className="grid w-full gap-8 md:grid-cols-2">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-5 rounded-xl border border-slate-200 p-6 shadow-sm"
        >
          {/* 이름 입력 */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">이름 *</Label>
            <Input
              id="name"
              type="text"
              placeholder="홍길동"
              {...register('name')}
              className={errors.name ? 'border-red-500' : ''}
            />
            {errors.name && (
              <p className="text-xs text-red-500">{errors.name.message}</p>
            )}
          </div>

          {/* 휴대폰번호 입력 */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="phone">휴대폰번호 *</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="010-0000-0000"
              {...register('phone')}
              onChange={handlePhoneChange}
              maxLength={13}
              className={errors.phone ? 'border-red-500' : ''}
            />
            {errors.phone && (
              <p className="text-xs text-red-500">{errors.phone.message}</p>
            )}
          </div>

          {/* 이메일 입력 */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">이메일 *</Label>
            <Input
              id="email"
              type="email"
              placeholder="example@email.com"
              autoComplete="email"
              {...register('email')}
              className={errors.email ? 'border-red-500' : ''}
            />
            {errors.email && (
              <p className="text-xs text-red-500">{errors.email.message}</p>
            )}
          </div>

          {/* 비밀번호 입력 */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">비밀번호 *</Label>
            <Input
              id="password"
              type="password"
              placeholder="최소 8자 이상"
              autoComplete="new-password"
              {...register('password')}
              className={errors.password ? 'border-red-500' : ''}
            />
            {errors.password && (
              <p className="text-xs text-red-500">{errors.password.message}</p>
            )}
          </div>

          {/* 역할 선택 */}
          <div className="flex flex-col gap-3">
            <Label>역할 선택 *</Label>
            <div className="flex gap-4">
              {USER_ROLES.map((role) => (
                <label
                  key={role}
                  className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-4 py-3 transition hover:border-slate-400"
                >
                  <input
                    type="radio"
                    value={role}
                    {...register('role')}
                    className="h-4 w-4 cursor-pointer accent-slate-900"
                  />
                  <span className="text-sm font-medium">
                    {role === 'influencer' ? '인플루언서' : '광고주'}
                  </span>
                </label>
              ))}
            </div>
            {errors.role && (
              <p className="text-xs text-red-500">{errors.role.message}</p>
            )}
          </div>

          {/* 약관 동의 */}
          <div className="flex items-start gap-3 rounded-md bg-slate-50 p-4">
            <Checkbox
              id="agreeToTerms"
              checked={agreeToTerms}
              onCheckedChange={(checked) =>
                setValue('agreeToTerms', checked === true, { shouldValidate: true })
              }
            />
            <div className="flex flex-col gap-1">
              <Label htmlFor="agreeToTerms" className="cursor-pointer font-normal">
                서비스 이용약관 및 개인정보처리방침에 동의합니다. *
              </Label>
              <p className="text-xs text-slate-500">
                회원가입을 위해 약관 동의가 필요합니다.
              </p>
            </div>
          </div>
          {errors.agreeToTerms && (
            <p className="text-xs text-red-500">{errors.agreeToTerms.message}</p>
          )}

          {/* 제출 버튼 */}
          <Button
            type="submit"
            disabled={!isValid || signupMutation.isPending}
            className="mt-2"
          >
            {signupMutation.isPending ? '가입 처리 중...' : '회원가입'}
          </Button>

          {/* 로그인 링크 */}
          <p className="text-center text-xs text-slate-500">
            이미 계정이 있으신가요?{' '}
            <Link
              href="/login"
              className="font-medium text-slate-700 underline hover:text-slate-900"
            >
              로그인으로 이동
            </Link>
          </p>
        </form>

        {/* 이미지 섹션 */}
        <figure className="overflow-hidden rounded-xl border border-slate-200">
          <Image
            src="https://picsum.photos/seed/signup-blogger/640/640"
            alt="회원가입"
            width={640}
            height={640}
            className="h-full w-full object-cover"
            priority
          />
        </figure>
      </div>

      {/* 이메일 확인 안내 Dialog */}
      <Dialog open={showEmailConfirmDialog} onOpenChange={setShowEmailConfirmDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
              <Mail className="h-6 w-6 text-blue-600" />
            </div>
            <DialogTitle className="text-center">
              회원가입이 완료되었습니다! 🎉
            </DialogTitle>
            <DialogDescription className="text-center">
              이메일 인증이 필요합니다
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="rounded-lg bg-blue-50 p-4">
              <p className="text-sm text-slate-700">
                <span className="font-semibold text-blue-600">{registeredEmail}</span>
                <br />
                위 이메일로 인증 링크가 발송되었습니다.
              </p>
            </div>
            <div className="space-y-2 text-sm text-slate-600">
              <p>📧 이메일을 확인하고 인증 링크를 클릭해주세요.</p>
              <p>✅ 이메일 인증 완료 후 추가 정보를 입력하시면 됩니다.</p>
              <p className="text-xs text-slate-500">
                💡 이메일이 보이지 않으면 스팸함을 확인해주세요.
              </p>
            </div>
          </div>
          <DialogFooter className="sm:justify-center">
            <Button
              onClick={handleGoToOnboarding}
              className="w-full sm:w-auto"
            >
              시작하기
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * 회원가입 페이지
 * - 이름, 휴대폰번호, 이메일, 비밀번호, 역할, 약관동의 입력
 * - react-hook-form + Zod 스키마 검증
 * - 휴대폰번호 자동 포맷팅
 * - 성공 시 역할별 페이지로 리디렉션
 */
export default function SignupPage({ params }: SignupPageProps) {
  void params;

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <p className="text-slate-500">로딩 중...</p>
        </div>
      }
    >
      <SignupFormContent />
    </Suspense>
  );
}
