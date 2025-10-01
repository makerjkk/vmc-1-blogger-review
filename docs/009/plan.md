# UC-009: 체험단 상세 관리 - 구현 계획

## 개요

### 구현 모듈 (1개)

**Page**: `campaigns/[id]/manage/page.tsx`

Backend: Route에 3개 추가

## Diagram

```mermaid
graph LR
    A[Page] --> B[Route] --> C[(DB)]
```

## Implementation Plan

**Backend**
```
GET /:id/manage - 조회
PATCH /:id/close - 종료
POST /:id/select - 선정
```

**Frontend**
```
// 정보 + 지원자
// "모집 종료" 버튼
// "선정" Dialog
```

**QA**: [ ] 조회 [ ] 종료 [ ] 선정

---

## Order

1. Route 3개 추가
2. Page 생성

---

**작성일**: 2025-10-01

