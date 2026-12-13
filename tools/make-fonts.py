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
for w, st in [(600, 'normal'), (700, 'normal'), (800, 'normal'), (400, 'italic')]:
    f = f'eb-garamond-latin-{w}-{st}.woff2'; shutil.copy(os.path.join(PKG, 'fontsource-eb-garamond-5.3.1/package/files', f), OUT)
    css.append(f"@font-face{{font-family:'EB Garamond';font-weight:{w};font-style:{st};font-display:swap;src:url({f}) format('woff2')}}")
deck = json.load(open(os.path.join(ROOT, 'tools/deck.json'), encoding='utf-8'))
segs = [s for v in deck.values() for l in v['layers'] if l['t'] == 'text' for s in l['text']['sg']]
import glob
def used_by(fam): return {ord(c) for s in segs if s[1].startswith(fam) for c in s[0]}
def in_range(rng, used):
    for part in rng.split(','):
        a = part.strip().replace('U+', '').split('-'); lo = int(a[0], 16); hi = int(a[-1], 16)
        if any(lo <= c <= hi for c in used): return True
    return False
for fam, pkg, weights in [('Noto Serif KR', [d for d in glob.glob(os.path.join(PKG, 'fontsource-noto-serif-kr-*')) if os.path.isdir(d)][0], (400, 500, 600, 700, 900)),
                          ('Noto Sans KR', [d for d in glob.glob(os.path.join(PKG, 'fontsource-noto-sans-kr-*')) if os.path.isdir(d)][0], (400, 500, 700))]:
  used = used_by(fam)
  for w in weights:
    src = open(os.path.join(pkg, f'package/{w}.css')).read()
    for block in re.findall(r'@font-face\s*{[^}]+}', src):
        rng = re.search(r'unicode-range:\s*([^;]+);', block).group(1)
        if not in_range(rng, used): continue
        f = re.search(r'url\(\./files/([^)]+\.woff2)\)', block).group(1); shutil.copy(os.path.join(pkg, 'package/files', f), OUT)
        css.append(f"@font-face{{font-family:'{fam}';font-weight:{w};font-display:swap;src:url({f}) format('woff2');unicode-range:{rng}}}")
open(os.path.join(OUT, 'fonts.css'), 'w').write('/* tools/make-fonts.py가 만든 파일 */\n' + '\n'.join(css) + '\n')
print(len(css), 'faces')
