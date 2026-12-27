from scale_check import core,np,Path,widen
with np.load(Path(__file__).parent/'release/weights.npz') as f:
    base=[f[k] for k in f.files]
x,y,*_=core.samples(888,768,'novel')
t,z,*_=core.samples(111,768,'train')
for n in [0,2911]:
    w=widen(base,n) if n else [a.copy() for a in base]
    if n:w[1]+=np.random.default_rng(137).normal(0,1e-5,n)
    print(n,'before',core.scores(w,x,y),flush=True)
    for i in range(0,len(t),64):
        core.update(w,t[i:i+64],z[i:i+64],.005)
    print(n,'after',core.scores(w,x,y),flush=True)
