const path=require('path');
const harness=require('fs').readFileSync(path.join(__dirname,'../test_journal.js'),'utf8').split('async function test()')[0];
eval(harness.replace(';return els', ';box.document.getElementById("clock");return els')+`
(async()=>{
 let ui=start(),e={preventDefault(){}};
 async function unlock(){ui.pass.value=ui.again.value='test-run-companion';await ui.enter.onsubmit(e)}
 await unlock();await ui.round.onclick();console.log(ui.updates.textContent);assert.equal(ui.runs.textContent,12);
 await ui.flip.onclick();await ui.step.onclick();console.log(ui.updates.textContent);assert.match(ui.updates.textContent,/miss/);
 ui=start();await unlock();await ui.round.onclick();console.log(ui.updates.textContent);assert.equal(ui.runs.textContent,25);
 assert.match(ui.updates.textContent,/12 of 12/);
 ui.clock.value='18:30';ui.calendar.onclick();assert.match(await backup.text(),/T183000/);
 ui.policy.value='g2';ui.policy.onchange();assert.equal(ui.runs.textContent,0);await ui.round.onclick();assert.equal(ui.runs.textContent,12);
 ui.policy.value='g3';ui.policy.onchange();assert.equal(ui.runs.textContent,0);await ui.round.onclick();assert.equal(ui.runs.textContent,12);
 ui.policy.value='g4';ui.policy.onchange();assert.equal(ui.runs.textContent,0);await ui.round.onclick();assert.equal(ui.runs.textContent,12);
 ui.save.onclick();storage={};ui=start();ui.file.files=[backup];await unlock();assert.equal(ui.runs.textContent,25);
 ui.policy.value='g2';ui.policy.onchange();assert.equal(ui.runs.textContent,12);
 ui.policy.value='g3';ui.policy.onchange();assert.equal(ui.runs.textContent,12);
 ui.policy.value='g4';ui.policy.onchange();assert.equal(ui.runs.textContent,12);
 console.log('Persistence, adaptation, calendar and restore passed')
})().catch(e=>{console.error(e);process.exitCode=1})
`)
