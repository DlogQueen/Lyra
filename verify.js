// Run exactly the inference code embedded in the offline viewer.
const fs=require('fs'),assert=require('assert');
const source=fs.readFileSync(process.argv[2]||'run/Lyra.html','utf8').split('<script>')[1].split('</script>')[0].split('\nboot()')[0]
eval(source+`
let biggest=0;
for(const r of D.records){
 for(let q of [0,1]){
 const out=infer(new Int16Array(bytes(r.pcm)),r.order,q).x,ref=q===r.query?r.logits:r.other;
 biggest=Math.max(biggest,...out.map((v,i)=>Math.abs(v-ref[i])));
 assert.equal(out.indexOf(Math.max(...out)),ref.indexOf(Math.max(...ref)))}
}
assert(biggest<0.0001);console.log('Verified',D.records.length*2,'predictions. Max score drift',biggest)
`)
