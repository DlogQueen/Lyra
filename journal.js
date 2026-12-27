const vault='genesis.lyra.journal.137.v1', audit=vault+'.attempts';
let original,secret,salt,idle,busy=false,locked=false;
const enc=new TextEncoder();
function b64(buf){
 const a=new Uint8Array(buf); let s='';
 for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));
 return btoa(s)
}
const random=n=>crypto.getRandomValues(new Uint8Array(n));
async function derive(pass,salt){
 const material=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},material,
   {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function commit(next){
 const iv=random(12);
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},secret,enc.encode(JSON.stringify({version:1,lessons:next})));
 const raw=JSON.stringify({format:vault,salt:b64(salt),iv:b64(iv),data:b64(data)});
 if(locked||localStorage.getItem(vault)!==original)throw Error('Journal changed. Reload this page.');
 localStorage.setItem(vault,raw);
 original=raw;lessons=next
}
function lock(){
 locked=true;secret=null;lessons=[];$('desk').hidden=true;
 window.speechSynthesis?.cancel();location.reload()
}
function active(){
 if(!secret)return;
 clearTimeout(idle);idle=setTimeout(lock,300000)
}
function attempts(){
 try{return JSON.parse(localStorage.getItem(audit)||'[]').filter(Number.isSafeInteger)}
 catch{return []}
}
function setup(){
 try{
  if(!window.crypto?.subtle)throw Error();
  original=localStorage.getItem(vault);
 }catch{
  $('heading').textContent='Journal unavailable';
  $('hint').textContent='Open this file in a browser with local storage and Web Crypto enabled.';
  $('enter').hidden=$('recover').hidden=true;return
 }
 function mode(){
  const restore=$('file').files.length>0;
  $('recover').hidden=original!==null;
  $('repeat').hidden=original!==null||restore;
  $('heading').textContent=original!==null?'Welcome back':restore?'Restore your journal':'Start a private journal';
  $('hint').textContent=original!==null?'Unlock your sound lessons to continue.':restore?'Use the passphrase for this backup.':'Choose at least 12 characters. Every correction will keep the original lesson.';
  $('go').textContent=original!==null?'Unlock':restore?'Restore and unlock':'Create journal'
 }
 mode();$('file').onchange=mode;
 $('enter').onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  busy=true;$('go').disabled=true;$('error').textContent='';
  let msg='Could not open the journal. Check the file and available storage.';
  try{
   const pass=$('pass').value,f=$('file').files[0];
   if(pass.trim().length<12){msg='Use at least 12 characters.';throw Error()}
   if(f&&f.size>12000000)throw Error();
   const raw=original!==null?original:f?await f.text():null;
   if(raw===null){
    if(pass!==$('again').value){msg='Passphrases differ. Try again.';throw Error()}
    salt=random(16);secret=await derive(pass,salt);await commit([])
   }else{
    msg='Wrong passphrase or damaged journal. Saved lessons are unchanged.';
    const obj=JSON.parse(raw);
    if(obj.format!==vault||bytes(obj.salt).byteLength!==16||bytes(obj.iv).byteLength!==12)throw Error();
    salt=bytes(obj.salt);secret=await derive(pass,salt);
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(obj.iv)},secret,bytes(obj.data));
    const restored=validate(JSON.parse(new TextDecoder().decode(plain)));
    if(original===null){msg='Restore failed. Check available storage or reload.';await commit(restored)}
    else lessons=restored
   }
   $('pass').value=$('again').value='';$('gate').hidden=true;$('desk').hidden=false;
   $('audit').textContent=attempts().reverse().map(t=>new Date(t).toLocaleString()).join(' · ')||'No failed unlocks recorded.';
   notebook();pick(0);active()
  }catch{
   secret=null;$('error').textContent=msg;
   if(original!==null)try{localStorage.setItem(audit,JSON.stringify([...attempts(),Date.now()].slice(-50)))}
   catch{$('error').textContent+=' Attempt log unavailable.'}
  }finally{busy=false;$('go').disabled=false}
 };
 $('lock').onclick=lock;
 for(const ev of ['pointerdown','keydown','touchstart'])window.addEventListener(ev,active);
 window.addEventListener('storage',e=>{if(e.key===vault||e.key===null)lock()});
 window.addEventListener('pageshow',e=>{if(e.persisted)lock()});
 $('nameIt').onsubmit=async e=>{
  e.preventDefault();
  const word=$('word').value.trim(),note=selectedNote,old=label(note);
  if(!word||word.length>48||busy||!secret)return;
  if(lessons.length>=50000)return feedback('Journal full. Export your backup.');
  if(old===word)return feedback('Already learned this name.');
  if(!confirm(names[note]+' · '+(old?'Correct “'+old+'” to ':'Teach ')+'“'+word+'”? Earlier lessons stay in the journal.'))return;
  busy=true;$('school').inert=true;
  try{
   await commit([...lessons,{note,word,time:Date.now()}]);
   notebook();$('word').value='';feedback(names[note]+' → '+word,'Saved. Ask Lyra to recall it.',true)
  }catch{feedback('Lesson not saved.','Export your last saved backup. Check storage or reopen this file.')}
  finally{busy=false;$('school').inert=false}
 };
 $('save').onclick=()=>{
  if(!secret||busy)return;
  let a=document.createElement('a');a.download='Lyra-journal-'+lessons.length+'.json';
  a.href=URL.createObjectURL(new Blob([original],{type:'application/json'}));a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 };
}
boot();startSchool();setup()
