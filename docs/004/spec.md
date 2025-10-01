# UC-004: 홈 & 체험단 목록 탐색

## Primary Actor

인플루언서 또는 일반 방문자 (로그인 여부 무관)

## Precondition

- 사용자가 서비스 홈 페이지에 접근 가능한 상태
- 시스템에 등록된 체험단 캠페인이 존재

## Trigger

사용자가 홈 페이지에 접근

## Main Scenario

1. 사용자가 홈 페이지에 접근
2. 시스템이 메인 배너 정보를 로드하여 표시
3. 시스템이 모집 중인 체험단 목록을 조회
   - 기본 정렬: 등록일 최신순
   - 기본 페이지: 1페이지, 20개씩
4. 시스템이 체험단 카드 목록을 렌더링
   - 각 카드: 썸네일, 제목, 카테고리, 모집기간, 혜택 요약
5. 사용자가 필터/정렬 옵션 선택 (선택)
   - 카테고리 필터: 전체/음식점/카페/뷰티 등
   - 정렬: 최신순/마감임박순/인기순
6. 시스템이 필터/정렬 조건에 맞춰 목록 재조회 및 렌더링
7. 사용자가 페이지 네비게이션 클릭 (선택)
8. 시스템이 해당 페이지의 체험단 목록 조회 및 렌더링
9. 사용자가 체험단 카드 클릭
10. 시스템이 체험단 상세 페이지로 이동

## Alternative Scenarios

### A1. 필터 적용

- 5단계에서 사용자가 카테고리 필터 선택
- 시스템이 선택된 카테고리의 체험단만 조회
- 페이지가 1페이지로 리셋
- 필터링된 목록 렌더링

### A2. 정렬 변경

- 5단계에서 사용자가 정렬 옵션 변경 (최신순/마감임박순/인기순)
- 시스템이 선택된 정렬 기준으로 목록 재정렬
- 페이지가 1페이지로 리셋
- 재정렬된 목록 렌더링

### A3. 페이징

- 7단계에서 사용자가 "다음 페이지" 또는 특정 페이지 번호 클릭
- 시스템이 해당 페이지의 체험단 목록 조회
- 스크롤 최상단으로 이동
- 해당 페이지 목록 렌더링

### A4. 빈 목록

- 3단계에서 모집 중인 체험단이 없는 경우
- 시스템이 "현재 모집 중인 체험단이 없습니다" 메시지 표시
- 배너는 정상 표시

### A5. 검색 (v2)

- 사용자가 검색어 입력
- 시스템이 제목/설명에서 검색어 포함 체험단 조회
- 검색 결과 목록 렌더링

## Edge Cases

### E1. 네트워크 오류

- API 요청 실패 시 "목록을 불러오는 중 오류가 발생했습니다" 메시지 표시
- 재시도 버튼 제공

### E2. 서버 오류 (5xx)

- 서버 내부 오류 발생 시 일반적인 오류 메시지 표시
- 관리자에게 오류 로그 전송

### E3. 배너 로드 실패

- 배너 API 실패 시 배너 영역 숨김 처리
- 체험단 목록은 정상 표시

### E4. 이미지 로드 실패

- 체험단 썸네일 로드 실패 시 기본 플레이스홀더 이미지 표시
- 목록 렌더링은 정상 진행

### E5. 페이지 범위 초과

- 존재하지 않는 페이지 번호 요청 시 마지막 페이지로 이동
- 또는 "페이지를 찾을 수 없습니다" 메시지 표시

## Business Rules

### BR-1. 목록 조회 범위

- 홈 페이지에는 status='recruiting' (모집 중)인 체험단만 표시
- 모집종료, 선정완료, 종료된 체험단은 표시 안 함

### BR-2. 정렬 옵션

- 최신순: created_at DESC (기본값)
- 마감임박순: recruitment_end_date ASC
- 인기순: applications_count DESC (지원자 수)

### BR-3. 페이징

- 페이지당 20개씩 표시
- 무한 스크롤은 v2에서 구현 (현재는 페이지 네비게이션)

### BR-4. 카테고리 필터

- 지원 카테고리: 전체, 음식점, 카페, 뷰티, 패션, 라이프스타일, 기타
- 기본값: 전체

### BR-5. 체험단 카드 정보

- 표시 항목: 썸네일, 제목, 카테고리, 모집기간, 혜택 요약, 모집인원/현재지원자
- 썸네일 없는 경우 기본 이미지 표시

### BR-6. 배너

- 홈 상단에 최대 5개 배너 슬라이드 표시
- 배너는 관리자가 등록한 순서대로 표시
- 배너 없는 경우 영역 숨김

### BR-7. 접근 권한

- 홈 및 목록 탐색은 로그인 없이도 접근 가능
- 체험단 지원은 로그인 및 인플루언서 프로필 등록 필요

### BR-8. 캐싱 (선택)

- 목록 조회 결과는 1분간 캐싱 (선택적 구현)
- 필터/정렬 변경 시 캐시 무효화

### BR-9. 모집 기간 표시

- 모집 종료일이 3일 이내인 경우 "마감임박" 뱃지 표시
- 모집 기간 포맷: YYYY.MM.DD ~ YYYY.MM.DD

### BR-10. 응답 최적화

- 목록 조회 시 필요한 필드만 SELECT
- 썸네일 이미지는 최적화된 URL로 제공

## Postcondition

### Success

- 홈 페이지에 배너 및 체험단 목록 표시
- 사용자가 필터/정렬/페이징 기능 사용 가능
- 체험단 카드 클릭 시 상세 페이지로 이동

### Failure

- 목록 조회 실패 시 오류 메시지 표시
- 재시도 옵션 제공

## Sequence Diagram

```plantuml
@startuml
actor User
participant FE as "Frontend"
participant BE as "Backend API"
participant Database

User -> FE: 홈 페이지 접근
activate FE
FE -> User: 로딩 스피너 표시
deactivate FE

FE -> BE: GET /api/banners
activate BE
BE -> Database: 배너 목록 조회\nSELECT * FROM banners WHERE is_active=true ORDER BY display_order
activate Database
Database --> BE: 배너 목록 반환
deactivate Database
BE -> FE: 200 OK\n{banners[]}
deactivate BE

FE -> BE: GET /api/campaigns?status=recruiting&page=1&limit=20&sort=latest
activate BE
BE -> BE: 쿼리 파라미터 검증
BE -> Database: 체험단 목록 조회\nSELECT * FROM campaigns\nWHERE status='recruiting'\nORDER BY created_at DESC\nLIMIT 20 OFFSET 0
activate Database
Database --> BE: 체험단 목록 반환
deactivate Database
BE -> Database: 전체 개수 조회\nSELECT COUNT(*) FROM campaigns WHERE status='recruiting'
activate Database
Database --> BE: 전체 개수 반환
deactivate Database
BE -> FE: 200 OK\n{campaigns[], total_count, current_page}
deactivate BE

activate FE
FE -> FE: 배너 슬라이드 렌더링
FE -> FE: 체험단 카드 목록 렌더링
FE -> User: 홈 화면 표시
deactivate FE

User -> FE: 필터 선택 (예: 카테고리=카페)
activate FE
FE -> BE: GET /api/campaigns?status=recruiting&category=cafe&page=1&limit=20&sort=latest
activate BE
BE -> Database: 필터링된 목록 조회\nSELECT * FROM campaigns\nWHERE status='recruiting' AND category='cafe'\nORDER BY created_at DESC\nLIMIT 20
activate Database
Database --> BE: 필터링된 목록 반환
deactivate Database
BE -> FE: 200 OK\n{campaigns[], total_count}
deactivate BE
FE -> FE: 필터링된 목록 렌더링
FE -> User: 업데이트된 목록 표시
deactivate FE

User -> FE: 정렬 변경 (예: 마감임박순)
activate FE
FE -> BE: GET /api/campaigns?status=recruiting&category=cafe&page=1&limit=20&sort=deadline
activate BE
BE -> Database: 재정렬된 목록 조회\nSELECT * FROM campaigns\nWHERE status='recruiting' AND category='cafe'\nORDER BY recruitment_end_date ASC\nLIMIT 20
activate Database
Database --> BE: 재정렬된 목록 반환
deactivate Database
BE -> FE: 200 OK\n{campaigns[], total_count}
deactivate BE
FE -> FE: 재정렬된 목록 렌더링
FE -> User: 업데이트된 목록 표시
deactivate FE

User -> FE: 페이지 이동 (예: 2페이지)
activate FE
FE -> BE: GET /api/campaigns?status=recruiting&category=cafe&page=2&limit=20&sort=deadline
activate BE
BE -> Database: 다음 페이지 조회\nSELECT * FROM campaigns\nWHERE status='recruiting' AND category='cafe'\nORDER BY recruitment_end_date ASC\nLIMIT 20 OFFSET 20
activate Database
Database --> BE: 다음 페이지 목록 반환
deactivate Database
BE -> FE: 200 OK\n{campaigns[], total_count, current_page}
deactivate BE
FE -> FE: 다음 페이지 목록 렌더링
FE -> FE: 스크롤 최상단 이동
FE -> User: 다음 페이지 표시
deactivate FE

User -> FE: 체험단 카드 클릭
activate FE
FE -> FE: 체험단 ID 추출
FE -> User: 체험단 상세 페이지로 이동\n(/campaigns/{campaign_id})
deactivate FE

@enduml
```

## Notes

- 배너 기능은 v2에서 관리자 페이지를 통해 등록/수정 가능
- 현재는 배너 테이블 구조만 준비하고 하드코딩 또는 시드 데이터로 제공
- 무한 스크롤은 v2에서 구현 (현재는 페이지네이션)
- 검색 기능은 v2에서 구현
- 인기순 정렬은 applications 테이블의 카운트 기반
- 체험단 상세 페이지는 별도 Use Case (UC-005) 참고
- 이미지 최적화는 CDN 또는 Supabase Storage 활용

