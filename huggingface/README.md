---
license: apache-2.0
tags:
- auditory-association
- research
- numpy
- experimental
---

# UNDERTOW · Lyra G0

**Written in Blood. Flowing Like Water.**

UNDERTOW is the research codename for the public GENESIS Lyra G0 auditory-association experiment, maintained by DlogQueen / ByteMeDevStudio.

## Scope

A CPU-only 998,444-parameter dense network predicts one of four pitch classes from two 125 ms synthesized auditory demonstrations and a switch query. It is not a language model or a general-purpose audio classifier.

## Recorded results

| Seed | Novel pair accuracy | Query hidden | Audio muted |
| --- | ---: | ---: | ---: |
| 137 | 98.83% | 51.43% | 25.00% |
| 42 | 98.31% | 48.96% | 25.00% |
| 7 | 98.31% | 53.13% | 25.00% |

The four ordered held-out pairs are (0,2), (1,3), (2,0), and (3,1). Each evaluation uses 768 generated trials. These are reported results from the public source, not a claim of independent replication. The deterministic comparator implemented in the source repository scored 768/768 (100%) on each of the same three simulator seeds, 50% with the query removed and 25% with audio removed. Its three unit tests passed. This is a new comparator run; the neural result was not rerun. Accuracy does not establish agency, consciousness, subjective experience, or superiority to a deterministic pitch-and-switch lookup.

## Reproduction

Source, license, evaluation record, and local run instructions: [public Lyra research repository](https://github.com/DlogQueen/Lyra).

```bash
git clone https://github.com/DlogQueen/Lyra.git
cd Lyra
python -m pip install -r requirements.txt
python lyra.py --out run --seed 137
LYRA_RUN=run python -m unittest -v
```

## Release status

This model repository is documentation-only until a verified public G0 checkpoint is uploaded. Do not infer model availability from this card. Private checkpoints, private research archives, or personal data are not part of this release.

## License

Apache-2.0; see the source repository for the full license.
