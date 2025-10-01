# UC-007: 내 지원 목록 (인플루언서 전용)

## Primary Actor

인플루언서 (로그인 완료 + 인플루언서 역할)

## Precondition

- 사용자가 로그인된 상태
- 인플루언서 역할로 가입
- 내 지원 목록 페이지에 접근

## Trigger

사용자가 메뉴에서 "내 지원 목록" 클릭

## Main Scenario

1. 사용자가 메뉴에서 "내 지원 목록" 클릭
2. 시스템이 내 지원 목록 페이지로 라우팅 (`/applications`)
3. 시스템이 사용자 권한 확인
   - 로그인 여부
   - 인플루언서 역할
4. 시스템이 본인의 지원 목록 조회
   - influencer_id로 applications 조회
   - 최신 지원일순 정렬 (created_at DESC)
5. 시스템이 지원 목록 렌더링
   - 각 항목: 체험단 제목, 지원일, 상태
   - 상태: 신청완료(pending), 선정(selected), 반려(rejected)
6. 사용자가 상태 필터 선택 (선택)
   - 전체 / 신청완료 / 선정 / 반려
7. 시스템이 필터링된 목록 재조회 및 렌더링
8. 사용자가 지원 항목 클릭
9. 시스템이 해당 체험단 상세 페이지로 이동

## Alternative Scenarios

### A1. 지원 내역 없음

- 4단계에서 지원 내역이 없는 경우
- 시스템이 "아직 지원한 체험단이 없습니다" 메시지 표시
- "체험단 둘러보기" 버튼 제공

### A2. 필터 적용

- 6단계에서 사용자가 상태 필터 선택
- 시스템이 선택된 상태의 지원만 조회
- 필터링된 목록 렌더링

### A3. 권한 없음 (로그인 안 됨)

- 3단계에서 로그인되지 않은 경우
- 시스템이 로그인 페이지로 리디렉션
- 로그인 후 원래 페이지로 복귀

### A4. 권한 없음 (광고주)

- 3단계에서 role='advertiser'인 경우
- 시스템이 "광고주는 접근할 수 없는 페이지입니다" 메시지 표시
- 홈 페이지로 리디렉션

### A5. 페이징

- 4단계에서 지원 내역이 많은 경우
- 시스템이 20개씩 페이징 처리 (v2)
- 현재는 전체 목록 표시

## Edge Cases

### E1. 네트워크 오류

- API 요청 실패 시 "목록을 불러오는 중 오류가 발생했습니다" 메시지 표시
- 재시도 버튼 제공

### E2. 서버 오류 (5xx)

- 서버 내부 오류 발생 시 일반적인 오류 메시지 표시
- 관리자에게 오류 로그 전송

### E3. 삭제된 체험단

- 체험단이 삭제된 경우에도 지원 내역은 표시
- 제목: "삭제된 체험단" 표시
- 클릭 시 "체험단을 찾을 수 없습니다" 메시지

### E4. 상태 변경 실시간 반영

- 광고주가 선정/반려 처리한 경우
- 페이지 새로고침 시 업데이트된 상태 표시
- 실시간 알림은 v2

## Business Rules

### BR-1. 접근 권한

- 인플루언서 역할만 접근 가능
- 로그인 필수
- 광고주는 접근 불가

### BR-2. 조회 범위

- 본인이 지원한 체험단만 조회
- 다른 사용자의 지원 내역은 조회 불가

### BR-3. 표시 정보

- 체험단 제목
- 지원일 (YYYY.MM.DD)
- 지원 상태 (신청완료/선정/반려)
- 각오 한마디는 목록에서 미표시 (상세에서만)

### BR-4. 정렬

- 기본 정렬: 지원일 최신순 (created_at DESC)
- 다른 정렬 옵션은 v2

### BR-5. 상태 종류

- pending: 신청완료 (대기 중)
- selected: 선정 (체험 가능)
- rejected: 반려 (선정 안 됨)

### BR-6. 필터

- 전체 (기본값)
- 신청완료 (pending)
- 선정 (selected)
- 반려 (rejected)

### BR-7. 페이징

- 현재는 전체 목록 표시
- 페이징은 v2 (20개씩)

### BR-8. 지원 취소

- 목록에서 직접 취소 기능은 v2
- 현재는 조회만 가능

### BR-9. 상태별 색상

- pending: 회색
- selected: 초록색
- rejected: 빨간색

### BR-10. 빈 목록 처리

- 지원 내역 없음: "아직 지원한 체험단이 없습니다"
- 필터 결과 없음: "해당 상태의 지원이 없습니다"

## Postcondition

### Success

- 본인의 지원 목록 표시 완료
- 상태 필터 적용 가능
- 지원 항목 클릭 시 체험단 상세 페이지 이동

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

User -> FE: "내 지원 목록" 메뉴 클릭
activate FE
FE -> FE: router.push(/applications)
FE -> FE: 권한 확인 (로그인, 인플루언서)
FE -> User: 로딩 표시
deactivate FE

activate FE
FE -> BE: GET /api/applications?status=all
activate BE
BE -> BE: JWT 검증 (user_id)

BE -> Database: SELECT * FROM influencer_profiles\nWHERE user_id=:user_id
activate Database
Database --> BE: influencer_profile
deactivate Database

alt 프로필 없음
  BE -> FE: 403 Forbidden
  FE -> User: 오류 메시지
else 프로필 존재
  BE -> Database: SELECT a.*, c.title, c.status as campaign_status\nFROM applications a\nJOIN campaigns c ON a.campaign_id = c.id\nWHERE a.influencer_id=:influencer_id\nORDER BY a.created_at DESC
  activate Database
  Database --> BE: applications[]
  deactivate Database
  
  BE -> FE: 200 OK\n{applications[]}
  deactivate BE
  
  alt 목록 없음
    FE -> User: "아직 지원한 체험단이 없습니다"
  else 목록 있음
    FE -> FE: 지원 목록 렌더링
    FE -> User: 목록 표시
  end
  deactivate FE
end

User -> FE: 상태 필터 선택 (예: selected)
activate FE
FE -> BE: GET /api/applications?status=selected
activate BE
BE -> Database: SELECT ... WHERE status='selected'...
activate Database
Database --> BE: filtered applications[]
deactivate Database
BE -> FE: 200 OK\n{applications[]}
deactivate BE
FE -> FE: 필터링된 목록 렌더링
FE -> User: 업데이트된 목록 표시
deactivate FE

User -> FE: 지원 항목 클릭
activate FE
FE -> FE: router.push(/campaigns/:id)
FE -> User: 체험단 상세 페이지로 이동
deactivate FE

@enduml
```

## Notes

- 내 지원 목록은 Protected Route (로그인 + 인플루언서 필수)
- influencer_id는 Backend에서 user_id로부터 조회
- 체험단 제목은 campaigns 테이블과 JOIN
- 삭제된 체험단도 지원 내역은 유지 (감사 로그)
- 지원 취소 기능은 v2 (현재는 조회만)
- 상세 보기 (각오 한마디, 방문 예정일자)는 v2
- 페이징은 v2 (현재는 전체 표시)
- 실시간 상태 업데이트 알림은 v2
- 엑셀 다운로드는 v2

