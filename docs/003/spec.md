# UC-003: 광고주 정보 등록

## Primary Actor

광고주 (회원가입을 완료한 사용자, role='advertiser')

## Precondition

- 사용자가 회원가입을 완료하고 광고주 역할로 선택됨
- 광고주 추가 정보 입력 페이지에 접근한 상태
- 아직 광고주 프로필을 등록하지 않은 상태

## Trigger

회원가입 완료 후 광고주 추가 정보 입력 페이지로 자동 리디렉션

## Main Scenario

1. 사용자가 광고주 정보 입력 페이지에 접근
2. 사용자가 업체명을 입력
3. 사용자가 위치(주소)를 입력
4. 사용자가 카테고리를 선택 (음식점, 카페, 뷰티, 기타 등)
5. 사용자가 사업자등록번호를 입력 (XXX-XX-XXXXX 형식)
6. 사용자가 "제출" 버튼 클릭
7. 시스템이 입력 정보의 유효성 검사
   - 업체명 길이 확인
   - 위치 필수 입력 확인
   - 카테고리 선택 확인
   - 사업자등록번호 형식 확인
8. 시스템이 사업자등록번호 중복 확인
9. 시스템이 advertiser_profiles 테이블에 프로필 생성
10. 시스템이 성공 메시지 표시 및 홈으로 리디렉션

## Alternative Scenarios

### A1. 사업자등록번호 형식 오류

- 7단계에서 사업자등록번호 형식이 올바르지 않은 경우
- 시스템이 "올바른 사업자등록번호 형식을 입력해주세요 (XXX-XX-XXXXX)" 오류 메시지 표시
- 사용자가 올바른 형식으로 수정 후 재시도

### A2. 사업자등록번호 중복

- 8단계에서 이미 다른 사용자가 등록한 사업자등록번호인 경우
- 시스템이 "이미 등록된 사업자등록번호입니다" 오류 메시지 표시
- 사용자가 다른 사업자등록번호 입력 또는 관리자 문의

### A3. 필수 필드 미입력

- 7단계에서 필수 필드가 비어있는 경우
- 시스템이 해당 필드에 "필수 입력 항목입니다" 오류 표시
- 사용자가 모든 필수 필드 입력 후 재시도

### A4. 임시저장

- 6단계에서 사용자가 "임시저장" 버튼 클릭
- 시스템이 입력된 정보를 임시 저장 (프로필 미완성 상태)
- 나중에 이어서 작성 가능
- 체험단 등록 기능은 제한됨

## Edge Cases

### E1. 네트워크 오류

- API 요청 실패 시 "일시적인 오류가 발생했습니다" 메시지 표시
- 입력 데이터 유지 및 재시도 옵션 제공

### E2. 서버 오류 (5xx)

- 서버 내부 오류 발생 시 일반적인 오류 메시지 표시
- 관리자에게 오류 로그 전송

### E3. 사업자등록번호 검증 실패

- 외부 API를 통한 사업자번호 검증은 v2 기능
- 현재는 형식 검증 및 중복 확인만 수행

## Business Rules

### BR-1. 필수 입력 필드
- 업체명, 위치, 카테고리, 사업자등록번호 모두 필수
- 모든 필드가 입력되어야 제출 가능

### BR-2. 사업자등록번호 형식
- 형식: XXX-XX-XXXXX (10자리, 하이픈 포함)
- 숫자만 입력 가능
- 자동 하이픈 포맷팅

### BR-3. 사업자등록번호 유일성
- 동일한 사업자등록번호는 한 번만 등록 가능
- 다른 사용자가 이미 등록한 번호는 재등록 불가

### BR-4. 카테고리
- 지원 카테고리: 음식점, 카페, 뷰티, 패션, 라이프스타일, 기타
- 단일 선택만 가능

### BR-5. 프로필 완성도
- 모든 필수 필드 입력 = 프로필 완성
- 프로필 미완성 시 체험단 등록 불가
- 임시저장 시 프로필 미완성 상태 유지

### BR-6. 입력 정보 유효성
- 업체명: 2자 이상, 100자 이하
- 위치: 5자 이상, 200자 이하
- 사업자등록번호: XXX-XX-XXXXX 형식 (정규식 검증)

### BR-7. 데이터 정규화
- 업체명, 위치는 앞뒤 공백 제거
- 사업자등록번호는 자동 하이픈 포맷팅

### BR-8. 외부 검증 (v2)
- 현재는 형식 검증만 수행
- v2에서 국세청 API를 통한 사업자번호 실제 검증 추가 예정

## Postcondition

### Success
- advertiser_profiles 테이블에 프로필 레코드 생성
- 사용자가 홈으로 리디렉션
- 체험단 등록 기능 활성화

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

User -> FE: 광고주 정보 입력 페이지 접근
activate FE
FE -> User: 입력 폼 표시
deactivate FE

User -> FE: 업체명, 위치, 카테고리 입력
activate FE
FE -> FE: 클라이언트 유효성 검사
FE -> User: 실시간 유효성 피드백
deactivate FE

User -> FE: 사업자등록번호 입력
activate FE
FE -> FE: 자동 하이픈 포맷팅
FE -> FE: 형식 검증
FE -> User: 실시간 유효성 피드백
deactivate FE

User -> FE: 제출
activate FE
FE -> FE: 전체 유효성 검사
FE -> BE: POST /api/advertiser/profile\n{business_name, location, category, business_number}
activate BE

BE -> BE: 서버 유효성 검사
BE -> BE: 사업자번호 형식 검증

BE -> Database: 프로필 중복 확인\nSELECT * FROM advertiser_profiles WHERE user_id=?
activate Database
Database --> BE: 조회 결과
deactivate Database

alt 이미 프로필 존재
  BE -> FE: 400 Bad Request\n{error: "이미 등록된 프로필"}
  FE -> User: 오류 메시지 표시
else 프로필 미존재
  BE -> Database: 사업자번호 중복 확인\nSELECT * FROM advertiser_profiles WHERE business_number=?
  activate Database
  Database --> BE: 조회 결과
  deactivate Database
  
  alt 사업자번호 중복
    BE -> FE: 400 Bad Request\n{error: "이미 등록된 사업자번호"}
    FE -> User: 오류 메시지 표시
  else 사업자번호 사용 가능
    BE -> Database: 프로필 생성\nINSERT INTO advertiser_profiles
    activate Database
    Database --> BE: advertiser_id 반환
    deactivate Database
    
    BE -> FE: 200 OK\n{advertiser_id, business_name, category}
    deactivate BE
    
    FE -> User: "프로필 등록 완료" 메시지
    FE -> FE: 홈으로 리디렉션
    deactivate FE
  end
end

@enduml
```

## Notes

- 사업자등록번호 외부 검증 기능은 v2에서 구현 (국세청 API)
- 임시저장 기능은 v2에서 구현 (현재는 제출만 지원)
- 프로필 편집 기능은 별도 프로필 관리 페이지에서 제공
- 사업자등록번호는 저장 전 하이픈 제거 후 저장, 표시 시 포맷팅

