# GUDDLING 발표 덱

AI 워크샵(2) FINAL · T1 (김지은 · 변찬우 · 손서우)

웹으로 보는 발표 자료예요. 피그마 `[최종] AI워크숍` 파일의 **PPT** 페이지 장표를 그대로 옮겼어요.

## 넘기는 법
- 순서: 한 열을 위에서 아래로 다 본 뒤 오른쪽 열로 넘어가요 (피그마에 놓인 순서 그대로).
- 다음: `→` `↓` `스페이스` `PageDown` `Enter`, 화면 오른쪽 3/4 클릭, 스크롤 아래
- 이전: `←` `↑` `PageUp`, 화면 왼쪽 1/4 클릭, 스크롤 위
- `F` 전체 화면 · `Home`/`End` 처음/끝 · 오른쪽 아래 점을 누르면 그 장으로
- 주소 끝 `#4-2` = 4번째 열의 2번째 장 (발표 중 특정 장으로 바로 가기)
- 커서를 움직이면 지나간 자리가 물결처럼 일렁여요. 제목·GUDDLING이 큰 장은 더 크게 일렁여요.

## 장표 바꾸기
1. 피그마 PPT 페이지에서 장표를 모두 고르고 Export(JPG · 2x)를 눌러요. 파일 이름 끝에 `__s02-03`처럼 순서가 붙어요.
2. `slides/` 폴더에 `c02-r03.jpg` 이름으로 넣어요 (2번째 열의 3번째 장).
3. 장을 더하거나 빼면 `slides.js`의 목록도 고쳐요.

## 배포 (Vercel)
- 빌드 없음. 레포 루트가 그대로 사이트예요.
- vercel.com → Add New → Project → 이 레포 Import → Framework Preset `Other` → Deploy
- 이후 `main`에 푸시하면 자동으로 다시 배포돼요.

## 파일
- `index.html` 화면 틀 · `deck.js` 넘기기와 물결 · `slides.js` 장표 순서 · `slides/` 장표 이미지

## 장표 구조 (레이어)
- 글자는 진짜 텍스트, 박스·그라데이션·말풍선은 CSS, 아이콘·로고는 SVG, 사진만 `layers/*.webp`예요.
- `tools/deck.json`: 피그마 PPT 페이지에서 읽은 장표별 레이어. `tools/svgs.json`: 벡터.
- `python3 tools/build-layers.py [사진 PNG 폴더]` → `layers.js`, `layers/*.webp` (같은 사진은 해시별 한 파일).
- `scenes.js`: 장마다 나오는 순서, 클릭 단계(`'|'`), 묶음(`'05-11'`), 제자리 전환(`enter: 'inplace'`), 변하며 이어지기(`morph`).
- `slides/*.jpg`: 물결 효과용 완성 이미지. `tools/make-flats.py`로 덱 화면을 찍어 만들어요.
- 글꼴은 `fonts/`에 같이 들어 있어요 (`tools/make-fonts.py`).

## 장 넘김
장은 움직이지 않아요. 지금 장의 내용이 빠지고 → 배경이 바뀌고 → 새 내용이 순서대로 나와요. 배경이 같은 장끼리(`enter: 'inplace'`)는 같은 요소를 그대로 두고 바뀌는 것만 바뀌어요.
