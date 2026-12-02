# 새 PC에 설치할 때의 Windows 함정 (STATUS 0-PC 8번에서 옮김, 2026-12-03)

같은 PC에서 새 대화방으로 넘어갈 때는 필요 없다. 새 PC에 저장소를 처음 받을 때만 아래를 확인한다.

8. **Windows 함정**(21:45 사용자 PC에서는 모두 해결: 저장소별 autocrlf=false, `npm config set script-shell` Git Bash, Python312에 `python3.exe` 복사본, git 작성자 `LEEJWOO <114917422+LEEJWOO@users.noreply.github.com>`(저장소별), 명령 허용은 사용자가 직접 `mystery-chatbot-lab/.claude/settings.local.json`에 넣는다(Claude는 자기 권한 설정을 쓸 수 없음, git 제외됨) — 새 PC면 다시):
   - git 전역 `core.autocrlf=true` → 원본이 CRLF로 풀려 dist에 `\r\n`이 섞인다. 저장소마다 `git config core.autocrlf false` 후 다시 받기(`git rm -rq --cached . && git reset -q --hard`). 빌드 후 `git status`에 dist 변경이 없어야 정상.
   - npm 스크립트는 cmd로 돌아 `WORLD=ch1 node …`가 실패 → `npm_config_script_shell="C:/Program Files/Git/bin/bash.exe" npm test`(또는 `npm config set script-shell` 전역 설정).
   - `python3`가 Microsoft Store 바로가기(종료 코드 9009)라 표정 연결표 테스트 1개가 실패. 실제 Python은 `python`(3.12). 고칠 때까지 `python tools/expr_table.py --check`로 따로 확인.
   - check.js의 실패 그림 `/tmp/pt/`는 Windows에서 `C:\tmp\pt\`.
   - 그림 브랜치 작업 트리(`../troemerei-pub`)는 저장소 설정을 같이 쓰지만, autocrlf를 끄기 전에 만든 작업 트리는 파일이 CRLF로 남아 `git add -A` 때 줄바꿈만 바뀐 텍스트가 섞인다(11-30 그림 브랜치 5684537에 61개 섞임 → 9d40699로 되돌리고 작업 트리도 LF로 다시 받음). 커밋 전 `git ls-files --eol | grep w/crlf`로 확인.
   - 그림 도구는 `python3 -I`(격리)라 사용자 영역(`pip --user`) 패키지가 안 보인다 → Pillow·numpy·scipy를 Python 3.12 본체에 설치(`python -m pip install --no-user --ignore-installed pillow numpy scipy`, 11-30 설치: Pillow 13.0.0 — 표정 모음판 해시가 저장소와 같게 재현됨).
   - 도구가 JSON을 쓸 때 `newline='\n'`·`encoding='utf-8'`이 없으면 CRLF·cp949로 저장된다(expr_atlas·expr_faceless는 11-30 고침, 다른 도구도 쓸 때 확인).
