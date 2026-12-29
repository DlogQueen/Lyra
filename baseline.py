"""UNDERTOW: deterministic, no-training comparator for Lyra G0.
Uses only the input vector, never target or simulator metadata.
"""
import argparse
import json
import numpy as np
from lyra import HZ, N, RATE, samples


def predict(x):
    """Detect the dominant frequency in each demonstration and select the query."""
    x = np.asarray(x)
    if x.ndim != 2 or x.shape[1] != 518:
        raise ValueError("expected an array of shape (n, 518)")
    spectra = x[:, :512].reshape(-1, 2, 256)
    peak_hz = spectra.argmax(axis=2) * RATE / N
    pitches = np.abs(peak_hz[..., None] - HZ).argmin(axis=2)
    action_ids = x[:, 512:516].reshape(-1, 2, 2).argmax(axis=2)
    query = x[:, 516:518].argmax(axis=1)
    # A missing query defaults to the first demonstration, not its label.
    choose_second = (action_ids[:, 1] == query) & x[:, 516:518].any(axis=1)
    return pitches[np.arange(len(x)), choose_second.astype(int)]


def evaluate(seed):
    x, y, _, _ = samples(seed + 3, 768, "novel")
    no_query = x.copy()
    no_query[:, 516:518] = 0
    no_audio = x.copy()
    no_audio[:, :512] = 0
    def result(inputs):
        correct = int(np.sum(predict(inputs) == y))
        return {"correct": correct, "total": len(y), "accuracy": correct / len(y)}
    return {"seed": seed, "novel": result(x), "noQuery": result(no_query),
            "noAudio": result(no_audio)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seeds", nargs="+", type=int, default=[137, 42, 7])
    args = parser.parse_args()
    print(json.dumps([evaluate(seed) for seed in args.seeds], indent=2))


if __name__ == "__main__":
    main()
