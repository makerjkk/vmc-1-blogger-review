# UC-008: 광고주 체험단 관리 - 구현 계획 (최종)

## 개요

체험단 관리 기능 구현 계획입니다.

### 구현 모듈 (1개)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Page** | `src/app/campaigns/manage/page.tsx` | 관리 페이지 |

Backend: Route에 GET /my, POST / 추가

## Diagram

```mermaid
graph LR
    A[Page] --> B[Route] --> C[(campaigns)]
```

## Implementation Plan

### Backend

**Route** - 2개 추가
```typescript
GET /campaigns/my - 내 목록
POST /campaigns - 등록 (inline)
```

### Frontend

**Page**
```typescript
// GET /campaigns/my
// 목록: 제목, 기간, 상태
// Dialog: 등록 폼
// POST /campaigns
```

**QA**: [ ] 목록 [ ] 등록

---

## Order

1. Route 추가
2. Page 생성

---

## Dependencies

```bash
npx shadcn@latest add dialog
```

---

## Notes

**제거**: Schema/Service/Hook/지원자수/수정삭제

**핵심**: GET /my, POST /, 목록+Dialog

---

**작성일**: 2025-10-01

