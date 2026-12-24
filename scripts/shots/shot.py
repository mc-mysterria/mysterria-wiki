# /// script
# dependencies = ["pillow", "numpy", "pyyaml"]
# ///
"""Draws the wiki's menu and item pictures from the resource pack, so they match what players see.
Run it again after any pack art changes; a picture whose art did not change keeps the same bytes.

    npm run shots                    every picture in scripts/shots/*.yml
    npm run shots -- inspiration     only those whose name contains "inspiration"

Needs uv, an up-to-date mysterria-resources clone beside this repo, and a Minecraft client jar
(PrismLauncher's, or MC_CLIENT_JAR). A spec file maps a picture's name to one of:

    <folder>/<name>:                 -> src/assets/<folder>/<name>.png
      rows: 6                        a chest window (rows 1 to 6)
      glyphs: [coi_inspiration]      glyph ids, or {id: x, shift: -15}; shift -15 is the full-window default
      title: Inspiration             title_color and title_x (8) as the plugin sets them
      items: {0: written_book, 13: {item: 'coi:gui/lock', count: 3}}
      bars: [{slot: 46, value: 0.72, color: '#b3202a'}]
                                     a progress bar over slots (length: 7), in the colour the class passes to it
      lines: [{x: 40, y: 30, text: 'State: Kept', color: '#4a2a16'}]
                                     text printed on the page, in GUI pixels, y the top of the line
      hover: 13
      tooltip: ['#ffffff|Ghast Tear', [['#aaaaaa', 'Costs '], ['#ffaa00', '106']]]
                                     '#ffaa00|---' is the ornamental rule of CircleOfImagination's cards
      tooltip_style: coi:card_fool
    <folder>/<name>:
      grid: [coi:x, nexusveil:y]     items side by side on inventory slots; cols: 9, size: 32, slots: false for none
    <folder>/<name>:
      recipe: [[iron_ingot, null, iron_ingot], ...]
      result: {item: 'nexusveil:part/keel', count: 2}
                                     a crafting recipe, up to three rows of three (null: an empty slot)
    <folder>/<name>:
      layers: [[CCC, CCC, CCC], ['   ', ' T ', '   ']]
      key: {C: cobblestone, T: crafting_table}
                                     blocks to build, bottom layer first, each layer from back to front; a
                                     key is a block, or a block model such as 'block/lit_white_candle_three_candles'.
                                     size: 300, view: [30, 225, 0]
    <folder>/<name>:
      tooltip: [...]                 a tooltip alone
    <folder>/<name>:
      map: {x: 144, z: 592, width: 1200, height: 800, zoom: 3}
                                     a piece of the public world map around a point, in blocks (zoom 3 is
                                     one pixel a block, each step down halves it), taken from the live map;
                                     shrink: 4 makes it four times smaller,
                                     grow: 3 larger; labels: [{x: 0, z: 0, text: Name, left: true}],
                                     area: true for a name without a dot, color: '#bfe3ff'

Any of them with `each: [fool, door]` is drawn once per entry, with {} replaced by it in the name and everywhere else.
An item is a vanilla id, a pack item model (ns:path), or a texture (tex:ns:path, without .png). `fit: true` beside an
item in a grid fills the slot with it, `view: [x, y, z]` turns a 3D one. `tint: '#e0605a'` is the colour the plugin
gives the item (bars, tonics, ingredients), and `data: 0.6` the number in its custom model data;
`frame: 10` picks a frame of an animated texture (the first one else).
"""
import glob, io, json, math, os, pathlib, re, sys, urllib.error, urllib.request, zipfile
from concurrent import futures
import numpy as np
import yaml
from PIL import Image, ImageColor, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[2]
HUB = pathlib.Path(os.environ.get('MYSTERRIA_HOME') or ROOT.parent)
PACK = HUB / 'mysterria-resources' / 'pack'
LAYERS = [PACK / 'assets', *sorted(PACK.glob('external_packs/*/assets'))]
SCALE = 4  # raster pixels per GUI pixel; <Figure gui> shows them at half that
PAD = 320


def client_jar():
    if os.environ.get('MC_CLIENT_JAR'):
        return os.environ['MC_CLIENT_JAR']
    homes = [os.path.expanduser('~/Library/Application Support/PrismLauncher'), os.environ.get('APPDATA', '') + '/PrismLauncher',
             os.path.expanduser('~/.local/share/PrismLauncher')]
    jars = [j for h in homes for j in glob.glob(h + '/libraries/com/mojang/minecraft/*/minecraft-*-client.jar')]
    if not jars:
        raise SystemExit('no Minecraft client jar found; set MC_CLIENT_JAR')
    return max(jars, key=os.path.getmtime)


JAR = zipfile.ZipFile(client_jar())


def read(rel):
    """Bytes of assets/<rel>: our pack first, then the game's own."""
    for layer in LAYERS:
        if (layer / rel).is_file():
            return (layer / rel).read_bytes()
    try:
        return JAR.read('assets/' + rel)
    except KeyError:
        return None


def split(ref):
    ns, _, path = ref.rpartition(':')
    return ns or 'minecraft', path


def texture(ref, frame=0):
    ns, path = split(ref)
    data = read(f'{ns}/textures/{path}.png')
    if data is None:
        raise KeyError(f'texture {ref}')
    im = Image.open(io.BytesIO(data)).convert('RGBA')
    if im.height > im.width and read(f'{ns}/textures/{path}.png.mcmeta'):  # animated: one frame
        im = im.crop((0, frame * im.width, im.width, (frame + 1) * im.width))
    return im


def load(kind, ref):
    ns, path = split(ref)
    data = read(f'{ns}/{kind}/{path}.json')
    return json.loads(data) if data else None


# ---------------------------------------------------------------- items
def tints_of(node, own):
    """The colours of a model's tint indexes; own: the ones the plugin puts on the item (custom model data)."""
    out = []
    for t in node.get('tints', []):
        i = t.get('index', 0)
        by_plugin = split(t['type'])[1] == 'custom_model_data' and i < len(own)
        c = own[i] if by_plugin else t.get('value', t.get('default', -1))
        out.append(ImageColor.getrgb(c) if isinstance(c, str) else (c >> 16 & 255, c >> 8 & 255, c & 255) if isinstance(c, int) else tuple(round(v * 255) for v in c))
    return out


def tinted(im, colour):
    a = np.asarray(im).astype(float)
    a[..., :3] *= np.array(colour) / 255
    return Image.fromarray(a.astype('uint8'), 'RGBA')


def item_models(node, own=(), data=None):
    """The model ids an item definition shows at rest, each with its tints."""
    kind = split(node.get('type', 'model'))[1]
    if kind == 'model':
        return [(node['model'], tints_of(node, own))]
    if kind == 'composite':
        return [m for n in node['models'] for m in item_models(n, own, data)]
    if kind == 'condition':
        return item_models(node['on_false'], own, data)
    if kind == 'select' and split(node['property'])[1] == 'local_time':  # no Christmas chests on the wiki
        return item_models(node['fallback'], own, data)
    if kind == 'select':
        gui = [c for c in node['cases'] if 'gui' in (c['when'] if isinstance(c['when'], list) else [c['when']])]
        return item_models(gui[0]['model'] if gui else node.get('fallback') or node['cases'][0]['model'], own, data)
    if kind == 'range_dispatch':
        reached = [e['model'] for e in node['entries'] if data is not None and e['threshold'] <= data + 1e-4]
        return item_models(reached[-1] if reached else node.get('fallback') or node['entries'][0]['model'], own, data)
    if kind == 'special':
        return [(node['base'], [])]
    return []


def model(ref):
    """A model with its parents merged in."""
    out, seen = {}, ref
    while seen:
        name = split(seen)[1]
        if name in ('builtin/generated', 'item/generated', 'item/handheld'):
            out.setdefault('flat', True)
        m = load('models', seen)
        if m is None:
            if not out and not name.startswith('builtin/'):
                raise KeyError(f'model {ref}')
            break
        out['textures'] = {**m.get('textures', {}), **out.get('textures', {})}
        out['display'] = {**m.get('display', {}), **out.get('display', {})}
        for k in ('elements', 'gui_light'):
            if k in m:
                out.setdefault(k, m[k])
        seen = m.get('parent')
    return out


def matrix(rx, ry, rz):
    a, b, c = np.radians([rx, ry, rz])
    X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return X @ Y @ Z


# face -> its corners (as picks from (from, to) per axis) in the order top-left, bottom-left, bottom-right, top-right
FACES = {'north': ((1, 1, 0), (1, 0, 0), (0, 0, 0), (0, 1, 0)), 'south': ((0, 1, 1), (0, 0, 1), (1, 0, 1), (1, 1, 1)),
         'west': ((0, 1, 0), (0, 0, 0), (0, 0, 1), (0, 1, 1)), 'east': ((1, 1, 1), (1, 0, 1), (1, 0, 0), (1, 1, 0)),
         'up': ((0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)), 'down': ((0, 0, 1), (0, 0, 0), (1, 0, 0), (1, 0, 1))}


def default_uv(face, a, b):
    return {'north': (16 - b[0], 16 - b[1], 16 - a[0], 16 - a[1]), 'south': (a[0], 16 - b[1], b[0], 16 - a[1]),
            'west': (a[2], 16 - b[1], b[2], 16 - a[1]), 'east': (16 - b[2], 16 - b[1], 16 - a[2], 16 - a[1]),
            'up': (a[0], a[2], b[0], b[2]), 'down': (a[0], 16 - b[2], b[0], 16 - a[2])}[face]


def boxes(entity, *parts):
    """A model from entity-texture boxes: (from, to, u, v), unfolded the way the game's own mob models are."""
    tex_size = texture(entity).width
    els = []
    for a, b, u, v in parts:
        w, h, d = (int(b[i] - a[i]) for i in range(3))
        k = 16 / tex_size
        uv = {'up': (u + d + w, v + d, u + d, v), 'down': (u + d + w * 2, v, u + d + w, v + d), 'east': (u, v + d, u + d, v + d + h),
              'south': (u + d, v + d, u + d + w, v + d + h), 'west': (u + d + w, v + d, u + d * 2 + w, v + d + h),
              'north': (u + d * 2 + w, v + d, u + (d + w) * 2, v + d + h)}
        els.append({'from': a, 'to': b, 'faces': {f: {'uv': [c * k for c in r], 'texture': entity} for f, r in uv.items()}})
    return {'elements': els, 'textures': {}, 'display': {'gui': {'rotation': [30, 45, 0], 'scale': [.625] * 3}}}


def special(node):
    """The code-drawn vanilla items the menus use: chests, heads (a player has the game's default skin) and a shield."""
    kind = split(node['model']['type'])[1]
    if kind == 'chest':
        out = boxes('entity/chest/' + split(node['model'].get('texture', 'normal'))[1], ((1, 0, 1), (15, 10, 15), 0, 19), ((1, 9, 1), (15, 14, 15), 0, 0), ((7, 7, 15), (9, 11, 16), 0, 0))
    elif kind in ('player_head', 'head'):
        y, k = (4, node['transformation']['scale'][0]) if 'transformation' in node else (0, 1)  # ours is centred and larger
        skin = {'zombie': 'entity/zombie/zombie'}.get(node['model'].get('kind'), 'entity/player/wide/steve')
        out = boxes(skin, ((4, y, 4), (12, y + 8, 12), 0, 0), ((3.75, y - .25, 3.75), (12.25, y + 8.25, 12.25), 32, 0))
        for e in out['elements']:
            e['from'], e['to'] = ([8 + (v - 8) * k for v in e[f]] if y else e[f] for f in ('from', 'to'))
    elif kind == 'shield':
        out = boxes('entity/shield/shield_base_nopattern', ((-6, -11, 1), (6, 11, 2), 0, 0), ((-1, -3, -5), (1, 3, 1), 26, 0))
    else:
        return None
    out['display'] = model(node['base'])['display'] or out['display']
    return out


def draw_model(m, size, view=None, fit=False, room=1, tints=()):
    """A model with elements, as the inventory shows it. view: rotation instead of the model's own; fit: fill the
    picture; room: how many slots wide the canvas is (oversized items reach past their slot)."""
    gui = m['display'].get('gui', {})
    R = matrix(*(view or gui.get('rotation', (0, 0, 0))))
    scale = np.array(gui.get('scale', (1, 1, 1)), float)
    move = np.array(gui.get('translation', (0, 0, 0)), float) / 16
    cache, quads = {}, []

    def tex(name):
        for _ in range(20):
            if not name.startswith('#'):
                break
            name = m['textures'].get(name[1:], 'minecraft:missing')
            name = name['sprite'] if isinstance(name, dict) else name
        if name not in cache:
            cache[name] = np.asarray(texture(name)).astype(float)
        return cache[name]

    for e in m['elements']:
        a, b = np.array(e['from'], float), np.array(e['to'], float)
        rot, E, o = e.get('rotation'), None, None
        if rot:
            ang = [rot.get('angle', 0) * (rot.get('axis') == k) for k in 'xyz'] if 'axis' in rot else [rot.get(k, 0) for k in 'xyz']
            E, o = matrix(*ang), np.array(rot.get('origin', (8, 8, 8)), float)
        for face, f in e.get('faces', {}).items():
            P = np.array([[(a, b)[c[k]][k] for k in range(3)] for c in FACES[face]])
            if E is not None:
                P = (P - o) @ E.T + o
            u0, v0, u1, v1 = f.get('uv') or default_uv(face, a, b)
            uv = [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]
            k = f.get('rotation', 0) // 90
            quads.append((((P / 16 - .5) * scale) @ R.T + move, np.array(uv[k:] + uv[:k]) / 16, f['texture'], f.get('tintindex', -1)))
    pts = np.concatenate([q[0] for q in quads])
    if fit:
        lo, hi = pts.min(0)[:2], pts.max(0)[:2]
        k = size * .94 / max(hi - lo)
        mid = (lo + hi) / 2
    else:
        k, mid = size / room, np.zeros(2)
    n = size * 2  # drawn at double size, then halved
    img, zb = np.zeros((n, n, 4)), np.full((n, n), -1e9)
    for P, uv, name, ti in quads:
        t = tex(name)
        th, tw = t.shape[:2]
        normal = np.cross(P[1] - P[0], P[2] - P[0])
        normal = normal / (np.linalg.norm(normal) + 1e-9)
        light = 1.0 if m.get('gui_light') == 'front' else min(1.0, max(.45, .62 + .30 * normal[1] + .22 * abs(normal[2]) + .06 * normal[0]))
        x, y, z = (P[:, 0] - mid[0]) * k * 2 + n / 2, n / 2 - (P[:, 1] - mid[1]) * k * 2, P[:, 2]
        for tri in ((0, 1, 2), (0, 2, 3)):
            X, Y, Z, U = x[list(tri)], y[list(tri)], z[list(tri)], uv[list(tri)]
            d = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2])
            x0, x1, y0, y1 = max(int(X.min()), 0), min(int(X.max()) + 1, n - 1), max(int(Y.min()), 0), min(int(Y.max()) + 1, n - 1)
            if abs(d) < 1e-6 or x1 < x0 or y1 < y0:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
            p = ((Y[1] - Y[2]) * (gx - X[2]) + (X[2] - X[1]) * (gy - Y[2])) / d
            q = ((Y[2] - Y[0]) * (gx - X[2]) + (X[0] - X[2]) * (gy - Y[2])) / d
            r = 1 - p - q
            zz = p * Z[0] + q * Z[1] + r * Z[2]
            sub = zb[y0:y1 + 1, x0:x1 + 1]
            ok = (p >= -1e-6) & (q >= -1e-6) & (r >= -1e-6) & (zz > sub + 1e-7)
            c = t[np.clip(((p * U[0, 1] + q * U[1, 1] + r * U[2, 1]) * th).astype(int), 0, th - 1),
                  np.clip(((p * U[0, 0] + q * U[1, 0] + r * U[2, 0]) * tw).astype(int), 0, tw - 1)]
            ok &= c[..., 3] > 25
            sub[ok] = zz[ok]
            c = np.concatenate([c[..., :3] * light * (np.array(tints[ti]) / 255 if 0 <= ti < len(tints) else 1), np.full(c.shape[:2] + (1,), 255.)], 2)
            img[y0:y1 + 1, x0:x1 + 1][ok] = c[ok]
    return Image.fromarray(img.clip(0, 255).astype('uint8'), 'RGBA').resize((size, size), Image.BOX)


def item(ref, size=16 * SCALE, view=None, fit=False, room=1, tint=(), data=None, frame=0):
    if ref.startswith('tex:'):
        return texture(ref[4:], frame).resize((size, size), Image.NEAREST)
    node = load('items', ref)
    size *= room
    out = Image.new('RGBA', (size, size))
    top = node['model'] if node else {}
    top = top['fallback'] if split(top.get('property', ''))[1] == 'local_time' else top
    top = top['on_false'] if split(top.get('property', ''))[1] == 'using_item' else top
    drawn = split(top.get('type', 'model'))[1] == 'special' and special(top)
    if drawn:
        return draw_model(drawn, size, view, fit, room)
    for name, tints in (item_models(node['model'], tint, data) if node else [(ref, [ImageColor.getrgb(c) for c in tint])]):
        m = model(name)
        if m.get('elements'):
            out.alpha_composite(draw_model(m, size, view, fit, room, tints))
            continue
        for k in sorted(k for k in m.get('textures', {}) if k.startswith('layer')):
            t = m['textures'][k]
            one, n = size // room, int(k[5:])
            flat = texture(t['sprite'] if isinstance(t, dict) else t, frame)
            out.alpha_composite((tinted(flat, tints[n]) if n < len(tints) else flat).resize((one, one), Image.NEAREST), ((size - one) // 2,) * 2)
    if not out.getbbox() and 'blank' not in ref and 'invisible' not in ref:
        print(f'  WARNING: {ref} draws nothing (a special model?)')
    return out


# ---------------------------------------------------------------- text
class Font:
    """The default font, measured as the client measures it: our pack's providers, then the game's."""

    def __init__(self, card=None):
        self.g = {' ': (None, 4, 7, 1)}
        for f in (card,) if card else ('minecraft/font/default.json',):
            data = read(f)
            if data:
                self.add(json.loads(data)['providers'])
        if not card:
            self.add(json.loads(JAR.read('assets/minecraft/font/include/default.json'))['providers'])

    def add(self, providers):
        for p in providers:
            if p['type'] == 'space':
                self.g = {c: (None, w, 7, 1) for c, w in p['advances'].items()} | self.g
            if p['type'] != 'bitmap':
                continue
            try:
                ns, path = split(p['file'])
                img = texture(f'{ns}:{path[:-4]}')
            except KeyError:
                continue
            rows, h = p['chars'], p.get('height', 8)
            cw, ch = img.width // len(rows[0]), img.height // len(rows)
            for j, row in enumerate(rows):
                for i, c in enumerate(row):
                    if c == '\0' or c in self.g:
                        continue
                    gl = img.crop((i * cw, j * ch, (i + 1) * cw, (j + 1) * ch))
                    bb, k = gl.getbbox(), h / ch
                    self.g[c] = (gl, int(.5 + (bb[2] if bb else 0) * k) + 1, p['ascent'], k)

    def glyph(self, c):
        if c not in self.g:
            print(f'  WARNING: no glyph for {c!r} (U+{ord(c):04X})')
            self.g[c] = (None, 6, 7, 1)
        return self.g[c]

    def width(self, s, bold=False):
        return sum(self.glyph(c)[1] + bold for c in s)

    def draw(self, im, x, y, s, color, shadow=False, bold=False):
        """Text with its line top at (x, y), in GUI pixels, on an image SCALE times larger."""
        col = ImageColor.getrgb(color)
        for c in s:
            gl, adv, asc, k = self.glyph(c)
            if gl is not None:
                big = gl.resize((max(1, round(gl.width * k * SCALE)), max(1, round(gl.height * k * SCALE))), Image.NEAREST)
                a = np.asarray(big).astype(float)
                for off, dim in ((1, .25), (0, 1)):
                    if off and not shadow:
                        continue
                    t = a.copy()
                    t[..., :3] = t[..., :3] / 255 * np.array(col) * dim
                    for b in ((0, 1) if bold else (0,)):
                        im.alpha_composite(Image.fromarray(t.astype('uint8'), 'RGBA'), (round((x + off + b) * SCALE), round((y + 7 - asc + off) * SCALE)))
            x += adv + bold
        return x


FONT = Font()
CARD = Font('coi/font/tip.json')  # the plates and small marks of a CircleOfImagination tooltip


def segments(line):
    """'#hex|text', 'text', or a list of [color, text]; a third entry is 'bold', 'flat' (no shadow) or 'card' (the coi:tip font)."""
    if isinstance(line, str):
        col, txt = line.split('|', 1) if re.match(r'#[0-9a-fA-F]{6}\|', line) else ('#ffffff', line)
        return [(col, txt, '')]
    return [(s[0], s[1], s[2] if len(s) > 2 else '') for s in line]


def nine(ref, w, h):
    """A nine-slice sprite at w x h GUI pixels."""
    spr = texture(ref)
    ns, path = split(ref)
    meta = json.loads(read(f'{ns}/textures/{path}.png.mcmeta') or '{}').get('gui', {}).get('scaling', {})
    b = meta.get('border', 0)
    l, t, r, u = (b['left'], b['top'], b['right'], b['bottom']) if isinstance(b, dict) else (b,) * 4
    k = spr.width / meta.get('width', spr.width)
    out = Image.new('RGBA', (w * SCALE, h * SCALE))
    xs, ys = ((0, l), (l, w - r), (w - r, w)), ((0, t), (t, h - u), (h - u, h))
    sw, sh = spr.width / k, spr.height / k
    sx, sy = ((0, l), (l, sw - r), (sw - r, sw)), ((0, t), (t, sh - u), (sh - u, sh))
    for (dx0, dx1), (ax, bx) in zip(xs, sx):
        for (dy0, dy1), (ay, by) in zip(ys, sy):
            if dx1 > dx0 and dy1 > dy0 and bx > ax and by > ay:
                part = spr.crop(tuple(round(v * k) for v in (ax, ay, bx, by)))
                out.alpha_composite(part.resize(((dx1 - dx0) * SCALE, (dy1 - dy0) * SCALE), Image.NEAREST), (dx0 * SCALE, dy0 * SCALE))
    return out


def tooltip(im, x, y, lines, style):
    lines = [segments(l) for l in lines]
    rules = [i for i, l in enumerate(lines) if l[0][1] == '---']
    w = max([150 if rules else 0] + [sum(CARD.width(t) if b == 'card' else FONT.width(t, b == 'bold') for _, t, b in l) for i, l in enumerate(lines) if i not in rules]) - 1
    h = 8 + 10 * (len(lines) - 1) + (2 if len(lines) > 1 else 0)
    ns, path = split(style) if style else ('minecraft', '')
    base = f'{ns}:gui/sprites/tooltip/' + (path + '_' if path else '')
    for part in ('background', 'frame'):
        im.alpha_composite(nine(base + part, w + 24, h + 24), ((x - 12) * SCALE, (y - 12) * SCALE))
    for i, l in enumerate(lines):
        if i in rules:
            top, col = (y + i * 10 + (2 if i else 0) - 1) * SCALE, ImageColor.getrgb(l[0][0])
            line, gem = (tinted(texture(f'coi:font/tip/{n}'), col) for n in ('line_1', 'gem'))
            im.alpha_composite(line.resize((w * SCALE, line.height * SCALE), Image.NEAREST), (x * SCALE, top))
            im.alpha_composite(gem.resize((gem.width * SCALE, gem.height * SCALE), Image.NEAREST), ((x + (w - gem.width) // 2) * SCALE, top))
            continue
        cx = x
        for col, txt, how in l:
            cx = (CARD if how == 'card' else FONT).draw(im, cx, y + i * 10 + (2 if i else 0), txt, col, how not in ('card', 'flat'), how == 'bold')


# ---------------------------------------------------------------- pictures
GLYPHS = {k: v for f in (HUB / 'mysterria-resources' / 'glyphs').rglob('*.yml')
          for k, v in (yaml.safe_load(f.read_text(encoding='utf-8')) or {}).items() if isinstance(v, dict) and 'texture' in v}


def slot_xy(slot, rows):
    """The slot's 16x16 item corner; slots from 9 * rows on are the player inventory a full window covers."""
    r, c = divmod(slot, 9)
    if r < rows:
        return 8 + 18 * c, 18 + 18 * r
    r -= rows
    return 8 + 18 * c, 31 + 18 * rows + 18 * r + (4 if r == 3 else 0)


def tint_list(it):
    t = it.get('tint', [])
    return [t] if isinstance(t, str) else t


def put(im, x, y, it):
    it = it if isinstance(it, dict) else {'item': it}
    ref = str(it['item'])
    room = 9 if (load('items', ref) or {}).get('oversized_in_gui') else 1
    im.alpha_composite(item(ref, room=room, tint=tint_list(it), data=it.get('data'), frame=it.get('frame', 0)), ((x - 8 * (room - 1)) * SCALE, (y - 8 * (room - 1)) * SCALE))
    if it.get('count', 1) != 1:
        s = str(it['count'])
        FONT.draw(im, x + 17 - FONT.width(s), y + 9, s, '#ffffff', True)


def window(spec):
    rows = spec['rows']
    im = Image.new('RGBA', ((176 + 2 * PAD) * SCALE, (114 + 18 * rows + 2 * PAD) * SCALE))
    chest = texture('minecraft:gui/container/generic_54')
    k = chest.width // 256
    top = 17 + 18 * rows
    for a, b, y in ((0, top, 0), (126, 222, top)):
        part = chest.crop((0, a * k, 176 * k, b * k)).resize((176 * SCALE, (b - a) * SCALE), Image.NEAREST)
        im.alpha_composite(part, (PAD * SCALE, (PAD + y) * SCALE))
    for g in spec.get('glyphs', []):
        g = g if isinstance(g, dict) else {'id': g}
        d = GLYPHS[g['id']]
        art = texture(d['texture'].removesuffix('.png'))
        z = d['height'] / art.height
        art = art.resize((round(art.width * z * SCALE), d['height'] * SCALE), Image.NEAREST)
        im.alpha_composite(art, ((PAD + 8 + g.get('shift', -15)) * SCALE, (PAD + 13 - d['ascent']) * SCALE))
    if spec.get('title'):
        FONT.draw(im, PAD + spec.get('title_x', 8), PAD + 6, spec['title'], spec.get('title_color', '#404040'))
    for l in spec.get('lines', []):
        FONT.draw(im, PAD + l['x'], PAD + l['y'], l['text'], l.get('color', '#404040'))
    hover = spec.get('hover')
    at = lambda s: tuple(PAD + v for v in slot_xy(s, rows))
    mark = {k: texture(f'minecraft:gui/sprites/container/slot_highlight_{k}') for k in ('back', 'front')} if hover is not None else {}

    def highlight(part):
        x, y = at(hover)
        im.alpha_composite(mark[part].resize((24 * SCALE, 24 * SCALE), Image.NEAREST), ((x - 4) * SCALE, (y - 4) * SCALE))

    if hover is not None:
        highlight('back')
    for s, it in (spec.get('items') or {}).items():
        put(im, *at(int(s)), it)
    for b in spec.get('bars', []):  # as GrimoireArt.bar: one piece a slot, each filled in nine steps
        n = b.get('length', 7)
        for i in range(n):
            share = min(max(b['value'] * n - i, 0), 1)
            piece = 'left' if i == 0 else 'right' if i == n - 1 else 'mid'
            put(im, *at(b['slot'] + i), {'item': f'coi:gui/bar_{piece}', 'data': max(share, 1 / 9) if share else 0, 'tint': b['color']})
    if hover is not None:
        highlight('front')
    if spec.get('tooltip'):
        x, y = at(hover)
        tooltip(im, x + 29, y - 1, spec['tooltip'], spec.get('tooltip_style'))
    return im


def grid(spec):
    refs, size = spec['grid'], spec.get('size', 32)
    cols = min(spec.get('cols', 9), len(refs))
    cell_ = size + 4
    im = Image.new('RGBA', (cols * cell_ * SCALE, -(-len(refs) // cols) * cell_ * SCALE))
    slot = slot_art(cell_)
    for i, r in enumerate(refs):
        xy = i % cols * cell_ * SCALE, i // cols * cell_ * SCALE
        if spec.get('slots', True):
            im.alpha_composite(slot, xy)
        r = r if isinstance(r, dict) else {'item': r}
        im.alpha_composite(item(r['item'], size * SCALE, r.get('view'), r.get('fit', spec.get('fit', False)), tint=tint_list(r), data=r.get('data'), frame=r.get('frame', 0)), (xy[0] + 2 * SCALE, xy[1] + 2 * SCALE))
    return im


def slot_art(size):
    chest = texture('minecraft:gui/container/generic_54')
    k = chest.width // 256
    return chest.crop((7 * k, 17 * k, 25 * k, 35 * k)).resize((size * SCALE,) * 2, Image.NEAREST)


def recipe(spec):
    rows = [r + [None] * (3 - len(r)) for r in spec['recipe']]
    im = Image.new('RGBA', ((3 * 18 + 28 + 26) * SCALE, max(26, 18 * len(rows)) * SCALE))
    slot, mid = slot_art(18), max(26, 18 * len(rows)) // 2
    for y, row in enumerate(rows):
        for x, it in enumerate(row):
            im.alpha_composite(slot, (x * 18 * SCALE, y * 18 * SCALE))
            if it:
                put(im, x * 18 + 1, y * 18 + 1, it)
    d = ImageDraw.Draw(im)
    d.rectangle([v * SCALE for v in (59, mid - 1)] + [70 * SCALE - 1, (mid + 1) * SCALE - 1], fill='#8b8b8b')
    for i in range(6):
        d.rectangle([(70 + i) * SCALE, (mid - 6 + i) * SCALE, (71 + i) * SCALE - 1, (mid + 6 - i) * SCALE - 1], fill='#8b8b8b')
    im.alpha_composite(slot_art(26), (82 * SCALE, (mid - 13) * SCALE))
    put(im, 87, mid - 8, spec['result'])
    return im


def structure(spec):
    els, tex = [], {}
    for y, layer in enumerate(spec['layers']):
        for z, row in enumerate(layer):
            for x, c in enumerate(row):
                if c == ' ':
                    continue
                ref = spec['key'][c]
                m = model(ref if '/' in ref else f'block/{ref}')
                for e in m['elements']:
                    f = json.loads(json.dumps(e))
                    at = (x * 16, y * 16, z * 16)
                    a, b = e['from'], e['to']
                    for face, v in f['faces'].items():
                        v.setdefault('uv', default_uv(face, a, b))
                        while v['texture'].startswith('#'):
                            t = m['textures'][v['texture'][1:]]
                            v['texture'] = t['sprite'] if isinstance(t, dict) else t
                    f['from'], f['to'] = [a[i] + at[i] for i in range(3)], [b[i] + at[i] for i in range(3)]
                    if 'rotation' in f:
                        f['rotation']['origin'] = [f['rotation'].get('origin', (8, 8, 8))[i] + at[i] for i in range(3)]
                    els.append(f)
    size = spec.get('size', 300) * 2
    return draw_model({'elements': els, 'textures': {}, 'display': {}}, size, spec.get('view', [30, 225, 0]), True)


def alone(spec):
    im = Image.new('RGBA', (500 * SCALE, 400 * SCALE))
    tooltip(im, 20, 20, spec['tooltip'], spec.get('tooltip_style'))
    return im


def world_map(spec):
    """squaremap tiles are 512 px; a tile at zoom z covers 512 << (3 - z) blocks."""
    m = spec['map']
    z = m.get('zoom', 3)
    per = 1 << (3 - z)
    left, top = (m['x'] - m['width'] // 2) // per, (m['z'] - m['height'] // 2) // per
    w, h = m['width'] // per, m['height'] // per
    im = Image.new('RGB', (w, h), '#0b1220')

    def tile(at):
        url = f'https://map.mysterria.net/tiles/minecraft_overworld/{z}/{at[0]}_{at[1]}.png'
        try:
            return at, urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
            return at, None  # nothing drawn there

    tiles = [(x, y) for x in range(left // 512, (left + w - 1) // 512 + 1) for y in range(top // 512, (top + h - 1) // 512 + 1)]
    with futures.ThreadPoolExecutor(8) as pool:
        for (tx, tz), data in pool.map(tile, tiles):
            if data:
                t = Image.open(io.BytesIO(data)).convert('RGBA')
                im.paste(t, (tx * 512 - left, tz * 512 - top), t)
    k = m.get('grow', 1) / m.get('shrink', 1)
    im = im.resize((round(w * k), round(h * k)), Image.NEAREST if k > 1 else Image.LANCZOS).convert('RGBA')
    for l in m.get('labels', []):
        x, y = (round(((l[a] - m[a]) // per + n // 2) * k) for a, n in (('x', w), ('z', h)))
        if not l.get('area'):
            ImageDraw.Draw(im).ellipse((x - 9, y - 9, x + 9, y + 9), fill='#c0392b', outline='#ffffff', width=3)
        tw = FONT.width(l['text']) * SCALE
        x = x - tw // 2 if l.get('area') else x - tw - 16 if l.get('left') else x + 16
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, 1), (-1, 1), (1, -1)):  # a dark rim, so it reads on snow and sand
            FONT.draw(im, x / SCALE + dx * .75, y / SCALE - 4 + dy * .75, l['text'], '#14181f')
        FONT.draw(im, x / SCALE, y / SCALE - 4, l['text'], l.get('color', '#ffffff'))
    return im.convert('RGB')


def draw(job):
    """One picture; returns its name and what became of it."""
    name, spec = job
    kind = next(f for k, f in (('rows', window), ('grid', grid), ('map', world_map), ('recipe', recipe), ('layers', structure),
                               ('tooltip', alone)) if k in spec)
    try:
        im = kind(spec)
    except (KeyError, OSError) as e:  # a glyph, model or texture the pack no longer has: keep the old picture
        return name, None, f'FAILED: {e}'
    out = ROOT / 'src' / 'assets' / f'{name}.{"webp" if kind is world_map else "png"}'
    out.parent.mkdir(parents=True, exist_ok=True)
    if kind is world_map:
        im.save(out, quality=86, method=6)
        return name, out, f'{im.width}x{im.height}, {out.stat().st_size // 1024} KB'
    im = im.crop(im.getbbox())
    im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(out, optimize=True)
    return name, out, f'{im.width // 2}x{im.height // 2} on the page, {out.stat().st_size // 1024} KB'


def expand(name, spec):
    if 'each' not in spec:
        return [(name, spec)]
    text = json.dumps({k: v for k, v in spec.items() if k != 'each'})
    return [(name.replace('{}', e), json.loads(text.replace('{}', e), object_hook=ints)) for e in spec['each']]


def ints(d):
    """JSON turns slot numbers into text; back to numbers."""
    return {int(k) if k.isdigit() else k: v for k, v in d.items()}


def main(words):
    jobs = [job for f in sorted(pathlib.Path(__file__).parent.glob('*.yml'))
            for name, spec in (yaml.safe_load(f.read_text(encoding='utf-8')) or {}).items()
            for job in expand(name, spec) if not words or any(w in job[0] for w in words)]
    if not jobs:
        raise SystemExit(f'no picture matches {words}')
    failed = []
    with futures.ProcessPoolExecutor(min(6, len(jobs))) as pool:
        for name, out, note in pool.map(draw, jobs):
            print(f'{name}: {note}')
            failed += [] if out else [name]
    print(f'{len(jobs) - len(failed)} of {len(jobs)} pictures drawn')
    if failed:
        raise SystemExit(1)


if __name__ == '__main__':
    main(sys.argv[1:])
