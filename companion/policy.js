// G2. Estimate each action's reward separately for each G0 prediction.
// No access to the switch position, correct answer or switch events.
function choose(history,guess){
 const value=[.5,.5],count=[0,0];
 for(const row of history){
  if(row.kind!=='try'||row.guess!==guess)continue;
  const a=row.action;
  value[a]+=.55*(Number(row.actual===row.target)-value[a]);
  count[a]++;
 }
 const action=!count[0]?0:!count[1]?1:Number(value[1]>value[0]);
 return {action,estimate:value[action]}
}

// Infer the mapping from binary feedback alone. Predict its next transition
// by majority over the last 16 transitions. Ties favor persistence.
function predictSwitch(history,guess){
 let last=0,changes=0;
 const rows=history.slice(-17);
 for(let i=0;i<rows.length;i++){
  const r=rows[i];
  const mapping=r.guess^r.action^Number(r.actual!==r.target);
  if(i && mapping!==last)changes++;
  last=mapping;
 }
 const alternate=changes*2>Math.max(0,rows.length-1);
 return {action:guess^last^Number(alternate),alternate};
}

// Compare lag hypotheses against past feedback. Each observation contributes
// once per hypothesis. Never sum correlated hypotheses as independent votes.
function evidence(history,guess){
 const bits=history.slice(-48).map(r=>r.guess^r.action^Number(r.actual!==r.target));
 let best=0,lag=0;
 for(let k=1;k<=8 && k<bits.length;k++){
  let sum=0;
  for(let i=k;i<bits.length;i++)sum+=bits[i]===bits[i-k]?1:-1;
  const score=sum/(bits.length-k+4);
  if(Math.abs(score)>Math.abs(best)){best=score;lag=k}
 }
 const direction=lag?best*(guess^bits.at(-lag)?1:-1):0;
 const support=bits.length-lag;
 const polarity=support>=4 && Math.abs(direction)>=.5?Math.sign(direction):0;
 return {action:polarity===0?guess:Number(polarity>0),polarity,support,lag,direction}
}
