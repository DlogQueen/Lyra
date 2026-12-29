import unittest
import numpy as np
from baseline import evaluate, predict
from lyra import samples

class TestBaseline(unittest.TestCase):
    def test_held_out(self):
        for seed in (137, 42, 7):
            with self.subTest(seed=seed):
                result = evaluate(seed)
                self.assertEqual(result["novel"]["total"], 768)
                self.assertEqual(result["novel"]["correct"], 768)
                self.assertEqual(result["noQuery"]["correct"], 384)
                self.assertEqual(result["noAudio"]["correct"], 192)

    def test_demonstration_order(self):
        x, _, _, _ = samples(140, 768, "novel")
        swapped = x.copy()
        swapped[:, :256], swapped[:, 256:512] = x[:, 256:512], x[:, :256]
        swapped[:, 512:514], swapped[:, 514:516] = x[:, 514:516], x[:, 512:514]
        np.testing.assert_array_equal(predict(x), predict(swapped))

    def test_invalid_shape(self):
        with self.assertRaises(ValueError):
            predict(np.zeros((2, 12)))

if __name__ == "__main__":
    unittest.main()
