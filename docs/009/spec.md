# UC-009: 광고주 체험단 상세 & 모집 관리

## Primary Actor

광고주 (로그인 완료 + 광고주 역할)

## Precondition

- 사용자가 로그인된 상태
- 광고주 역할로 가입
- 본인이 등록한 체험단 존재
- 체험단 관리 페이지에서 체험단 항목 클릭

## Trigger

사용자가 체험단 목록에서 체험단 항목 클릭

## Main Scenario

1. 사용자가 체험단 관리 페이지에서 체험단 항목 클릭
2. 시스템이 체험단 상세 관리 페이지로 라우팅 (`/campaigns/{campaign_id}/manage`)
3. 시스템이 권한 확인
   - 로그인 여부
   - 광고주 역할
   - 본인이 등록한 체험단인지 확인
4. 시스템이 체험단 정보 조회
   - 제목, 설명, 혜택, 미션, 모집기간, 상태
5. 시스템이 지원자 목록 조회
   - campaign_id로 applications 조회
   - 지원자 정보 (이름, 지원일, 상태)
6. 시스템이 체험단 상세 정보 및 지원자 목록 표시
   - 상단: 체험단 정보
   - 하단: 지원자 목록 테이블
7. 사용자가 "모집 종료" 버튼 클릭 (status='recruiting'일 때)
8. 시스템이 확인 다이얼로그 표시
9. 사용자가 확인
10. 시스템이 campaigns 테이블의 status를 'recruiting' → 'closed'로 변경
11. 시스템이 "모집이 종료되었습니다" 메시지 표시
12. 시스템이 "체험단 선정" 버튼 활성화
13. 사용자가 "체험단 선정" 버튼 클릭 (status='closed'일 때)
14. 시스템이 선정 다이얼로그 표시
    - 지원자 목록 (체크박스)
    - 선정 인원 제한 표시
15. 사용자가 선정할 지원자 선택 (모집 인원만큼)
16. 사용자가 "선정 완료" 버튼 클릭
17. 시스템이 선정된 지원자의 status를 'pending' → 'selected'로 변경
18. 시스템이 선정되지 않은 지원자의 status를 'pending' → 'rejected'로 변경
19. 시스템이 campaigns 테이블의 status를 'closed' → 'completed'로 변경
20. 시스템이 "선정이 완료되었습니다" 메시지 표시
21. 시스템이 업데이트된 지원자 목록 표시

## Alternative Scenarios

### A1. 지원자 없음

- 5단계에서 지원자가 없는 경우
- 시스템이 "아직 지원자가 없습니다" 메시지 표시
- "모집 종료" 버튼 비활성화

### A2. 이미 모집 종료

- 3단계에서 status='closed' 또는 'completed'인 경우
- "모집 종료" 버튼 대신 "모집 종료됨" 표시
- status='closed'이면 "체험단 선정" 버튼 활성화

### A3. 이미 선정 완료

- 3단계에서 status='completed'인 경우
- "선정 완료됨" 표시
- 선정된 지원자 목록 표시 (수정 불가)

### A4. 선정 인원 미달

- 15단계에서 선택한 인원이 모집 인원보다 적은 경우
- 시스템이 "모집 인원만큼 선택해주세요" 경고 표시
- 선정 완료 버튼 비활성화

### A5. 선정 취소

- 14단계에서 사용자가 "취소" 버튼 클릭
- 시스템이 다이얼로그 닫기
- 선택 내용 초기화

### A6. 모집 종료 취소

- 8단계에서 사용자가 "취소" 버튼 클릭
- 시스템이 다이얼로그 닫기
- status 유지 (recruiting)

## Edge Cases

### E1. 네트워크 오류

- API 요청 실패 시 "일시적인 오류가 발생했습니다" 메시지 표시
- 재시도 버튼 제공

### E2. 서버 오류 (5xx)

- 서버 내부 오류 발생 시 일반적인 오류 메시지 표시
- 관리자에게 오류 로그 전송

### E3. 타인의 체험단 접근

- 3단계에서 본인이 등록한 체험단이 아닌 경우
- 시스템이 403 Forbidden 반환
- "권한이 없습니다" 메시지 + 관리 페이지로 리디렉션

### E4. 동시 선정 처리

- 여러 광고주가 동시에 선정 처리 시도 (동일 체험단)
- DB 트랜잭션으로 동시성 제어
- 먼저 처리된 요청만 성공

### E5. 상태 변경 중 새로고침

- 상태 변경 처리 중 페이지 새로고침
- 시스템이 현재 상태 기준으로 재렌더링
- 중복 처리 방지

## Business Rules

### BR-1. 접근 권한

- 광고주 역할만 접근 가능
- 본인이 등록한 체험단만 관리 가능
- 로그인 필수

### BR-2. 모집 종료 조건

- status='recruiting'일 때만 "모집 종료" 가능
- 지원자 없어도 모집 종료 가능

### BR-3. 선정 조건

- status='closed'일 때만 "체험단 선정" 가능
- 지원자가 있어야 선정 가능
- 모집 인원만큼 정확히 선정해야 함

### BR-4. 상태 전환 순서

- recruiting → closed → completed
- 역방향 전환 불가 (v2에서 재모집 기능 추가 고려)

### BR-5. 선정 대상

- status='pending'인 지원자만 선정 대상
- 이미 selected 또는 rejected인 지원자는 제외

### BR-6. 선정 결과

- 선정된 지원자: status='pending' → 'selected'
- 선정 안 된 지원자: status='pending' → 'rejected'
- 모든 지원자의 상태가 결정되어야 함

### BR-7. 지원자 목록 표시

- 표시 정보: 인플루언서 이름, 지원일, 각오 한마디, 방문 예정일자, 상태
- 정렬: 지원일 최신순 (created_at DESC)

### BR-8. 선정 인원 제한

- 선정 인원 = 모집 인원 (recruit_count)
- 초과/미달 선정 불가

### BR-9. 알림

- 선정/반려 시 인플루언서에게 알림 발송은 v2
- 현재는 상태 변경만

### BR-10. 선정 취소

- 선정 완료 후 취소/수정 기능은 v2
- 현재는 선정 후 수정 불가

## Postcondition

### Success (모집 종료)

- campaigns.status = 'closed'
- "체험단 선정" 버튼 활성화
- 모집 종료 상태 표시

### Success (선정 완료)

- campaigns.status = 'completed'
- 선정된 지원자: applications.status = 'selected'
- 반려된 지원자: applications.status = 'rejected'
- 선정 결과 목록 표시

### Failure

- 상태 변경 실패 시 오류 메시지 표시
- 원래 상태 유지
- 재시도 옵션 제공

## Sequence Diagram

```plantuml
@startuml
actor User
participant FE as "Frontend"
participant BE as "Backend API"
participant Database

User -> FE: 체험단 항목 클릭
activate FE
FE -> FE: router.push(/campaigns/:id/manage)
FE -> BE: GET /api/campaigns/:id/manage
activate BE

BE -> Database: SELECT * FROM campaigns\nWHERE id=:id AND advertiser_id=:advertiser_id
activate Database
Database --> BE: campaign
deactivate Database

alt 권한 없음
  BE -> FE: 403 Forbidden
  FE -> User: 오류 메시지
else 권한 있음
  BE -> Database: SELECT a.*, p.name as influencer_name\nFROM applications a\nJOIN influencer_profiles ip ON a.influencer_id = ip.id\nJOIN profiles p ON ip.user_id = p.user_id\nWHERE a.campaign_id=:id\nORDER BY a.created_at DESC
  activate Database
  Database --> BE: applications[]
  deactivate Database
  
  BE -> FE: 200 OK\n{campaign, applications[]}
  deactivate BE
  
  FE -> FE: 체험단 정보 + 지원자 목록 렌더링
  FE -> User: 상세 관리 페이지 표시
  deactivate FE
end

User -> FE: "모집 종료" 버튼 클릭
activate FE
FE -> User: 확인 다이얼로그
User -> FE: 확인

FE -> BE: PATCH /api/campaigns/:id/close
activate BE
BE -> Database: UPDATE campaigns\nSET status='closed'\nWHERE id=:id
activate Database
Database --> BE: 업데이트 완료
deactivate Database
BE -> FE: 200 OK
deactivate BE

FE -> User: "모집 종료됨" 메시지
FE -> FE: "체험단 선정" 버튼 활성화
deactivate FE

User -> FE: "체험단 선정" 버튼 클릭
activate FE
FE -> User: 선정 다이얼로그 (지원자 체크박스)
User -> FE: 지원자 선택 (모집 인원만큼)
User -> FE: "선정 완료" 버튼 클릭

FE -> BE: POST /api/campaigns/:id/select\n{selected_application_ids[]}
activate BE

BE -> Database: BEGIN TRANSACTION
activate Database

loop 선정된 지원자
  BE -> Database: UPDATE applications\nSET status='selected'\nWHERE id IN (selected_ids)
end

loop 미선정 지원자
  BE -> Database: UPDATE applications\nSET status='rejected'\nWHERE id NOT IN (selected_ids) AND status='pending'
end

BE -> Database: UPDATE campaigns\nSET status='completed'\nWHERE id=:id
BE -> Database: COMMIT
Database --> BE: 선정 완료
deactivate Database

BE -> FE: 200 OK
deactivate BE

FE -> User: "선정 완료" 메시지
FE -> FE: 지원자 목록 재렌더링 (상태 업데이트)
FE -> User: 선정 결과 표시
deactivate FE

@enduml
```

## Notes

- 체험단 상세 관리는 Protected Route (광고주 + 본인 체험단만)
- 지원자 정보는 applications JOIN influencer_profiles JOIN profiles로 조회
- 상태 변경은 트랜잭션 처리 필수 (선정 시)
- 선정 다이얼로그는 shadcn-ui Dialog + Checkbox
- 모집 종료는 되돌리기 불가 (v2에서 재모집 기능 고려)
- 선정 완료는 되돌리기 불가 (v2에서 재선정 기능 고려)
- 선정/반려 알림은 v2 (이메일/푸시)
- 지원자 상세보기 (각오 한마디, 방문 예정일자)는 테이블에 표시
- 체험단 수정/삭제는 v2
- 통계 (지원자 수, 선정률 등)는 v2

