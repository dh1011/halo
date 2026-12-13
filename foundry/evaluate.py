from pathlib import Path
from statistics import mean
import argparse, json, subprocess, time, tempfile, random
from policy import prompt, merit
from runtime import runtime

HERE=Path(__file__).resolve().parent
BASE='Qwen/Qwen3-4B-Instruct-2507'
ADAPTER='yueyhwa/foundry-qwen3-4b'

def main():
 parser=argparse.ArgumentParser()
 parser.add_argument('--model',default='both',help='base model ID, adapter path or ID, or both')
 parser.add_argument('--adapter',default=ADAPTER)
 parser.add_argument('--seed',type=int,action='append')
 parser.add_argument('--output',type=Path)
 args=parser.parse_args()
 start=time.monotonic()
 scratch=tempfile.TemporaryDirectory()
 root=Path(scratch.name)
 node=runtime(root)
 maps=json.loads((HERE/'maps.json').read_text())
 seeds=args.seed or [42,43,44]
 import torch
 from transformers import AutoModelForCausalLM,AutoTokenizer,set_seed
 from peft import PeftModel
 mid='Qwen/Qwen3-4B-Instruct-2507'
 tok=AutoTokenizer.from_pretrained(mid,padding_side='left')
 model=AutoModelForCausalLM.from_pretrained(mid,dtype=torch.bfloat16).to('cuda')
 letters='ABCDEFGHIJ';rates='03456789'
 ids=[[tok.encode(c,add_special_tokens=False)[0] for c in symbols] for symbols in (letters,rates)]
 def play(seeds,name):
  model.eval()
  p=subprocess.Popen([node,str(HERE/'teacher.mjs'),str(root),'play'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
  def talk(obj):
   p.stdin.write(json.dumps(obj)+'\n');p.stdin.flush()
   return json.loads(p.stdout.readline())
  states=talk(dict(seeds=seeds))
  for y in range(30):
   msgs=[tok.apply_chat_template(prompt(s,q),tokenize=False,add_generation_prompt=True) for q in [0,1] for s in states]
   x=tok(msgs,padding=True,return_tensors='pt',add_special_tokens=False).to('cuda')
   with torch.inference_mode():v=model(**x,use_cache=False,logits_to_keep=1).logits[:,-1,:]
   n=len(states)
   scores=v[:n,ids[0]]
   allowed=[[True if a==7 else (s['slots']>0 and s['cash']>=(5300 if a==0 else 1800 if a==4 else 820) and (a!=0 or s['plants']==0)) for a in range(10)] for s in states]
   j=scores.masked_fill(~torch.tensor(allowed,device=scores.device),float('-inf')).argmax(-1).tolist()
   t=v[n:,ids[1]].argmax(-1).tolist()
   states=talk([[a,int(rates[b])] for a,b in zip(j,t)])
   if y%10==0:print(name,y+1,j[:8],flush=True)
  p.stdin.close()
  if p.wait(timeout=15)!=0:raise RuntimeError("engine exited")
  print(name,mean(merit(r) for r in states),mean(r['end']['pop'] for r in states),flush=True)
  return states

 results={}
 for side in (['base','trained'] if args.model=='both' else ['base' if args.model in ['base',BASE] else 'trained']):
  if side=='trained':
   repo=args.adapter if args.model in ['both','trained'] else args.model
   model=PeftModel.from_pretrained(model,repo)
  results[side]={}
  for k in seeds:
   set_seed(k)
   land=maps.get(str(k),random.Random(k).sample(range(1,2000000000),64))
   trials=play(land,side)
   assert [r['seed'] for r in trials]==land and all(len(r['logs'])==30 for r in trials)
   results[side][str(k)]=trials
   print(json.dumps(dict(model=side,seed=k,population=mean(r['end']['pop'] for r in trials))),flush=True)
  print(json.dumps(dict(model=side,mean_population=mean(r['end']['pop'] for g in results[side].values() for r in g))),flush=True)
 print('elapsed_seconds',time.monotonic()-start,flush=True)
 if args.output:args.output.write_text(json.dumps(results,separators=(',',':')))
 scratch.cleanup()
if __name__=='__main__':main()
