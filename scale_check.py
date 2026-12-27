"""Disposable widening check. No writes to the original model or journal."""
import lyra as core
import numpy as np
from pathlib import Path

def widen(w,n):
    # Replicate hidden units, dividing outgoing weights among their copies.
    a=np.arange(n)%len(w[1])
    b=np.arange(n)%len(w[3])
    middle=np.empty((n,n),'f')
    counts=np.bincount(a)[a]
    for i in range(0,n,256):
        middle[i:i+256]=w[2][a[i:i+256,None],b]/counts[i:i+256,None]
    return [w[0][:,a],w[1][a],middle,w[3][b],
            (w[4][b]/np.bincount(b)[b,None]).astype('f'),w[5].copy()]

if __name__=='__main__':
    with np.load(Path(__file__).parent/'release/weights.npz') as f:
        base=[f[k] for k in f.files]
    x,y,*_=core.samples(219,64,'novel')
    ref=core.probabilities(core.forward(base,x)[-1])
    train,labels,*_=core.samples(220,32,'train')
    for n in [2911,6814,11988]:
        w=widen(base,n)
        p=core.probabilities(core.forward(w,x)[-1])
        assert np.array_equal(p.argmax(1),ref.argmax(1)) and np.max(abs(p-ref))<1e-4
        # Break symmetry before a single optimizer step.
        w[1]+=np.random.default_rng(137).normal(0,1e-5,n)
        _,changes=core.update(w,train,labels,1e-5)
        assert all(np.isfinite(changes)) and min(changes)>0
        print(sum(t.size for t in w),np.max(abs(p-ref)),core.scores(w,x,y),flush=True)
        del w
