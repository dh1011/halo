"""Rebuild the selected adapter using the archived supervised data."""
import argparse,hashlib,shutil,subprocess,tempfile
from pathlib import Path
from huggingface_hub import hf_hub_download

parser=argparse.ArgumentParser()
parser.add_argument('--data',type=Path)
parser.add_argument('--out',type=Path,required=True)
args=parser.parse_args()
data=args.data or Path(hf_hub_download('yueyhwa/foundry-micropolis','training.jsonl',repo_type='dataset'))
if hashlib.sha256(data.read_bytes().replace(b'\r\n',b'\n')).hexdigest()!='7f1bce03c6c0d128ccd9b5b54121200f824ff52e373fde2083d82e8cf0becfd8':
    raise ValueError('Training file does not match the measured corpus')
output=args.out.resolve()
if output.exists():raise FileExistsError(output)
with tempfile.TemporaryDirectory() as folder:
    root=Path(folder)
    shutil.copyfile(data,root/'training.jsonl')
    config=root/'train.yaml'
    text=Path(__file__).with_name('train.yaml').read_text()
    text=text.replace('[training.jsonl]',f'[{root}/training.jsonl]').replace('output_dir: adapter',f'output_dir: {root}/adapter')
    config.write_text(text)
    subprocess.run(['halo','launch','sft',str(config)],check=True)
    best=root/'adapter'/'checkpoint-320'
    assert (best/'adapter_model.safetensors').exists()
    output.mkdir(parents=True)
    for name in ['adapter_config.json','adapter_model.safetensors']:
        shutil.copyfile(best/name,output/name)
