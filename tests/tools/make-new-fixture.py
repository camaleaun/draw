#!/usr/bin/env python3
"""Writes tests/golden/markup/<name>.new.html from tests/golden/<name>.json by the table of docs/block-markup.md (the oracle of the format: it does not use the package)."""
import json, sys

BLOCKS = {'text': 'draw/text', 'rect': 'draw/rect', 'ellipse': 'draw/ellipse', 'line': 'draw/line', 'image': 'draw/image', 'group': 'draw/group', 'verification': 'events-certificates/certificate-verification'}
H = {'start': 'left', 'center': 'center', 'end': 'right', 'between': 'space-between'}
V = {'start': 'top', 'center': 'center', 'end': 'bottom', 'between': 'space-between'}

def num(n):
    return str(int(n)) if float(n) == int(n) else repr(float(n))

def pt(v):
    return num(v) + 'px' if isinstance(v, (int, float)) and not isinstance(v, bool) else v

def style(out, *path_value):
    *path, value = path_value
    node = out.setdefault('style', {})
    for key in path[:-1]:
        node = node.setdefault(key, {})
    node[path[-1]] = value

def zero(v):
    return v is None or str(v).strip() in ('0', '0px', '0pt')

def axes(out, box, anchor, t):
    """The position, the size and the anchor as `inline` and `block` (decision 0010): the defaults are not written, a stretch or the height of a text that is as tall as its lines has no box size."""
    for name, start, size, key in (('inline', 'x', 'w', 'h'), ('block', 'y', 'h', 'v')):
        axis = {}
        at = (anchor or {}).get(key)
        if at:
            if at.get('mode', 'start') != 'start':
                axis['mode'] = at['mode']
            if not zero(at.get('start')):
                axis['modeStart'] = at['start']
            if not zero(at.get('end')):
                axis['modeEnd'] = at['end']
        if start in box:
            axis['start'] = box[start]
        stale = bool(at) and 'size' not in at and (at.get('mode') == 'stretch' or (t == 'text' and name == 'block'))
        wide = None if stale else (at.get('size') if at and 'size' in at else box.get(size))
        if wide is not None:
            axis['width' if name == 'inline' else 'height'] = wide
        if axis:
            out[name] = axis
    if anchor and anchor.get('ref', 'page') != 'page':
        out['reference'] = anchor['ref']

def attrs(el):
    out = {}
    box = {}
    anchor = None
    t = el['type']
    for key, value in el.items():
        if key in ('type', 'children', 'runs', 'variants') or key.startswith('_'):
            continue
        if key == 'id':
            if not (t == 'group' or '-' in value and value.rsplit('-', 1)[1].isdigit() and value.split('-')[0] in BLOCKS):
                out['anchor'] = value
        elif key == 'name':
            out.setdefault('metadata', {})['name'] = value
        elif key == 'hidden':
            out.setdefault('metadata', {})['blockVisibility'] = False
        elif key == 'locked':
            out['lock'] = {'move': True, 'remove': True}
        elif key == 'lock':
            style(out, 'dimensions', 'aspectRatio', num(value))
        elif key in ('x', 'y', 'w', 'h'):
            box[key] = pt(value)
        elif key in ('x1', 'y1', 'x2', 'y2'):
            out[{'x1': 'inline1', 'y1': 'block1', 'x2': 'inline2', 'y2': 'block2'}[key]] = pt(value)
        elif key == 'layout':
            anchor = value
        elif key == 'font':
            out['fontFamily'] = value.lower().replace(' ', '-')
        elif key == 'weight':
            if value != 400:
                style(out, 'typography', 'fontWeight', str(value))
        elif key == 'size':
            if value != 16:
                style(out, 'typography', 'fontSize', pt(value))
        elif key == 'lh':
            if value != 1.5:
                style(out, 'typography', 'lineHeight', num(value) if isinstance(value, (int, float)) else value)
        elif key == 'ls':
            style(out, 'typography', 'letterSpacing', pt(value))
        elif key == 'align':
            if t == 'group':
                continue
            style(out, 'typography', 'textAlign', value)
        elif key == 'verticalAlign':
            if value in ('center', 'bottom'):
                style(out, 'typography', 'verticalAlign', value)
        elif key == 'upper':
            style(out, 'typography', 'textTransform', 'uppercase')
        elif key == 'color':
            style(out, 'color', 'text', value)
        elif key == 'fit' and t == 'text':
            out['fitText'] = True
        elif key == 'fit' and t == 'image':
            out['scale'] = value
        elif key == 'min':
            out['minFontSize'] = pt(value)
        elif key == 'fill':
            style(out, 'color', 'background', value)
        elif key == 'stroke':
            style(out, 'border', 'color', value)
        elif key == 'strokeWidth':
            style(out, 'border', 'width', pt(value))
        elif key == 'dash':
            style(out, 'border', 'style', value)
        elif key == 'radius':
            if len(set(map(str, value))) == 1:
                style(out, 'border', 'radius', pt(value[0]))
            else:
                style(out, 'border', 'radius', dict(zip(['topLeft', 'topRight', 'bottomRight', 'bottomLeft'], [pt(v) if v != 0 else '0px' for v in value])))
        elif key == 'arrange':
            if t == 'group':
                a = {'type': 'grid' if value == 'grid' else 'flex'}
                if value in ('row', 'stack'):
                    a['orientation'] = 'horizontal' if value == 'row' else 'vertical'
                out['arrange'] = a
            else:
                out['arrange'] = value
        elif key in ('justify',):
            pass
        elif key == 'gap':
            style(out, 'spacing', 'blockGap', pt(value))
        elif key == 'padding':
            style(out, 'spacing', 'padding', pt(value))
        elif key == 'src':
            out['url'] = value
        elif key == 'attachment':
            out['id'] = value
        elif key == 'ratio':
            out['aspectRatio'] = value
        elif key == 'qr':
            out['qr'] = pt(value)
        elif key in ('code', 'hint'):
            o = {'typography': {}, 'color': {}}
            for k, v in value.items():
                if k == 'size': o['typography']['fontSize'] = pt(v)
                elif k == 'weight': o['typography']['fontWeight'] = str(v)
                elif k == 'lh': o['typography']['lineHeight'] = num(v)
                elif k == 'color': o['color']['text'] = v
            out[key] = o
        else:
            out[key] = value
    axes(out, box, anchor, t)
    if t == 'text':
        out['text'] = el['_text']
        if el.get('variants'):
            out['textVariants'] = [el['_variants']]
    if t == 'group':
        j, a = el.get('justify'), el.get('align')
        arr = out['arrange']
        if arr['type'] == 'flex' and arr.get('orientation') == 'horizontal':
            if j: arr['justifyContent'] = H[j]
            if a: arr['verticalAlignment'] = V[a]
        elif arr['type'] == 'flex':
            if a: arr['justifyContent'] = H[a]
            if j: arr['verticalAlignment'] = V[j]
        else:
            if el.get('columns'): arr['columnCount'] = el['columns']
    return out

def text_of(runs):
    s = ''
    for r in runs:
        piece = '[[' + r['field'] + ']]' if 'field' in r else r['text']
        if r.get('b'): piece = '**' + piece + '**'
        if r.get('i'): piece = '*' + piece + '*'
        s += piece
    return s

def prepare(el):
    el = dict(el)
    if 'runs' in el:
        el['_text'] = text_of(el['runs'])
    if el.get('variants'):
        el['_variants'] = {k: text_of(v) for k, v in el['variants'].items()}
    return el

def block(el, depth):
    pad = '\t' * depth
    el = prepare(el)
    name = BLOCKS[el['type']]
    a = json.dumps(attrs(el), separators=(',', ':'), ensure_ascii=False)
    if el['type'] == 'group':
        inner = '\n'.join(block(c, depth + 1) for c in el['children'])
        return f'{pad}<!-- wp:{name} {a} -->\n{inner}\n{pad}<!-- /wp:{name} -->'
    return f'{pad}<!-- wp:{name} {a} /-->'

name = sys.argv[1]
design = json.load(open(f'tests/golden/{name}.json'))
root = {k: v for k, v in design.items() if k != 'elements'}
body = '\n'.join(block(e, 1) for e in design['elements'])
open(f'tests/golden/markup/{name}.new.html', 'w').write(
    '<!-- wp:events-certificates/certificate ' + json.dumps(root, separators=(',', ':'), ensure_ascii=False) + ' -->\n' + body + '\n<!-- /wp:events-certificates/certificate -->\n')
