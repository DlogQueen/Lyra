const [choose,predictSwitch,evidence]=new Function(require('fs').readFileSync(__dirname+'/policy.js','utf8')+';return [choose,predictSwitch,evidence]')();
for(const interval of [0,24,1,2,5,-1,'false feedback']){
 const hits=[0,0,0,0];let neutral=0;
 for(let seed=1;seed<=20;seed++){
  let history=[],reverse=0;
  for(let i=0;i<240;i++){
   const bytes=require('crypto').createHash('sha256').update(seed+'/'+i).digest();
   const guess=bytes[0]&1;
   const correct=guess^(interval===-1?bytes[1]&1:interval==='false feedback'?0:interval?Math.floor(i/interval)%2:0);
   const reported=correct^Number(interval==='false feedback'&&i>=80&&i<120);
   const {action}=choose(history,guess),g4=evidence(history,guess);
   neutral+=Number(!g4.polarity);
   [guess^reverse,action,predictSwitch(history,guess).action,g4.action].forEach((a,j)=>hits[j]+=Number(a===correct));
   reverse=guess^reported;
   history.push({kind:'try',guess,action,target:1,actual:Number(action===reported)});
  }
 }
 console.log(interval,hits,neutral)
}
