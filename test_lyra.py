import unittest, tempfile, wave, sqlite3, os
from pathlib import Path
import lyra, listen
from lyra import np


class TestLyra(unittest.TestCase):
    def test_split(self):
        for key in ['train','novel']:
            x,y,rows,pcm=lyra.samples(34,768,key)
            self.assertEqual(x.shape,(768,518))
            self.assertTrue(all(((a,b) in lyra.HOLD)==(key=='novel') for a,b,o,q in rows))
            self.assertTrue(all(row[row[3]]==answer for row,answer in zip(rows,y)))
            np.testing.assert_array_equal(np.bincount(y),[192]*4)

    def test_model(self):
        w=lyra.init(42)
        self.assertEqual(sum(a.size for a in w),998444)
        x,y,*_=lyra.samples(9,64,'train')
        before=lyra.scores(w,x,y)['loss']
        lyra.update(w,x,y,.12)
        self.assertLess(lyra.scores(w,x,y)['loss'],before)
        for a in w[::2]: self.assertTrue(np.isfinite(a).all())

    def test_temperature(self):
        z=np.array([[1,2,0,-2]])
        p=lyra.probabilities(z,.5)
        self.assertAlmostEqual(p.sum(),1)
        self.assertGreater(p.max(),lyra.probabilities(z,2).max())
        with self.assertRaises(ValueError): lyra.probabilities(z,0)

    def test_checkpoint(self):
        root=Path(os.environ.get('LYRA_RUN','release'))
        if not root.exists():self.skipTest('Set LYRA_RUN to a completed run')
        with tempfile.TemporaryDirectory() as temp:
            files=[Path(temp)/f'{i}.wav' for i in range(2)]
            with sqlite3.connect(f'file:{root}/memory.sqlite?mode=ro',uri=True) as db:
                row=db.execute('select pcm,tap,turn from episode where first_action=0 and tap=0 and turn=3 limit 1').fetchone()
                self.assertEqual(db.execute('select count(*) from episode').fetchone()[0],1536)
                self.assertEqual(db.execute('select count(*) from observation').fetchone()[0],1536*12)
            for i,file in enumerate(files):
                with wave.open(str(file),'wb') as f:
                    f.setparams((1,2,4096,512,'NONE',''))
                    f.writeframes(row[0][1024*i:1024*(i+1)])
            for i,q in enumerate(lyra.ACTIONS):
                p=listen.predict(root/'weights.npz',*files,q)
                self.assertEqual(max(p,key=p.get),lyra.NOTES[row[i+1]])
