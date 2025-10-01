# 블로그 체험단 SaaS — 데이터베이스 설계 문서

## 개요

본 문서는 블로그 체험단 SaaS의 데이터베이스 스키마와 데이터 플로우를 정의합니다.
PostgreSQL(Supabase)을 기반으로 설계되었으며, 유저플로우에 명시된 최소 스펙만을 포함합니다.

---

## 📊 데이터 플로우 (Database Perspective)

### 1. 회원가입 & 역할선택 플로우
```
Supabase Auth (회원 인증)
    ↓
profiles 테이블 (INSERT)
    - user_id, name, phone, email, role
    ↓
terms_agreements 테이블 (INSERT)
    - user_id, agreed_at
```

**설명**: 
- Supabase Auth에서 사용자 인증 정보를 관리
- `profiles` 테이블에 사용자 기본 정보와 역할(인플루언서/광고주) 저장
- `terms_agreements` 테이블에 약관 동의 이력 기록

---

### 2. 인플루언서 정보 등록 플로우
```
profiles 테이블 (role='influencer' 확인)
    ↓
influencer_profiles 테이블 (INSERT)
    - user_id, birth_date
    ↓
influencer_channels 테이블 (INSERT, 다중)
    - influencer_id, channel_type, channel_name, url, verification_status
```

**설명**:
- 인플루언서 역할을 가진 사용자의 상세 프로필 생성
- 생년월일 등 기본 정보를 `influencer_profiles`에 저장
- SNS 채널 정보는 `influencer_channels`에 다중 행으로 저장
- 채널 검증 상태는 'pending' → 'verified' / 'failed'로 전환

---

### 3. 광고주 정보 등록 플로우
```
profiles 테이블 (role='advertiser' 확인)
    ↓
advertiser_profiles 테이블 (INSERT)
    - user_id, business_name, location, category, business_number
```

**설명**:
- 광고주 역할을 가진 사용자의 사업자 정보 저장
- 업체명, 위치, 카테고리, 사업자등록번호 등을 관리

---

### 4. 홈 & 체험단 목록 탐색 플로우
```
campaigns 테이블 (SELECT)
    - WHERE status = 'recruiting'
    - ORDER BY created_at DESC
    - LIMIT / OFFSET (페이징)
    ↓
    JOIN advertiser_profiles (매장 정보 표시)
```

**설명**:
- 모집 중인 체험단 목록을 조회
- 광고주 프로필과 JOIN하여 매장 정보 함께 반환

---

### 5. 체험단 상세 플로우
```
campaigns 테이블 (SELECT BY id)
    ↓
    JOIN advertiser_profiles (매장 상세 정보)
    ↓
권한 체크 (influencer_profiles 존재 여부)
```

**설명**:
- 특정 체험단의 상세 정보 조회
- 인플루언서 등록 완료 여부를 확인하여 지원 버튼 활성화 제어

---

### 6. 체험단 지원 플로우
```
검증 단계
    - campaign_id 유효성 확인
    - influencer_id 유효성 확인
    - 중복 지원 체크 (UNIQUE 제약조건)
    - 모집 기간 내 여부 확인
    ↓
applications 테이블 (INSERT)
    - campaign_id, influencer_id, motivation, visit_date, status='pending'
```

**설명**:
- 인플루언서가 체험단에 지원
- 중복 지원은 UNIQUE 제약조건으로 차단
- 초기 상태는 'pending'(신청완료)

---

### 7. 내 지원 목록 플로우 (인플루언서 전용)
```
applications 테이블 (SELECT)
    - WHERE influencer_id = ?
    - AND status IN ('pending', 'selected', 'rejected')
    ↓
    JOIN campaigns (체험단 정보)
    JOIN advertiser_profiles (매장 정보)
```

**설명**:
- 로그인한 인플루언서의 지원 목록 조회
- 상태별 필터링 지원 (신청완료, 선정, 반려)

---

### 8. 광고주 체험단 관리 플로우
```
campaigns 테이블 (INSERT)
    - advertiser_id, title, description, benefits, mission
    - recruit_count, start_date, end_date
    - status='recruiting'
    ↓
campaigns 테이블 (SELECT)
    - WHERE advertiser_id = ? (내가 등록한 체험단)
```

**설명**:
- 광고주가 새로운 체험단을 등록
- 초기 상태는 'recruiting'(모집중)
- 본인이 등록한 체험단 목록 조회 가능

---

### 9. 광고주 모집 관리 플로우
```
applications 테이블 (SELECT)
    - WHERE campaign_id = ?
    - GROUP BY status (신청 현황 집계)
    ↓
campaigns 테이블 (UPDATE)
    - status: 'recruiting' → 'closed' (모집종료)
    ↓
applications 테이블 (UPDATE, 다중)
    - status: 'pending' → 'selected' OR 'rejected'
    ↓
campaigns 테이블 (UPDATE)
    - status: 'closed' → 'completed' (선정완료)
```

**설명**:
- 지원자 목록 조회 및 신청 현황 확인
- 모집종료 버튼으로 상태 전환
- 선정 프로세스에서 지원자별 상태 업데이트 (선정/반려)
- 최종적으로 체험단 상태를 'completed'로 변경

---

## 🗄️ 데이터베이스 스키마

### ERD 개요
```
auth.users (Supabase 관리)
    ↓
profiles (공통 프로필)
    ↓ (role='influencer')        ↓ (role='advertiser')
influencer_profiles           advertiser_profiles
    ↓                                  ↓
influencer_channels              campaigns
                                       ↓
                                  applications
                                  (influencer_profiles 참조)
```

---

### 테이블 상세 스키마

#### 1. profiles (공통 사용자 프로필)

**목적**: 모든 사용자의 기본 정보와 역할을 관리하는 중앙 테이블

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| user_id | UUID | PK, FK → auth.users | Supabase Auth 사용자 ID |
| name | TEXT | NOT NULL | 사용자 이름 |
| phone | TEXT | NOT NULL | 휴대폰번호 |
| email | TEXT | NOT NULL, UNIQUE | 이메일 주소 |
| role | user_role_enum | NOT NULL | 역할 (influencer, advertiser) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 생성 일시 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 수정 일시 |

**인덱스**:
- `idx_profiles_role` ON (role)
- `idx_profiles_email` ON (email)

---

#### 2. influencer_profiles (인플루언서 상세 프로필)

**목적**: 인플루언서 역할 사용자의 추가 정보 관리

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| id | UUID | PK, DEFAULT gen_random_uuid() | 인플루언서 프로필 ID |
| user_id | UUID | FK → profiles(user_id), UNIQUE | 사용자 ID |
| birth_date | DATE | NOT NULL | 생년월일 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 생성 일시 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 수정 일시 |

**인덱스**:
- `idx_influencer_profiles_user_id` ON (user_id)

---

#### 3. influencer_channels (인플루언서 SNS 채널)

**목적**: 인플루언서의 SNS 채널 정보 및 검증 상태 관리

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| id | UUID | PK, DEFAULT gen_random_uuid() | 채널 ID |
| influencer_id | UUID | FK → influencer_profiles(id), NOT NULL | 인플루언서 프로필 ID |
| channel_type | TEXT | NOT NULL | 채널 유형 (instagram, youtube, blog 등) |
| channel_name | TEXT | NOT NULL | 채널명 |
| url | TEXT | NOT NULL | 채널 URL |
| verification_status | channel_verification_enum | NOT NULL, DEFAULT 'pending' | 검증 상태 (pending, verified, failed) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 생성 일시 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 수정 일시 |

**인덱스**:
- `idx_influencer_channels_influencer_id` ON (influencer_id)
- `idx_influencer_channels_verification_status` ON (verification_status)

---

#### 4. advertiser_profiles (광고주 상세 프로필)

**목적**: 광고주 역할 사용자의 사업자 정보 관리

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| id | UUID | PK, DEFAULT gen_random_uuid() | 광고주 프로필 ID |
| user_id | UUID | FK → profiles(user_id), UNIQUE | 사용자 ID |
| business_name | TEXT | NOT NULL | 업체명 |
| location | TEXT | NOT NULL | 위치 |
| category | TEXT | NOT NULL | 카테고리 |
| business_number | TEXT | NOT NULL | 사업자등록번호 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 생성 일시 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 수정 일시 |

**인덱스**:
- `idx_advertiser_profiles_user_id` ON (user_id)
- `idx_advertiser_profiles_business_number` ON (business_number)

---

#### 5. campaigns (체험단 모집 정보)

**목적**: 광고주가 등록한 체험단 모집 정보 관리

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| id | UUID | PK, DEFAULT gen_random_uuid() | 체험단 ID |
| advertiser_id | UUID | FK → advertiser_profiles(id), NOT NULL | 광고주 프로필 ID |
| title | TEXT | NOT NULL | 체험단 제목 |
| description | TEXT | NOT NULL | 체험단 설명 |
| benefits | TEXT | NOT NULL | 제공 혜택 |
| mission | TEXT | NOT NULL | 미션 내용 |
| recruit_count | INTEGER | NOT NULL, CHECK (recruit_count > 0) | 모집 인원 |
| start_date | DATE | NOT NULL | 모집 시작일 |
| end_date | DATE | NOT NULL, CHECK (end_date >= start_date) | 모집 종료일 |
| status | campaign_status_enum | NOT NULL, DEFAULT 'recruiting' | 모집 상태 (recruiting, closed, completed) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 생성 일시 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 수정 일시 |

**인덱스**:
- `idx_campaigns_advertiser_id` ON (advertiser_id)
- `idx_campaigns_status` ON (status)
- `idx_campaigns_created_at` ON (created_at DESC)

---

#### 6. applications (체험단 지원 정보)

**목적**: 인플루언서의 체험단 지원 정보 및 선정 상태 관리

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| id | UUID | PK, DEFAULT gen_random_uuid() | 지원 ID |
| campaign_id | UUID | FK → campaigns(id), NOT NULL | 체험단 ID |
| influencer_id | UUID | FK → influencer_profiles(id), NOT NULL | 인플루언서 프로필 ID |
| motivation | TEXT | NOT NULL | 각오 한마디 |
| visit_date | DATE | NOT NULL | 방문 예정일 |
| status | application_status_enum | NOT NULL, DEFAULT 'pending' | 지원 상태 (pending, selected, rejected) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 생성 일시 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 수정 일시 |

**제약조건**:
- `UNIQUE(campaign_id, influencer_id)` - 중복 지원 방지

**인덱스**:
- `idx_applications_campaign_id` ON (campaign_id)
- `idx_applications_influencer_id` ON (influencer_id)
- `idx_applications_status` ON (status)

---

#### 7. terms_agreements (약관 동의 이력)

**목적**: 사용자의 약관 동의 이력 관리

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| id | UUID | PK, DEFAULT gen_random_uuid() | 약관 동의 ID |
| user_id | UUID | FK → profiles(user_id), NOT NULL | 사용자 ID |
| agreed_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 동의 일시 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 생성 일시 |

**인덱스**:
- `idx_terms_agreements_user_id` ON (user_id)

---

## 📋 ENUM 타입 정의

### user_role_enum
```sql
CREATE TYPE user_role_enum AS ENUM ('influencer', 'advertiser');
```
**설명**: 사용자 역할 구분 (인플루언서, 광고주)

### channel_verification_enum
```sql
CREATE TYPE channel_verification_enum AS ENUM ('pending', 'verified', 'failed');
```
**설명**: SNS 채널 검증 상태 (검증대기, 검증성공, 검증실패)

### campaign_status_enum
```sql
CREATE TYPE campaign_status_enum AS ENUM ('recruiting', 'closed', 'completed');
```
**설명**: 체험단 모집 상태 (모집중, 모집종료, 선정완료)

### application_status_enum
```sql
CREATE TYPE application_status_enum AS ENUM ('pending', 'selected', 'rejected');
```
**설명**: 지원 상태 (신청완료, 선정, 반려)

---

## 🔄 자동 업데이트 트리거

모든 테이블의 `updated_at` 컬럼은 레코드 수정 시 자동으로 현재 시각으로 갱신됩니다.

```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

각 테이블에 트리거 적용:
```sql
CREATE TRIGGER update_[table_name]_updated_at
    BEFORE UPDATE ON [table_name]
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

---

## 🔒 보안 정책

- **RLS (Row Level Security)**: 모든 테이블에서 비활성화
- 접근 제어는 백엔드 레이어(Hono)에서 service-role 키를 통해 관리
- 프론트엔드는 API를 통해서만 데이터 접근

---

## 📈 인덱스 전략

- **외래키 컬럼**: 모든 FK에 인덱스 추가 (JOIN 성능 향상)
- **필터/정렬 컬럼**: status, created_at 등 자주 조회되는 컬럼에 인덱스
- **UNIQUE 제약**: email, 중복 지원 방지 등에 활용

---

## 🚀 마이그레이션 적용 방법

1. Supabase 대시보드 접속
2. SQL Editor 메뉴 선택
3. `/supabase/migrations/0002_create_blogger_review_schema.sql` 파일 내용 복사
4. SQL Editor에 붙여넣기 후 실행
5. 성공 메시지 확인

---

## 📝 주요 비즈니스 규칙

1. **역할 분리**: 한 사용자는 인플루언서 또는 광고주 중 하나의 역할만 가짐
2. **중복 지원 방지**: 동일한 체험단에 한 번만 지원 가능
3. **모집 상태 전환**: recruiting → closed → completed 순서로만 전환
4. **채널 검증**: 인플루언서는 검증된 채널이 있어야 체험단 지원 가능 (UI 레벨 제어)
5. **날짜 검증**: 체험단 종료일은 시작일보다 늦어야 함

---

## ✅ 체크리스트

- [x] 유저플로우에 명시된 모든 데이터 포함
- [x] 최소 스펙으로 설계 (불필요한 컬럼 제외)
- [x] 외래키 제약조건 설정
- [x] 인덱스 전략 수립
- [x] ENUM 타입으로 상태 관리
- [x] updated_at 자동 업데이트 트리거
- [x] RLS 비활성화
- [x] 마이그레이션 파일 작성

---

**작성일**: 2025-10-01  
**버전**: 1.0  
**작성자**: Senior Developer

