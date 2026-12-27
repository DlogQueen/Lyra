let trials=[];
function readTrials(data){
 const rows=data.trials??[];
 if(!Array.isArray(rows)||rows.length>12000)throw Error();
 for(const r of rows){
  if(!r||!Number.isSafeInteger(r.time)||typeof r.flipped!=='boolean')throw Error();
  if(r.kind==='switch')continue;
  if(![undefined,'g1','g2','g3','g4'].includes(r.mode)||r.kind!=='try'||![r.action,r.guess].every(i=>[0,1].includes(i))||
   ![r.target,r.actual].every(i=>[0,1,2,3].includes(i)))throw Error()
 }
 return rows
}
function practiceMode(){return ['g2','g3','g4'].includes($('policy').value)?$('policy').value:'g1'}
function trial(history,flipped){
 const mode=practiceMode();
 history=history.filter(r=>r.kind==='try'&&(r.mode||'g1')===mode);
 const target=Math.floor(Math.random()*4),other=(target+1+Math.floor(Math.random()*3))%4;
 const notes=Math.random()<.5?[target,other]:[other,target],order=Math.floor(Math.random()*2);
 const wave=new Int16Array([...tone(notes[order]),...tone(notes[1-order])]);
 const scores=[0,1].map(a=>soft(infer(wave,order,a).x,1)[target]);
 const guess=Number(scores[1]>scores[0]);
 const prev=history.findLast(r=>r.kind==='try');
 const reverse=prev?(prev.guess!==prev.action)!==(prev.actual!==prev.target):false;
 const learned=mode==='g4'?evidence(history,guess):mode==='g3'?predictSwitch(history,guess):mode==='g2'?choose(history,guess):null;
 const action=learned?learned.action:guess^Number(reverse);
 return {kind:'try',mode,polarity:learned?.polarity,support:learned?.support,lag:learned?.lag,estimate:learned?.estimate,time:Date.now(),target,guess,action,flipped,actual:notes[action^Number(flipped)]}
}
function describe(r){
 return r.kind==='switch'?'Switches '+(r.flipped?'reversed':'restored'):(r.mode||'g1').toUpperCase()+(r.mode==='g4'?(' · '+(r.polarity===0?'neutral, audio fallback':r.polarity>0?'+1':'−1')+' · '+r.support+' comparisons'):'')+' · '+verbs[r.action]+' → '+names[r.actual]+' · target '+names[r.target]+(r.actual===r.target?' ✓':' · miss')
}
function refresh(msg){
 const mode=practiceMode();
 $('modeInfo').textContent=mode==='g4'?'G4 · Checks recent outcomes for repeats. Neutral uses the original sound prediction.':mode==='g3'?'G3 scores only · Predicts repeats or reversals from recent feedback.':mode==='g2'?'G2 scores only · Earlier G2 attempts guide each choice. Expect exploratory misses.':'G1 scores only · A miss changes the next choice.';
 const all=trials.filter(r=>r.kind==='try'&&(r.mode||'g1')===mode),last=all.slice(-20);
 $('runs').textContent=all.length;
 $('rate').textContent=last.length?Math.round(100*last.filter(r=>r.actual===r.target).length/last.length)+'%':'—';
 $('vocab').textContent=names.filter((n,i)=>label(i)).length+'/4';
 $('wiring').textContent='Switches · '+(trials.at(-1)?.flipped?'Reversed':'Original');
 $('strip').replaceChildren();$('events').replaceChildren();
 for(let i=0;i<20;i++){
  const b=document.createElement('i'),r=last[i];b.className=r?r.actual===r.target?'hit':'miss':'';$('strip').append(b)
 }
 for(const r of trials.slice(-40).reverse()){
  const li=document.createElement('li');li.textContent=new Date(r.time).toLocaleString()+' · '+describe(r);$('events').append(li)
 }
 $('updates').textContent=msg||(trials.length?'Last saved · '+describe(trials.at(-1)):'Ready. Try one note or run a set of 12.')
}
async function practice(n){
 if(!secret||busy||locked)return;
 if(trials.length+(n||1)>12000){refresh('History full. Export your backup.');return}
 busy=true;$('policy').disabled=true;active();const rows=trials.slice(),flipped=!!rows.at(-1)?.flipped;
 try{
  if(!n)rows.push({kind:'switch',time:Date.now(),flipped:!flipped});
  for(let i=0;i<n;i++)rows.push(trial(rows,flipped));
  await commit(lessons,rows);
  const matches=n?rows.slice(-n).filter(r=>r.target===r.actual).length:0;
  refresh(n>1?'Saved · '+matches+' of '+n+' matched. '+(matches===n?'Try swapping the switches.':'Open recent activity to see each miss.'):describe(rows.at(-1)));
  if($('chime').checked&&n)playNote(rows.at(-1).actual)
 }catch{refresh('Practice could not finish. Check storage and reopen before retrying.')}
 finally{busy=false;$('policy').disabled=false}
}
function wirePulse(){
 $('policy').onchange=()=>refresh('Showing '+practiceMode().toUpperCase()+' results.');
$('step').onclick=()=>practice(1);$('round').onclick=()=>practice(12);
$('flip').onclick=()=>practice(0);$('exportAll').onclick=()=>$('save').click();
function reminder(now,time){
 const [h,m]=time.split(':').map(Number),when=new Date(now);when.setHours(h,m,0,0);
 if(when<=now)when.setDate(when.getDate()+1);
 const pad=n=>String(n).padStart(2,'0');
 const start=when.getFullYear()+pad(when.getMonth()+1)+pad(when.getDate())+'T'+pad(h)+pad(m)+'00';
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Genesis//Lyra//EN','BEGIN:VEVENT','UID:lyra-checkin-'+start+'@genesis.invalid','DTSTAMP:'+now.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+start,'DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:Lyra check-in','DESCRIPTION:Review progress and export a backup.','BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:Lyra check-in','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
$('calendar').onclick=()=>{
 if(!$('clock').value)return refresh('Choose a reminder time.');
 const a=document.createElement('a');a.download='Lyra-check-in.ics';
 a.href=URL.createObjectURL(new Blob([reminder(new Date(),$('clock').value)],{type:'text/calendar'}));a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
};
}
