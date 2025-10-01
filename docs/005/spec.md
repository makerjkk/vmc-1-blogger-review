# UC-005: 체험단 상세

## Primary Actor

인플루언서 또는 일반 방문자 (로그인 여부 무관)

## Precondition

- 사용자가 홈 페이지에서 체험단 카드를 클릭하여 상세 페이지에 접근
- 시스템에 해당 체험단 캠페인이 존재

## Trigger

사용자가 체험단 카드 클릭

## Main Scenario

1. 사용자가 홈 페이지에서 체험단 카드를 클릭
2. 시스템이 체험단 상세 페이지로 라우팅 (`/campaigns/{campaign_id}`)
3. 시스템이 campaign_id로 체험단 정보 조회
   - 제목, 설명, 혜택, 미션, 모집인원, 모집기간, 카테고리, 상태
4. 시스템이 광고주 정보 조회 (업체명, 위치)
5. 시스템이 현재 사용자 세션 확인
6. 시스템이 체험단 상세 정보 표시
   - 제목
   - 카테고리
   - 모집 기간
   - 모집 인원
   - 제공 혜택
   - 미션 내용
   - 광고주 정보 (업체명, 위치)
7. 시스템이 사용자 권한에 따라 지원 버튼 상태 결정
   - 로그인 안 함: "로그인이 필요합니다" 버튼 (비활성화)
   - 로그인 + 광고주: "광고주는 지원할 수 없습니다" 버튼 (비활성화)
   - 로그인 + 인플루언서 + 프로필 미등록: "프로필 등록이 필요합니다" 버튼 (비활성화)
   - 로그인 + 인플루언서 + 프로필 등록 완료: "지원하기" 버튼 (활성화)
8. 사용자가 "지원하기" 버튼 클릭 시 지원 페이지로 이동

## Alternative Scenarios

### A1. 모집 종료된 체험단

- 3단계에서 status='closed' 또는 'completed'인 경우
- 시스템이 상세 정보는 표시하되 "모집 종료" 뱃지 표시
- 지원 버튼 대신 "모집이 종료되었습니다" 메시지 표시

### A2. 이미 지원한 체험단

- 5단계에서 사용자가 이미 해당 체험단에 지원한 경우
- 시스템이 "이미 지원한 체험단입니다" 버튼 표시 (비활성화)
- 지원 상태 표시 (신청완료/선정/반려)

### A3. 로그인 안 한 사용자

- 5단계에서 세션 없는 경우
- 상세 정보는 모두 표시
- "로그인이 필요합니다" 버튼 표시 (클릭 시 로그인 페이지로 이동)

### A4. 광고주 사용자

- 5단계에서 role='advertiser'인 경우
- 상세 정보는 모두 표시
- "광고주는 지원할 수 없습니다" 버튼 표시 (비활성화)

### A5. 인플루언서 프로필 미등록

- 5단계에서 role='influencer'이나 influencer_profiles 없는 경우
- "프로필 등록이 필요합니다" 버튼 표시
- 클릭 시 인플루언서 정보 등록 페이지로 이동

## Edge Cases

### E1. 존재하지 않는 체험단

- 3단계에서 campaign_id에 해당하는 체험단이 없는 경우
- 시스템이 404 페이지 표시
- "체험단을 찾을 수 없습니다" 메시지

### E2. 네트워크 오류

- API 요청 실패 시 "일시적인 오류가 발생했습니다" 메시지 표시
- 재시도 버튼 제공

### E3. 서버 오류 (5xx)

- 서버 내부 오류 발생 시 일반적인 오류 메시지 표시
- 관리자에게 오류 로그 전송

### E4. 잘못된 campaign_id 형식

- campaign_id가 UUID 형식이 아닌 경우
- 시스템이 400 에러 반환
- "잘못된 요청입니다" 메시지 표시

## Business Rules

### BR-1. 조회 권한

- 체험단 상세 조회는 로그인 없이도 가능
- 모든 사용자가 체험단 상세 정보 확인 가능

### BR-2. 지원 권한

- 지원은 인플루언서 역할만 가능
- 인플루언서 프로필 등록 완료 필수
- 로그인 필수

### BR-3. 모집 상태

- status='recruiting': 지원 가능
- status='closed' 또는 'completed': 지원 불가, 정보만 조회 가능

### BR-4. 중복 지원 방지

- 동일 사용자가 동일 체험단에 중복 지원 불가
- 이미 지원한 경우 지원 버튼 비활성화

### BR-5. 표시 정보

- 필수 표시: 제목, 설명, 혜택, 미션, 모집인원, 모집기간, 카테고리
- 광고주 정보: 업체명, 위치
- 현재 지원자 수는 v2 기능 (현재는 표시 안 함)

### BR-6. 버튼 상태

- 지원 가능 조건: 로그인 + 인플루언서 + 프로필 등록 + 모집 중 + 미지원
- 조건 미충족 시 버튼 비활성화 및 사유 표시

### BR-7. URL 구조

- `/campaigns/{campaign_id}` 형식
- campaign_id는 UUID 형식 검증

### BR-8. SEO 고려

- 페이지 제목: 체험단 제목
- 메타 설명: 체험단 설명 (최대 160자)
- v2에서 og:image 추가 고려

### BR-9. 모바일 최적화

- 반응형 레이아웃
- 터치 영역 최소 44x44px

### BR-10. 뒤로가기 지원

- 브라우저 뒤로가기 시 홈 페이지로 이동
- 히스토리 정상 동작

## Postcondition

### Success

- 체험단 상세 정보 표시 완료
- 사용자 권한에 맞는 버튼 상태 표시
- 지원 가능한 경우 "지원하기" 버튼 활성화

### Failure

- 체험단 조회 실패 시 오류 메시지 표시
- 재시도 옵션 또는 홈으로 돌아가기 버튼 제공

## Sequence Diagram

```plantuml
@startuml
actor User
participant FE as "Frontend"
participant BE as "Backend API"
participant Database

User -> FE: 체험단 카드 클릭
activate FE
FE -> FE: router.push(/campaigns/:id)
FE -> User: 상세 페이지 로딩
deactivate FE

activate FE
FE -> BE: GET /api/campaigns/:id
activate BE
BE -> BE: campaign_id 검증 (UUID)

BE -> Database: SELECT * FROM campaigns\nWHERE id=:id
activate Database
Database --> BE: campaign 데이터
deactivate Database

alt 체험단 없음
  BE -> FE: 404 Not Found
  FE -> User: "체험단을 찾을 수 없습니다"
else 체험단 존재
  BE -> Database: SELECT * FROM advertiser_profiles\nJOIN profiles\nWHERE id=campaign.advertiser_id
  activate Database
  Database --> BE: 광고주 정보
  deactivate Database
  
  BE -> FE: 200 OK\n{campaign, advertiser}
  deactivate BE
  
  FE -> FE: 체험단 정보 렌더링
  FE -> FE: 사용자 세션 확인
  
  alt 로그인 안 함
    FE -> FE: "로그인이 필요합니다" 버튼 (비활성화)
  else 로그인 + 광고주
    FE -> FE: "광고주는 지원할 수 없습니다" 버튼 (비활성화)
  else 로그인 + 인플루언서 + 프로필 미등록
    FE -> BE: GET /api/influencer/profile/check
    activate BE
    BE -> Database: SELECT * FROM influencer_profiles\nWHERE user_id=:user_id
    activate Database
    Database --> BE: 프로필 없음
    deactivate Database
    BE -> FE: 200 OK {has_profile: false}
    deactivate BE
    FE -> FE: "프로필 등록이 필요합니다" 버튼 (비활성화)
  else 로그인 + 인플루언서 + 프로필 등록
    FE -> BE: GET /api/applications/check?campaign_id=:id
    activate BE
    BE -> Database: SELECT * FROM applications\nWHERE campaign_id=:id AND influencer_id=:influencer_id
    activate Database
    Database --> BE: 지원 여부
    deactivate Database
    BE -> FE: 200 OK {has_applied: boolean}
    deactivate BE
    
    alt 이미 지원함
      FE -> FE: "이미 지원한 체험단입니다" 버튼 (비활성화)
    else 미지원 + 모집 중
      FE -> FE: "지원하기" 버튼 (활성화)
    else 모집 종료
      FE -> FE: "모집이 종료되었습니다" 메시지
    end
  end
  
  FE -> User: 상세 정보 + 버튼 표시
  deactivate FE
end

User -> FE: "지원하기" 버튼 클릭 (활성화된 경우)
activate FE
FE -> FE: router.push(/campaigns/:id/apply)
FE -> User: 지원 페이지로 이동
deactivate FE

@enduml
```

## Notes

- 상세 페이지는 SSG/ISR보다 CSR로 구현 (권한 체크 필요)
- 사용자 세션은 Supabase Auth에서 확인
- 지원 여부 체크는 별도 API로 분리 (v2에서 최적화 고려)
- 프로필 체크 API는 공통 유틸로 재사용 가능
- 광고주 정보는 JOIN으로 한 번에 조회
- 체험단 이미지는 v2에서 추가 (현재는 텍스트만)
- 공유하기 기능은 v2 (SNS 공유 버튼)
- 찜하기/북마크는 v2
- 관련 체험단 추천은 v2

