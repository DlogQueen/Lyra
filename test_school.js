const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const page=fs.readFileSync(process.argv[2]||'run/Lyra.html','utf8');
const script=new vm.Script(page.split('<script>')[1].split('</script>')[0]);
let storage={};
function start(){
 let els={};
 function elem(){return {value:1,append(b){els[b.id]=b},add(){},replaceChildren(){},setAttribute(){},getContext(){return {clearRect(){},beginPath(){},lineTo(){},stroke(){}}}}}
 const box=vm.createContext({atob,Option:class{},window:{},document:{getElementById(id){if(!els[id]){assert(page.includes('id="'+id+'"'),id);els[id]=elem()}return els[id]},createElement:elem},localStorage:{setItem(k,v){storage[k]=v},getItem(k){return storage[k]}}});
 script.runInContext(box);
 return els
}
async function test(){
 let ui=start()
 function teach(v){ui.word.value=v;ui.nameIt.onsubmit({preventDefault(){}})}
 teach('rain');let saved=Object.values(storage)[0];teach('ocean');assert.equal(ui.tag0.textContent,'ocean')
 ui.undo.onclick();assert.equal(ui.tag0.textContent,'rain')
 ui=start();assert.equal(ui.tag0.textContent,'rain')
 ui.ask.onclick();assert(ui.why.textContent.includes('G0 predicted'))
 ui.labTab.onclick();assert.equal(ui.lab.hidden,false);ui.teachTab.onclick()
 ui.undo.onclick();assert.equal(ui.tag0.textContent,'Unnamed')
 await ui.backup.onchange({target:{files:[{text:async()=>saved}]}})
 assert.equal(ui.tag0.textContent,'rain')
 console.log('Lesson, correction, undo, reload, query, tab and restore passed in simulated DOM')
}
test().catch(e=>{console.error(e);process.exitCode=1})
