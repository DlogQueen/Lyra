const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const page=fs.readFileSync(process.argv[2],'utf8');
const script=new vm.Script(page.split('<script>')[1].split('</script>')[0]);
let storage={}, approve=true, backup, reload=false, fail=false, timer;
function start(){
 const els={};
 function elem(){return {value:1,files:[],append(b){els[b.id]=b},click(){},add(){},replaceChildren(){},setAttribute(){},getContext(){return {clearRect(){},beginPath(){},lineTo(){},stroke(){}}}}}
 const box=vm.createContext({Option:class{},atob,btoa,crypto,TextEncoder,TextDecoder,Blob,URL:{createObjectURL(b){backup=b}},confirm:()=>approve,
 setTimeout:(fn,t)=>{if(t===300000)timer=fn},clearTimeout(){},location:{reload(){reload=true}},
 window:{crypto,addEventListener(){}},document:{getElementById(id){if(!els[id]){assert(page.includes('id="'+id+'"'),id);els[id]=elem()}return els[id]},createElement:elem},
 localStorage:{setItem(k,v){if(fail)throw Error();storage[k]=v},getItem(k){return storage[k]??null}}});
 script.runInContext(box);for(const id of ["pass","again"])box.document.getElementById(id);return els
}
async function test(){
 const phrase='test-only-secret!',e={preventDefault(){}};
 let ui=start();
 async function unlock(pass=phrase){ui.pass.value=pass;ui.again.value=pass;await ui.enter.onsubmit(e)}
 async function teach(word){ui.word.value=word;await ui.nameIt.onsubmit(e)}
 await unlock();assert.equal(ui.desk.hidden,false)
 await teach('rainfall');assert.equal(ui.tag0.textContent,'rainfall');
 approve=false;await teach('denied');assert.equal(ui.tag0.textContent,'rainfall');
 approve=true;await teach('moonlight');assert(ui.count.textContent.startsWith('2 lessons'));
 assert(!JSON.stringify(storage).includes('moonlight'));
 timer();assert(reload&&ui.desk.hidden);
 ui=start();await unlock('wrong-password');assert(ui.error.textContent.includes('Wrong'));
 await unlock();assert(!ui.audit.textContent.startsWith('No failed'));assert(ui.recover.hidden);
 ui.ask.onclick();assert(ui.why.textContent.includes('G0 predicted'));
 ui.save.onclick();storage={};ui=start();ui.file.files=[backup];await unlock();
 assert.equal(ui.tag0.textContent,'moonlight');assert(ui.count.textContent.startsWith('2 lessons'));
 fail=true;await teach('lost');assert.equal(ui.tag0.textContent,'moonlight');assert(ui.reply.textContent.includes('not saved'));
 fail=false;storage={};ui=start();let corrupt=JSON.parse(await backup.text());corrupt.data='AAAA'+corrupt.data.slice(4);
 ui.file.files=[new Blob([JSON.stringify(corrupt)])];await unlock();assert(ui.error.textContent.includes('damaged'));assert.deepEqual(storage,{});
 console.log('Journal checks passed in simulated DOM')
}
test().catch(e=>{console.error(e);process.exitCode=1})
