# -*- coding: utf-8 -*-
import html
import json, os
_HERE = os.path.dirname(os.path.abspath(__file__))
PROFILE = {}
PALETTE = {}
STYLE = ''
_DEFAULT_FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif"

def _rules(p, pre=''):
    return (f"{pre}.dg-bg{{fill:{p['paper']}}}"
            f"{pre}.dg-ink{{fill:{p['ink']}}}{pre}.dg-quiet{{fill:{p['muted']}}}{pre}.dg-edge{{stroke:{p['edge']}}}{pre}.dg-edgef{{fill:{p['edge']}}}"
            f"{pre}.dg-box{{fill:{p['paper']};stroke:{p['border']}}}{pre}.dg-acc{{fill:{p['accentTint']};stroke:{p['accent']}}}"
            f"{pre}.dg-band{{fill:{p['paper2']};stroke:{p['group']}}}{pre}.dg-ext{{fill:{p['paper']};stroke:{p['edge']};stroke-dasharray:5 4}}"
            f"{pre}.dg-person{{fill:{p['person']};stroke:{p['border']}}}")

def _style(theme='auto'):
    lt, dk = PALETTE['light'], PALETTE['dark']
    if theme == 'light':
        return '<style>' + _rules(lt) + '</style>'
    if theme == 'dark':
        return '<style>' + _rules(dk) + '</style>'
    if theme != 'auto':
        raise ValueError(f"theme must be 'auto', 'light', or 'dark'; got {theme!r}")
    return ('<style>' + _rules(lt) + '@media (prefers-color-scheme:dark){' + _rules(dk) + '}'
            + _rules(dk, ':root[data-theme=dark] ').replace('}:root', '} :root')
            + _rules(lt, ':root[data-theme=light] ').replace('}:root', '} :root') + '</style>')

def use_profile(name_or_path='default'):
    """Carga la paleta de diagramas de profiles/<nombre>.json (o de una ruta a un JSON con la clave "diagram")."""
    global STYLE, PALETTE, PROFILE
    raw = os.fspath(name_or_path)
    is_path = ('/' in raw or '\\' in raw or raw.endswith('.json'))
    path = raw if is_path else os.path.join(_HERE, '..', 'profiles', raw + '.json')
    if is_path and not os.path.exists(path) and not path.endswith('.json') and os.path.exists(path + '.json'):
        path = path + '.json'
    with open(path, encoding='utf-8') as f:
        data = json.load(f)
    PROFILE = data
    PALETTE = data['diagram']
    STYLE = _style('auto')
    return PALETTE

use_profile(os.environ.get('DIAGRAM_PROFILE', 'default'))
W_NAME = 7.4; W_BODY = 6.2
warnings = []

def reset_warnings():
    """Limpia la lista global de avisos de desborde entre diagramas."""
    warnings.clear()

def e(s): return html.escape(s, quote=True)
def text(x, y, s, cls='dg-ink', size=13, weight=400, anchor='middle'):
    return f'<text x="{x:.1f}" y="{y:.1f}" class="{cls}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}">{e(s)}</text>'

def edge_label(x, y, s, anchor='middle', size=11):
    """Etiqueta de flecha con placa opaca (.dg-bg) para evitar que se mezcle con trazos."""
    w = max(24.0, min(196.0, len(s) * 6.4 + 8.0))
    h = 13.0
    if anchor == 'start':
        rx = x - 4.0
    elif anchor == 'end':
        rx = x - w + 4.0
    else:
        rx = x - w / 2.0
    ry = y - 10.0
    plate = f'<rect x="{rx:.1f}" y="{ry:.1f}" width="{w:.1f}" height="{h:.1f}" rx="2" class="dg-bg"/>'
    return plate + text(x, y, s, 'dg-quiet', size, 400, anchor)

def legend(y, items, x=24):
    """Leyenda de una línea al pie del diagrama, separada por ' · '."""
    s = items if isinstance(items, str) else ' · '.join(items)
    return text(x, y, s, 'dg-quiet', 11.5, 400, 'start')
def check(s, width, per):
    if len(s) * per > width - 20: warnings.append(f'{s!r} ({len(s)*per:.0f}px) > {width-20}px')
def box(cx, cy, w, h, name, lines=(), kind='box', rx=8, name_size=13):
    x, y = cx - w / 2, cy - h / 2
    sw = 2 if kind == 'acc' else 1.25
    out = [f'<rect x="{x:.1f}" y="{y:.1f}" width="{w}" height="{h}" rx="{rx}" class="dg-{kind}" stroke-width="{sw}"/>']
    n = len(lines); total = 16 + 16 * n
    ny = cy - total / 2 + 13
    check(name, w, W_NAME * name_size / 13)
    out.append(text(cx, ny, name, 'dg-ink', name_size, 600))
    for i, l in enumerate(lines):
        check(l, w, W_BODY)
        out.append(text(cx, ny + 17 + 16 * i, l, 'dg-quiet', 11.5))
    return '\n'.join(out)
def store(cx, cy, w, h, name, lines=(), kind='box'):
    x, y = cx - w / 2, cy - h / 2; ry = 5
    sw = 2 if kind == 'acc' else 1.25
    p = f'M{x} {y+ry} A{w/2} {ry} 0 0 1 {x+w} {y+ry} V{y+h-ry} A{w/2} {ry} 0 0 1 {x} {y+h-ry} Z'
    top = f'M{x} {y+ry} A{w/2} {ry} 0 0 0 {x+w} {y+ry}'
    out = [f'<path d="{p}" class="dg-{kind}" stroke-width="{sw}"/>', f'<path d="{top}" fill="none" class="dg-{kind}" stroke-width="{sw}"/>']
    n = len(lines); total = 16 + 16 * n
    ny = cy + 3 - total / 2 + 13
    check(name, w, W_NAME); out.append(text(cx, ny, name, 'dg-ink', 13, 600))
    for i, l in enumerate(lines):
        check(l, w, W_BODY); out.append(text(cx, ny + 17 + 16 * i, l, 'dg-quiet', 11.5))
    return '\n'.join(out)
def band(x, y, w, h, name=None, nx=None, ny=None):
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" class="dg-band" stroke-width="1"/>']
    if name: out.append(text(nx if nx is not None else x + 14, ny if ny is not None else y + 20, name, 'dg-quiet', 11.5, 600, 'start'))
    return '\n'.join(out)
def path(d, mid, arrow=True, dashed=False):
    a = f' marker-end="url(#{mid}-arrow)"' if arrow else ''
    da = ' stroke-dasharray="4 4"' if dashed else ''
    return f'<path d="{d}" fill="none" class="dg-edge" stroke-width="1.25"{da}{a}/>'
def svg(mid, h, title, body, subtitle=None, desc=None, width=None, theme='auto', bg=True):
    w = width or PROFILE.get('width', 760)
    font = PROFILE.get('font', _DEFAULT_FONT)
    desc_text = desc or (f"{title}. {subtitle}" if subtitle else title)
    head = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" '
            f'aria-labelledby="{e(mid)}-title {e(mid)}-desc" '
            f'style="width:100%;height:auto;font-family:{e(font)}">')
    a11y = f'<title id="{e(mid)}-title">{e(title)}</title><desc id="{e(mid)}-desc">{e(desc_text)}</desc>'
    style = _style(theme)
    defs = f'<defs><marker id="{e(mid)}-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="dg-edgef"/></marker></defs>'
    bg_rect = f'<rect x="0" y="0" width="{w}" height="{h}" class="dg-bg"/>' if bg else ''
    t = text(24, 34, title, 'dg-ink', 15, 600, 'start')
    if subtitle: t += text(24, 54, subtitle, 'dg-quiet', 11.5, 400, 'start')
    return head + a11y + style + defs + bg_rect + t + body + '</svg>'

def elbow(pts, mid, r=8, arrow=True, dashed=False):
    """Conector ortogonal con esquinas redondeadas (regla 1 de diagram-design).
    pts: lista de (x, y) donde cada tramo es horizontal o vertical."""
    d = f'M{pts[0][0]} {pts[0][1]}'
    for i in range(1, len(pts) - 1):
        (x0, y0), (x1, y1), (x2, y2) = pts[i - 1], pts[i], pts[i + 1]
        l1 = abs(x1 - x0) + abs(y1 - y0); l2 = abs(x2 - x1) + abs(y2 - y1)
        rr = min(r, l1 / 2, l2 / 2)
        sx = (x1 - x0) and (1 if x1 > x0 else -1); sy = (y1 - y0) and (1 if y1 > y0 else -1)
        tx = (x2 - x1) and (1 if x2 > x1 else -1); ty = (y2 - y1) and (1 if y2 > y1 else -1)
        a = (x1 - sx * rr, y1 - sy * rr); b = (x1 + tx * rr, y1 + ty * rr)
        d += f' L{a[0]} {a[1]} Q{x1} {y1} {b[0]} {b[1]}'
    d += f' L{pts[-1][0]} {pts[-1][1]}'
    return path(d, mid, arrow, dashed)

def final_box(cx, cy, w, h, name, lines=()):
    """Estado final de una máquina de estados: caja con doble borde."""
    parts = box(cx, cy, w, h, name, lines).split('\n')
    inner = f'<rect x="{cx-w/2+3}" y="{cy-h/2+3}" width="{w-6}" height="{h-6}" rx="6" class="dg-box" style="fill:none" stroke-width="1"/>'
    return parts[0] + inner + ''.join(parts[1:])

def start_dot(cx, cy, r=6):
    """Estado inicial de una máquina de estados."""
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" class="dg-edgef"/>'
