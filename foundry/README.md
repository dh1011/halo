# Foundry

Use the Halo 1.3.1 Blackwell image. Run from the repository root. The runner needs network access for the public model, the simulator files pinned to their upstream checksums, and a temporary portable Node 22 runtime if Node is unavailable. It does not install packages. The generation and evaluation scripts write their intermediate simulator files to temporary storage.

## Evaluate

```bash
python -B foundry/evaluate.py --model both
python -B foundry/evaluate.py --model Qwen/Qwen3-4B-Instruct-2507 --seed 42
python -B foundry/evaluate.py --model yueyhwa/foundry-qwen3-4b --seed 42
```

Without a seed argument the command runs the three 64-map sets. Each side receives identical terrain within each set. The model answers two questions given the same observation each year. The construction mask excludes a second plant and projects above the available budget. The engine applies both choices. The measured metric is final population. The combined reward printed in progress logs was used to select the checkpoint, not for the headline comparison.

For the offline package, run these commands from GitHub inside the extracted folder. The first command reads the packaged adapter. The base model and simulator are public downloads.

```bash
python -B foundry/evaluate.py --model both --adapter ../Model
python -B foundry/train.py --data ../Dataset/training.jsonl --out /tmp/foundry-weights
```

## Rebuild

```bash
python -B foundry/generate.py /tmp/foundry-examples.jsonl
python -B foundry/train.py --data /tmp/foundry-examples.jsonl --out /tmp/foundry-rebuilt
```

The training wrapper checks the dataset digest, stages the file in a newly created directory and writes an absolute-path copy of the portable recipe before launching Halo. A new destination is required to avoid overwriting previous weights. Epoch two was selected on 16 development maps. The generator uses 28 plans per training map. All 64 training maps are separate from the 16 development and 192 evaluation maps. Some empty-city prompts recur. See evidence for measurements and the evaluation split in maps.json.
