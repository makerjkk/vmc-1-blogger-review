# UC-003: 광고주 정보 등록 - 구현 계획 (최소 스펙)

## 개요

최소 스펙으로 단순화된 광고주 정보 등록 기능 구현 계획입니다.
필수 기능만 포함하며, 추가 기능은 필요 시 확장합니다.

### 구현 모듈 목록 (총 6개)

#### Backend (4개)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Schema** | `src/features/advertiser/backend/schema.ts` | 요청/응답 Zod 스키마, 타입 정의 |
| **Error** | `src/features/advertiser/backend/error.ts` | 에러 코드 정의 |
| **Service** | `src/features/advertiser/backend/service.ts` | 비즈니스 로직 (프로필 생성) |
| **Route** | `src/features/advertiser/backend/route.ts` | API 엔드포인트 |

#### Frontend (2개)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Profile Hook** | `src/features/advertiser/hooks/useCreateProfile.ts` | React Query 훅 |
| **Profile Page** | `src/app/signup/advertiser/page.tsx` | 광고주 정보 입력 페이지 (폼 통합) |

## Architecture Diagram

```mermaid
graph TB
    subgraph "Frontend"
        A[Profile Page<br/>app/signup/advertiser/page.tsx]
        B[useCreateProfile Hook<br/>features/advertiser/hooks/useCreateProfile.ts]
    end
    
    subgraph "HTTP"
        C[API Client<br/>lib/remote/api-client.ts]
    end
    
    subgraph "Backend (Hono)"
        D[Route<br/>features/advertiser/backend/route.ts]
        E[Service<br/>features/advertiser/backend/service.ts]
        F[Schema<br/>features/advertiser/backend/schema.ts]
        G[Error<br/>features/advertiser/backend/error.ts]
    end
    
    subgraph "Database"
        H[(advertiser_profiles)]
    end
    
    A --> B
    B --> C
    C --> D
    D --> F
    D --> E
    E --> G
    E --> H
    
    style A fill:#e1f5ff
    style B fill:#b3e5fc
    style C fill:#fff9c4
    style D fill:#c8e6c9
    style E fill:#c8e6c9
    style F fill:#c8e6c9
    style G fill:#c8e6c9
    style H fill:#ffccbc
```

## Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant Page as Profile Page
    participant Hook as useCreateProfile
    participant API as API Client
    participant Route as Advertiser Route
    participant Service as Advertiser Service
    participant DB as Database
    
    User->>Page: 업체 정보 입력
    Page->>Page: 클라이언트 검증 (형식)
    Page->>Hook: mutate(data)
    Hook->>API: POST /api/advertiser/profile
    API->>Route: HTTP Request
    Route->>Route: 스키마 검증
    Route->>Service: createAdvertiserProfile()
    Service->>DB: 프로필 중복 확인
    Service->>DB: 사업자번호 중복 확인
    Service->>DB: advertiser_profiles INSERT
    DB->>Service: advertiser_id
    Service->>Route: success(profileData)
    Route->>API: 200 OK
    API->>Hook: Response
    Hook->>Page: onSuccess
    Page->>User: 홈으로 리디렉션
```

## Implementation Plan

### 1. Backend (4개)

**Schema**: CreateProfileRequest/Response 스키마
- 업체명: 2-100자
- 위치: 5-200자
- 카테고리: enum (6개)
- 사업자번호: XXX-XX-XXXXX

**Error**: 3개 에러 코드

**Service**: createAdvertiserProfile(client, user_id, data)
1. 프로필 중복 확인
2. 사업자번호 중복 확인
3. 사업자번호 정규화 (하이픈 제거)
4. INSERT

**Route**: POST /api/advertiser/profile

---

### 2. Frontend (2개)

**Hook**: useMutation POST 요청

**Page**: 업체명 + 위치 + 카테고리 + 사업자번호 (자동 포맷팅)

---

## Implementation Order

**Phase 1**: Schema → Error → Service → Route → Hono App 등록  
**Phase 2**: Hook → Page  
**Phase 3**: 테스트

---

## Required Dependencies

```bash
npx shadcn@latest add select
```

---

## Notes

- 사업자번호 포맷팅 inline
- 외부 검증은 v2 (국세청 API)
- 가장 단순 (단일 테이블, 배열 없음)

---

**작성일**: 2025-10-01  
**버전**: 2.0 (단순화)

