"""Maintain Steam CSS module hash mappings across client updates.

Usage:
  python3 classmap.py build   <STEAM_SRC> <THEME_DIR>
      Rebuild core/classmap.js class map and dev/classmap.json from active hashes.
  python3 classmap.py convert <THEME_DIR>
      Replace raw hash string literals in feature JS files with class map lookups:
      C.<Key> where the file destructures C, SE.C.<Key> otherwise.
  python3 classmap.py rehash  <NEW_STEAM_SRC> <THEME_DIR>
      Match recorded classes against new Steam bundles by module similarity and
      update hashes in core/classmap.js, CSS files, and dev/classmap.json.
  python3 classmap.py keep    <STEAM_SRC>
      Keep that build's stylesheets in dev/steam-css.zip (local only), for `follow` to compare
      with once Steam has replaced them. STEAM_SRC is a steamui folder.
  python3 classmap.py follow  <NEW_STEAM_SRC> <THEME_DIR> [--table=<JSON>] [--write]
      For a build without readable class names (ES modules, 11-character classes), where rehash
      finds no modules: match the recorded classes by their CSS rules (classmatch.py) against the
      kept stylesheets. A report only; --write updates the theme, dev/classmap.json and what's
      kept. Never --write before that build is the one people run. --table: Millennium's own class
      table (its repo's src/class_maps/<build>.json), for what the rules can't tell; where the two
      disagree, neither is taken.
"""
import collections
import json
import os
import re
import sys
import zipfile
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import steamclasses as sc

HERE = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(HERE, 'classmap.json')
KEPT = os.path.join(HERE, 'steam-css.zip')
# Same length range as steamclasses.HASH_RE, so every indexed class can be found in the theme
HASH = re.compile(r'(?<![\w$-])-?[_a-zA-Z][\w-]{16,26}(?![\w-])')
# `const { C } = SE` or a destructured `{ C, ... }` parameter: the file can use bare C.<Key>
C_BINDING = re.compile(r'[{,]\s*C\s*[,}]')
GENERIC = {
    'Container', 'Active', 'Name', 'Header', 'Icon', 'Label', 'Text', 'Title',
    'Hidden', 'Visible', 'Loading', 'Wrapper', 'Content', 'Selected', 'Disabled',
    'Rule', 'Body', 'Row', 'Button', 'Image', 'Item', 'fadein',
}
CORE_START = '  /* @classmap:start */'
CORE_END = '  /* @classmap:end */'

REGEX_BEFORE = set('(,=:[!&|?{};+-*%<>~^') | {
    'return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do',
}


def save(state):
    with open(STATE, 'w', encoding='utf-8') as f:
        mods_json = ',\n'.join(json.dumps(m) for m in state['modules'])
        classes_json = ',\n'.join(
            f'{json.dumps(h)}: {json.dumps(v)}' for h, v in sorted(state['classes'].items())
        )
        f.write(f'{{"modules": [\n{mods_json}\n],\n"classes": {{\n{classes_json}\n}}}}\n')


def js_files(theme):
    core_path = Path(theme) / 'core' / 'classmap.js'
    return sorted(str(p) for p in Path(theme).rglob('*.js') if p != core_path)


def css_files(theme):
    return sorted(str(p) for p in Path(theme).rglob('*.css'))


def module_list(mods, by, hashes):
    """Module key lists for the given hashes, numbered in first-use order."""
    modules, mod_id = [], {}

    def get_mod_id(h):
        idx = by[h][0]
        if idx not in mod_id:
            mod_id[idx] = len(modules)
            modules.append(sorted(mods[idx].keys()))
        return mod_id[idx]

    return modules, get_mod_id


def module_label(keys, name, taken=()):
    """Select a disambiguating prefix from sibling keys in the same CSS module."""
    candidates = [k for k in keys if k != name and k not in GENERIC and len(k) >= 5] or keys[:1]
    for key in candidates:
        if f'{key}_{name}' not in taken:
            return key
    return candidates[0]


def write_core_map(theme, keymap):
    path = Path(theme) / 'core' / 'classmap.js'
    src = path.read_text(encoding='utf-8')
    entries = [
        f"    {k}: '{h}',"
        for k, h in sorted(keymap.items(), key=lambda kv: kv[0].lower())
    ]
    block = '\n'.join([CORE_START, '  const C = {', *entries, '  };', CORE_END])
    start = src.index(CORE_START)
    end = src.index(CORE_END) + len(CORE_END)
    path.write_text(src[:start] + block + src[end:], encoding='utf-8')


def build(src, theme):
    mods, by = sc.index(src)
    used, css_used = set(), set()

    for f in js_files(theme) + [os.path.join(theme, 'core', 'classmap.js')]:
        if not os.path.exists(f):
            continue
        for h in HASH.findall(Path(f).read_text(encoding='utf-8')):
            if sc.is_hash(h) and h in by:
                used.add(h)

    for f in css_files(theme):
        for h in HASH.findall(Path(f).read_text(encoding='utf-8')):
            if sc.is_hash(h) and h in by and h not in used:
                css_used.add(h)

    core_path = os.path.join(theme, 'core', 'classmap.js')
    prior = {}
    if os.path.exists(core_path):
        prior = {
            h: k
            for k, h in re.findall(
                r"^\s+([\w$]+): '([^']+)',",
                Path(core_path).read_text(encoding='utf-8'),
                re.M,
            )
        }

    names = collections.defaultdict(set)
    for h in used:
        names[by[h][1]].add(h)

    key_of = {h: prior[h] for h in used if h in prior}
    taken = set(key_of.values())

    for name, hashes in names.items():
        for h in sorted(hashes):
            if h in key_of:
                continue
            mod_keys = sorted(mods[by[h][0]].keys())
            key = (
                name
                if len(hashes) == 1 and name not in taken
                else f'{module_label(mod_keys, name, taken)}_{name}'
            )
            base, suffix = key, 2
            while key in taken:
                key = f'{base}{suffix}'
                suffix += 1
            key_of[h] = key
            taken.add(key)

    modules, get_mod_id = module_list(mods, by, used | css_used)
    state = {'modules': modules, 'classes': {}}
    for h in sorted(used):
        state['classes'][h] = {'key': key_of[h], 'name': by[h][1], 'module': get_mod_id(h), 'core': True}
    for h in sorted(css_used):
        state['classes'][h] = {'key': None, 'name': by[h][1], 'module': get_mod_id(h), 'core': False}

    save(state)
    write_core_map(theme, {v['key']: h for h, v in state['classes'].items() if v['core']})
    print(f'{len(used)} core classes mapped, {len(css_used)} stylesheet-only classes indexed')
    return key_of


def skip_regex(src, pos):
    """Advance past a regex literal starting at src[pos] and return the next index."""
    idx, in_class = pos + 1, False
    while True:
        if src[idx] == '\\':
            idx += 2
            continue
        if src[idx] == '[':
            in_class = True
        elif src[idx] == ']':
            in_class = False
        elif src[idx] == '/' and not in_class:
            break
        idx += 1
    idx += 1
    while idx < len(src) and src[idx].isalpha():
        idx += 1
    return idx


def template_end(src, start):
    """Return the index of the closing backtick for the template literal at src[start]."""
    idx, depth, prev = start + 1, 0, '('
    while True:
        ch = src[idx]
        if not depth:
            if ch == '\\':
                idx += 2
                continue
            if src.startswith('${', idx):
                depth = 1
                prev = '('
                idx += 2
                continue
            if ch == '`':
                return idx
            idx += 1
            continue
        if ch in ' \t\r\n':
            idx += 1
            continue
        if ch in '\'"':
            idx += 1
            while src[idx] != ch:
                idx += 2 if src[idx] == '\\' else 1
            idx += 1
            prev = 'x'
            continue
        if ch == '`':
            idx = template_end(src, idx) + 1
            prev = 'x'
            continue
        if ch == '/' and prev in REGEX_BEFORE:
            idx = skip_regex(src, idx)
            prev = 'x'
            continue
        if ch == '{':
            depth += 1
        elif ch == '}':
            depth -= 1
            if not depth:
                idx += 1
                continue
        ident = re.match(r'[A-Za-z_$][\w$]*', src[idx:idx + 64])
        if ident:
            prev = ident.group(0)
            idx += len(prev)
            continue
        prev = ch
        idx += 1


def tokens(src):
    """Yield ('str' | 'tpl', start, end) spans for JS string and template literals."""
    idx, length, last = 0, len(src), '('
    while idx < length:
        ch = src[idx]
        if ch in ' \t\r\n':
            idx += 1
            continue
        if src.startswith('//', idx):
            nl = src.find('\n', idx)
            idx = length if nl < 0 else nl
            continue
        if src.startswith('/*', idx):
            idx = src.index('*/', idx) + 2
            continue
        if ch in '\'"':
            end = idx + 1
            while src[end] != ch:
                end += 2 if src[end] == '\\' else 1
            yield ('str', idx, end + 1)
            idx = end + 1
            last = 'x'
            continue
        if ch == '`':
            end = template_end(src, idx)
            yield ('tpl', idx, end + 1)
            idx = end + 1
            last = 'x'
            continue
        if ch == '/' and last in REGEX_BEFORE:
            idx = skip_regex(src, idx)
            last = 'x'
            continue
        ident = re.match(r'[A-Za-z_$][\w$]*', src[idx:])
        if ident:
            last = ident.group(0)
            idx += len(last)
            continue
        num = re.match(r'\d[\w.]*', src[idx:])
        if num:
            last = 'x'
            idx += len(num.group(0))
            continue
        last = ch
        idx += 1


def convert(theme):
    classes = json.loads(Path(STATE).read_text(encoding='utf-8'))['classes']
    keymap = {h: v['key'] for h, v in classes.items() if v.get('core', True)}
    total = 0

    for f in js_files(theme):
        src = Path(f).read_text(encoding='utf-8')
        ref = 'C.' if C_BINDING.search(src) else 'SE.C.'
        out, last, count = [], 0, 0
        for kind, start, end in tokens(src):
            lit = src[start:end]
            if not any(h in keymap for h in HASH.findall(lit)):
                continue
            body, quote = lit[1:-1], lit[0]
            if kind == 'str' and body in keymap:
                replacement = f'{ref}{keymap[body]}'
            elif kind == 'str':
                if '`' in body or '${' in body:
                    continue
                body = body.replace("\\'", "'") if quote == "'" else body.replace('\\"', '"')
                replacement = '`' + HASH.sub(
                    lambda m: '${' + ref + keymap[m.group(0)] + '}' if m.group(0) in keymap else m.group(0),
                    body,
                ) + '`'
            else:
                replacement = HASH.sub(
                    lambda m: '${' + ref + keymap[m.group(0)] + '}' if m.group(0) in keymap else m.group(0),
                    lit,
                )
            out.append(src[last:start])
            out.append(replacement)
            last = end
            count += 1
        out.append(src[last:])
        if count:
            Path(f).write_text(''.join(out), encoding='utf-8')
            print(f'{os.path.basename(f)}: {count} literals')
            total += count
    print(f'{total} total literals converted')


def rehash(new_src, theme):
    full = json.loads(Path(STATE).read_text(encoding='utf-8'))
    state, old_mods = full['classes'], full['modules']
    mods, by = sc.index(new_src)

    by_name = collections.defaultdict(list)
    for idx, mod in enumerate(mods):
        for key in mod:
            by_name[key].append(idx)

    moves, lost = {}, []
    for old_hash, info in state.items():
        if old_hash in by and by[old_hash][1] == info['name']:
            continue
        expected_keys = set(old_mods[info['module']])
        best_idx, best_score = None, 0.0
        for idx in by_name.get(info['name'], []):
            candidate_keys = set(mods[idx])
            score = len(expected_keys & candidate_keys) / max(1, len(expected_keys | candidate_keys))
            if score > best_score:
                best_idx, best_score = idx, score
        if best_idx is None or best_score < 0.5:
            lost.append((info['key'], old_hash))
            continue
        moves[old_hash] = mods[best_idx][info['name']]

    targets = [os.path.join(theme, 'core', 'classmap.js')] + sorted(css_files(theme)) + js_files(theme)
    for f in targets:
        src = Path(f).read_text(encoding='utf-8')
        updated = HASH.sub(lambda m: moves.get(m.group(0), m.group(0)), src)
        if updated != src:
            Path(f).write_text(updated, encoding='utf-8')
            print('updated', os.path.relpath(f, theme))

    missing_str = ', '.join(k or h for k, h in lost) or '-'
    print(f'{len(moves)} classes updated; {len(lost)} unresolved: {missing_str}')
    if not moves:
        return
    # Module key lists come from the new bundles, so the next rehash compares against them;
    # unresolved classes keep the lists they were recorded with
    classes = {moves.get(h, h): dict(v) for h, v in state.items()}
    modules, get_mod_id = module_list(mods, by, set(classes))
    for h, info in classes.items():
        if h in by:
            info['module'] = get_mod_id(h)
        else:
            modules.append(old_mods[info['module']])
            info['module'] = len(modules) - 1
    save({'modules': modules, 'classes': classes})


def keep(src):
    files = sorted(Path(src, 'css').glob('*.css'))
    if not files:
        sys.exit(f'no stylesheets in {Path(src, "css")}')
    with zipfile.ZipFile(KEPT, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in files:
            z.write(f, f.name)
    print(f'{len(files)} stylesheets kept')


def follow(new_src, theme, write, table=None):
    import classmatch

    if not os.path.exists(KEPT):
        sys.exit('no kept stylesheets: run `keep` on the build the theme was made for')
    with zipfile.ZipFile(KEPT) as z:
        old = [z.read(n).decode('utf-8') for n in z.namelist()]
    new = [f.read_text(encoding='utf-8') for f in sorted(Path(new_src, 'css').glob('*.css'))]
    state = json.loads(Path(STATE).read_text(encoding='utf-8'))
    still = set(classmatch.read(new)[0])
    pairs = classmatch.match(old, new)
    theirs = json.loads(Path(table).read_text(encoding='utf-8'))['map'] if table else {}
    moves, lost, odd = {}, [], {}
    for h in state['classes']:
        if h in still:
            continue
        mine = pairs[h][0] if h in pairs else None
        other = theirs.get(h) if theirs.get(h) in still else None
        if mine and other and mine != other:
            odd[h] = f' (rules: {mine}, table: {other})'
        if h not in odd and (mine or other):
            moves[h] = mine or other
        else:
            lost.append(h)

    targets = [Path(theme, 'core', 'classmap.js'), *map(Path, css_files(theme)), *map(Path, js_files(theme))]
    texts = {f: f.read_bytes().decode('utf-8') for f in targets}
    for h in sorted(lost, key=lambda h: (not state['classes'][h]['key'], state['classes'][h]['name'])):
        info = state['classes'][h]
        word = re.compile(rf'(?<![\w-]){re.escape(h)}(?![\w-])')
        key = info['key'] and re.compile(rf'\bC\.{re.escape(info["key"])}(?![\w$])')
        where = [
            f.relative_to(theme).as_posix() for f, text in texts.items()
            if f.name != 'classmap.js' and (word.search(text) or (key and key.search(text)))
        ]
        print(f'  {info["key"] or info["name"]} ({h}): {", ".join(where) or "core/classmap.js only"}{odd.get(h, "")}')
    print(f'{len(moves)} classes followed, {len(lost)} to find by hand')
    if not write:
        return
    if moves:
        # A class alone, never part of a longer name
        any_of = re.compile(r'(?<![\w-])(?:' + '|'.join(map(re.escape, moves)) + r')(?![\w-])')
        for f, text in texts.items():
            updated = any_of.sub(lambda m: moves[m.group(0)], text)
            if updated != text:
                f.write_bytes(updated.encode('utf-8'))
    state['classes'] = {moves.get(h, h): v for h, v in state['classes'].items()}
    save(state)
    keep(new_src)


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'build':
        build(sys.argv[2], sys.argv[3])
    elif cmd == 'convert':
        convert(sys.argv[2])
    elif cmd == 'rehash':
        rehash(sys.argv[2], sys.argv[3])
    elif cmd == 'keep':
        keep(sys.argv[2])
    elif cmd == 'follow':
        options = sys.argv[4:]
        table = next((o.partition('=')[2] for o in options if o.startswith('--table=')), None)
        follow(sys.argv[2], sys.argv[3], '--write' in options, table)
