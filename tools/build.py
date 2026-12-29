# -*- coding: utf-8 -*-
"""УМК (docx) → js/umk.js
Іске қосу:  python tools/build.py  [УМК.docx жолы]
Тақырыптар, теория, практикум (А/В/С), бейне сілтемелері, ОН тесттері мен глоссарий
УМК құжатынан автоматты түрде алынады. Әзірлеуші: Худабай Бейбітжан"""
import sys, os, re, json, html
import docx
from docx.oxml.ns import qn
from docx.text.paragraph import Paragraph
from docx.table import Table

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(ROOT), 'УМК_Информатика_М-9-26.docx')

d = docx.Document(SRC)
E = lambda s: html.escape(s, quote=False)

# ---------- құжатты элементтер тізбегіне айналдыру ----------
items = []
for el in d.element.body.iterchildren():
    tag = el.tag.split('}')[1]
    if tag == 'p':
        p = Paragraph(el, d)
        links = []
        for h in el.iter(qn('w:hyperlink')):
            rid = h.get(qn('r:id'))
            if rid and rid in d.part.rels:
                links.append(d.part.rels[rid].target_ref)
        t = p.text.strip()
        if t or links:
            items.append({'k': 'p', 'style': p.style.name, 't': t, 'links': links})
    elif tag == 'tbl':
        tb = Table(el, d)
        rows = []
        for r in tb.rows:
            cells, seen = [], set()
            for c in r.cells:
                if id(c._tc) in seen:
                    continue
                seen.add(id(c._tc))
                cells.append('\n'.join(pp.text for pp in c.paragraphs).strip('\n'))
            rows.append(cells)
        items.append({'k': 't', 'rows': rows})

def idx(pred, start=0):
    for i in range(start, len(items)):
        if pred(items[i]):
            return i
    return -1

H = lambda name: (lambda it: it['k'] == 'p' and it['style'] == name)
i_theory = idx(lambda it: H('Heading 2')(it) and it['t'].startswith('1.1'))
i_prac = idx(lambda it: H('Heading 2')(it) and it['t'].startswith('1.2'))
i_meth = idx(lambda it: H('Heading 2')(it) and it['t'].startswith('1.3'))
i_gloss = idx(lambda it: H('Heading 2')(it) and it['t'].startswith('1.4'))
i_block2 = idx(lambda it: H('Heading 1')(it) and it['t'].startswith('II'))
i_tests = idx(lambda it: H('Heading 2')(it) and it['t'].startswith('2.3'))
i_block3 = idx(lambda it: H('Heading 1')(it) and it['t'].startswith('III'))

CODE_RE = re.compile(r'(<\/?[a-zA-Z!][^>]*>|^\s*def |print\(|^\s*for |^\s*if .*:$|SELECT |CREATE TABLE|\{\s*$|^\s*[.#]?[\w-]+\s*\{|@media|=>|function |console\.)', re.M)

def code_lang(t):
    if re.search(r'^\s*(def |for |while |if .*:$|print\(|import )', t, re.M): return 'python'
    if re.search(r'SELECT |CREATE TABLE|INSERT INTO', t): return 'sql'
    if re.search(r'<\/?[a-zA-Z!]', t): return 'html'
    if re.search(r'@media|\{[^}]*:[^}]*\}|^\s*[.#]?[\w-]+\s*\{', t, re.M): return 'css'
    if re.search(r'function |=>|console\.|let |const ', t): return 'js'
    return 'text'

def is_heading(t):
    return bool(re.match(r'^\d{1,2}\.\s+\S', t)) and len(t) < 110 and not re.search(r'[.?!:;]$', t)

def table_html(rows):
    if len(rows) == 1 and len(rows[0]) == 1:
        t = rows[0][0]
        first, _, rest = t.partition('\n')
        if re.match(r'^Назар аударыңыз', first):
            body = rest or first
            return '<div class="note"><b>⚠️ Назар аударыңыз!</b> ' + '<br>'.join(E(x) for x in body.split('\n') if x.strip()) + '</div>'
        if re.match(r'^Мысал', first):
            head = first
            if rest and CODE_RE.search(rest):
                return f'<div class="tip ex"><b>💡 {E(head)}</b><pre data-lang="{code_lang(rest)}">{E(rest)}</pre></div>'
            return '<div class="tip ex"><b>💡 ' + E(head) + '</b>' + ('<br>' + '<br>'.join(E(x) for x in rest.split('\n') if x.strip()) if rest else '') + '</div>'
        if CODE_RE.search(t) and '\n' in t:
            return f'<pre data-lang="{code_lang(t)}">{E(t)}</pre>'
        return '<div class="tip">' + '<br>'.join(E(x) for x in t.split('\n') if x.strip()) + '</div>'
    out = ['<div class="tbl-wrap"><table>']
    for i, r in enumerate(rows):
        tg = 'th' if i == 0 else 'td'
        out.append('<tr>' + ''.join(f'<{tg}>' + '<br>'.join(E(x) for x in c.split('\n')) + f'</{tg}>' for c in r) + '</tr>')
    out.append('</table></div>')
    return ''.join(out)

def render(seq):
    """Элементтер тізбегін HTML-ге айналдыру"""
    out, lst = [], None
    def close():
        nonlocal lst
        if lst:
            out.append(f'<{lst[0]}>' + ''.join(f'<li>{E(x)}</li>' for x in lst[1]) + f'</{lst[0]}>')
            lst = None
    for it in seq:
        if it['k'] == 't':
            close(); out.append(table_html(it['rows'])); continue
        t, st = it['t'], it['style']
        if 'List' in st:
            kind = 'ol' if 'Number' in st else 'ul'
            if not lst or lst[0] != kind:
                close(); lst = (kind, [])
            lst[1].append(t); continue
        close()
        m = re.match(r'^Тақырыптың жалғасы:\s*(.+)$', t)
        if m:
            out.append(f'<h2 class="cont">{E(m.group(1))}</h2>')
        elif is_heading(t):
            out.append('<h2>' + E(re.sub(r'^\d{1,2}\.\s+', '', t)) + '</h2>')
        else:
            out.append(f'<p>{E(t)}</p>')
    close()
    return '\n'.join(out)

# ---------- 1.1 Теория ----------
modules, lessons_by_code = [], {}
cur_mod = None
i = i_theory + 1
heads = [j for j in range(i_theory, i_prac) if H('Heading 3')(items[j])]
for j in range(i_theory + 1, i_prac):
    it = items[j]
    if it['k'] == 'p' and it['style'] == 'Normal' and re.match(r'^ОН 6\.\d\.\s', it['t']):
        m = re.match(r'^ОН (6\.\d)\.\s+(.+)$', it['t'])
        cur_mod = {'code': m.group(1), 'title': m.group(2).strip(), 'lessons': []}
        modules.append(cur_mod)

for hi, j in enumerate(heads):
    end = heads[hi + 1] if hi + 1 < len(heads) else i_prac
    # келесі ОН жолы бұл тақырыптың соңы
    seq = items[j + 1:end]
    seq = [x for x in seq if not (x['k'] == 'p' and re.match(r'^ОН 6\.\d\.\s', x['t']) and x['style'] == 'Normal')]
    m = re.match(r'^Тақырып (6\.\d\.\d)\.\s+(.+)$', items[j]['t'])
    code, title = m.group(1), m.group(2).strip()
    L = {'code': code, 'title': title, 'type': '', 'criterion': '', 'plan': [], 'theory': '', 'self': [], 'videos': [], 'resources': []}
    k = 0
    def text(x): return x['t'] if x['k'] == 'p' else ''
    # метадеректер
    while k < len(seq):
        t = text(seq[k])
        if t.startswith('Сабақ түрі:'): L['type'] = t.split(':', 1)[1].strip().rstrip('.')
        elif t.startswith('Бағалау критерийі:'): L['criterion'] = t.split(':', 1)[1].strip()
        elif t.startswith('Жоспар'):
            k += 1
            while k < len(seq) and re.match(r'^\d{1,2}\.\s', text(seq[k])) and text(seq[k]) != 'Оқу ақпараты':
                L['plan'].append(re.sub(r'^\d{1,2}\.\s+', '', text(seq[k]))); k += 1
            continue
        elif t == 'Оқу ақпараты':
            k += 1; break
        k += 1
    th = []
    while k < len(seq) and not text(seq[k]).startswith('Өзін-өзі бақылау'):
        th.append(seq[k]); k += 1
    L['theory'] = render(th)
    k += 1
    while k < len(seq) and not text(seq[k]).startswith('Бейнесабақтар'):
        t = text(seq[k])
        if t: L['self'].append(re.sub(r'^\d{1,2}\.\s+', '', t))
        k += 1
    k += 1
    while k < len(seq):
        x = seq[k]
        if x['k'] == 'p' and x['links']:
            t = x['t']
            mm = re.match(r'^(▶|•)\s*(Бейне|Ресурс)[^:]*:\s*(.+)$', t)
            name = (mm.group(3) if mm else t).strip()
            if t.startswith('▶'): L['videos'].append([name, x['links'][0]])
            else: L['resources'].append([name, x['links'][0]])
        k += 1
    mod = next(mm for mm in modules if code.startswith(mm['code'] + '.'))
    mod['lessons'].append(L)
    lessons_by_code[code] = L

# ---------- 1.2 Практикум ----------
pheads = [j for j in range(i_prac, i_meth) if H('Heading 3')(items[j])]
for hi, j in enumerate(pheads):
    end = pheads[hi + 1] if hi + 1 < len(pheads) else i_meth
    m = re.match(r'^(.+?№\d+)\.\s+Тақырып (6\.\d\.\d)', items[j]['t'])
    kind, code = m.group(1), m.group(2)
    P = {'kind': kind, 'goal': '', 'tools': '', 'levels': [], 'control': '', 'steps': [], 'report': ''}
    seq = items[j + 1:end]
    mode = None
    for x in seq:
        if x['k'] == 't':
            for r in x['rows']:
                if len(r) >= 2:
                    lvl = r[0].split('\n')[0].strip()
                    tasks = [re.sub(r'^\d\.\s*', '', s).strip() for s in r[1].split('\n') if s.strip()]
                    P['levels'].append([lvl, (r[0].split('\n')[1] if '\n' in r[0] else '').strip('() '), tasks])
            continue
        t = x['t']
        if t.startswith('Жұмыстың мақсаты:'): P['goal'] = t.split(':', 1)[1].strip()
        elif t.startswith('Құрал-жабдықтар:'): P['tools'] = t.split(':', 1)[1].strip()
        elif t.startswith('Бақылау сұрақтары'): mode = 'control'
        elif t.startswith('Жұмысты орындауға нұсқаулар'): mode = 'steps'
        elif t.startswith('Есеп беру нысаны:'): P['report'] = t.split(':', 1)[1].strip(); mode = None
        elif mode == 'control': P['control'] += (' ' if P['control'] else '') + t
        elif mode == 'steps': P['steps'].append(re.sub(r'^\d\)\s*', '', t))
    lessons_by_code[code]['practicum'] = P

# ---------- Глоссарий ----------
gloss = []
for x in items[i_gloss:i_block2]:
    if x['k'] == 't':
        for r in x['rows'][1:]:
            if len(r) >= 3: gloss.append([r[1], r[2]])

# ---------- ОН тесттері ----------
tests, keys, cur = {}, {}, None
seq = items[i_tests:i_block3]
pending = None
for x in seq:
    if x['k'] == 't':
        for r in x['rows'][1:]:
            mm = re.match(r'^ОН (6\.\d)', r[0])
            if mm and len(r) > 1:
                keys[mm.group(1)] = {int(a): b for a, b in re.findall(r'(\d+)\s*[–-]\s*([A-D])', r[1])}
        continue
    t = x['t']
    mm = re.match(r'^ОН (6\.\d)\.\s', t)
    if mm: cur = mm.group(1); tests[cur] = []; continue
    if cur is None: continue
    mq = re.match(r'^(\d{1,2})\.\s+(.+)$', t)
    if mq and not t.startswith('A)'):
        pending = {'n': int(mq.group(1)), 'q': mq.group(2).strip(), 'a': []}
        continue
    if pending and t.startswith('A)'):
        parts = re.split(r'\s*\b([A-D])\)\s*', ' ' + t)
        opts = {parts[i]: parts[i + 1].strip() for i in range(1, len(parts) - 1, 2)}
        pending['a'] = [opts.get(c, '') for c in 'ABCD']
        tests[cur].append(pending); pending = None
    if t.startswith('Тесттердің жауап'): cur = None

for c, qs in tests.items():
    for q in qs:
        q['c'] = 'ABCD'.index(keys[c][q['n']])
        del q['n']

# ---------- Бейне және презентация файлдары ----------
MOD_VIDEO = {
    '6.1': 'videos/on6-1.mp4?v=2', '6.2': 'videos/on6-2.mp4?v=2', '6.3': 'videos/on6-3.mp4?v=2', '6.4': 'videos/on6-4.mp4?v=2',
    '6.5': 'videos/on6-5.mp4?v=2', '6.6': 'videos/on6-6.mp4?v=2', '6.7': 'videos/on6-7.mp4?v=2'}
for m in modules:
    m['video'] = MOD_VIDEO[m['code']]
    pp = f"slides/ON_{m['code']}.pptx"
    m['pptx'] = pp if os.path.exists(os.path.join(ROOT, pp)) else ''

data = {'modules': modules, 'tests': tests, 'glossary': gloss}

# Мамандық пен нақты топ атаулары сайтта көрсетілмейді
def scrub(o):
    if isinstance(o, str):
        o = re.sub(r'Кәсіби бағыт\s*\(маркетинг\)\s*:', 'Кәсіби бағыт:', o)
        o = o.replace('ЕТ мамандығы – ', 'Информатика курсы – ')
        o = o.replace('Есептеу техникасы және ақпараттық желілер мамандығы туралы ақпарат', 'Колледждің оқу бағдарламалары туралы ақпарат')
        o = o.replace('6.4.11 тақырыбында', '6.4.2 тақырыбында')
        return re.sub(r'М-9-26-(\d)', r'ИНФ-\1', o)
    if isinstance(o, list): return [scrub(x) for x in o]
    if isinstance(o, dict): return {k: scrub(v) for k, v in o.items()}
    return o
data = scrub(data)
with open(os.path.join(ROOT, 'js', 'umk.js'), 'w', encoding='utf-8') as f:
    f.write('/* УМК «Информатика» мазмұны — tools/build.py арқылы УМК құжатынан автоматты құрылды. Қолмен өзгертпеңіз. */\n')
    f.write('window.UMK = ' + json.dumps(data, ensure_ascii=False, indent=1) + ';\n')

print('Модульдер:', len(modules), '| Тақырыптар:', sum(len(m['lessons']) for m in modules),
      '| Практикум:', sum(1 for m in modules for l in m['lessons'] if 'practicum' in l),
      '| Тест:', {k: len(v) for k, v in tests.items()}, '| Глоссарий:', len(gloss))
for m in modules:
    for l in m['lessons']:
        print(l['code'], len(l['theory']), 'h2:', l['theory'].count('<h2'), 'vid:', len(l['videos']), 'res:', len(l['resources']), 'lvl:', len(l.get('practicum', {}).get('levels', [])))
