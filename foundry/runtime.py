"""Fetch pinned simulator files and a temporary runtime. No system installation."""
import hashlib
from pathlib import Path
import shutil,sys,tarfile,time,urllib.request

REV='9818f4f7a0b6f65fbc33f3a57aa02555671baf38'
LIB='apps/micropolis/src/lib'
HASHES={'data':'a0f9ec5364fffbf6cf24d70efc02fe3b8e6b832e16c35ddfe9a0d6481e7700b7','js':'e6cf67952ec0ae30d3ab1990d9940e37ffe961a33f6d0d63f8d22cb3f1e996c1','wasm':'ab50767dee058fc2155b4c5f4560947eed708badc504aea0c35d0adf83e1de7c'}
def download(url,path,expected):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url,timeout=90) as response:
                data=response.read()
            if hashlib.sha256(data).hexdigest()!=expected:
                raise ValueError('Unexpected checksum for '+url)
            path.write_bytes(data)
            return
        except OSError:
            if attempt==2:raise
            time.sleep(2)
def runtime(root):
    path=root/LIB
    path.mkdir(parents=True,exist_ok=True)
    for ext,digest in HASHES.items():
        name='micropolisengine.'+ext
        download(f'https://raw.githubusercontent.com/SimHacker/MicropolisCore/{REV}/{LIB}/{name}',path/name,digest)
    node=shutil.which('node')
    if node:return node
    if sys.platform!='linux':raise RuntimeError('Use Node 22 for a non-Linux run')
    tar=root/'node.tar.xz'
    download('https://nodejs.org/dist/v22.20.0/node-v22.20.0-linux-x64.tar.xz',tar,'00bbd05e306ea68b6e13e17360d0e2f680b493ef95f2fea1c4296ff7437530bc')
    exe=root/'node'
    with tarfile.open(tar) as archive:
        exe.write_bytes(archive.extractfile('node-v22.20.0-linux-x64/bin/node').read())
    exe.chmod(0o700)
    return str(exe)
