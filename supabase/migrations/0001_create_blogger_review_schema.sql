-- Migration: 블로그 체험단 SaaS 스키마 생성
-- 작성일: 2025-10-01
-- 설명: 유저플로우 기반 최소 스펙 데이터베이스 스키마

-- ============================================
-- 1. ENUM 타입 정의
-- ============================================

-- 사용자 역할 (인플루언서, 광고주)
DO $$ BEGIN
  CREATE TYPE user_role_enum AS ENUM ('influencer', 'advertiser');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- SNS 채널 검증 상태
DO $$ BEGIN
  CREATE TYPE channel_verification_enum AS ENUM ('pending', 'verified', 'failed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 체험단 모집 상태
DO $$ BEGIN
  CREATE TYPE campaign_status_enum AS ENUM ('recruiting', 'closed', 'completed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 지원 상태
DO $$ BEGIN
  CREATE TYPE application_status_enum AS ENUM ('pending', 'selected', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ============================================
-- 2. updated_at 자동 업데이트 함수
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 3. 테이블 생성
-- ============================================

-- 3.1 profiles: 공통 사용자 프로필
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role user_role_enum NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.profiles IS '모든 사용자의 기본 정보와 역할을 관리하는 중앙 테이블';
COMMENT ON COLUMN public.profiles.user_id IS 'Supabase Auth 사용자 ID';
COMMENT ON COLUMN public.profiles.role IS '사용자 역할 (influencer: 인플루언서, advertiser: 광고주)';

-- 3.2 influencer_profiles: 인플루언서 상세 프로필
CREATE TABLE IF NOT EXISTS public.influencer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  birth_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.influencer_profiles IS '인플루언서 역할 사용자의 추가 정보';
COMMENT ON COLUMN public.influencer_profiles.birth_date IS '생년월일 (나이 정책 검증용)';

-- 3.3 influencer_channels: 인플루언서 SNS 채널
CREATE TABLE IF NOT EXISTS public.influencer_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id UUID NOT NULL REFERENCES public.influencer_profiles(id) ON DELETE CASCADE,
  channel_type TEXT NOT NULL,
  channel_name TEXT NOT NULL,
  url TEXT NOT NULL,
  verification_status channel_verification_enum NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.influencer_channels IS '인플루언서의 SNS 채널 정보 및 검증 상태';
COMMENT ON COLUMN public.influencer_channels.channel_type IS '채널 유형 (instagram, youtube, blog 등)';
COMMENT ON COLUMN public.influencer_channels.verification_status IS '검증 상태 (pending: 검증대기, verified: 검증성공, failed: 검증실패)';

-- 3.4 advertiser_profiles: 광고주 상세 프로필
CREATE TABLE IF NOT EXISTS public.advertiser_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  location TEXT NOT NULL,
  category TEXT NOT NULL,
  business_number TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.advertiser_profiles IS '광고주 역할 사용자의 사업자 정보';
COMMENT ON COLUMN public.advertiser_profiles.business_number IS '사업자등록번호';

-- 3.5 campaigns: 체험단 모집 정보
CREATE TABLE IF NOT EXISTS public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  advertiser_id UUID NOT NULL REFERENCES public.advertiser_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  benefits TEXT NOT NULL,
  mission TEXT NOT NULL,
  recruit_count INTEGER NOT NULL CHECK (recruit_count > 0),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL CHECK (end_date >= start_date),
  status campaign_status_enum NOT NULL DEFAULT 'recruiting',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.campaigns IS '광고주가 등록한 체험단 모집 정보';
COMMENT ON COLUMN public.campaigns.benefits IS '제공 혜택';
COMMENT ON COLUMN public.campaigns.mission IS '인플루언서가 수행할 미션 내용';
COMMENT ON COLUMN public.campaigns.recruit_count IS '모집 인원';
COMMENT ON COLUMN public.campaigns.status IS '모집 상태 (recruiting: 모집중, closed: 모집종료, completed: 선정완료)';

-- 3.6 applications: 체험단 지원 정보
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  influencer_id UUID NOT NULL REFERENCES public.influencer_profiles(id) ON DELETE CASCADE,
  motivation TEXT NOT NULL,
  visit_date DATE NOT NULL,
  status application_status_enum NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(campaign_id, influencer_id)
);

COMMENT ON TABLE public.applications IS '인플루언서의 체험단 지원 정보 및 선정 상태';
COMMENT ON COLUMN public.applications.motivation IS '각오 한마디';
COMMENT ON COLUMN public.applications.visit_date IS '방문 예정일';
COMMENT ON COLUMN public.applications.status IS '지원 상태 (pending: 신청완료, selected: 선정, rejected: 반려)';

-- 3.7 terms_agreements: 약관 동의 이력
CREATE TABLE IF NOT EXISTS public.terms_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  agreed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.terms_agreements IS '사용자의 약관 동의 이력';

-- ============================================
-- 4. 인덱스 생성
-- ============================================

-- profiles 인덱스
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- influencer_profiles 인덱스
CREATE INDEX IF NOT EXISTS idx_influencer_profiles_user_id ON public.influencer_profiles(user_id);

-- influencer_channels 인덱스
CREATE INDEX IF NOT EXISTS idx_influencer_channels_influencer_id ON public.influencer_channels(influencer_id);
CREATE INDEX IF NOT EXISTS idx_influencer_channels_verification_status ON public.influencer_channels(verification_status);

-- advertiser_profiles 인덱스
CREATE INDEX IF NOT EXISTS idx_advertiser_profiles_user_id ON public.advertiser_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_advertiser_profiles_business_number ON public.advertiser_profiles(business_number);

-- campaigns 인덱스
CREATE INDEX IF NOT EXISTS idx_campaigns_advertiser_id ON public.campaigns(advertiser_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON public.campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_created_at ON public.campaigns(created_at DESC);

-- applications 인덱스
CREATE INDEX IF NOT EXISTS idx_applications_campaign_id ON public.applications(campaign_id);
CREATE INDEX IF NOT EXISTS idx_applications_influencer_id ON public.applications(influencer_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications(status);

-- terms_agreements 인덱스
CREATE INDEX IF NOT EXISTS idx_terms_agreements_user_id ON public.terms_agreements(user_id);

-- ============================================
-- 5. updated_at 자동 업데이트 트리거 생성
-- ============================================

-- profiles 트리거
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- influencer_profiles 트리거
DROP TRIGGER IF EXISTS update_influencer_profiles_updated_at ON public.influencer_profiles;
CREATE TRIGGER update_influencer_profiles_updated_at
  BEFORE UPDATE ON public.influencer_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- influencer_channels 트리거
DROP TRIGGER IF EXISTS update_influencer_channels_updated_at ON public.influencer_channels;
CREATE TRIGGER update_influencer_channels_updated_at
  BEFORE UPDATE ON public.influencer_channels
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- advertiser_profiles 트리거
DROP TRIGGER IF EXISTS update_advertiser_profiles_updated_at ON public.advertiser_profiles;
CREATE TRIGGER update_advertiser_profiles_updated_at
  BEFORE UPDATE ON public.advertiser_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- campaigns 트리거
DROP TRIGGER IF EXISTS update_campaigns_updated_at ON public.campaigns;
CREATE TRIGGER update_campaigns_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- applications 트리거
DROP TRIGGER IF EXISTS update_applications_updated_at ON public.applications;
CREATE TRIGGER update_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 6. RLS (Row Level Security) 비활성화
-- ============================================

ALTER TABLE IF EXISTS public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.influencer_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.influencer_channels DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.advertiser_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.campaigns DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.applications DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.terms_agreements DISABLE ROW LEVEL SECURITY;

-- ============================================
-- 완료 메시지
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '블로그 체험단 SaaS 스키마 생성 완료';
  RAISE NOTICE '- 7개 테이블 생성';
  RAISE NOTICE '- 4개 ENUM 타입 정의';
  RAISE NOTICE '- 14개 인덱스 생성';
  RAISE NOTICE '- 6개 updated_at 트리거 설정';
  RAISE NOTICE '- RLS 비활성화 완료';
END $$;

