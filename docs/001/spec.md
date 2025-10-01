# UC-001: 회원가입 & 역할선택

## Primary Actor

신규 사용자 (미가입 상태의 방문자)

## Precondition

- 사용자가 시스템에 가입하지 않은 상태
- 회원가입 페이지에 접근 가능한 상태

## Trigger

사용자가 회원가입 페이지에 접근하여 가입 프로세스를 시작

## Main Scenario

1. 사용자가 회원가입 페이지에 접근
2. 사용자가 이름, 휴대폰번호, 이메일을 입력
3. 사용자가 역할(인플루언서 또는 광고주)을 선택
4. 사용자가 약관에 동의
5. 사용자가 인증 방식(이메일 또는 소셜 로그인)을 선택하고 제출
6. 시스템이 입력 정보의 유효성을 검사
7. 시스템이 Supabase Auth에 사용자 계정 생성
8. 시스템이 profiles 테이블에 기본 프로필 레코드 생성
9. 시스템이 terms_agreements 테이블에 약관 동의 이력 저장
10. 시스템이 이메일 인증 링크/코드 발송
11. 사용자가 이메일 인증을 완료
12. 시스템이 역할별 추가 정보 입력 페이지로 리디렉션
    - 인플루언서: 인플루언서 정보 등록 페이지
    - 광고주: 광고주 정보 등록 페이지

## Alternative Scenarios

### A1. 이메일 중복

- 6단계에서 이미 가입된 이메일인 경우
- 시스템이 "이미 사용 중인 이메일입니다" 오류 메시지 표시
- 사용자가 다른 이메일로 재시도하거나 로그인 페이지로 이동

### A2. 유효성 검사 실패

- 6단계에서 입력 정보가 유효하지 않은 경우 (이메일 형식, 휴대폰번호 형식 등)
- 시스템이 해당 필드에 오류 메시지 표시
- 사용자가 올바른 정보로 수정 후 재시도

### A3. 약관 미동의

- 4단계에서 약관에 동의하지 않은 경우
- 시스템이 "약관 동의가 필요합니다" 메시지 표시
- 제출 버튼 비활성화 또는 제출 시 경고

### A4. 레이트 리밋 초과

- 짧은 시간 내 과도한 가입 시도 발생
- 시스템이 "잠시 후 다시 시도해주세요" 메시지 표시
- 일정 시간(예: 1분) 후 재시도 가능

### A5. 이메일 인증 미완료

- 11단계에서 사용자가 이메일 인증을 완료하지 않은 경우
- 시스템이 미인증 상태로 계정 유지
- 로그인 시도 시 이메일 인증 안내 페이지로 리디렉션
- 인증 이메일 재발송 옵션 제공

## Edge Cases

### E1. 네트워크 오류

- API 요청 실패 시 "일시적인 오류가 발생했습니다. 다시 시도해주세요" 메시지 표시
- 재시도 버튼 제공

### E2. 서버 오류 (5xx)

- 서버 내부 오류 발생 시 일반적인 오류 메시지 표시
- 관리자에게 오류 로그 전송

### E3. 역할 미선택

- 역할 선택이 필수이므로 미선택 시 제출 불가
- UI에서 역할 선택 필드 강조

### E4. 봇 방지 실패

- reCAPTCHA 또는 봇 방지 검증 실패 시
- "봇 검증에 실패했습니다. 다시 시도해주세요" 메시지 표시

## Business Rules

### BR-1. 역할 필수 선택
- 모든 사용자는 회원가입 시 반드시 인플루언서 또는 광고주 중 하나의 역할을 선택해야 함
- 역할은 추후 변경 불가 (별도 정책 필요 시 추가 개발)

### BR-2. 약관 동의 필수
- 약관에 동의하지 않으면 회원가입 불가
- 약관 동의 이력은 terms_agreements 테이블에 타임스탬프와 함께 저장

### BR-3. 이메일 유일성
- 하나의 이메일 주소로 하나의 계정만 생성 가능
- 이메일 중복 시 가입 불가

### BR-4. 이메일 인증 필수
- 이메일 인증을 완료해야 시스템의 모든 기능 사용 가능
- 미인증 사용자는 추가 정보 입력 및 주요 기능 접근 제한

### BR-5. 입력 정보 유효성
- 이름: 2자 이상, 특수문자 제한
- 휴대폰번호: 010-XXXX-XXXX 형식 (하이픈 자동 추가)
- 이메일: RFC 5322 표준 이메일 형식

### BR-6. 레이트 리밋
- 동일 IP에서 5분 내 3회 이상 가입 시도 시 일시적 차단 (1시간)
- 봇 방지 및 악의적 가입 시도 방지

### BR-7. 역할별 플로우 분기
- 회원가입 완료 후 선택한 역할에 따라 자동으로 추가 정보 입력 페이지로 이동
- 인플루언서: 생년월일, SNS 채널 정보 입력
- 광고주: 업체명, 위치, 사업자등록번호 입력

## Postcondition

### Success
- Supabase Auth에 사용자 계정 생성 완료
- profiles 테이블에 기본 프로필 레코드 저장
- terms_agreements 테이블에 약관 동의 이력 저장
- 이메일 인증 메일 발송
- 사용자가 역할별 추가 정보 입력 페이지로 이동

### Failure
- 사용자 계정 생성 실패 시 입력 정보 유지 (비밀번호 제외)
- 오류 메시지 표시
- 사용자가 수정 후 재시도 가능

## Sequence Diagram

```plantuml
@startuml
actor User
participant FE as "Frontend"
participant BE as "Backend API"
participant Database

User -> FE: 회원가입 페이지 접근
activate FE
FE -> User: 가입 폼 표시
deactivate FE

User -> FE: 정보 입력\n(이름, 휴대폰, 이메일, 역할, 약관동의)
activate FE
FE -> FE: 클라이언트 유효성 검사
FE -> User: 실시간 유효성 피드백
deactivate FE

User -> FE: 가입 제출
activate FE
FE -> BE: POST /api/auth/signup\n{name, phone, email, role}
activate BE

BE -> BE: 서버 유효성 검사
BE -> BE: 레이트 리밋 체크
BE -> BE: 봇 방지 검증

BE -> Database: 이메일 중복 확인\nSELECT * FROM profiles WHERE email=?
activate Database
Database --> BE: 조회 결과
deactivate Database

alt 이메일 중복
  BE -> FE: 400 Bad Request\n{error: "이미 사용 중인 이메일"}
  FE -> User: 오류 메시지 표시
else 이메일 사용 가능
  BE -> Database: Supabase Auth 계정 생성\nauth.users INSERT
  activate Database
  Database --> BE: user_id 반환
  deactivate Database
  
  BE -> Database: 프로필 생성\nINSERT INTO profiles
  activate Database
  Database --> BE: 프로필 저장 완료
  deactivate Database
  
  BE -> Database: 약관 동의 저장\nINSERT INTO terms_agreements
  activate Database
  Database --> BE: 약관 이력 저장 완료
  deactivate Database
  
  BE -> BE: 이메일 인증 토큰 생성
  BE -> FE: 200 OK\n{user_id, email, role, requires_verification: true}
  deactivate BE
  
  BE ->> User: 이메일 인증 메일 발송 (비동기)
  
  FE -> User: "회원가입 완료!\n이메일을 확인해주세요" 메시지
  FE -> FE: 역할별 리디렉션 경로 설정
  FE -> User: 추가 정보 입력 페이지로 이동\n(인플루언서/광고주)
  deactivate FE
end

User -> User: 이메일 확인
User -> User: 인증 링크 클릭
User -> FE: 이메일 인증 완료
activate FE
FE -> BE: POST /api/auth/verify-email\n{token}
activate BE
BE -> Database: 사용자 인증 상태 업데이트
activate Database
Database --> BE: 업데이트 완료
deactivate Database
BE -> FE: 200 OK\n{verified: true}
deactivate BE
FE -> User: "이메일 인증 완료" 메시지
deactivate FE

@enduml
```

## Notes

- 소셜 로그인(Google, Kakao 등)은 Supabase Auth의 OAuth Provider 기능 활용
- 이메일 인증은 Supabase Auth의 기본 이메일 인증 플로우 사용
- 레이트 리밋은 Backend 미들웨어에서 처리
- 봇 방지는 선택적으로 reCAPTCHA v3 또는 Cloudflare Turnstile 사용 고려
- 역할별 추가 정보 입력은 별도 Use Case (UC-002, UC-003) 참고

