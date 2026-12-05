# 그림 호스팅을 Cloudflare R2로 옮기기 — 처음부터 (2026-12-05 작성)

공식 문서(2026-10~11 수정판)를 읽고 정리했다: [시작하기](https://developers.cloudflare.com/r2/get-started/) · [요금](https://developers.cloudflare.com/r2/pricing/) · [공개 버킷](https://developers.cloudflare.com/r2/buckets/public-buckets/) · [API 토큰](https://developers.cloudflare.com/r2/api/tokens/). 대시보드 메뉴 이름은 바뀔 수 있다.

## 왜
- 지금 그림은 공개 GitHub 브랜치(`troemerei/prototype-v0.2`)를 raw.githubusercontent.com 주소로 불러온다. 공개 저장소라 노출 그림(알몸 바탕 레이어 등)은 올릴 수 없고, 많이 불러오면 제한될 수 있다(STATUS 8절).
- R2는 Cloudflare의 파일 창고다. 밖으로 내보내는 전송(egress)이 무료다.

## 요금 (무료 한도, 월)
| 항목 | 무료 | 우리 경우 |
|---|---|---|
| 저장 | 10 GB-month (Standard 저장소만) | 지금 그림 21MB · 73개 |
| 쓰기(Class A: 올리기·목록) | 100만 번 | 그림을 올릴 때만 |
| 읽기(Class B: 그림 받기) | 1,000만 번 | 플레이어가 그림을 받을 때 |
| 밖으로 전송 | 무료 | |
넘으면 저장 $0.015/GB, 쓰기 100만 번당 $4.50, 읽기 100만 번당 $0.36. 인증 실패 요청은 과금 안 됨.

## 진행 기록 (2026-12-05)
- 버킷 `troemerei-assets` 만듦(사용자, Standard). 한국어 대시보드 메뉴 이름: **스토리지 및 데이터베이스 → R2 객체 스토리지 → 버킷 생성**(문서의 「R2 → Overview」 단계는 없음 — R2 객체 스토리지 첫 화면의 「개요」 탭).
- **공개 개발 주소(r2.dev, 시험용)**: `https://pub-59394a7eff554f7ca871ca799e2fb491.r2.dev` — 그림 주소 앞부분은 `https://pub-59394a7eff554f7ca871ca799e2fb491.r2.dev/` (끝 `/`, 그림 경로는 `chars/…webp`처럼 버킷 안 경로 그대로).
- S3 API 주소(계정 ID 포함)는 공개 저장소에 적지 않고 저장소 밖 `C:\Work\Troemerei\r2-info.txt`에 적어 둠.
- 기존 계정 API 토큰 `mystery-chatbot-token`(모든 버킷 · 관리자 읽기 및 쓰기 · 2026-10-29 발급, 1년)은 **쓰지 않는다** — 버킷 한정·쓰고 나면 폐기 규칙과 맞지 않음. 12-05 사용자: 그대로 둠(지우지 않음).
- 토큰 만들기(한국어 화면): 계정 API 토큰 칸의 **Account API 토큰 생성** → 권한 **객체 읽기 및 쓰기**(Object Read & Write) → 특정 버킷 `troemerei-assets`만.
- **올리기 완료**: 73개 · 실패 0(다시 돌리면 73개 모두 「이미 있음」). 주소표 그림 61개를 공개 주소에서 받아 원본과 바이트까지 같음 확인.
- **R2 주소 시험본 확인**(`tools/screens/r2_check.js`): 체크인 뒤 화면 그림·주소표 61개 모두 뜸. 단 **플레이어 도트 색칠(`src/ui/01_avatar.jsx`의 CSS 마스크)은 CORS 허용이 필요** — GitHub는 `Access-Control-Allow-Origin: *`를 보내지만 R2는 기본으로 안 보내 `avatar/…webp` 마스크 요청이 실패(GitHub 시험본에선 실패 0). → 버킷에 CORS 정책 필요(사용자 대시보드 작업, 객체 토큰으로는 못 바꿈).
- **CORS 정책**([문서](https://developers.cloudflare.com/r2/buckets/cors/)): 버킷 → **Settings** → **CORS Policy** → **Add CORS policy** → **JSON** 탭에 아래를 붙여 넣고 **Save**(반영 최대 30초). 그림은 모두 공개라 모든 출처(`*`) 읽기만 허용.
  ```
  [
    {
      "AllowedOrigins": ["*"],
      "AllowedMethods": ["GET", "HEAD"]
    }
  ]
  ```
  커스텀 도메인으로 바꾼 뒤 정책을 고치면 그 호스트 이름의 캐시를 비워야(Cache Purge) 반영된다.
- **CORS 정책 넣음(사용자 12-05)** → 응답에 `Access-Control-Allow-Origin: *` 확인, R2 시험본 두 번 점검 실패 0(도트 색칠 마스크 포함).
- 업로드 토큰·`r2-secret.txt`는 **사용자 결정으로 잠시 유지**(올릴 그림이 더 생길 수 있음 — 다 올린 뒤 삭제). 만료 기간은 사용자가 만들 때 정한 값.

## 사용자가 할 일 (Claude는 비밀번호를 묻지도 받지도 않는다 — STATUS 2절 8)
1. **Cloudflare 계정**에 로그인 → **Storage & databases > R2 > Overview**. R2 구독이 없으면 Overview에서 구독 절차(checkout)를 마친다. "무료로 시작"이라고 적혀 있지만, 결제 수단을 묻는지는 문서에 없다(묻는다면 사용자가 직접 입력).
2. **버킷 만들기**: Overview에서 새 버킷. 이름 예: `troemerei-assets`. 관할권(EU 등)은 지정하지 않는다(지정하면 주소 형식이 달라짐).
3. **공개 주소** — 둘 중 하나:
   - **커스텀 도메인(정식)**: 그 도메인이 같은 Cloudflare 계정에 등록(zone)돼 있어야 한다. 버킷 → **Settings** → **Custom Domains** → **Add** → 도메인 입력(예: `img.내도메인.com`) → **Continue** → **Connect Domain**. 상태가 **Initializing → Active**가 되면 끝(몇 분). 안 바뀌면 버킷 옆 **…** → **Retry connection**. 캐싱·접근 제어는 커스텀 도메인에서만 된다.
   - **r2.dev 주소(시험용)**: 버킷 → **Settings** → **Public Development URL** → **Enable** → 확인 창에 `allow` 입력 → **Allow**. 문서상 **속도 제한이 있는 개발용**이라 링크 공개 테스트에는 맞지 않는다.
4. **버킷 한정 토큰**: R2 Overview → **Account Details**의 **API Tokens** 옆 **Manage** → **Create Account API token** → 권한 **Object Read & Write** → 범위를 **이 버킷만**으로 지정 → 만들기. 나오는 값: **Access Key ID**, **Secret Access Key**(이 화면에서 **한 번만** 보임), 그리고 대시보드의 **Account ID**.
5. **키 전달**: 채팅에 붙이지 않는다. 저장소 밖 파일 `C:\Work\Troemerei\r2-secret.txt`에 세 줄(Account ID / Access Key ID / Secret Access Key)로 저장하고 "넣었다"고만 알려 준다. Claude의 업로드 도구는 이 파일을 읽기만 하고 값을 화면·로그·커밋에 내지 않는다.
6. **업로드가 끝나면** 같은 API Tokens 화면에서 그 토큰을 삭제하고, `r2-secret.txt`도 지운다(쓰고 나면 폐기 — STATUS 2절 8). 다음에 그림을 또 올릴 때는 새 토큰을 만든다.

## Claude가 할 일 (12-05 준비 완료 — 열쇠만 오면 바로)
1. **올리기 도구** `prototype/npc_topdown/tools/r2_upload.mjs` (외부 패키지 없음, Node 내장 crypto로 S3 서명)
   - `node tools/r2_upload.mjs --self-test` — 서명 계산이 AWS 공식 예시값과 같은지(12-05 통과)
   - `node tools/r2_upload.mjs --dry-run` — 올릴 목록만(지금 73개 · 20.1MB)
   - `node tools/r2_upload.mjs` — 실제로 올림. 같은 크기로 이미 있는 파일은 건너뜀(이름 = 내용 해시). `Cache-Control: public, max-age=31536000, immutable`
   - 열쇠: `C:\Work\Troemerei\r2-secret.txt`(저장소 밖, 값은 어디에도 찍지 않음), 버킷 이름은 `R2_BUCKET`(기본 `troemerei-assets`), 폴더는 `PUB_DIR`(기본 그림 브랜치 작업 트리 `C:\Work\Troemerei\troemerei-pub\assets\pub`)
2. **빌드 옵션** — 원래 있던 `ASSET_URL`: `ASSET_URL="https://img.내도메인.com/" node build.mjs`로 만들면 JSX의 그림 주소 앞부분만 R2 주소가 된다(12-05 확인: GitHub 주소 0개). 안 주면 지금과 바이트까지 같다. 결과 파일 이름이 같으므로, R2로 넘어가는 날 이 방식으로 빌드해 커밋·전달한다.
3. 시험: R2 주소로 만든 JSX에서 그림이 다 뜨는지 화면 점검 → 사용자 실기 → 링크 공개 테스트.
4. GitHub 그림 브랜치는 그대로 둔다(이미 등록된 옛 JSX가 아직 그 주소를 씀). 새 그림은 R2로 넘어간 뒤에도 그림 브랜치에 먼저 정리하고(`pub_layout.py`) 올리기 도구로 R2에 올린다.
