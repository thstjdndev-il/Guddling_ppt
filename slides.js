/* 장표 순서: 열(col)마다 위에서 아래로, 다 보면 오른쪽 열로.
 * 파일은 slides/ 폴더에 c01-r01.jpg 처럼 들어 있어요. 장을 더하거나 빼면 여기만 고치면 돼요.
 * video + overlay: 화면 녹화 영상을 깔고 그 위에 투명 PNG(글자·그림)를 얹어요. overlay 파일이 없으면 그냥 장표 이미지로 보여요.
 * 모든 장에서 커서를 움직이면 물결이 살짝 일렁이고, ripple: true 인 장은 더 크게 일렁여요. */
window.DECK = [
  { col: 1, title: '제목', ripple: true },
  { col: 2, title: 'Overview' }, { col: 2, title: 'Overview' }, { col: 2, title: 'Overview' },
  { col: 2, title: 'Overview', video: 'slides/overview-bg.mp4', overlay: 'slides/c02-r04-overlay.png' },
  { col: 2, title: 'Overview' },
  { col: 2, title: 'Overview', video: 'slides/overview-bg.mp4', overlay: 'slides/c02-r06-overlay.png' },
  { col: 3, title: 'Background 1 · 현황' },
  { col: 4, title: 'Background 2 · 문제 인식' }, { col: 4, title: 'Background 2 · 문제 인식' }, { col: 4, title: 'Background 2 · Needs' }, { col: 4, title: 'Background 2 · Question' },
  { col: 5, title: 'Desk research' }, { col: 5, title: 'Desk research' }, { col: 5, title: 'Desk research' }, { col: 5, title: 'Desk research' }, { col: 5, title: 'Desk research', ripple: true },
  { col: 6, title: '철학 · 핵심가치', ripple: true },
  { col: 7, title: 'Solution · 프릭션 컨셉' },
  { col: 8, title: 'Solution · 인터랙션 모티브', ripple: true },
  { col: 9, title: 'Storyboard' },
  { col: 10, title: 'Prototype', ripple: true },
  { col: 11, title: 'Human · AI · System' },
  { col: 12, title: '표지', ripple: true },
];
