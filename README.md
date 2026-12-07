# 화이트아웃 서버 비교

서버 전투력, 영웅, 장비를 1시간마다 자동으로 받아 보여주는 웹페이지입니다.

## 처음 설정

1. **API 키 만들기**: whiteoutstats.com API 페이지에서 Create API key를 누르고 `wos_...` 키를 복사합니다.
2. **서버 번호 적기**: `servers.txt`에 한 줄에 하나씩 적습니다.
3. **저장소 만들기**: GitHub에서 New repository를 눌러 **Public**으로 만듭니다. 기본 브랜치는 `main`이어야 합니다.
4. **키 숨기기**: Settings > Secrets and variables > Actions > New repository secret. 이름은 `WOS_KEY`, 값은 키입니다. 키를 파일에 적지 마세요.
5. **Pages 켜기**: Settings > Pages > Source를 **GitHub Actions**로 바꿉니다.
6. **파일 올리기**: Add file > Upload files에 이 폴더 안의 파일을 모두 끌어다 놓고 Commit합니다. `.github` 폴더도 꼭 포함하세요.
7. Actions 탭에서 "데이터 갱신"이 초록색이 되면 `https://아이디.github.io/저장소이름/`에서 열립니다.

## 나중에 바꾸기

- **서버 추가/삭제**: GitHub에서 `servers.txt`를 수정하고 저장하면 바로 반영됩니다.
- **상세 조회 인원**: `.github/workflows/update.yml`의 `TOP_PLAYERS`를 바꿉니다.
- **수동 갱신**: Actions > 데이터 갱신 > Run workflow.

수집한 데이터는 `data` 브랜치에 있습니다. 추이 기록도 들어 있으니 지우지 마세요.
