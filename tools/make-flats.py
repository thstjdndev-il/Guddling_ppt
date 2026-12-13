"""물결 효과용 완성 이미지(slides/cXX-rYY.jpg)를 덱 화면에서 찍어 만들어요.
쓰는 법: (덱 폴더에서) python3 -m http.server 8771 을 켜 둔 채 python3 tools/make-flats.py"""
import asyncio, io, json, os
from playwright.async_api import async_playwright
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 720}, device_scale_factor=2)
        await pg.goto('http://localhost:8771/index.html', wait_until='networkidle')
        await pg.add_style_tag(content='.map,.count,.help,#water{display:none!important}')
        n = await pg.evaluate('__deck.D.length')
        for i in range(n):
            await pg.evaluate(f'__deck.go({i},{{jump:true}})'); await pg.wait_for_timeout(1200)
            await pg.evaluate('__deck.complete()'); await pg.wait_for_timeout(600)
            flat = await pg.evaluate(f'__deck.D[{i}].flat')
            png = await pg.locator('#frame').screenshot()
            Image.open(io.BytesIO(png)).convert('RGB').resize((2560, 1440), Image.LANCZOS).save(os.path.join(ROOT, flat), quality=82)
        await b.close()
asyncio.run(main())
