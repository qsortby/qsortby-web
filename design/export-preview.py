"""Design preview: turn built pages into self-contained HTML files (assets inlined).
Usage, after `npm run build`:  python3 design/export-preview.py dist design/preview
Analytics and the live booking widget are removed; the intro video is left out."""
import re, base64, os, sys, mimetypes
DIST = sys.argv[1]; OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)
PAGES = {'/': 'index.html', '/features/merchandising/': 'merchandising.html',
         '/features/personalization/': 'personalization.html',
         '/features/upsell-blocks/': 'upsell-blocks.html', '/features/intent-ai/': 'intent-ai.html'}
# Homepage design variants, built only with DESIGN_PREVIEW=1 (never on qsortby.com).
VARIANTS = [('/', 'index.html', 'A — Bản đã làm (chưa lên site)', 'Bản redesign đã gửi trước đó. Tiêu đề bên trái, ảnh bàn trưng bày với thẻ nổi; demo ngay dưới; bento tối.'),
            ('/preview/b/', 'design-b.html', 'B — Mặt tiền cửa hàng', 'Ảnh mặt tiền Saltmoor tràn màn hình, chữ trắng; dải tối có demo; 3 thẻ ảnh lớn.'),
            ('/preview/c/', 'design-c.html', 'C — Cửa hàng là nhân vật chính', 'Tiêu đề căn giữa trên trang collection Saltmoor trong khung trình duyệt; các hàng ảnh + giao diện xen kẽ.'),
            ('/preview/d/', 'design-d.html', 'D — Pastel ấm, ghép ảnh', 'Khối hero màu đào bo tròn với ảnh ghép; 4 thẻ pastel; tường bento ảnh và giao diện.')]
if os.path.isdir(os.path.join(DIST, 'preview')):
    PAGES.update({r: n for r, n, _, _ in VARIANTS if r != '/'})
MIME = {'.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon'}
cache = {}
def data_uri(path):
    if path in cache: return cache[path]
    f = os.path.join(DIST, path.lstrip('/'))
    ext = os.path.splitext(f)[1].lower()
    if not os.path.isfile(f) or ext not in MIME: return None
    cache[path] = f'data:{MIME[ext]};base64,' + base64.b64encode(open(f,'rb').read()).decode()
    return cache[path]
def link(href):
    path, _, frag = href.partition('#')
    key = path if path.endswith('/') else path + '/'
    if key in PAGES: return PAGES[key] + ('#' + frag if frag else '')
    if href.startswith('/#'): return 'index.html' + href[1:]
    return 'https://qsortby.com' + href
for route, name in PAGES.items():
    s = open(os.path.join(DIST, route.lstrip('/'), 'index.html')).read()
    # Preview only: no analytics, no live booking widget (it would book for real).
    s = re.sub(r'<script[^>]*(googletagmanager|cloudflareinsights|/assets/analytics\.js|qdn\.qone\.work)[^>]*>\s*</script>', '', s)
    s = re.sub(r'<script>(?:(?!</script>).)*dataLayer(?:(?!</script>).)*</script>', '', s, flags=re.S)
    s = re.sub(r'<link rel="preload"[^>]*>', '', s)
    app = open(os.path.join(DIST, 'assets/app.js')).read()
    s = s.replace('<script src="/assets/app.js" defer></script>', '')
    s = s.replace('</body>', '<script>' + app + '</script></body>')
    # local assets -> data URIs; the intro video is left out (15 MB)
    def rep_attr(m):
        attr, val = m.group(1), m.group(2)
        if attr == 'href' and not re.search(r'\.\w+$', val.split('#')[0].split('?')[0]):
            return f'{attr}="{link(val)}"'
        d = data_uri(val.split('?')[0])
        return f'{attr}="{d}"' if d else f'{attr}="https://qsortby.com{val}"'
    s = re.sub(r'\b(src|href|poster)="(/[^"/][^"]*|/)"', rep_attr, s)
    s = re.sub(r'url\((/[^)]+)\)', lambda m: f'url({data_uri(m.group(1)) or "https://qsortby.com"+m.group(1)})', s)
    s = s.replace('<head>', '<head><!-- Design preview exported from qsortby-web/dist — not the live site. Analytics and the booking widget are removed. -->', 1)
    open(os.path.join(OUT, name), 'w').write(s)
    print(name, round(len(s)/1024), 'KB')

# Side-by-side index of the homepage variants, each a live, scaled-down page.
if os.path.isdir(os.path.join(DIST, 'preview')):
    cards = ''.join(f'''<a class="card" href="{n}"><div class="frame"><iframe src="{n}" tabindex="-1" scrolling="no"></iframe></div>
<div class="meta"><b>{t}</b><span>{d}</span><em>Mở trang đầy đủ →</em></div></a>''' for _, n, t, d in VARIANTS)
    open(os.path.join(OUT, 'variants.html'), 'w').write(f'''<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>QSortby — các phương án trang chủ</title><style>
body{{margin:0;font:15px/1.5 -apple-system,system-ui,sans-serif;background:#f4f3ef;color:#16181c}}
header{{max-width:1320px;margin:0 auto;padding:40px 24px 8px}}h1{{margin:0;font-size:28px;letter-spacing:-.02em}}header p{{margin:6px 0 0;color:#5b5f66}}
.grid{{max-width:1320px;margin:0 auto;padding:24px;display:grid;gap:24px;grid-template-columns:repeat(auto-fill,minmax(560px,1fr))}}
.card{{display:block;background:#fff;border-radius:18px;overflow:hidden;text-decoration:none;color:inherit;border:1px solid #e6e3dc;transition:box-shadow .2s,transform .2s}}
.card:hover{{transform:translateY(-2px);box-shadow:0 24px 48px -28px rgba(0,0,0,.4)}}
.frame{{position:relative;height:620px;overflow:hidden;background:#fff;border-bottom:1px solid #eee}}
.frame iframe{{position:absolute;top:0;left:0;width:1440px;height:2480px;border:0;transform:scale(.4);transform-origin:0 0;pointer-events:none}}
.meta{{padding:16px 20px 20px;display:grid;gap:4px}}.meta b{{font-size:17px}}.meta span{{color:#5b5f66}}.meta em{{font-style:normal;font-weight:600;color:#0a7a4f;margin-top:6px}}
@media(max-width:620px){{.grid{{grid-template-columns:1fr}}.frame{{height:420px}}}}
</style></head><body><header><h1>Trang chủ QSortby — 4 phương án</h1>
<p>Bản xem trước, không phải trang thật. Bấm vào một phương án để mở trang đầy đủ. Phần dưới (câu hỏi, FAQ, CTA) giống nhau ở cả 4 bản.</p></header>
<div class="grid">{cards}</div>
<script>function fit(){{document.querySelectorAll(".frame").forEach(f=>{{f.firstElementChild.style.transform="scale("+(f.clientWidth/1440)+")"}})}}fit();addEventListener("resize",fit)</script></body></html>''')
    print('variants.html')
