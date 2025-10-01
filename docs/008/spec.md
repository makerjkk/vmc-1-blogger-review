# UC-008: 광고주 체험단 관리

## Primary Actor

광고주 (로그인 완료 + 광고주 역할)

## Precondition

- 사용자가 로그인된 상태
- 광고주 역할로 가입
- 광고주 프로필 등록 완료
- 체험단 관리 페이지에 접근

## Trigger

사용자가 메뉴에서 "체험단 관리" 클릭

## Main Scenario

1. 사용자가 메뉴에서 "체험단 관리" 클릭
2. 시스템이 체험단 관리 페이지로 라우팅 (`/campaigns/manage`)
3. 시스템이 사용자 권한 확인
   - 로그인 여부
   - 광고주 역할
   - 광고주 프로필 등록 여부
4. 시스템이 본인이 등록한 체험단 목록 조회
   - advertiser_id로 campaigns 조회
   - 최신 등록순 정렬 (created_at DESC)
5. 시스템이 체험단 목록 렌더링
   - 각 항목: 제목, 모집기간, 상태, 지원자 수
   - 상태: 모집중(recruiting), 모집종료(closed), 선정완료(completed)
6. 사용자가 "신규 체험단 등록" 버튼 클릭
7. 시스템이 등록 다이얼로그 표시
8. 사용자가 체험단 정보 입력
   - 제목 (필수)
   - 설명 (필수)
   - 제공 혜택 (필수)
   - 미션 내용 (필수)
   - 카테고리 (필수)
   - 모집 인원 (필수)
   - 모집 시작일 (필수)
   - 모집 종료일 (필수)
9. 사용자가 "등록" 버튼 클릭
10. 시스템이 입력 정보 유효성 검사
    - 제목: 5자 이상, 100자 이하
    - 설명: 10자 이상, 2000자 이하
    - 혜택: 10자 이상, 500자 이하
    - 미션: 10자 이상, 500자 이하
    - 모집 인원: 1명 이상
    - 모집 종료일 >= 모집 시작일
11. 시스템이 campaigns 테이블에 체험단 저장
    - advertiser_id, 입력 정보
    - status: 'recruiting' (모집중)
12. 시스템이 "체험단이 등록되었습니다" 성공 메시지 표시
13. 시스템이 다이얼로그 닫고 목록 갱신

## Alternative Scenarios

### A1. 체험단 없음

- 4단계에서 등록한 체험단이 없는 경우
- 시스템이 "아직 등록한 체험단이 없습니다" 메시지 표시
- "체험단 등록하기" 버튼 강조

### A2. 등록 취소

- 9단계에서 사용자가 "취소" 버튼 클릭
- 시스템이 다이얼로그 닫기
- 입력 내용 삭제
- 목록 화면으로 복귀

### A3. 권한 없음 (로그인 안 됨)

- 3단계에서 로그인되지 않은 경우
- 시스템이 로그인 페이지로 리디렉션
- 로그인 후 원래 페이지로 복귀

### A4. 권한 없음 (인플루언서)

- 3단계에서 role='influencer'인 경우
- 시스템이 "인플루언서는 접근할 수 없는 페이지입니다" 메시지 표시
- 홈 페이지로 리디렉션

### A5. 프로필 미등록

- 3단계에서 advertiser_profiles 없는 경우
- 시스템이 "광고주 정보 등록이 필요합니다" 메시지 표시
- 광고주 정보 등록 페이지로 리디렉션

### A6. 체험단 수정

- 목록에서 체험단 항목 클릭
- 체험단 상세 관리 페이지로 이동 (UC-009)

## Edge Cases

### E1. 네트워크 오류

- API 요청 실패 시 "일시적인 오류가 발생했습니다" 메시지 표시
- 재시도 버튼 제공

### E2. 서버 오류 (5xx)

- 서버 내부 오류 발생 시 일반적인 오류 메시지 표시
- 관리자에게 오류 로그 전송

### E3. 유효성 검사 실패

- 10단계에서 입력 형식이 잘못된 경우
- 시스템이 해당 필드에 오류 메시지 표시
- 사용자가 수정 후 재등록

### E4. 모집 기간 역전

- 모집 종료일이 시작일보다 빠른 경우
- 시스템이 "종료일은 시작일 이후여야 합니다" 오류 표시
- 사용자가 날짜 수정

### E5. 등록 중 다이얼로그 닫기

- 등록 처리 중 다이얼로그 닫기 시도
- 시스템이 "처리 중입니다" 메시지 표시
- 다이얼로그 닫기 방지

## Business Rules

### BR-1. 접근 권한

- 광고주 역할만 접근 가능
- 광고주 프로필 등록 필수
- 로그인 필수
- 인플루언서는 접근 불가

### BR-2. 조회 범위

- 본인이 등록한 체험단만 조회
- 다른 광고주의 체험단은 조회 불가

### BR-3. 표시 정보

- 체험단 제목
- 모집 기간 (YYYY.MM.DD ~ YYYY.MM.DD)
- 모집 상태 (모집중/모집종료/선정완료)
- 지원자 수 (v2)

### BR-4. 등록 시 초기 상태

- 신규 등록 시 status='recruiting' (모집중)
- 자동으로 모집 시작

### BR-5. 필수 입력 필드

- 제목, 설명, 혜택, 미션, 카테고리, 모집 인원, 모집 기간 모두 필수
- 모든 필드가 입력되어야 등록 가능

### BR-6. 입력 필드 유효성

- 제목: 5-100자
- 설명: 10-2000자
- 혜택: 10-500자
- 미션: 10-500자
- 모집 인원: 1명 이상
- 모집 종료일 >= 시작일

### BR-7. 카테고리

- 지원 카테고리: 음식점, 카페, 뷰티, 패션, 라이프스타일, 기타
- 단일 선택만 가능

### BR-8. 정렬

- 기본 정렬: 등록일 최신순 (created_at DESC)
- 다른 정렬 옵션은 v2

### BR-9. 체험단 삭제

- 삭제 기능은 v2 (현재는 상태 변경만)
- 지원자가 있는 경우 삭제 불가 (v2)

### BR-10. 체험단 수정

- 수정 기능은 v2 (현재는 조회만)
- 모집 중일 때만 수정 가능 (v2)

## Postcondition

### Success

- 본인이 등록한 체험단 목록 표시
- 신규 체험단 등록 완료
- status='recruiting'으로 자동 설정
- 목록에 새로운 체험단 추가

### Failure

- 등록 실패 시 오류 메시지 표시
- 입력 데이터 유지 (재시도 가능)
- 사용자가 다이얼로그에 머무름

## Sequence Diagram

```plantuml
@startuml
actor User
participant FE as "Frontend"
participant BE as "Backend API"
participant Database

User -> FE: "체험단 관리" 메뉴 클릭
activate FE
FE -> FE: router.push(/campaigns/manage)
FE -> FE: 권한 확인 (로그인, 광고주)
FE -> User: 로딩 표시
deactivate FE

activate FE
FE -> BE: GET /api/campaigns/my
activate BE
BE -> BE: JWT 검증 (user_id)

BE -> Database: SELECT * FROM advertiser_profiles\nWHERE user_id=:user_id
activate Database
Database --> BE: advertiser_profile
deactivate Database

alt 프로필 없음
  BE -> FE: 403 Forbidden
  FE -> User: 오류 메시지 + 프로필 등록 이동
else 프로필 존재
  BE -> Database: SELECT * FROM campaigns\nWHERE advertiser_id=:advertiser_id\nORDER BY created_at DESC
  activate Database
  Database --> BE: campaigns[]
  deactivate Database
  
  BE -> FE: 200 OK\n{campaigns[]}
  deactivate BE
  
  alt 목록 없음
    FE -> User: "아직 등록한 체험단이 없습니다"
  else 목록 있음
    FE -> FE: 체험단 목록 렌더링
    FE -> User: 목록 표시
  end
  deactivate FE
end

User -> FE: "신규 체험단 등록" 버튼 클릭
activate FE
FE -> User: 등록 다이얼로그 표시
deactivate FE

User -> FE: 체험단 정보 입력
User -> FE: "등록" 버튼 클릭

activate FE
FE -> FE: 클라이언트 유효성 검사
FE -> BE: POST /api/campaigns\n{title, description, benefits, mission, category, recruit_count, start_date, end_date}
activate BE

BE -> BE: 서버 유효성 검사
BE -> BE: JWT 검증 (user_id)

BE -> Database: SELECT * FROM advertiser_profiles\nWHERE user_id=:user_id
activate Database
Database --> BE: advertiser_profile
deactivate Database

alt 프로필 없음
  BE -> FE: 403 Forbidden
  FE -> User: 오류 메시지
else 프로필 존재
  BE -> Database: INSERT INTO campaigns\n(advertiser_id, ..., status='recruiting')
  activate Database
  Database --> BE: campaign_id
  deactivate Database
  
  BE -> FE: 201 Created\n{campaign_id}
  deactivate BE
  
  FE -> User: "체험단이 등록되었습니다" 메시지
  FE -> FE: 다이얼로그 닫기
  FE -> BE: GET /api/campaigns/my (목록 갱신)
  activate BE
  BE -> Database: SELECT campaigns
  activate Database
  Database --> BE: updated campaigns[]
  deactivate Database
  BE -> FE: 200 OK
  deactivate BE
  FE -> FE: 목록 재렌더링
  FE -> User: 업데이트된 목록 표시
  deactivate FE
end

@enduml
```

## Notes

- 체험단 관리는 Protected Route (로그인 + 광고주 필수)
- advertiser_id는 Backend에서 user_id로부터 조회
- 신규 등록 시 자동으로 status='recruiting' 설정
- 다이얼로그는 shadcn-ui Dialog 컴포넌트 사용
- 체험단 수정/삭제 기능은 v2 (현재는 등록 + 조회만)
- 체험단 이미지 업로드는 v2 (현재는 텍스트만)
- 모집 종료/선정 처리는 별도 Use Case (UC-009)
- 지원자 목록 조회는 UC-009에서 처리
- 통계/대시보드는 v2

