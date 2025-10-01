# UC-006: 체험단 지원 - 구현 계획 (극단 단순화)

## 개요

극단 단순화된 체험단 지원 기능 구현 계획입니다.
최소한의 파일만 생성합니다.

### 구현 모듈 목록 (총 2개)

#### Backend (1개) - 신규 생성

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Route** | `src/features/applications/backend/route.ts` | POST /api/applications (스키마/로직 inline) |

#### Frontend (1개) - 신규 생성

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Apply Page** | `src/app/campaigns/[id]/apply/page.tsx` | 지원 페이지 (폼 inline) |

## Architecture Diagram

```mermaid
graph TB
    subgraph "Frontend"
        A[Apply Page<br/>campaigns/[id]/apply/page.tsx]
    end
    
    subgraph "Backend"
        B[Route<br/>applications/backend/route.ts]
    end
    
    subgraph "Database"
        C[(applications)]
    end
    
    A --> B
    B --> C
    
    style A fill:#e1f5ff
    style B fill:#c8e6c9
    style C fill:#ffccbc
```

## Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant Page as Apply Page
    participant Route as Backend
    participant DB as Database
    
    User->>Page: 폼 입력 + 제출
    Page->>Route: POST /api/applications
    Route->>DB: INSERT applications
    DB->>Route: OK
    Route->>Page: 201 Created
    Page->>User: "지원 완료"
```

## Implementation Plan

### 1. Backend (1개)

**Route** (`src/features/applications/backend/route.ts`)

**구현**: 스키마/로직 모두 inline
```typescript
POST /api/applications
  - JWT에서 user_id 추출
  - Zod 스키마 검증 (inline)
  - influencer_id 조회 (inline)
  - INSERT applications (inline)
  - 201 Created
```

---

### 2. Frontend (1개)

**Page** (`src/app/campaigns/[id]/apply/page.tsx`)

**구현**: 폼 inline
```typescript
"use client";

// 각오 한마디 (textarea)
// 방문 예정일자 (date input)
// fetch POST /api/applications
// 성공 시 리디렉션
```

**QA**:
- [ ] 폼 렌더링
- [ ] 제출 성공

---

## Implementation Order

### Phase 1: Backend
1. [ ] Route 생성 (스키마/로직 inline)
2. [ ] Hono App 등록

### Phase 2: Frontend
1. [ ] Page 생성

### Phase 3: 테스트
1. [ ] QA

---

## Required Dependencies

**shadcn-ui**:
```bash
npx shadcn@latest add textarea
```

---

## Notes

**극단 단순화 결정**:
- Schema/Service 파일 제거 (Route에 inline)
- Hook 제거 (Page에서 직접 fetch)
- 프로필/중복/모집기간 체크 간소화
- 알림/취소/수정 제거 (v2)

**핵심만 구현**:
- POST /api/applications
- 각오 한마디 + 방문 예정일자
- applications 테이블 INSERT

---

**작성일**: 2025-10-01  
**버전**: 2.0 (극단 단순화)

