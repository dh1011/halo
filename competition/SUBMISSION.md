# Teaching Qwen to build a city from scratch

## Track

- Track: ft-hf
- Model: Qwen/Qwen3-4B-Instruct-2507
- Best-use tracks: modal
- Team lead: @dh1011
- Branch of the public fork: work

## What changed and why

I used Halo to teach Qwen to choose building projects and set taxes in Micropolis. Scripted games supplied examples of zoning plans that supported a population. Both models chose from the same affordable projects. A shared routine placed the buildings, roads and wires.

## Result

Mean population after 30 years rose from 182.71 to 21,240.10. Each paired test used the same terrain and $20,000 per city. I ran three repeats with greedy decoding on one B200. Training used seed 42, batch size 24 and a 256-token limit. Evaluation used batches of 128 prompts.

| Seed | Original Qwen | Halo Qwen |
|---|---:|---:|
| 42 | 204.0625 | 21,580.9375 |
| 43 | 111.5625 | 21,020.9375 |
| 44 | 232.5000 | 21,118.4375 |

[Write-up and demo](https://huggingface.co/spaces/yueyhwa/foundry) · [Model](https://huggingface.co/yueyhwa/foundry-qwen3-4b) · [Dataset](https://huggingface.co/datasets/yueyhwa/foundry-micropolis)

## How to reproduce

Run in the Halo Blackwell image from the repository root. The paired evaluation took about 4.4 minutes on one B200 with adapter weights staged.

```bash
python -B foundry/evaluate.py --model both
```

## What it builds on

[Halo](https://github.com/whitecircle/halo/tree/f46dfdbb0bd1217101ed308fd449485d0602d01e), [Qwen3 4B](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507), [MicropolisCore](https://github.com/SimHacker/MicropolisCore/tree/9818f4f7a0b6f65fbc33f3a57aa02555671baf38) and [Qwen3 TTS](https://github.com/QwenLM/Qwen3-TTS) for narration.

## Limits

The original model repeated a shopping-heavy choice. The test fixes the building menu and automates placement. Terrain IDs are distinct, but some opening prompts repeat. The result does not establish broader planning ability.

## Acknowledgment

- Rules read and accepted by: @dh1011, 2026-12-11
