"""Build a separate offline G0 seed-137 journal using an existing trained viewer."""
from pathlib import Path
import json, sys

ROOT = Path(__file__).resolve().parent

def build(viewer, target):
    data = viewer.read_text().split('const D=', 1)[1].split(';', 1)[0]
    if json.loads(data)['seed'] != 137:
        raise ValueError('Expected the G0 seed 137 viewer')
    page = (ROOT / 'observatory.html').read_text()
    def substitute(start, end, value=''):
        nonlocal page
        i = page.index(start)
        j = page.index(end, i)
        page = page[:i] + value + page[j:]

    substitute('<div class="switcher">', '<div class="switcher">', (ROOT/'journal.html').read_text())
    substitute('</main>', '</main>', '</div>')
    substitute('<button id="undo"', '<output id="count">')
    substitute('Saved in this browser', '<ol id="log">', """
    Latest 50 lessons shown. Backups include every saved lesson. Restore only into an empty journal location.
    </p><button id="save">Export encrypted backup</button>
    <details><summary>Failed unlocks on this device</summary>
    <p class="note">Last 50 attempts, local times only. This log can be cleared or changed in browser storage and stays outside backups.</p><p id="audit"></p></details>""")
    substitute('const key=', 'let lessons=')
    substitute('function snapshot()', 'function notebook()')
    substitute("$('status').textContent=persistent?", "$('log').replaceChildren", """$('status').textContent='Encrypted locally · Export after each session.';
 """)
    substitute('try{let raw=localStorage', 'notebook();pick(0);')
    substitute("$('nameIt').onsubmit", 'function tab(lab)')
    substitute('boot();startSchool()', '</script>', (ROOT/'journal.js').read_text())
    page = page.replace(',persistent=true','')
    page = page.replace('GENESIS Observatory','GENESIS Sound Journal')
    with target.open('x') as out:
        out.write(page.replace('/*DATA*/null',data))

if __name__ == '__main__':
    build(Path(sys.argv[1]), Path(sys.argv[2]))
