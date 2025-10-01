# UC-002: 인플루언서 정보 등록 - 구현 계획 (최소 스펙)

## 개요

최소 스펙으로 단순화된 인플루언서 정보 등록 기능 구현 계획입니다.
필수 기능만 포함하며, 추가 기능은 필요 시 확장합니다.

### 구현 모듈 목록 (총 6개)

#### Backend (4개)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Schema** | `src/features/influencer/backend/schema.ts` | 요청/응답 Zod 스키마, 타입 정의 |
| **Error** | `src/features/influencer/backend/error.ts` | 에러 코드 정의 |
| **Service** | `src/features/influencer/backend/service.ts` | 비즈니스 로직 (프로필 및 채널 생성) |
| **Route** | `src/features/influencer/backend/route.ts` | API 엔드포인트 |

#### Frontend (2개)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Profile Hook** | `src/features/influencer/hooks/useCreateProfile.ts` | React Query 훅 |
| **Profile Page** | `src/app/signup/influencer/page.tsx` | 인플루언서 정보 입력 페이지 (폼 통합) |

## Architecture Diagram

```mermaid
graph TB
    subgraph "Frontend"
        A[Profile Page<br/>app/signup/influencer/page.tsx]
        B[useCreateProfile Hook<br/>features/influencer/hooks/useCreateProfile.ts]
    end
    
    subgraph "HTTP"
        C[API Client<br/>lib/remote/api-client.ts]
    end
    
    subgraph "Backend (Hono)"
        D[Route<br/>features/influencer/backend/route.ts]
        E[Service<br/>features/influencer/backend/service.ts]
        F[Schema<br/>features/influencer/backend/schema.ts]
        G[Error<br/>features/influencer/backend/error.ts]
    end
    
    subgraph "Database"
        H[(influencer_profiles)]
        I[(influencer_channels)]
    end
    
    A --> B
    B --> C
    C --> D
    D --> F
    D --> E
    E --> G
    E --> H
    E --> I
    
    style A fill:#e1f5ff
    style B fill:#b3e5fc
    style C fill:#fff9c4
    style D fill:#c8e6c9
    style E fill:#c8e6c9
    style F fill:#c8e6c9
    style G fill:#c8e6c9
    style H fill:#ffccbc
    style I fill:#ffccbc
```

## Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant Page as Profile Page
    participant Hook as useCreateProfile
    participant API as API Client
    participant Route as Influencer Route
    participant Service as Influencer Service
    participant DB as Database
    
    User->>Page: 생년월일 & 채널 정보 입력
    Page->>Page: 클라이언트 검증 (나이, URL)
    Page->>Hook: mutate(data)
    Hook->>API: POST /api/influencer/profile
    API->>Route: HTTP Request
    Route->>Route: 스키마 검증
    Route->>Service: createInfluencerProfile()
    Service->>DB: 프로필 중복 확인
    Service->>DB: 채널 URL 중복 확인
    Service->>DB: influencer_profiles INSERT
    DB->>Service: influencer_id
    loop 각 채널
        Service->>DB: influencer_channels INSERT
    end
    Service->>Route: success(profileData)
    Route->>API: 200 OK
    API->>Hook: Response
    Hook->>Page: onSuccess
    Page->>User: 홈으로 리디렉션
```

## Implementation Plan

### 1. Backend (4개 모듈)

#### 1.1 Schema (`src/features/influencer/backend/schema.ts`)

**스키마**:
- CreateProfileRequestSchema: birth_date, channels[]
- CreateProfileResponseSchema: influencer_id, channels[]

**검증**:
- 생년월일: YYYY-MM-DD, 만 19세 이상
- 채널 유형: enum
- 채널명: 2-100자
- 채널 URL: url()
- 채널 배열: min(1), max(5)

---

#### 1.2 Error (`src/features/influencer/backend/error.ts`)

**에러 코드**:
- INFLUENCER_PROFILE_ALREADY_EXISTS
- INFLUENCER_CHANNEL_URL_DUPLICATE
- INFLUENCER_UNDERAGE
- INFLUENCER_PROFILE_CREATION_FAILED

---

#### 1.3 Service (`src/features/influencer/backend/service.ts`)

**함수**: createInfluencerProfile(client, user_id, data)
1. 프로필 중복 확인
2. 채널 URL 중복 확인
3. 나이 검증 (만 19세)
4. URL 정규화 (inline)
5. influencer_profiles INSERT
6. influencer_channels INSERT (loop)
7. 실패 시 프로필 DELETE

---

#### 1.4 Route (`src/features/influencer/backend/route.ts`)

**엔드포인트**: POST /api/influencer/profile
- Request 검증
- Service 호출
- Response 반환

---

### 2. Frontend (2개 모듈)

#### 2.1 Hook (`src/features/influencer/hooks/useCreateProfile.ts`)

**구현**: useMutation으로 POST 요청

---

#### 2.2 Page (`src/app/signup/influencer/page.tsx`)

**구현**:
- 생년월일 입력
- 채널 동적 추가/삭제 (1-5개)
- 나이 계산 (inline)
- URL 검증 (inline)
- 제출 및 리디렉션

---

## Implementation Order

### Phase 1: Backend
1. [ ] Schema - 스키마 및 검증
2. [ ] Error - 에러 코드
3. [ ] Service - createInfluencerProfile()
4. [ ] Route - POST /api/influencer/profile
5. [ ] Hono App 등록

### Phase 2: Frontend
1. [ ] Hook - useCreateProfile()
2. [ ] Page - 인플루언서 입력 폼

### Phase 3: 테스트
1. [ ] Backend 단위 테스트
2. [ ] Frontend QA
3. [ ] E2E 테스트

---

## Required Dependencies

**shadcn-ui**:
```bash
npx shadcn@latest add select
```

---

## Notes

**단순화**:
- URL 정규화, 나이 계산 모두 inline
- 채널 검증은 v2 (현재는 'pending')
- 임시저장은 v2
- 다중 INSERT 실패 시 수동 롤백

---

**작성일**: 2025-10-01  
**버전**: 2.0 (단순화)

