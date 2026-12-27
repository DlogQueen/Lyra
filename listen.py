"""Classify the sound of a queried switch from two local WAV demonstrations."""
import argparse
import wave
import lyra
from lyra import np


def read(path):
    with wave.open(str(path),'rb') as f:
        if f.getsampwidth()!=2 or f.getcomptype()!='NONE':
            raise ValueError("Use 16-bit PCM WAV")
        rate=f.getframerate()
        data=np.frombuffer(f.readframes(rate),dtype='<i2').reshape(-1,f.getnchannels()).mean(axis=1)
    if rate<2048 or len(data)<rate/8:
        raise ValueError("Need 125 ms or more at 2048 Hz or higher")
    # Accept only the four trained tones. This is a quality check, not a classifier.
    pcm=np.interp(np.arange(512)*rate/4096,np.arange(len(data)),data)
    if np.std(pcm)<10: raise ValueError('No clear audio detected')
    mag=np.abs(np.fft.rfft(pcm*np.hanning(512)))[:256]
    if min(abs(lyra.HZ-8*mag.argmax()))>12:
        raise ValueError('Use a steady C4, E4, G4 or C5 tone starting immediately')
    return mag/np.linalg.norm(mag)


def predict(checkpoint,tap,turn,query,temperature=1):
    with np.load(checkpoint,allow_pickle=False) as f:
        w=[f['arr_'+str(i)] for i in range(6)]
    x=np.r_[read(tap),read(turn),1,0,0,1,int(query=='tap'),int(query=='turn')]
    logits=lyra.forward(w,x[None,:].astype('f'))[-1]
    return dict(zip(lyra.NOTES,lyra.probabilities(logits,temperature)[0].tolist()))


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for k in ['checkpoint','tap','turn']: p.add_argument(k)
    p.add_argument('query',choices=lyra.ACTIONS)
    p.add_argument('--temperature',type=float,default=1)
    print(lyra.json.dumps(predict(**vars(p.parse_args())),indent=2))
