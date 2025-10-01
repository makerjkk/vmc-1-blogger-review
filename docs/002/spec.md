# UC-002: 인플루언서 정보 등록

## Primary Actor

인플루언서 (회원가입을 완료한 사용자, role='influencer')

## Precondition

- 사용자가 회원가입을 완료하고 인플루언서 역할로 선택됨
- 인플루언서 추가 정보 입력 페이지에 접근한 상태
- 아직 인플루언서 프로필을 등록하지 않은 상태

## Trigger

회원가입 완료 후 인플루언서 추가 정보 입력 페이지로 자동 리디렉션

## Main Scenario

1. 사용자가 인플루언서 정보 입력 페이지에 접근
2. 사용자가 생년월일을 입력
3. 사용자가 첫 번째 SNS 채널 정보 입력
   - 채널 유형 선택 (Instagram, YouTube, Blog 등)
   - 채널명 입력
   - 채널 URL 입력
4. 사용자가 "채널 추가" 버튼을 클릭하여 추가 채널 입력 (선택)
5. 사용자가 "제출" 버튼 클릭
6. 시스템이 입력 정보의 유효성 검사
   - 생년월일 형식 확인
   - 만 19세 이상 여부 확인
   - 채널 URL 형식 확인
7. 시스템이 influencer_profiles 테이블에 프로필 생성
8. 시스템이 influencer_channels 테이블에 채널 정보 저장
9. 시스템이 각 채널의 verification_status를 'pending'으로 설정
10. 시스템이 성공 메시지 표시 및 홈으로 리디렉션

## Alternative Scenarios

### A1. 생년월일 미성년자

- 6단계에서 만 19세 미만인 경우
- 시스템이 "만 19세 이상만 가입 가능합니다" 오류 메시지 표시
- 사용자가 올바른 생년월일로 수정 또는 가입 취소

### A2. 채널 URL 형식 오류

- 6단계에서 URL 형식이 올바르지 않은 경우
- 시스템이 해당 채널 필드에 "올바른 URL을 입력해주세요" 오류 표시
- 사용자가 올바른 URL로 수정 후 재시도

### A3. 채널 미등록

- 3단계에서 사용자가 채널을 하나도 등록하지 않은 경우
- 시스템이 "최소 1개 이상의 SNS 채널을 등록해야 합니다" 메시지 표시
- 제출 버튼 비활성화

### A4. 임시저장

- 5단계에서 사용자가 "임시저장" 버튼 클릭
- 시스템이 입력된 정보를 임시 저장 (프로필 미완성 상태)
- 나중에 이어서 작성 가능
- 체험단 지원 기능은 제한됨

### A5. 중복 채널 URL

- 6단계에서 이미 다른 사용자가 등록한 채널 URL인 경우
- 시스템이 "이미 등록된 채널입니다" 오류 메시지 표시
- 사용자가 다른 채널 URL 입력

## Edge Cases

### E1. 네트워크 오류

- API 요청 실패 시 "일시적인 오류가 발생했습니다" 메시지 표시
- 입력 데이터 유지 및 재시도 옵션 제공

### E2. 서버 오류 (5xx)

- 서버 내부 오류 발생 시 일반적인 오류 메시지 표시
- 관리자에게 오류 로그 전송

### E3. 채널 삭제 후 재등록

- 채널 삭제 버튼 클릭 시 확인 다이얼로그 표시
- 삭제된 채널은 복구 불가

### E4. 채널 검증 실패

- 채널 검증은 비동기로 진행 (백그라운드)
- 검증 실패 시 사용자에게 알림 발송
- 체험단 지원 시 검증된 채널이 있는지 확인

## Business Rules

### BR-1. 최소 채널 개수
- 인플루언서는 최소 1개 이상의 SNS 채널을 등록해야 함
- 최대 5개까지 등록 가능

### BR-2. 나이 제한
- 만 19세 이상만 인플루언서로 활동 가능
- 생년월일 기준으로 나이 계산

### BR-3. 채널 유형
- 지원 채널 유형: Instagram, YouTube, Blog, TikTok, Twitter
- 각 유형별로 URL 패턴 검증

### BR-4. 채널 URL 유일성
- 동일한 채널 URL은 한 번만 등록 가능
- 다른 사용자가 이미 등록한 URL은 재등록 불가

### BR-5. 채널 검증
- 채널 등록 즉시 verification_status는 'pending'
- 백그라운드에서 비동기 검증 진행 (v2)
- 검증 완료 전에도 프로필 저장 및 홈 접근 가능

### BR-6. 프로필 완성도
- 생년월일 + 최소 1개 채널 = 프로필 완성
- 프로필 미완성 시 체험단 지원 불가
- 임시저장 시 프로필 미완성 상태 유지

### BR-7. 입력 정보 유효성
- 생년월일: YYYY-MM-DD 형식
- 채널명: 2자 이상, 100자 이하
- 채널 URL: 유효한 URL 형식 + 채널 유형별 도메인 검증

### BR-8. 데이터 정규화
- URL은 자동으로 정규화 (프로토콜 추가, 쿼리 파라미터 제거 등)
- 채널명은 앞뒤 공백 제거

## Postcondition

### Success
- influencer_profiles 테이블에 프로필 레코드 생성
- influencer_channels 테이블에 채널 레코드 생성 (1개 이상)
- 모든 채널의 verification_status는 'pending'
- 사용자가 홈으로 리디렉션
- 체험단 탐색 및 지원 가능 (검증 완료 조건은 추후 정책 결정)

### Failure
- 프로필 생성 실패 시 입력 정보 유지
- 오류 메시지 표시
- 사용자가 수정 후 재시도 가능

## Sequence Diagram

```plantuml
@startuml
actor User
participant FE as "Frontend"
participant BE as "Backend API"
participant Database

User -> FE: 인플루언서 정보 입력 페이지 접근
activate FE
FE -> User: 입력 폼 표시
deactivate FE

User -> FE: 생년월일 입력
activate FE
FE -> FE: 클라이언트 유효성 검사
FE -> User: 실시간 유효성 피드백
deactivate FE

User -> FE: SNS 채널 정보 입력\n(채널 유형, 채널명, URL)
activate FE
FE -> FE: URL 형식 검증
FE -> User: 실시간 유효성 피드백
deactivate FE

User -> FE: 채널 추가 (선택)
activate FE
FE -> FE: 채널 목록에 추가
FE -> User: 채널 목록 업데이트
deactivate FE

User -> FE: 제출
activate FE
FE -> FE: 전체 유효성 검사
FE -> BE: POST /api/influencer/profile\n{birth_date, channels[]}
activate BE

BE -> BE: 서버 유효성 검사
BE -> BE: 나이 정책 검증 (만 19세 이상)
BE -> BE: URL 정규화

BE -> Database: 프로필 중복 확인\nSELECT * FROM influencer_profiles WHERE user_id=?
activate Database
Database --> BE: 조회 결과
deactivate Database

alt 이미 프로필 존재
  BE -> FE: 400 Bad Request\n{error: "이미 등록된 프로필"}
  FE -> User: 오류 메시지 표시
else 프로필 미존재
  BE -> Database: 채널 URL 중복 확인\nSELECT * FROM influencer_channels WHERE url IN (?)
  activate Database
  Database --> BE: 조회 결과
  deactivate Database
  
  alt 채널 URL 중복
    BE -> FE: 400 Bad Request\n{error: "이미 등록된 채널"}
    FE -> User: 오류 메시지 표시
  else 채널 URL 사용 가능
    BE -> Database: 프로필 생성\nINSERT INTO influencer_profiles
    activate Database
    Database --> BE: influencer_id 반환
    deactivate Database
    
    loop 각 채널
      BE -> Database: 채널 저장\nINSERT INTO influencer_channels\n(verification_status='pending')
      activate Database
      Database --> BE: channel_id 반환
      deactivate Database
    end
    
    BE -> FE: 200 OK\n{influencer_id, channels[]}
    deactivate BE
    
    FE -> User: "프로필 등록 완료" 메시지
    FE -> FE: 홈으로 리디렉션
    deactivate FE
  end
end

@enduml
```

## Notes

- 채널 검증 기능은 v2에서 구현 (현재는 'pending' 상태로만 저장)
- 임시저장 기능은 v2에서 구현 (현재는 제출만 지원)
- 채널 편집/삭제 기능은 별도 프로필 관리 페이지에서 제공
- URL 정규화는 각 채널 유형별 규칙 적용 필요
- 나이 계산은 한국 나이가 아닌 만 나이 기준

