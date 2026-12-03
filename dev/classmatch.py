"""Match Steam's hashed classes between two client builds by their CSS rules alone, for a build whose
bundles hold no readable class names (classmap.py `follow` uses it).

A class is told by the rules it appears in: the selector with every hashed class blanked, and each
declaration. Rare traits count for more. The classes told apart for certain then name themselves in
the others' selectors and neighbours (a CSS module's classes keep their order in the stylesheet), and
the rest are matched again with that, until nothing new is found. What stays ambiguous is left out.
"""
import collections
import math
import re

import steamclasses as sc

COMMENT = re.compile(r'/\*.*?\*/', re.S)
TOKEN = re.compile(r'(?<![\w-])-?[_A-Za-z][\w-]{8,26}(?![\w-])')
# The newer builds' classes, as the web pages': 11 characters and a trailing '-'
SHORT = re.compile(r'^-?[_A-Za-z0-9][\w-]{9,11}-$')
PREFIXED = re.compile(r'^-(webkit|moz|ms|o)-')
HEX = re.compile(r'#([0-9a-f]{3,8})\b', re.I)
RGB = re.compile(r'rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)')
NAMED = {'white': '#fff', 'black': '#000', 'transparent': '#0000'}
SIDES = ('top', 'right', 'bottom', 'left')

SURE = 0.55  # a match at least this alike...
MARGIN = 0.12  # ...and this much more alike than the next
LOOSE = 0.4  # enough for the only class left between two matched ones
ROUNDS = 12


def is_class(name):
    return bool(SHORT.match(name) and re.search(r'[A-Z\d]', name)) or sc.is_hash(name)


def colour(value):
    """One spelling for a colour: the builds' minifiers write them differently."""
    def from_hex(m):
        h = m.group(1).lower()
        if len(h) in (3, 4):
            h = ''.join(c * 2 for c in h)
        if len(h) not in (6, 8):
            return m.group(0)
        alpha = int(h[6:], 16) / 255 if len(h) == 8 else 1
        return f'C({int(h[:2], 16)},{int(h[2:4], 16)},{int(h[4:6], 16)},{alpha:.1f})'

    def from_rgb(m):
        a = m.group(4) or '1'
        alpha = float(a[:-1]) / 100 if a.endswith('%') else float(a)
        return f'C({float(m.group(1)):.0f},{float(m.group(2)):.0f},{float(m.group(3)):.0f},{alpha:.1f})'

    value = re.sub(r'(?<![\w-])(white|black|transparent)(?![\w-])', lambda m: NAMED[m.group(1)], value)
    return RGB.sub(from_rgb, HEX.sub(from_hex, value))


def plain(value):
    value = TOKEN.sub(lambda m: '#' if is_class(m.group(0)) else m.group(0), value)
    value = colour(value.strip().lower())
    value = re.sub(r'url\([^)]*\)', 'url', value)
    value = re.sub(r'(?<![\w.])0(px|em|rem|%|s|ms|deg)(?!\w)', '0', value)
    value = re.sub(r'(?<!\d)0\.(\d)', r'.\1', value)
    value = re.sub(r'(\d+)ms\b', lambda m: f'{int(m.group(1)) / 1000:g}s'.replace('0.', '.'), value)
    return re.sub(r'\s*([,()/*+>])\s*', r'\1', re.sub(r'\s+', ' ', value))


def declarations(body):
    """The longhands a rule sets, as far as the two minifiers fold them differently."""
    out = set()
    depth = start = 0
    parts = []
    for i, ch in enumerate(body):
        depth += (ch == '(') - (ch == ')')
        if ch == ';' and not depth:
            parts.append(body[start:i])
            start = i + 1
    parts.append(body[start:])
    for part in parts:
        name, colon, value = part.partition(':')
        name = name.strip().lower()
        if not colon or PREFIXED.match(name):
            continue
        value = plain(value)
        if name in ('margin', 'padding', 'inset') and '(' not in value:
            v = value.replace(' !important', '').split(' ')
            v = (v * 4)[:4] if len(v) < 3 else (v + [v[1]])[:4]
            for side, val in zip(SIDES, v):
                out.add(f'{side if name == "inset" else f"{name}-{side}"}:{val}')
        else:
            out.add(f'{"background" if name == "background-color" else name}:{value}')
    return out


def rules(text):
    """(selector, body) of every style rule, at-rules opened up, keyframes skipped."""
    text = COMMENT.sub('', text)
    pos, stack = 0, []
    for m in re.finditer(r'[{}]', text):
        chunk = text[pos:m.start()]
        pos = m.end()
        if m.group(0) == '{':
            stack.append(chunk.rpartition(';')[2].strip())
            continue
        head = stack.pop() if stack else ''
        if head.startswith('@') or any('keyframes' in h for h in stack):
            continue
        yield head, chunk


def selectors(head):
    depth = start = 0
    for i, ch in enumerate(head):
        depth += (ch in '([') - (ch in ')]')
        if ch == ',' and not depth:
            yield head[start:i]
            start = i + 1
    yield head[start:]


def read(texts):
    """{class: [(selector tokens, declarations)]} and the classes in order of appearance."""
    uses, order = collections.defaultdict(list), {}
    for text in texts:
        for head, body in rules(text):
            decls = declarations(body)
            for sel in selectors(head):
                sel = re.sub(r'\s*([>+~])\s*', r'\1', re.sub(r'\s+', ' ', sel.strip())).replace('::', ':')
                names = [m for m in TOKEN.findall(sel) if is_class(m)]
                for name in dict.fromkeys(names):
                    order.setdefault(name, len(order))
                    uses[name].append((sel, decls))
    return uses, sorted(order, key=order.get)


def traits(uses, order, known):
    """Each class's traits; `known` names the classes already matched, the same on both sides."""
    found = {}
    place = {name: i for i, name in enumerate(order)}
    for name, where in uses.items():
        mine = set()
        for sel, decls in where:
            shape = TOKEN.sub(
                lambda m: '@' if m.group(0) == name else known.get(m.group(0), '#') if is_class(m.group(0)) else m.group(0),
                sel,
            )
            mine.add(shape)
            mine.update((shape, d) for d in decls)
            for other in TOKEN.findall(sel):
                if other != name and other in known:
                    mine.add(('with', known[other]))
        i = place[name]
        for step in (1, 2):
            for at, side in ((i - step, '<'), (i + step, '>')):
                if 0 <= at < len(order) and order[at] in known:
                    mine.add((side, step, known[order[at]]))
        found[name] = mine
    return found


def match(old_texts, new_texts, anchors=None):
    """{old class: (new class, likeness)}; `anchors` are pairs known some other way."""
    (old_uses, old_order), (new_uses, new_order) = read(old_texts), read(new_texts)
    pairs = {o: (n, 1.0) for o, n in (anchors or {}).items()}
    for _ in range(ROUNDS):
        old_known = {o: f'={o}' for o in pairs}
        new_known = {n: f'={o}' for o, (n, _) in pairs.items()}
        old_traits = traits(old_uses, old_order, old_known)
        new_traits = traits(new_uses, new_order, new_known)
        holders = collections.defaultdict(list)
        for name, mine in new_traits.items():
            for t in mine:
                holders[t].append(name)
        counts = collections.Counter(t for mine in old_traits.values() for t in mine)
        total = len(old_traits) + len(new_traits)
        weight = {t: math.log(total / (counts[t] + len(holders.get(t, ())))) for t in set(counts) | set(holders)}
        size_old = {n: sum(weight[t] for t in mine) for n, mine in old_traits.items()}
        size_new = {n: sum(weight[t] for t in mine) for n, mine in new_traits.items()}

        ranked, best_for = {}, collections.defaultdict(list)
        for name, mine in old_traits.items():
            if name in pairs:
                continue
            shared = collections.Counter()
            for t in mine:
                held = holders.get(t, ())
                if len(held) <= 400:  # a trait this common tells nothing apart
                    for other in held:
                        if other not in new_known:
                            shared[other] += weight[t]
            scores = sorted(
                ((2 * s / (size_old[name] + size_new[other]), other) for other, s in shared.most_common(30)),
                reverse=True,
            )
            if scores:
                ranked[name] = scores
                best_for[scores[0][1]].append((scores[0][0], name))
        fresh = {}
        for other, claims in best_for.items():
            claims.sort(reverse=True)
            likeness, name = claims[0]
            second = max(ranked[name][1][0] if len(ranked[name]) > 1 else 0, claims[1][0] if len(claims) > 1 else 0)
            if likeness >= SURE and likeness - second >= MARGIN:
                fresh[name] = (other, likeness)
        if not fresh:
            break
        pairs.update(fresh)
    pairs.update(between(old_order, new_order, pairs, old_traits, new_traits))
    return pairs


def between(old_order, new_order, pairs, old_traits, new_traits):
    """The one class left on each side between two matched neighbours, if their rules agree at all."""
    place = {name: i for i, name in enumerate(new_order)}
    taken = {n for n, _ in pairs.values()}
    found = {}
    for i in range(1, len(old_order) - 1):
        before, name, after = old_order[i - 1:i + 2]
        if name in pairs or before not in pairs or after not in pairs:
            continue
        a, b = place.get(pairs[before][0]), place.get(pairs[after][0])
        if a is None or b != a + 2 or new_order[a + 1] in taken:
            continue
        mine, its = old_traits[name], new_traits[new_order[a + 1]]
        likeness = 2 * len(mine & its) / (len(mine) + len(its))
        if likeness >= LOOSE:
            found[name] = (new_order[a + 1], likeness)
    return found
