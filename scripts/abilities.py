# /// script
# dependencies = ["pyyaml"]
# ///
"""Writes one page for each pathway and boon, src/content/docs/abilities/<id>.mdx, from the plugin's own texts.
Run it again after ability texts change; needs an up-to-date CircleOfImagination clone (development) beside this repo.

    npm run abilities
"""
import json, os, pathlib, re, sys
import yaml

ROOT = pathlib.Path(__file__).resolve().parents[1]
COI = pathlib.Path(os.environ.get('MYSTERRIA_HOME') or ROOT.parent) / 'CircleOfImagination' / 'src' / 'main'
OUT = ROOT / 'src' / 'content' / 'docs' / 'abilities'
OURS = yaml.safe_load((ROOT / 'scripts' / 'pathways.yml').read_text(encoding='utf-8'))
FAMILIES = [['fool', 'error', 'door'], ['sun', 'visionary', 'tyrant', 'tower', 'hanged'], ['darkness', 'death', 'giant'],
            ['priest', 'demoness'], ['hermit', 'paragon'], ['mother', 'moon'], ['abyss', 'chained'], ['emperor', 'justiciar']]
LEVELS = {1: 'Easy to learn', 2: 'Moderate', 3: 'Demanding'}
TAGS = {'pvp': 'PvP', 'pve': 'PvE'}

lang = {}
for line in (COI / 'resources' / 'lang' / 'lang.properties').read_text(encoding='utf-8').splitlines():
    if '=' in line and not line.startswith('#'):
        k, v = line.split('=', 1)
        lang[k.strip()] = v
info = yaml.safe_load((COI / 'resources' / 'pathway-info.yml').read_text(encoding='utf-8'))['pathways']


def text(key):
    if key not in lang:
        raise SystemExit(f'no text for {key}')
    return re.sub(r'\\([:=#!])', r'\1', lang[key]).strip()


def description(raw):
    """One paragraph, or a list when the game writes one line per button."""
    lines = [l.strip() for l in raw.split('\\n') if l.strip()]
    if len(lines) == 1:
        return lines[0]
    return '\n'.join('* ' + re.sub(r'^([A-Z][^:.]{2,45}):\s', r'**\1:** ', l) for l in lines)


def page(pid, sequences, boon):
    name, ours = text(f'{pid}.name'), OURS[pid]
    title = f'{name} Boon' if boon else f'{name} Pathway'
    top = max(sequences)
    bottom = min(sequences)
    kin = [p for f in FAMILIES if pid in f for p in f if p != pid]
    out = ['---', f'title: {json.dumps(title)}',
           f'description: {json.dumps(f"Every ability of the {title} on Mysterria in Epoch III, Sequence {top} to {bottom}, in the words of the game.")}',
           'sidebar:', f'  label: {json.dumps(name)}', '---', '', '{/* Written by scripts/abilities.py: do not edit by hand */}', '',
           "import {Figure} from '~/components/mdx';", f"import sigil from '~/assets/sigils/{pid}.webp';", '',
           f'<Figure src={{sigil}} alt="The emblem of the {title}" width={{160}} contain eager />', '', f'**{text(f"{pid}.summary") if f"{pid}.summary" in lang else ours["plays"]}**', '']
    if not boon:
        out += [ours['plays'], '', '| At a glance | |', '|--|--|', f'| Difficulty | {LEVELS[info[pid]["difficulty"]]} |',
                f'| Good for | {", ".join(TAGS.get(t, t.capitalize()) for t in info[pid]["tags"])} |', f'| Mark | {ours["mark"]} |',
                '| Neighbours | ' + (', '.join(f'[{text(f"{p}.name")}](/abilities/{p}/)' for p in kin) or 'None') + ' |', '',
                'Many attacks leave the **mark** above, and stronger abilities use it up for more. You can try any Sequence of this pathway for free. See [Becoming a Beyonder](/magic/becoming-a-beyonder/).', '']
    else:
        out += ([ours['plays'], ''] if f'{pid}.summary' in lang else []) + ['A boon is a second, smaller pathway. How to get one and make it stronger stands on the page [Boons](/magic/boons/).', '']
    for n in sorted(sequences, reverse=True):
        out += [f'## Sequence {n}: {text(f"{pid}.sequences.{n}")}', '']
        for a in sequences[n]:
            out += [f'### {text(f"{pid}.abilities.{a}.name")}', '', description(text(f'{pid}.abilities.{a}.description')), '']
    out += ['---', '', 'These are the texts of the game itself. Numbers can still change while the epoch is being balanced. If the page and the game disagree, the game is right.']
    (OUT / f'{pid}.mdx').write_text('\n'.join(out) + '\n', encoding='utf-8')
    return sum(map(len, sequences.values()))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    seen, total = set(), 0
    for f in sorted((COI / 'java').rglob('pathways/*/*/*Pathway.java')):
        source = f.read_text(encoding='utf-8')
        pid = re.search(r'super\s*\(\s*"([^"]+)"', source)
        if not pid:
            continue
        parts = re.split(r'\.sequence\((\d+)\)', source)
        sequences = {int(parts[i]): re.findall(r'\.ability\(\s*"([^"]+)"', parts[i + 1]) for i in range(1, len(parts), 2)}
        seen.add(pid[1])
        total += page(pid[1], sequences, f.parent.parent.name == 'outer')
    if seen != set(OURS):
        raise SystemExit(f'pathways.yml and the plugin disagree: {sorted(seen ^ set(OURS))}')
    print(f'{len(seen)} pages, {total} abilities')


if __name__ == '__main__':
    main()
