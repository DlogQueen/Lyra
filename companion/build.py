from pathlib import Path
import sys
from tempfile import TemporaryDirectory
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
from build_journal import build
with TemporaryDirectory() as temp:
    f=Path(temp)/'journal.html'
    build(Path(sys.argv[1]),f)
    page=f.read_text()
def sub(a,b):
    global page
    assert page.count(a)==1,a
    page=page.replace(a,b)
sub('<div class="switcher">',(here/'home.html').read_text()+'<div class="switcher">')
sub('const vault=',(here/'policy.js').read_text()+(here/'pulse.js').read_text()+'\nconst vault=')
sub('genesis.lyra.journal.137.v1','genesis.lyra.companion.137.v1')
sub('async function commit(next)','async function commit(next,rows=trials)')
sub('version:1,lessons:next','version:1,lessons:next,trials:rows')
sub('original=raw;lessons=next','original=raw;lessons=next;trials=rows')
sub('if(obj.format!==vault||',"if(![vault,'genesis.lyra.journal.137.v1'].includes(obj.format)||")
sub('const restored=validate(JSON.parse(new TextDecoder().decode(plain)));','const payload=JSON.parse(new TextDecoder().decode(plain)),restored=validate(payload),history=readTrials(payload);')
sub('await commit(restored)','await commit(restored,history)')
sub('else lessons=restored','else {lessons=restored;trials=history}')
sub('notebook();pick(0);active()',"""notebook();pick(0);active();refresh(attempts().length?'Failed unlocks recorded on this device. See Lesson history for local timestamps.':'')""")
sub("notebook();$('word')","notebook();refresh('Lesson saved · '+names[note]);$('word')")
sub("a.download='Lyra-journal-'+lessons.length","a.download='Lyra-companion-'+Date.now()")
sub('Start a private journal','Start your sound lab')
sub('Sound journal / 01','G2 • Private companion')
sub('Every correction will keep the original lesson.','Or restore an encrypted Lyra Journal backup below before creating a new journal.')
sub('Choose a backup,','Choose a Journal or Companion backup,')
sub('f.size>12000000','f.size>25000000')
sub('Lyra • GENESIS Sound Journal','Lyra • Genesis Companion')
sub('boot();startSchool();setup()', 'boot();startSchool();setup();wirePulse()')
with Path(sys.argv[2]).open('x') as out:
    out.write(page)
