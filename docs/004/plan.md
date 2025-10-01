# UC-004: 홈 & 체험단 목록 탐색 - 구현 계획 (극단적 단순화)

## 개요

극단적으로 단순화된 홈 & 체험단 목록 탐색 기능 구현 계획입니다.
오버 엔지니어링을 제거하고 핵심 기능만 포함합니다.

### 구현 모듈 목록 (총 5개)

#### Backend (3개)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Schema** | `src/features/campaigns/backend/schema.ts` | 요청/응답 Zod 스키마 (에러 코드 포함) |
| **Service** | `src/features/campaigns/backend/service.ts` | 캠페인 목록 조회 로직 |
| **Route** | `src/features/campaigns/backend/route.ts` | GET /api/campaigns 엔드포인트 |

#### Frontend (2개)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Hook** | `src/features/campaigns/hooks/useCampaignList.ts` | React Query 훅 |
| **Campaign List** | `src/features/campaigns/components/campaign-list.tsx` | 목록 + 카드 통합 (필터/정렬 inline) |

## Architecture Diagram

```mermaid
graph TB
    subgraph "Frontend"
        A[Home Page<br/>app/page.tsx]
        B[Campaign List<br/>campaigns/components/campaign-list.tsx]
        C[useCampaignList Hook<br/>campaigns/hooks/useCampaignList.ts]
    end
    
    subgraph "Backend"
        D[Route<br/>campaigns/backend/route.ts]
        E[Service<br/>campaigns/backend/service.ts]
        F[Schema<br/>campaigns/backend/schema.ts]
    end
    
    subgraph "Database"
        G[(campaigns)]
    end
    
    A --> B
    B --> C
    C --> D
    D --> F
    D --> E
    E --> G
    
    style A fill:#e1f5ff
    style B fill:#b3e5fc
    style C fill:#81d4fa
    style D fill:#c8e6c9
    style E fill:#c8e6c9
    style F fill:#c8e6c9
    style G fill:#ffccbc
```

## Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant Page as Home Page
    participant Hook as useCampaignList
    participant Route as Backend Route
    participant DB as Database
    
    User->>Page: 홈 접근
    Page->>Hook: useQuery()
    Hook->>Route: GET /api/campaigns
    Route->>DB: SELECT * FROM campaigns<br/>WHERE status='recruiting'<br/>LIMIT 20
    DB->>Route: campaigns[]
    Route->>Hook: 200 OK {campaigns}
    Hook->>Page: 캠페인 목록
    Page->>User: 목록 표시
```

## Implementation Plan

### 1. Backend (3개 모듈)

#### 1.1 Schema (`src/features/campaigns/backend/schema.ts`)

**스키마** (최소):
```typescript
CampaignListResponseSchema:
  - campaigns: CampaignSchema[]

CampaignSchema:
  - id, title, description, category, recruit_count, start_date, end_date

에러 코드 (inline):
  - CAMPAIGN_FETCH_ERROR
```

---

#### 1.2 Service (`src/features/campaigns/backend/service.ts`)

**함수**: `listCampaigns(client)`

**로직**:
```typescript
1. SELECT * FROM campaigns WHERE status='recruiting' LIMIT 20
2. success(campaigns) 반환
```

---

#### 1.3 Route (`src/features/campaigns/backend/route.ts`)

**엔드포인트**:
```typescript
GET /api/campaigns
  - Service 호출
  - 200 반환
```

---

### 2. Frontend (2개 모듈)

#### 2.1 Hook (`src/features/campaigns/hooks/useCampaignList.ts`)

**구현**:
```typescript
useQuery({
  queryKey: ['campaigns'],
  queryFn: () => apiClient.get('/campaigns')
})
```

**QA**:
- [ ] 목록 조회 성공
- [ ] 로딩 상태 표시

---

#### 2.2 Component (`src/features/campaigns/components/campaign-list.tsx`)

**구현**: 카드 inline 포함
```typescript
- useCampaignList 훅 사용
- 로딩: "로딩 중..."
- 에러: "오류 발생"
- 성공: 카드 그리드 (제목, 카테고리, 기간만)
- 빈 목록: "체험단 없음"
```

**QA**:
- [ ] 목록 렌더링 정상
- [ ] 카드 클릭 시 상세 이동

---

## Implementation Order

### Phase 1: Backend
1. [ ] Schema - 스키마 + 에러 코드
2. [ ] Service - listCampaigns()
3. [ ] Route - GET /api/campaigns
4. [ ] Hono App 등록

### Phase 2: Frontend
1. [ ] Hook - useCampaignList()
2. [ ] Component - campaign-list.tsx
3. [ ] Page - page.tsx 수정

### Phase 3: 테스트
1. [ ] Backend 테스트
2. [ ] Frontend QA

---

## Required Dependencies

**shadcn-ui**:
```bash
npx shadcn@latest add card
```

---

## Notes

**극단적 단순화 결정**:
- 필터/정렬/페이징 제거 (v2)
- 배너 제거 (v2)
- 검색 제거 (v2)
- 카드 컴포넌트 분리 제거 (inline)
- DTO 재노출 제거 (직접 import)
- Error 파일 분리 제거 (Schema에 inline)
- JOIN 제거 (단순 SELECT만)
- 썸네일 제거 (텍스트만)

**핵심만 구현**:
- campaigns 테이블에서 recruiting 상태만 조회
- 20개 고정
- 제목, 카테고리, 기간만 표시
- 클릭 시 상세 이동

---

**작성일**: 2025-10-01  
**버전**: 2.0 (극단적 단순화)

