# UC-005: 체험단 상세 - 구현 계획 (최종 단순화)

## 개요

최종 단순화된 체험단 상세 기능 구현 계획입니다.
기존 campaigns 모듈에 상세 조회 기능만 추가합니다.

### 구현 모듈 목록 (총 1개)

#### Frontend (1개)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Detail Page** | `src/app/campaigns/[id]/page.tsx` | 상세 페이지 (fetch inline) |

#### Backend (기존 수정)

- `src/features/campaigns/backend/schema.ts` - 상세 스키마 추가
- `src/features/campaigns/backend/service.ts` - getCampaignById() 추가
- `src/features/campaigns/backend/route.ts` - GET /:id 추가

## Architecture Diagram

```mermaid
graph TB
    subgraph "Frontend"
        A[Detail Page<br/>campaigns/[id]/page.tsx]
    end
    
    subgraph "Backend"
        B[Route<br/>campaigns/backend/route.ts]
    end
    
    subgraph "Database"
        C[(campaigns)]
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
    participant Page as Detail Page
    participant Route as Backend
    participant DB as Database
    
    User->>Page: 카드 클릭 (/:id)
    Page->>Route: GET /api/campaigns/:id
    Route->>DB: SELECT * FROM campaigns WHERE id=:id
    DB->>Route: campaign
    Route->>Page: 200 OK
    
    alt 로그인 안 함
        Page->>User: "로그인 필요" 버튼
    else 로그인 + recruiting
        Page->>User: "지원하기" 버튼
    else 모집 종료
        Page->>User: "모집 종료"
    end
```

## Implementation Plan

### 1. Backend (기존 수정)

**Schema** - 스키마 추가
```typescript
CampaignDetailSchema:
  - id, title, description, benefits, mission
  - recruit_count, start_date, end_date, status
```

**Service** - 함수 추가
```typescript
getCampaignById(client, id):
  1. SELECT * FROM campaigns WHERE id=:id
  2. success(campaign) 또는 failure(404)
```

**Route** - 엔드포인트 추가
```typescript
GET /campaigns/:id
  - Service 호출
  - 200 또는 404
```

---

### 2. Frontend (1개)

**Page** (`src/app/campaigns/[id]/page.tsx`)

**구현**: fetch inline
```typescript
"use client";

export default async function CampaignDetailPage({ params }) {
  const { id } = await params;
  const { data } = await fetch(`/api/campaigns/${id}`);
  const { isAuthenticated } = useCurrentUser();
  
  // 제목, 설명, 혜택, 미션, 기간 표시
  // 버튼: 로그인 ? (recruiting ? "지원하기" : "모집종료") : "로그인필요"
}
```

**QA**:
- [ ] 상세 렌더링
- [ ] 버튼 상태
- [ ] 지원 페이지 이동

---

## Implementation Order

### Phase 1: Backend
1. [ ] Schema, Service, Route에 상세 조회 추가

### Phase 2: Frontend
1. [ ] Page 생성

### Phase 3: 테스트
1. [ ] QA

---

## Required Dependencies

없음 (기존 컴포넌트 재사용)

---

## Notes

**최종 단순화 결정**:
- Hook 제거 (Page에서 직접 fetch)
- 광고주 정보 제거 (v2)
- 프로필/역할/지원 체크 제거 (v2)
- 이미지 제거 (텍스트만)

**핵심만 구현**:
- GET /api/campaigns/:id
- 제목, 설명, 혜택, 미션, 기간
- 로그인 + 모집 상태 체크만
- "지원하기" 버튼

---

**작성일**: 2025-10-01  
**버전**: 2.0 (최종 단순화)

