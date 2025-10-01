# UC-006: 체험단 지원

## Primary Actor

인플루언서 (로그인 완료 + 인플루언서 역할)

## Precondition

- 사용자가 로그인된 상태
- 인플루언서 역할로 가입
- 인플루언서 프로필 등록 완료
- 체험단 상세 페이지에서 "지원하기" 버튼 클릭

## Trigger

사용자가 "지원하기" 버튼 클릭

## Main Scenario

1. 사용자가 체험단 상세 페이지에서 "지원하기" 버튼 클릭
2. 시스템이 지원 페이지로 라우팅 (`/campaigns/{campaign_id}/apply`)
3. 시스템이 사용자 권한 확인
   - 로그인 여부
   - 인플루언서 역할
   - 인플루언서 프로필 등록 여부
4. 시스템이 지원 폼 표시
   - 각오 한마디 (텍스트 입력)
   - 방문 예정일자 (날짜 선택)
5. 사용자가 각오 한마디 입력 (필수)
6. 사용자가 방문 예정일자 선택 (필수)
7. 사용자가 "제출" 버튼 클릭
8. 시스템이 입력 정보 유효성 검사
   - 각오 한마디: 10자 이상, 500자 이하
   - 방문 예정일자: 오늘 이후 날짜
9. 시스템이 지원 가능 여부 확인
   - 모집 기간 내인지 확인
   - 중복 지원 여부 확인
10. 시스템이 applications 테이블에 지원 정보 저장
    - campaign_id, influencer_id, motivation, visit_date
    - status: 'pending' (신청완료)
11. 시스템이 "지원이 완료되었습니다" 성공 메시지 표시
12. 시스템이 내 지원 목록 페이지로 리디렉션

## Alternative Scenarios

### A1. 권한 없음 (로그인 안 됨)

- 3단계에서 로그인되지 않은 경우
- 시스템이 로그인 페이지로 리디렉션
- 로그인 후 원래 페이지로 복귀

### A2. 권한 없음 (광고주)

- 3단계에서 role='advertiser'인 경우
- 시스템이 "광고주는 지원할 수 없습니다" 오류 메시지 표시
- 이전 페이지로 리디렉션

### A3. 프로필 미등록

- 3단계에서 influencer_profiles 없는 경우
- 시스템이 "프로필 등록이 필요합니다" 메시지 표시
- 인플루언서 정보 등록 페이지로 리디렉션

### A4. 중복 지원

- 9단계에서 이미 지원한 체험단인 경우
- 시스템이 "이미 지원한 체험단입니다" 오류 메시지 표시
- 체험단 상세 페이지로 리디렉션

### A5. 모집 기간 종료

- 9단계에서 모집 기간이 지난 경우
- 시스템이 "모집이 종료된 체험단입니다" 오류 메시지 표시
- 체험단 상세 페이지로 리디렉션

### A6. 모집 인원 마감

- 9단계에서 모집 인원이 꽉 찬 경우 (v2 기능)
- 시스템이 "모집 인원이 마감되었습니다" 오류 메시지 표시
- 체험단 상세 페이지로 리디렉션

## Edge Cases

### E1. 네트워크 오류

- API 요청 실패 시 "일시적인 오류가 발생했습니다" 메시지 표시
- 재시도 버튼 제공
- 입력 데이터 유지

### E2. 서버 오류 (5xx)

- 서버 내부 오류 발생 시 일반적인 오류 메시지 표시
- 관리자에게 오류 로그 전송
- 입력 데이터 유지

### E3. 잘못된 campaign_id

- campaign_id가 존재하지 않는 경우
- 시스템이 404 페이지 표시
- "체험단을 찾을 수 없습니다" 메시지

### E4. 유효성 검사 실패

- 8단계에서 입력 형식이 잘못된 경우
- 시스템이 해당 필드에 오류 메시지 표시
- 사용자가 수정 후 재제출

### E5. 동시 지원 시도

- 여러 탭에서 동시에 지원 시도
- DB의 UNIQUE 제약으로 중복 방지
- 두 번째 요청은 "이미 지원했습니다" 오류 반환

## Business Rules

### BR-1. 지원 권한

- 인플루언서 역할만 지원 가능
- 인플루언서 프로필 등록 필수
- 로그인 필수

### BR-2. 중복 지원 방지

- 동일 사용자가 동일 체험단에 중복 지원 불가
- applications 테이블의 UNIQUE(campaign_id, influencer_id) 제약

### BR-3. 모집 기간

- 체험단의 start_date ~ end_date 기간 내에만 지원 가능
- 기간 외 지원 시도는 차단

### BR-4. 입력 필드 유효성

- 각오 한마디: 필수, 10-500자
- 방문 예정일자: 필수, 오늘 이후 날짜

### BR-5. 초기 지원 상태

- 지원 직후 status='pending' (신청완료)
- 광고주가 선정하면 'selected' (선정)
- 광고주가 반려하면 'rejected' (반려)

### BR-6. 지원 취소

- 지원 후 취소 기능은 v2 (현재는 불가)
- 현재는 지원 후 수정/취소 불가

### BR-7. 방문 예정일자

- 체험단 모집 기간 내 날짜 권장
- 모집 기간 이후 날짜도 허용 (실제 방문일)

### BR-8. 알림

- 지원 완료 시 알림 발송은 v2 (현재는 없음)
- 선정/반려 시 알림 발송은 v2

### BR-9. 지원 이력

- 모든 지원 이력은 삭제 불가 (감사 로그)
- 상태 변경 이력은 v2 (현재는 현재 상태만)

### BR-10. 입력 제한

- 각오 한마디는 평문 텍스트만 (HTML 제거)
- 특수문자 허용
- 이모지 허용

## Postcondition

### Success

- applications 테이블에 지원 레코드 생성
- status='pending'
- 사용자가 내 지원 목록 페이지로 리디렉션
- "지원이 완료되었습니다" 메시지 표시

### Failure

- 지원 실패 시 오류 메시지 표시
- 입력 데이터 유지 (재시도 가능)
- 사용자가 지원 폼에 머무름

## Sequence Diagram

```plantuml
@startuml
actor User
participant FE as "Frontend"
participant BE as "Backend API"
participant Database

User -> FE: "지원하기" 버튼 클릭
activate FE
FE -> FE: router.push(/campaigns/:id/apply)
FE -> User: 지원 페이지 로딩
deactivate FE

activate FE
FE -> FE: 권한 확인 (로그인, 역할, 프로필)
FE -> User: 지원 폼 표시

User -> FE: 각오 한마디 입력
User -> FE: 방문 예정일자 선택
User -> FE: "제출" 버튼 클릭

FE -> FE: 클라이언트 유효성 검사
FE -> BE: POST /api/applications\n{campaign_id, motivation, visit_date}
activate BE

BE -> BE: 서버 유효성 검사
BE -> BE: JWT 토큰 검증 (user_id 추출)

BE -> Database: SELECT * FROM influencer_profiles\nWHERE user_id=:user_id
activate Database
Database --> BE: influencer_profile
deactivate Database

alt 프로필 없음
  BE -> FE: 403 Forbidden\n{error: "프로필 등록 필요"}
  FE -> User: 오류 메시지 + 프로필 등록 페이지 이동
else 프로필 존재
  BE -> Database: SELECT * FROM campaigns\nWHERE id=:campaign_id
  activate Database
  Database --> BE: campaign
  deactivate Database
  
  alt 체험단 없음
    BE -> FE: 404 Not Found\n{error: "체험단 없음"}
    FE -> User: 오류 메시지
  else 모집 기간 종료
    BE -> FE: 400 Bad Request\n{error: "모집 종료"}
    FE -> User: 오류 메시지
  else 모집 중
    BE -> Database: SELECT * FROM applications\nWHERE campaign_id=:id AND influencer_id=:influencer_id
    activate Database
    Database --> BE: 기존 지원 여부
    deactivate Database
    
    alt 이미 지원함
      BE -> FE: 400 Bad Request\n{error: "중복 지원"}
      FE -> User: "이미 지원한 체험단입니다"
    else 미지원
      BE -> Database: INSERT INTO applications\n(campaign_id, influencer_id, motivation, visit_date, status='pending')
      activate Database
      Database --> BE: application_id
      deactivate Database
      
      BE -> FE: 201 Created\n{application_id, status: "pending"}
      deactivate BE
      
      FE -> User: "지원이 완료되었습니다" 메시지
      FE -> FE: router.push(/applications)
      FE -> User: 내 지원 목록 페이지로 이동
      deactivate FE
    end
  end
end

@enduml
```

## Notes

- 지원 페이지는 Protected Route (로그인 필수)
- 권한 체크는 Middleware + Frontend + Backend 삼중 검증
- influencer_id는 Backend에서 user_id로부터 조회
- 방문 예정일자는 campaigns.start_date ~ end_date 범위 권장 (강제 아님)
- 지원 후 수정 기능은 v2 (현재는 불가)
- 지원 취소 기능은 v2 (현재는 불가)
- 알림 기능은 v2 (이메일/앱 푸시)
- 지원서 첨부파일은 v2 (현재는 텍스트만)
- 각오 한마디는 sanitize 처리 (XSS 방지)

