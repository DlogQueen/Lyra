const fs=require('fs');
const [choose,predictSwitch]=new Function(fs.readFileSync(__dirname+'/policy.js','utf8')+';return [choose,predictSwitch]')();
const assert=require('node:assert/strict');
for(const interval of [0,24,1,2,-1]){
 let hits=[0,0,0,0];
 for(let seed=1;seed<=20;seed++){
  let state=seed,history=[],reverse=0;
  for(let i=0;i<240;i++){
   state=(Math.imul(1664525,state)+1013904223)>>>0;
   const guess=state>>>31,correct=guess^(interval===-1?(state>>>19&1):interval?Math.floor(i/interval)%2:0);
   const {action}=choose(history,guess);
   const g1=guess^reverse;
   [guess,g1,action,predictSwitch(history,guess).action].forEach((a,j)=>hits[j]+=Number(a===correct));
   if(g1!==correct)reverse^=1;
   history.push({kind:'try',guess,action,target:1,actual:Number(action===correct)});
  }
 }
 console.log('Swap interval',interval,'G0 G1 G2 G3 hits / 4800',hits);
 if(interval===1)assert.equal(hits[3],4780);
 if(!interval)assert.equal(hits[3],4800);
 if(!interval)assert.equal(hits[2],4760);
 if(interval===24)assert(hits[2]>hits[0]);
}
