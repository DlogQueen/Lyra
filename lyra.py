"""GENESIS G0. A small auditory prediction experiment. CPU only."""
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import argparse, base64, json, sqlite3
from pathlib import Path
import numpy as np

NOTES = ['C4','E4','G4','C5']
HZ = np.array([261.63,329.63,392.,523.25])
ACTIONS = ['tap','turn']
SHAPE = (518,768,776,4)
HOLD = {(0,2),(1,3),(2,0),(3,1)}
PAIRS = [(a,b) for a in range(4) for b in range(4)]
N = 512
RATE = 4096


def samples(seed, count, split):
    """Two audible demonstrations plus an action query. No answer in input."""
    rng=np.random.default_rng(seed)
    pairs=[p for p in PAIRS if split=='all' or (p in HOLD)==(split=='novel')]
    grid=np.array([(a,b,o,q) for a,b in pairs for o in range(2) for q in range(2)])
    aboq=np.tile(grid, (count//len(grid)+1,1))[:count]
    rng.shuffle(aboq)
    a,b,o,q=aboq.T
    played=np.column_stack([np.where(o,b,a),np.where(o,a,b)])
    freq=HZ[played]+rng.uniform(-5,5,played.shape)
    phase=rng.uniform(0,2*np.pi,played.shape)
    times=np.arange(N)/RATE
    raw=np.sin(2*np.pi*freq[:,:,None]*times+phase[:,:,None])
    raw*=rng.uniform(.35,.8,played.shape)[:,:,None]
    raw+=rng.normal(0,.025,raw.shape)
    pcm=(np.clip(raw,-1,1)*32767).astype('<i2')
    spec=np.abs(np.fft.rfft(pcm*np.hanning(N),axis=2)[:,:,:256])
    spec/=np.maximum(np.linalg.norm(spec,axis=2,keepdims=True),1e-9)
    actions=np.eye(2)[np.column_stack([o,1-o,q])].reshape(count,6)
    x=np.column_stack([spec.reshape(count,-1),actions]).astype('f')
    y=np.where(q,b,a)
    return x,y,aboq,pcm


def init(seed):
    rng=np.random.default_rng(seed)
    weights=[]
    for i,j in zip(SHAPE,SHAPE[1:]):
        weights.extend([(rng.standard_normal((i,j))*np.sqrt(2/i)).astype('f'),np.zeros(j,'f')])
    return weights


def forward(w,x):
    h=[x]
    for i in (0,2,4):
        z=h[-1]@w[i]+w[i+1]
        h.append(np.maximum(z,0) if i<4 else z)
    return h


def probabilities(logits,temp=1):
    if temp<=0: raise ValueError('temperature must be positive')
    exp=np.exp((logits-logits.max(axis=1,keepdims=True))/temp)
    return exp/exp.sum(axis=1,keepdims=True)


def update(w,x,y,lr):
    h=forward(w,x)
    p=probabilities(h[-1])
    grad=p.copy()
    grad[np.arange(len(y)),y]-=1
    grad/=len(y)
    changes=[]
    for i in (4,2,0):
        layer=h[i//2]
        dw=layer.T@grad
        db=grad.sum(axis=0)
        if i: grad=(grad@w[i].T)*(layer>0)
        w[i]-=lr*dw
        w[i+1]-=lr*db
        changes.append(float(lr*np.linalg.norm(dw)))
    return p,changes[::-1]


def scores(w,x,y):
    p=probabilities(forward(w,x)[-1])
    return dict(accuracy=float((p.argmax(1)==y).mean()),
                loss=float(-np.log(np.maximum(p[np.arange(len(y)),y],1e-12)).mean()))


def archive(root,w,history,seed):
    np.savez(root/'weights.npz',*w)
    compact=[base64.b64encode(v.astype('<f4').tobytes()).decode() for v in w]
    clone=[np.frombuffer(base64.b64decode(b),'<f4').reshape(v.shape) for b,v in zip(compact,w)]
    x,y,rows,pcm=samples(seed+21,256,'all')
    h=forward(w,x)
    logits=forward(clone,x)[-1]
    records=[]
    for i,(a,b,o,q) in enumerate(rows.tolist()):
        alt=x[i:i+1].copy()
        alt[0,-2:]=alt[0,-2:][::-1]
        records.append(dict(order=o,query=q,pair=[a,b],answer=int(y[i]),
            pcm=base64.b64encode(pcm[i].tobytes()).decode(),
            logits=h[-1][i].tolist(),other=forward(w,alt)[-1][0].tolist(),
            active=[int((layer[i]>0).sum()) for layer in h[1:3]]))
    report=dict(seed=seed,params=sum(i.size for i in w),history=history,
                agreement=float((logits.argmax(1)==h[-1].argmax(1)).mean()))
    (root/'metrics.json').write_text(json.dumps(report,indent=2))
    data=dict(**report,records=records,model=compact,dims=SHAPE)
    page=Path(__file__).with_name('observatory.html').read_text()
    (root/'Lyra.html').write_text(page.replace('/*DATA*/null',json.dumps(data,separators=(',',':'))))


def run(root,seed=137,epochs=12):
    root=Path(root)
    root.mkdir(parents=True,exist_ok=False)
    w=init(seed)
    np.savez(root/'initial.npz',*w)
    rng=np.random.default_rng(seed+1)
    train=samples(seed+2,1536,'train')
    test=samples(seed+3,768,'novel')
    fresh=samples(seed+4,768,'train')
    history=[]
    with sqlite3.connect(root/'memory.sqlite') as db:
        db.execute('create table episode(id integer primary key, tap int, turn int, first_action int, query int, target int, pcm blob)')
        db.execute('create table observation(epoch int, batch int, episode int, prediction text, primary key(epoch,episode))')
        db.execute('create table updates(epoch int, batch int, change_l2 text)')
        x,y,rows,pcm=train
        db.executemany('insert into episode values(?,?,?,?,?,?,?)',
            ((i,*row,int(y[i]),pcm[i].tobytes()) for i,row in enumerate(rows.tolist())))
        for e in range(epochs+1):
            if e:
                # First exposure, then shuffled memory replay with the same sounds.
                for batch,ids in enumerate(rng.permutation(len(y)).reshape(-1,64)):
                    p,change=update(w,x[ids],y[ids],.12)
                    db.executemany('insert into observation values(?,?,?,?)',
                        ((e,batch,int(i),json.dumps(v)) for i,v in zip(ids,p.tolist())))
                    db.execute('insert into updates values(?,?,?)',(e,batch,json.dumps(change)))
                db.commit()
            blind=test[0].copy()
            blind[:,-2:]=0
            silent=test[0].copy()
            silent[:,:512]=0
            item=dict(epoch=e,seen=scores(w,*fresh[:2]),novel=scores(w,*test[:2]),
                      noQuery=scores(w,blind,test[1]),noAudio=scores(w,silent,test[1]))
            history.append(item)
            print(e,*(round(item[k]['accuracy'],3) for k in ['seen','novel','noQuery','noAudio']),flush=True)
            if e in (1,4,8): np.savez(root/f'epoch-{e}.npz',*w)
    db.close()
    archive(root,w,history,seed)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--out',default='run')
    parser.add_argument('--seed',default=137,type=int)
    parser.add_argument('--epochs',default=12,type=int)
    args=parser.parse_args()
    run(args.out,args.seed,args.epochs)
