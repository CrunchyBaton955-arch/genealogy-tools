# Hill shading for the map, as one grey picture: dark where land faces away from a north-west light, pale where it faces it.
# Reads elevation tiles (Terrain Tiles on AWS, https://registry.opendata.aws/terrain-tiles/) and writes relief.webp and relief.json.
#   python3 pipeline/build_relief.py [output folder, default data]
import json, math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pyproj import CRS, Transformer

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, sys.argv[1] if len(sys.argv) > 1 else 'data'); os.makedirs(OUT, exist_ok=True)
DATA = next(f for f in (os.path.join(OUT, 'data.json'), os.path.join(HERE, 'data/data.json')) if os.path.exists(f))  # the new map data when it is there
TILES = os.path.join(HERE, 'downloads/terrain'); os.makedirs(TILES, exist_ok=True)
# The map's own projection and 50 metre units (see build_data.py); y runs down the page
MAP = CRS.from_proj4('+proj=aea +lat_1=41 +lat_2=44.5 +lat_0=42.75 +lon_0=-75.8 +datum=NAD83 +units=m')
UNIT, BOX, STEP = 50, (-8400, -6600, 7600, 6400), 8  # left, top, right, bottom and pixel size, in map units
ZOOM, SIZE = 9, 256
STEEPEN, DARK, PALE, FADE, OUTSIDE, QUALITY = 4, .8, .55, 200, .4, 78  # vertical exaggeration, strongest shadow and highlight, soft edge in pixels

xs, ys = np.arange(BOX[0], BOX[2], STEP) + STEP / 2, np.arange(BOX[1], BOX[3], STEP) + STEP / 2
gx, gy = np.meshgrid(xs * UNIT, -ys * UNIT)
lon, lat = Transformer.from_crs(MAP, 'EPSG:4326', always_xy=True).transform(gx, gy)
px = (lon + 180) / 360 * 2 ** ZOOM * SIZE - .5
py = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * 2 ** ZOOM * SIZE - .5
x0, x1, y0, y1 = int(px.min() // SIZE), int((px.max() + 1) // SIZE), int(py.min() // SIZE), int((py.max() + 1) // SIZE)

def tile(t):
    f = os.path.join(TILES, '%d-%d-%d.png' % (ZOOM, *t))
    if not os.path.exists(f):
        body = urllib.request.urlopen('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png' % (ZOOM, *t), timeout=30).read()
        with open(f + '.part', 'wb') as o: o.write(body)
        os.replace(f + '.part', f)
    a = np.asarray(Image.open(f).convert('RGB')).astype('f4')
    return t, a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

high = np.zeros(((y1 - y0 + 1) * SIZE, (x1 - x0 + 1) * SIZE), 'f4')
with ThreadPoolExecutor(12) as pool:
    for (x, y), a in pool.map(tile, [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]):
        high[(y - y0) * SIZE:(y - y0 + 1) * SIZE, (x - x0) * SIZE:(x - x0 + 1) * SIZE] = a
high = np.maximum(high, 0)  # sea level: no sea-floor shading

px, py = px - x0 * SIZE, py - y0 * SIZE
c, r = px.astype(int), py.astype(int); u, v = px - c, py - r
z = (high[r, c] * (1 - u) + high[r, c + 1] * u) * (1 - v) + (high[r + 1, c] * (1 - u) + high[r + 1, c + 1] * u) * v

dy, dx = np.gradient(z, STEP * UNIT); dx, dy = dx * STEEPEN, dy * STEEPEN
flat = math.sin(math.pi / 4)
light = (flat + flat * (dx + dy) * flat) / np.sqrt(1 + dx ** 2 + dy ** 2) - flat  # 0 on level ground
shade = np.where(light < 0, light / flat * DARK, light / (1 - flat) * PALE).clip(-.85, .6)
h, w = z.shape
edge = np.minimum(np.minimum(np.arange(w), np.arange(w)[::-1])[None, :], np.minimum(np.arange(h), np.arange(h)[::-1])[:, None])
shade *= (edge / FADE).clip(0, 1)

# Full strength in New York, fainter beyond it, so the state stands out
data, mask = json.load(open(DATA)), Image.new('L', (w, h))
def arc(i):
    a = np.array(data['arcs'][~i if i < 0 else i]).reshape(-1, 2).cumsum(0)
    return a[::-1] if i < 0 else a
for county in data['cv']:
    if county[3] > 20000000:
        for shape in county[7]:
            ring = (np.vstack([arc(i) for i in shape[0]]) - BOX[:2]) / STEP
            ImageDraw.Draw(mask).polygon([tuple(p) for p in ring], fill=255)
near = np.asarray(mask.filter(ImageFilter.GaussianBlur(35))).astype('f4') / 255
shade *= OUTSIDE + (1 - OUTSIDE) * np.maximum(np.asarray(mask) / 255, (near * 2).clip(0, 1))

# Middle grey means no change: the page lays this over the county colors with 'hard-light' blending
Image.fromarray((127.5 + 127.5 * shade).round().astype('u1')).save(os.path.join(OUT, 'relief.webp'), quality=QUALITY, method=6)
json.dump({'x': BOX[0], 'y': BOX[1], 'w': w * STEP, 'h': h * STEP}, open(os.path.join(OUT, 'relief.json'), 'w'))
print(w, 'x', h, os.path.getsize(os.path.join(OUT, 'relief.webp')) // 1024, 'KB')
