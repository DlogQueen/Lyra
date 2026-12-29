# GENESIS · Lyra

**Research codename: UNDERTOW**  
*Written in Blood. Flowing Like Water.*

**Lesson 01 — The music box**  
DlogQueen · ByteMeDevStudio

If two switches change their sounds in every new room, can a learner predict which sound will return after hearing each switch once?

Lyra G0 is an offline auditory association experiment. Its 998,444 trainable parameters start at random. The only training material is synthesized here. No external teacher, API key, microphone, avatar or GPU is required.

## Reproduce the first run

Use Python 3.10+ and NumPy. Tested with Python 3.12 and NumPy 2.3.5. From the source directory run the following in a shell.

    python -m pip install -r requirements.txt
    python lyra.py --out run --seed 137
    LYRA_RUN=run python -m unittest -v
    node verify.js run/Lyra.html

The last check is optional and needs Node 18+. Open run/Lyra.html locally in a browser with JavaScript enabled. It contains the trained network. Use a fresh output directory for each run to protect existing records. A packaged release also includes a ready-to-open Lyra.html and the release/ checkpoints. The source template observatory.html needs the export step.

## A first reader to share aloud

**Tap. A little sound. Turn. Another sound. Tap again. Which sound comes back?**

1. Play the two notes in order. Before looking at the answer, predict the next note yourself.
2. Change the query and keep the audio fixed. Does the prediction follow the requested switch?
3. Reverse the demonstrations. Then give both switches the same pitch. What changes?
4. Find a mistake by selecting another trial. Compare a cool sample with a warm one. Sampling changes the draw while training changes weights.

This is a script for the human teacher. Lyra receives audio and action codes. She cannot read that paragraph or understand spoken instructions yet.

## What the model sees

For each trial the simulator assigns each of two switches one of four pitches. Both play once in randomized order. Each clip has 512 noisy PCM samples at 4,096 Hz with randomized phase, amplitude and up to 5 Hz pitch variation. The input combines two 256-bin normalized Hann-window spectra, two one-hot switch identifiers and a one-hot query. Tap and turn are IDs. Pitch names label the four supervised output classes.

A dense 518 → 768 → 776 → 4 network uses two ReLU layers and softmax cross-entropy. SGD uses batches of 64 and a learning rate of 0.12. The first pass exposes the model to 1,536 trials. Eleven shuffled replay passes reuse them. Current context is two demonstrations long. Archived episodes can be replayed during training. No retrieval takes place during inference.

## Evidence and limits

Four ordered pitch pairs are held out throughout training. Using zero-based indices in the order C4, E4, G4, C5 these are (0,2), (1,3), (2,0), (3,1). The evaluation has 768 balanced trials per split. Seen pairs use fresh waveforms too. Query-hidden and audio-muted controls remove the corresponding input fields at evaluation. The 256 replay examples mix all pairs and are separate from the score calculation.

| Seed | Held-out accuracy after pass 12 | Query hidden | Audio muted |
| --- | ---: | ---: | ---: |
| 137 | 98.8% | 51.4% | 25.0% |
| 42 | 98.3% | 49.0% | 25.0% |
| 7 | 98.3% | 53.1% | 25.0% |

See results.json for the measurements. The task has only 16 possible mappings and four known pitches. Evaluation is monitored across passes. These are exploratory results. Accuracy measures short-context association under this simulator. It cannot establish causal reasoning, language ability, subjective experience or self-awareness. A simple lookup rule with pitch detection can also solve this task. The new UNDERTOW control below directly tests that comparator. Matched externally triggered sounds remain the next experiment before drawing conclusions about agency.

## UNDERTOW — deterministic comparator (2026-12-29)

The no-training comparator reads the same 518-feature input as the network. It estimates each pitch from the dominant spectral bin and uses the action identifiers to select the queried demonstration. It uses neither labels nor simulator metadata for prediction.

| Seed | Lyra G0 (recorded) | Deterministic comparator (retested) | Comparator query hidden | Comparator audio muted |
| --- | ---: | ---: | ---: | ---: |
| 137 | 98.83% | 100% (768/768) | 50% | 25% |
| 42 | 98.31% | 100% (768/768) | 50% | 25% |
| 7 | 98.31% | 100% (768/768) | 50% | 25% |

The comparator was run with NumPy 2.3.5 against the original simulator; its three unit tests passed (including demonstration order invariance). Neural results are taken from the existing `results.json`, not rerun in this update. The comparator's missing-query policy selects the first demonstration; the missing-audio policy returns the first pitch class. Those are explicit fallback policies, not learned behavior.

```sh
python baseline.py
python -m unittest -v test_baseline
```

See `baseline_results.json` for the new measurements. The deterministic control outperforms the reported neural results on this limited synthetic task. This does not invalidate the trained association, but it removes any justification for claiming the neural method is necessary or superior here. Novel evidence requires harder tasks and matched causal controls.

The proposed [Hugging Face model card](huggingface/README.md) is staged in this source repository separately from any released weights.

## Inspect the record

- memory.sqlite stores raw demonstrations, action order, targets, prediction probabilities before each update and layer weight-change norms. Join observation.episode to episode.id and use epoch and batch to join updates. This is a behavioral and numerical record, not a transcript of thoughts.
- initial.npz, epoch-1.npz, epoch-4.npz, epoch-8.npz and weights.npz preserve development. metrics.json stores evaluation by pass. Use a new folder to retrain or reproduce a run.
- To try your own clean 16-bit PCM WAV tones, start each file directly on a sustained C4, E4, G4 or C5 lasting at least 125 ms. Run the command below. Only the first 125 ms is used. Resampling is basic and high frequencies can alias.

    python listen.py run/weights.npz tap.wav turn.wav turn

The archive stays local. No cloud sync, scheduled runtime, continuous recording, online updates, or external services are enabled. Do not commit recordings or private archives. Future avatars can supply the two sound buffers and action identifiers through the same inference interface.

## Teach Lyra
In the same offline viewer, select a pitch, type a name, press Teach and then Ask Lyra. The original network predicts the pitch from the two demonstrations. A local dictionary maps the prediction to the most recent name you taught for that pitch. This layer changes no weights. Corrections are append-only until Undo. No cloud account, remote API or automatic cross-device synchronization is involved. Browser storage may be temporary, especially on file URLs. Export lessons to JSON and import them to move a history. The voice option uses device speech synthesis. Test with node test_school.js run/Lyra.html (simulated DOM only).

## G4 practice and feedback

After training the first run above, build the offline companion and run its checks with Python and Node.js 20 or later.

    python companion/build.py run/Lyra.html Lyra-G4.html
    node companion/test.js Lyra-G4.html
    node verify.js Lyra-G4.html
    node companion/g4test.js

Open Lyra-G4.html in a browser and select G4 in Practice mode. G4 uses up to 48 previous outcomes to look for repeated or reversed patterns at lags of one to eight turns. With weak evidence it falls back to the audio prediction. This policy leaves neural weights unchanged.

The benchmark prints the switch reversal interval, hits for G1 through G4 out of 4,800 trials, and the G4 neutral count. Zero means stable and −1 means random. The synthetic benchmark assumes perfect initial pitch predictions. All four policies can be fooled by sustained incorrect feedback.

For optional CPU scaling experiments use a fresh training output directory named release instead of run. Run compare_growth.py for the 10M comparison or scale_check.py for a widening test up to 150M parameters. Allow several GB of free RAM. These temporary copies are discarded.

## License

[Apache License 2.0](LICENSE)
