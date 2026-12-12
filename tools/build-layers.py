"""장표 레이어 데이터(layers.js)와 사진(layers/*.webp)을 만들어요.

쓰는 법:  python3 tools/build-layers.py <PNG 폴더> [--placeholder]
  - <PNG 폴더>: 피그마 'EXPORT (덱 레이어)' 페이지를 Ctrl+Shift+E로 내보낸 곳 (사진 16장 + Brunson 숫자 7개)
  - tools/layers.json: 피그마에서 읽은 레이어 위치·순서 (1920x1080 기준)
  - tools/texts.json: 글자 내용·폰트·크기·행간·색
  - tools/shapes.py: 코드로 그리는 박스·그라데이션·말풍선·로고
  - --placeholder: 사진이 아직 없을 때 장표 JPG에서 잘라 임시로 씀 (확인용)

레이어 종류: text(진짜 글자) / css(코드로 그린 도형) / html(SVG 등) / img(사진) / video
"""
import json, os, sys
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import css_for, HTML, ALIAS, OVERLAY, BLEND, grad

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
SRC = args[0] if args else os.path.join(ROOT, 'layers-png')
PLACEHOLDER = '--placeholder' in sys.argv
OUT = os.path.join(ROOT, 'layers')
MAXS = 1.5  # 1920 기준 최대 배율
os.makedirs(OUT, exist_ok=True)

data = json.load(open(os.path.join(ROOT, 'tools', 'layers.json'), encoding='utf-8'))
texts = json.load(open(os.path.join(ROOT, 'tools', 'texts.json'), encoding='utf-8'))
out, missing, made = {}, [], set()
# 부모 묶음에 걸린 투명도 (피그마에서 이름 줄 묶음이 40%)
PARENT_O = {f'{c}-{n:02d}': 0.4 for c in ('c01r01', 'c12r01') for n in (6, 7, 8, 9)}


def photo(k, l, key):
    """사진 레이어 → webp. 같은 사진은 한 파일로."""
    src = ALIAS.get(k, k)
    dst = os.path.join(OUT, src + '.webp')
    if src in made: return 'layers/' + src + '.webp'
    p = os.path.join(SRC, src + '.png')
    if os.path.exists(p):
        im = Image.open(p).convert('RGBA')
    elif PLACEHOLDER:
        c, r = key[1:3], key[4:6]
        flat = Image.open(os.path.join(ROOT, 'slides', f'c{c}-r{r}.jpg'))
        f = flat.width / 1920
        im = flat.crop((round(l['x'] * f), round(l['y'] * f), round((l['x'] + l['w']) * f), round((l['y'] + l['h']) * f)))
        im = im.resize((max(1, round(l['bw'] * 1.5)), max(1, round(l['bh'] * 1.5))))
    else:
        missing.append(src); return None
    s = im.width / l['bw']
    if s > MAXS: im = im.resize((round(l['bw'] * MAXS), round(l['bh'] * MAXS)), Image.LANCZOS)
    if im.mode == 'RGBA' and im.getextrema()[3][0] == 255: im = im.convert('RGB')
    im.save(dst, 'WEBP', quality=86, method=4)
    made.add(src)
    return 'layers/' + src + '.webp'


for key, sl in data.items():
    items = []
    for l in sl['layers']:
        k = l['k']
        it = {'k': k, 't': l['t'], 'nm': l.get('nm', ''), 'x': l['bx'], 'y': l['by'], 'w': l['bw'], 'h': l['bh']}
        if 'o' in l: it['o'] = l['o']
        if k in PARENT_O: it['o'] = round(it.get('o', 1) * PARENT_O[k], 3)
        png = os.path.join(SRC, k + '.png')
        if l['t'] == 'video':
            pass
        elif l['t'] == 'text' and k in texts and not texts[k]['sg'][0][1].startswith('Brunson'):
            it['text'] = texts[k]
        elif l['t'] == 'text':
            # 웹에 없는 폰트(Brunson) 숫자: 이미지. PNG 크기에 맞춰 놓아요
            if os.path.exists(png):
                im = Image.open(png); pw, ph = im.width / 2, im.height / 2
                cands = [(l['bx'], l['by'], l['bw'], l['bh']), (l['x'], l['y'], l['w'], l['h'])]
                cx, cy, cw, ch = min(cands, key=lambda c: abs(c[2] - pw) + abs(c[3] - ph))
                it.update(x=round(cx + (cw - pw) / 2, 1), y=round(cy + (ch - ph) / 2, 1), w=pw, h=ph)
                im.resize((round(pw * MAXS), round(ph * MAXS)), Image.LANCZOS).save(os.path.join(OUT, k + '.webp'), 'WEBP', quality=90)
                it['src'] = 'layers/' + k + '.webp'
            elif PLACEHOLDER:
                it['text'] = texts[k]
            else:
                missing.append(k); continue
        elif k in HTML:
            it['html'] = HTML[k]
        elif css_for(k, l['bw'], l['bh']) is not None:
            it['css'] = css_for(k, l['bw'], l['bh'])
            if it['css'] == 'background:#ccc5b5':  # 1px 선
                it.update(y=round(l['by'] - 0.5, 2), h=1)
        else:
            src = photo(k, l, key)
            if not src: continue
            it['src'] = src
            if k in OVERLAY: it['overlay'] = grad(OVERLAY[k], l['bw'], l['bh'])
            if k in BLEND: it['blend'] = BLEND[k]
        items.append(it)
    out[key] = {'bg': sl['bg'], 'layers': items}

js = '/* tools/build-layers.py가 만든 파일이에요. 손으로 고치지 마세요. */\nwindow.LAYERS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(ROOT, 'layers.js'), 'w', encoding='utf-8').write(js)
kinds = {}
for v in out.values():
    for it in v['layers']:
        kk = 'text' if 'text' in it else 'css' if 'css' in it else 'html' if 'html' in it else 'video' if it['t'] == 'video' else 'img'
        kinds[kk] = kinds.get(kk, 0) + 1
print('slides', len(out), kinds, 'photos', len(made), 'missing', missing)
