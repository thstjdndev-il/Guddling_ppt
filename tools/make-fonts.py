"""fonts/ 폴더 만들기 (한 번만). 인터넷 글꼴 서버에 기대지 않고 덱과 같이 올려요.
npm pack pretendard@1.3.9 @fontsource/eb-garamond @fontsource/noto-serif-kr 를 풀어 둔 폴더를 넘겨요.
Noto Serif KR은 덱에 쓰인 글자가 든 조각만 골라요 (글자를 바꾸면 다시 돌려요)."""
import json, os, re, shutil, sys
PKG = sys.argv[1]; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'fonts')
os.makedirs(OUT, exist_ok=True)
css = []
for w, n in [(400, 'Regular'), (500, 'Medium'), (600, 'SemiBold'), (700, 'Bold')]:
    f = f'Pretendard-{n}.subset.woff2'; shutil.copy(os.path.join(PKG, 'pretendard-1.3.9/package/dist/web/static/woff2-subset', f), OUT)
    css.append(f"@font-face{{font-family:'Pretendard';font-weight:{w};font-display:swap;src:url({f}) format('woff2')}}")
for w in (700, 800):
    f = f'eb-garamond-latin-{w}-normal.woff2'; shutil.copy(os.path.join(PKG, 'fontsource-eb-garamond-5.3.1/package/files', f), OUT)
    css.append(f"@font-face{{font-family:'EB Garamond';font-weight:{w};font-display:swap;src:url({f}) format('woff2')}}")
texts = json.load(open(os.path.join(ROOT, 'tools/texts.json'), encoding='utf-8'))
used = {ord(c) for v in texts.values() for s in v['sg'] if s[1].startswith('Noto') for c in s[0]}
def in_range(rng):
    for part in rng.split(','):
        a = part.strip().replace('U+', '').split('-'); lo = int(a[0], 16); hi = int(a[-1], 16)
        if any(lo <= c <= hi for c in used): return True
    return False
for w in (500, 700, 900):
    src = open(os.path.join(PKG, f'fontsource-noto-serif-kr-5.3.2/package/{w}.css')).read()
    for block in re.findall(r'@font-face\s*{[^}]+}', src):
        rng = re.search(r'unicode-range:\s*([^;]+);', block).group(1)
        if not in_range(rng): continue
        f = re.search(r'url\(\./files/([^)]+\.woff2)\)', block).group(1); shutil.copy(os.path.join(PKG, 'fontsource-noto-serif-kr-5.3.2/package/files', f), OUT)
        css.append(f"@font-face{{font-family:'Noto Serif KR';font-weight:{w};font-display:swap;src:url({f}) format('woff2');unicode-range:{rng}}}")
open(os.path.join(OUT, 'fonts.css'), 'w').write('/* tools/make-fonts.py가 만든 파일 */\n' + '\n'.join(css) + '\n')
print(len(css), 'faces')
