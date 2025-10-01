# UC-001: 회원가입 & 역할선택 - 구현 계획 (최소 스펙)

## 개요

최소 스펙으로 단순화된 회원가입 기능 구현 계획입니다. 
필수 기능만 포함하며, 추가 기능은 필요 시 확장합니다.

### 구현 모듈 목록 (총 6개)

#### Backend (4개)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Schema** | `src/features/auth/backend/schema.ts` | 요청/응답 Zod 스키마, 타입 정의 |
| **Error** | `src/features/auth/backend/error.ts` | 에러 코드 정의 |
| **Service** | `src/features/auth/backend/service.ts` | 비즈니스 로직 (DB 작업) |
| **Route** | `src/features/auth/backend/route.ts` | API 엔드포인트 |

#### Frontend (2개)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Signup Hook** | `src/features/auth/hooks/useSignup.ts` | React Query 훅 |
| **Signup Page** | `src/app/signup/page.tsx` | 회원가입 페이지 (폼 통합) |

## Architecture Diagram

```mermaid
graph TB
    subgraph "Frontend"
        A[Signup Page<br/>app/signup/page.tsx]
        B[useSignup Hook<br/>features/auth/hooks/useSignup.ts]
    end
    
    subgraph "HTTP"
        C[API Client<br/>lib/remote/api-client.ts]
    end
    
    subgraph "Backend (Hono)"
        D[Route<br/>features/auth/backend/route.ts]
        E[Service<br/>features/auth/backend/service.ts]
        F[Schema<br/>features/auth/backend/schema.ts]
        G[Error<br/>features/auth/backend/error.ts]
    end
    
    subgraph "Database"
        H[(Supabase Auth)]
        I[(profiles)]
        J[(terms_agreements)]
    end
    
    A --> B
    B --> C
    C --> D
    D --> F
    D --> E
    E --> G
    E --> H
    E --> I
    E --> J
    
    style A fill:#e1f5ff
    style B fill:#b3e5fc
    style C fill:#fff9c4
    style D fill:#c8e6c9
    style E fill:#c8e6c9
    style F fill:#c8e6c9
    style G fill:#c8e6c9
    style H fill:#ffccbc
    style I fill:#ffccbc
    style J fill:#ffccbc
```

## Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant Page as Signup Page
    participant Hook as useSignup
    participant API as API Client
    participant Route as Auth Route
    participant Service as Auth Service
    participant DB as Database
    
    User->>Page: 정보 입력 & 제출
    Page->>Page: 클라이언트 검증
    Page->>Hook: mutate(data)
    Hook->>API: POST /api/auth/signup
    API->>Route: HTTP Request
    Route->>Route: 스키마 검증
    Route->>Service: createUserWithProfile()
    Service->>DB: Auth 계정 생성
    DB->>Service: user_id
    Service->>DB: profiles INSERT
    Service->>DB: terms_agreements INSERT
    Service->>Route: success(userData)
    Route->>API: 200 OK
    API->>Hook: Response
    Hook->>Page: onSuccess
    Page->>User: 리디렉션
```

## Implementation Plan

### 1. Backend (4개 모듈)

#### 1.1 Schema (`src/features/auth/backend/schema.ts`)

**역할**: 요청/응답 Zod 스키마 정의

**스키마**:
```typescript
- SignupRequestSchema: 이름, 휴대폰, 이메일, 비밀번호, 역할, 약관동의
- SignupResponseSchema: user_id, email, role
- ProfileRowSchema: profiles 테이블 매핑
```

**검증 규칙**:
- 이름: 2-50자
- 휴대폰: 010-XXXX-XXXX
- 이메일: zod .email()
- 비밀번호: 최소 8자
- 역할: 'influencer' | 'advertiser'
- 약관동의: true 필수

**Unit Test**:
- 유효한 데이터 통과
- 필수 필드 누락 시 실패
- 형식 오류 시 실패

---

#### 1.2 Error (`src/features/auth/backend/error.ts`)

**역할**: 에러 코드 상수 정의

**에러 코드**:
```typescript
- AUTH_INVALID_REQUEST
- AUTH_EMAIL_ALREADY_EXISTS
- AUTH_CREATION_FAILED
- AUTH_PROFILE_CREATION_FAILED
- AUTH_TERMS_AGREEMENT_FAILED
```

**Unit Test**:
- 에러 코드 고유성
- AUTH_ 접두사 확인

---

#### 1.3 Service (`src/features/auth/backend/service.ts`)

**역할**: 비즈니스 로직 구현

**함수**:
```typescript
- createUserWithProfile(client, data)
  1. 이메일 중복 확인
  2. Supabase Auth 계정 생성
  3. profiles INSERT
  4. terms_agreements INSERT
  5. 실패 시 롤백
```

**Unit Test**:
- 정상 생성 성공
- 이메일 중복 실패
- 프로필 생성 실패 시 롤백

---

#### 1.4 Route (`src/features/auth/backend/route.ts`)

**역할**: API 엔드포인트

**엔드포인트**:
```typescript
- POST /api/auth/signup
  - Request 검증 (Zod)
  - Service 호출
  - Response 반환
```

**Unit Test**:
- 정상 요청 200 응답
- 필수 필드 누락 400
- 이메일 중복 400

---

### 2. Frontend (2개 모듈)

#### 2.1 Hook (`src/features/auth/hooks/useSignup.ts`)

**역할**: React Query 훅

**구현**:
```typescript
useMutation({
  mutationFn: (data) => apiClient.post('/auth/signup', data),
  onError: (error) => // 에러 처리
})
```

**QA**:
- [ ] 정상 요청 시 응답 수신
- [ ] 에러 시 메시지 표시
- [ ] 로딩 상태 관리

---

#### 2.2 Page (`src/app/signup/page.tsx`)

**역할**: 회원가입 페이지 (폼 포함)

**구현**:
```typescript
- react-hook-form + zodResolver
- 역할 선택 UI (inline)
- 약관 동의 체크박스
- 휴대폰번호 자동 포맷팅 (inline)
- 제출 처리 및 리디렉션
```

**QA**:
- [ ] 실시간 유효성 검사
- [ ] 휴대폰번호 자동 하이픈
- [ ] 제출 버튼 비활성화 로직
- [ ] 에러 메시지 표시
- [ ] 성공 시 리디렉션

## Implementation Order

### Phase 1: Backend (우선순위: High)
1. [ ] Schema 작성 - 스키마 정의 및 검증 규칙
2. [ ] Error 정의 - 에러 코드 상수
3. [ ] Service 구현 - createUserWithProfile() 로직
4. [ ] Route 구현 - POST /api/auth/signup 엔드포인트
5. [ ] Hono App에 등록 - registerAuthRoutes()

### Phase 2: Frontend (우선순위: High)
1. [ ] Hook 구현 - useSignup() 훅
2. [ ] Page 구현 - 회원가입 폼 통합 페이지

### Phase 3: 테스트 & 검증
1. [ ] Backend 단위 테스트
2. [ ] Frontend QA 검증
3. [ ] E2E 플로우 테스트

---

## Required Dependencies

**shadcn-ui 컴포넌트**:
```bash
npx shadcn@latest add checkbox
```

---

## Notes

**핵심 단순화 결정**:
- 유틸리티 함수는 필요 시 inline 구현 (별도 파일 X)
- 컴포넌트 분리 최소화 (Page에 통합)
- Rate Limit은 v2에서 추가
- 이메일 인증은 Supabase 기본 기능 활용

**테스트 전략**:
- Backend: 핵심 로직 단위 테스트
- Frontend: QA Sheet 기반 수동 테스트

---

**작성일**: 2025-10-01  
**버전**: 2.0 (단순화)

