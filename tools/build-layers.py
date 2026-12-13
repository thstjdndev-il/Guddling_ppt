"""장표 레이어 데이터(layers.js)와 사진(layers/*.webp)을 만들어요.

쓰는 법:  python3 tools/build-layers.py [새 PNG 폴더 ...]
  - tools/deck.json: 피그마에서 읽은 장표별 레이어 (위치·글자·채우기·선·모서리·그림자·사진 해시)
  - tools/svgs.json: 벡터 레이어의 SVG
  - 새 PNG 폴더: 피그마 'EXPORT (덱 레이어)' 페이지에서 내보낸 사진 (파일 이름 = 레이어 키)
  - 사진은 해시별로 layers/img-<해시>.webp 하나만 둬요 (같은 사진은 여러 장에서 같이 씀)

레이어 종류: text(진짜 글자) / css(코드로 그린 도형) / html(SVG) / img(사진) / video
"""
import json, math, os, re, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'layers')
SRCS = sys.argv[1:]
MAXS = 1.5
deck = json.load(open(os.path.join(ROOT, 'tools/deck.json'), encoding='utf-8'))
svgs = json.load(open(os.path.join(ROOT, 'tools/svgs.json'), encoding='utf-8'))

# 장마다 다르게 잘린 사진(CROP)·바뀐 사진·QR은 레이어 키로 따로 내보낸 파일을 써요
KEY_IMG = {'c14r01-04', 'c14r01-05', 'c02r01-07', 'c03r04-08', 'c11r01-06'}
# Brunson(웹에 없는 폰트) 숫자는 이미지로: 레이어 키 → 예전 내보내기 파일
BRUNSON = {'c04r01-05': 'c03r01-05', 'c04r01-06': 'c03r01-06', 'c04r01-10': 'c03r01-10', 'c04r01-11': 'c03r01-11',
           'c04r01-15': 'c03r01-15', 'c04r01-16': 'c03r01-16', 'c04r01-20': 'c03r01-20'}
OLD_PNG = '/mnt/user-data/uploads/guddling_PPT/layers'


def find_png(name):
    for d in SRCS + [OLD_PNG]:
        p = os.path.join(d, name + '.png')
        if os.path.exists(p): return p


def to_webp(png, dst, w, h):
    im = Image.open(png).convert('RGBA')
    if im.width / w > MAXS:
        im = im.resize((round(w * MAXS), round(h * MAXS)), Image.LANCZOS)
    if im.getextrema()[3][0] == 255: im = im.convert('RGB')
    im.save(dst, 'WEBP', quality=88, method=4)


# ── 색·그라데이션 ─────────────────────────────────────
def rgba(hexc, a=1.0):
    a = max(0, min(1, a))
    if len(hexc) == 9: a *= int(hexc[7:9], 16) / 255; hexc = hexc[:7]
    if a >= 0.999: return hexc
    r, g, b = (int(hexc[i:i + 2], 16) for i in (1, 3, 5))
    return f'rgba({r},{g},{b},{round(a, 3)})'


def _inv(T):
    (a, b, c), (d, e, f) = T
    det = a * e - b * d
    return lambda x, y: ((e * (x - c) - b * (y - f)) / det, (-d * (x - c) + a * (y - f)) / det)


def gradient(p, w, h):
    kind, op, stops, T = p[0], p[1], p[2], p[3]
    inv = _inv(T)
    if kind == 'LIN':
        x0, y0 = inv(0, 0.5); x1, y1 = inv(1, 0.5)
        x0, y0, x1, y1 = x0 * w, y0 * h, x1 * w, y1 * h
        ang = math.atan2(x1 - x0, -(y1 - y0))
        L = abs(w * math.sin(ang)) + abs(h * math.cos(ang)) or 1
        ux, uy = math.sin(ang), -math.cos(ang)
        t = lambda x, y: ((x - w / 2) * ux + (y - h / 2) * uy) / L + 0.5
        t0, t1 = t(x0, y0), t(x1, y1)
        parts = [f'{rgba(c, a * op)} {round((t0 + s * (t1 - t0)) * 100, 2)}%' for c, a, s in stops]
        return f'linear-gradient({round(math.degrees(ang), 2)}deg, {", ".join(parts)})'
    cx, cy = inv(0.5, 0.5); ax, ay = inv(1, 0.5); bx, by = inv(0.5, 1)
    r1 = ((ax - cx) * w, (ay - cy) * h); r2 = ((bx - cx) * w, (by - cy) * h)
    rx = max(abs(r1[0]), abs(r2[0])) or 1; ry = max(abs(r1[1]), abs(r2[1])) or 1
    parts = [f'{rgba(c, a * op)} {round(s * 100, 2)}%' for c, a, s in stops]
    if kind == 'ANG':
        return f'conic-gradient(from 90deg at {round(cx * w, 1)}px {round(cy * h, 1)}px, {", ".join(parts)})'
    return f'radial-gradient({round(rx, 1)}px {round(ry, 1)}px at {round(cx * w, 1)}px {round(cy * h, 1)}px, {", ".join(parts)})'


def paint_css(p, w, h):
    if p[0] == 'S': c = rgba(p[1], p[2]); return f'linear-gradient({c},{c})'
    if p[0] in ('LIN', 'RAD', 'ANG', 'DIA'): return gradient(p, w, h)
    return None


def radius_css(r):
    if isinstance(r, list): return ' '.join(f'{v}px' for v in r)
    return f'{r}px'


def shape_css(l):
    x, y, w, h = l['b']
    out, shadows = [], []
    fills = [paint_css(p, w, h) for p in l.get('f', []) if p[0] != 'IMG']
    fills = [f for f in fills if f]
    glow = l.get('ty') == 'E' and len(l.get('f', [])) == 1 and l['f'][0][0] == 'RAD' and l['f'][0][2][-1][1] <= 0.06
    if glow:  # 초록 원: 그라데이션을 원 안에 맞춰 가장자리에서 0% (테두리가 안 보이게)
        c = l['f'][0][2][0][0]
        fills = [f'radial-gradient(closest-side, {c} 0%, {rgba(c, .65)} 55%, {rgba(c, 0)} 100%)']
    if fills: out.append('background:' + ', '.join(reversed(fills)))
    if l.get('ty') == 'E': out.append('border-radius:50%')
    elif l.get('r'): out.append('border-radius:' + radius_css(l['r']))
    if l.get('s'):
        sp = l['s'][-1]; col = rgba(sp[1], sp[2]) if sp[0] == 'S' else '#888'
        sw = l.get('sw', 1)
        if isinstance(sw, list) or l.get('dash'):
            ws = sw if isinstance(sw, list) else [sw] * 4
            style = 'dashed' if l.get('dash') else 'solid'
            out.append(f'border-style:{style};border-color:{col};border-width:' + ' '.join(f'{v}px' for v in ws) + ';box-sizing:border-box')
        else:
            a = l.get('sa', 'I')
            if a == 'I': shadows.append(f'inset 0 0 0 {sw}px {col}')
            elif a == 'O': shadows.append(f'0 0 0 {sw}px {col}')
            else: shadows += [f'inset 0 0 0 {sw / 2}px {col}', f'0 0 0 {sw / 2}px {col}']
    filt = []
    for e in l.get('e', []):
        t, rad, off, col, a, spread = e
        if t == 'DROP_SHADOW': shadows.append(f'{off[0]}px {off[1]}px {rad}px {spread}px {rgba(col, a)}')
        elif t == 'INNER_SHADOW': shadows.append(f'inset {off[0]}px {off[1]}px {rad}px {spread}px {rgba(col, a)}')
        elif t == 'LAYER_BLUR': filt.append(f'blur({rad / 2}px)')
        elif t == 'BACKGROUND_BLUR': out.append(f'backdrop-filter:blur({rad / 2}px)')
    if shadows: out.append('box-shadow:' + ', '.join(shadows))
    if filt: out.append('filter:' + ' '.join(filt))
    return ';'.join(out)


def pretendardize(l):
    """새로 추가된 장의 Noto Sans KR 글자를 기존 장처럼 Pretendard로 (제목 자간 -2%, 라벨 -1%)"""
    t = json.loads(json.dumps(l['text']))
    for sg in t['sg']:
        fam, style = sg[1].split('|')
        if fam != 'Noto Sans KR': continue
        sg[1] = 'Pretendard|' + style
        size = sg[2]
        if l.get('nm') == 'Label': sg[4] = round(-0.01 * size, 2)
        elif style == 'Bold' and size >= 32: sg[4] = round(-0.02 * size, 2)
    return t


out, missing, used = {}, [], set()
for key, sl in deck.items():
    items = []
    for l in sl['layers']:
        k = l['k']; x, y, w, h = l['b']
        it = {'k': k, 't': l['t'], 'nm': l.get('nm', ''), 'x': x, 'y': y, 'w': w, 'h': h}
        if 'o' in l: it['o'] = l['o']
        if l.get('bm'): it['blend'] = l['bm'].lower().replace('_', '-')
        t = l['t']
        if t == 'video':
            pass
        elif t == 'text' and k in BRUNSON:
            png = find_png(BRUNSON[k])
            if not png: missing.append(k); continue
            im = Image.open(png); pw, ph = im.width / 2, im.height / 2
            rx, ry, rw, rh = l['rb']
            it.update(x=round(rx + (rw - pw) / 2, 1), y=round(ry + (rh - ph) / 2, 1), w=pw, h=ph)
            dst = f'txt-{k}.webp'; to_webp(png, os.path.join(OUT, dst), pw, ph); used.add(dst)
            it['src'] = 'layers/' + dst; it['t'] = 'img'
        elif t == 'text':
            it['text'] = pretendardize(l)
        elif k in KEY_IMG or t == 'img':
            if k in KEY_IMG:
                name, png = f'img-{k}.webp', find_png(k)
            else:
                hsh = next(p[3] for p in l['f'] if p[0] == 'IMG')[:10]
                name, png = f'img-{hsh}.webp', None
            dst = os.path.join(OUT, name)
            if png or not os.path.exists(dst):
                if not png: missing.append(k); continue
                to_webp(png, dst, w, h)
            used.add(name)
            it['src'] = 'layers/' + name
            if t == 'img':
                overlay = [paint_css(p, w, h) for p in l.get('f', []) if p[0] != 'IMG']
                overlay = [o for o in overlay if o]
                if overlay: it['overlay'] = ', '.join(reversed(overlay))
                css = shape_css(dict(l, f=[]))
                if css: it['css_img'] = css
            it['t'] = 'img'
        elif t in ('svg', 'flat'):
            s = svgs.get(k)
            if not s or not s.get('svg'): missing.append(k); continue
            svg = s['svg']
            sw = float(re.search(r'width="([\d.]+)"', svg).group(1)); sh = float(re.search(r'height="([\d.]+)"', svg).group(1))
            for i in set(re.findall(r'id="([^"]+)"', svg)):
                svg = svg.replace(f'"{i}"', f'"{k}-{i}"').replace(f'#{i})', f'#{k}-{i})')
            svg = re.sub(r'width="[\d.]+" height="[\d.]+"', 'width="100%" height="100%"', svg, count=1)
            rx, ry, rw, rh = l['rb']
            it.update(x=round(rx + (rw - sw) / 2, 2), y=round(ry + (rh - sh) / 2, 2), w=sw, h=sh, html=svg)
        elif t == 'line':
            sp = (l.get('s') or [['S', '#cccccc', 1]])[-1]
            sw = l.get('sw', 1) if not isinstance(l.get('sw'), list) else 1
            if h < 0.5: it.update(y=round(y - sw / 2, 2), h=sw)
            else: it.update(x=round(x - sw / 2, 2), w=sw)
            col = rgba(sp[1], sp[2])
            if l.get('dash'):
                d0, d1 = l['dash'][0], l['dash'][1]
                ang = '90deg' if h < 0.5 else '180deg'
                it['css'] = f'background:repeating-linear-gradient({ang},{col} 0 {d0}px,transparent {d0}px {d0 + d1}px)'
            else:
                it['css'] = f'background:{col}'
        else:
            it['css'] = shape_css(l)
        items.append(it)
    out[key] = {'name': sl['name'], 'bg': sl['bg'], 'layers': items}

js = '/* tools/build-layers.py가 만든 파일이에요. 손으로 고치지 마세요. */\nwindow.LAYERS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(ROOT, 'layers.js'), 'w', encoding='utf-8').write(js)
for f in sorted(os.listdir(OUT)):
    if f not in used: print('안 쓰는 파일:', f)
kinds = {}
for v in out.values():
    for it in v['layers']:
        kk = 'text' if 'text' in it else 'css' if 'css' in it else 'html' if 'html' in it else 'video' if it['t'] == 'video' else 'img'
        kinds[kk] = kinds.get(kk, 0) + 1
print('slides', len(out), kinds, 'missing', missing)
