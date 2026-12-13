from pathlib import Path
import json,random,sys
from collections import Counter
from policy import prompt, merit
from runtime import runtime
import subprocess,tempfile
from concurrent.futures import ThreadPoolExecutor

HERE=Path(__file__).resolve().parent
def candidates():
    seeds=random.Random(880038).sample(range(100000,200000000),144)
    plans=[dict(seq=seq,rate=rate,flex=rate==6,service=service,ease=ease,stop=stop)
        for seq in [[3],[3,3,1,5],[5,1,3,3,1],[3,1,1,5,3,2],[1,5,1,3],[3,3,1,3,2,1],[9,8,1,3,3,8,5]]
        for rate,service,ease,stop in [(4,10,30,21),(6,8,30,23),(7,0,30,24),(5,0,30,19)]]
    return [dict(seed=s,plans=plans) for s in seeds[:64]]

def examples(bank):
    rows=[]
    for group in bank:
        assert len(group)==28
        winner=max(group,key=merit)
        for action in winner['logs']:
            for q,target in enumerate([chr(65+action['j']),str(action['t'])]):
                rows.append(dict(messages=prompt(action['before'],q)+[dict(role='assistant',content=target)]))
    random.Random(0).shuffle(rows)
    return ''.join(json.dumps(r)+'\n' for r in rows)

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as t:
        node=runtime(Path(t))
        def simulate(job):
            return json.loads(subprocess.check_output([node,str(HERE/'teacher.mjs'),t],input=json.dumps([job]).encode()))[0]
        with ThreadPoolExecutor(max_workers=6) as pool:
            data=examples(pool.map(simulate,candidates()))
        Path(sys.argv[1]).write_text(data,encoding='utf8')
