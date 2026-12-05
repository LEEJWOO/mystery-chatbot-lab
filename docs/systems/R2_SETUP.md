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

## 사용자가 할 일 (Claude는 비밀번호를 묻지도 받지도 않는다 — STATUS 2절 8)
1. **Cloudflare 계정**에 로그인 → **Storage & databases > R2 > Overview**. R2 구독이 없으면 Overview에서 구독 절차(checkout)를 마친다. "무료로 시작"이라고 적혀 있지만, 결제 수단을 묻는지는 문서에 없다(묻는다면 사용자가 직접 입력).
2. **버킷 만들기**: Overview에서 새 버킷. 이름 예: `troemerei-assets`. 관할권(EU 등)은 지정하지 않는다(지정하면 주소 형식이 달라짐).
3. **공개 주소** — 둘 중 하나:
   - **커스텀 도메인(정식)**: 그 도메인이 같은 Cloudflare 계정에 등록(zone)돼 있어야 한다. 버킷 → **Settings** → **Custom Domains** → **Add** → 도메인 입력(예: `img.내도메인.com`) → **Continue** → **Connect Domain**. 상태가 **Initializing → Active**가 되면 끝(몇 분). 안 바뀌면 버킷 옆 **…** → **Retry connection**. 캐싱·접근 제어는 커스텀 도메인에서만 된다.
   - **r2.dev 주소(시험용)**: 버킷 → **Settings** → **Public Development URL** → **Enable** → 확인 창에 `allow` 입력 → **Allow**. 문서상 **속도 제한이 있는 개발용**이라 링크 공개 테스트에는 맞지 않는다.
4. **버킷 한정 토큰**: R2 Overview → **Account Details**의 **API Tokens** 옆 **Manage** → **Create Account API token** → 권한 **Object Read & Write** → 범위를 **이 버킷만**으로 지정 → 만들기. 나오는 값: **Access Key ID**, **Secret Access Key**(이 화면에서 **한 번만** 보임), 그리고 대시보드의 **Account ID**.
5. **키 전달**: 채팅에 붙이지 않는다. 저장소 밖 파일 `C:\Work\Troemerei\r2-secret.txt`에 세 줄(Account ID / Access Key ID / Secret Access Key)로 저장하고 "넣었다"고만 알려 준다. Claude의 업로드 도구는 이 파일을 읽기만 하고 값을 화면·로그·커밋에 내지 않는다.
6. **업로드가 끝나면** 같은 API Tokens 화면에서 그 토큰을 삭제하고, `r2-secret.txt`도 지운다(쓰고 나면 폐기 — STATUS 2절 8). 다음에 그림을 또 올릴 때는 새 토큰을 만든다.

## Claude가 할 일
1. 업로드 도구: 그림 브랜치 `assets/pub/`의 파일을 같은 경로로 버킷에 올림(S3 호환 주소 `https://<Account ID>.r2.cloudflarestorage.com`). 이미 있는 같은 이름 파일은 건너뜀(이름 = 내용 해시라 같으면 같은 그림).
2. 빌드 옵션: 그림 주소 앞부분(지금 raw.githubusercontent…)을 R2 주소로 바꿔 JSX를 만듦. 기본값은 지금처럼 GitHub — 옵션을 안 주면 결과물이 바이트까지 같다.
3. 시험: R2 주소로 만든 JSX에서 그림이 다 뜨는지 화면 점검. 그다음 사용자 실기·링크 공개 테스트.
4. GitHub 그림 브랜치는 그대로 둔다(이미 등록된 옛 JSX가 아직 그 주소를 씀).
