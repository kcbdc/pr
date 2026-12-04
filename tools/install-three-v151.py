"""Install a trusted official npm three-0.128.0.tgz without network or npm scripts."""
import argparse, hashlib, json, tarfile, tempfile, os
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('archive',type=Path);p.add_argument('--sha256');a=p.parse_args()
raw=a.archive.read_bytes(); digest=hashlib.sha256(raw).hexdigest()
if a.sha256 and digest.lower()!=a.sha256.lower(): raise SystemExit('SHA256 mismatch')
with tarfile.open(a.archive,'r:gz') as t:
 def read(name,limit):
  m=t.getmember('package/'+name)
  if not m.isfile() or m.size>limit: raise ValueError('Invalid member: '+name)
  return t.extractfile(m).read()
 meta=json.loads(read('package.json',100000)); assert meta['name']=='three' and meta['version']=='0.128.0','Wrong package/version'
 js=read('build/three.min.js',3000000); license=read('LICENSE',100000)
 if len(js)<100000 or b'128' not in js or b'MIT' not in license: raise ValueError('Unexpected package content')
 dest=Path(__file__).resolve().parent.parent/'assets/js/vendor';dest.mkdir(parents=True,exist_ok=True)
 for name,data in [('three.r128.min.js',js),('THREE-LICENSE.txt',license)]:
  with tempfile.NamedTemporaryFile(dir=dest,delete=False) as f: f.write(data);temp=f.name
  os.replace(temp,dest/name)
print('Installed Three.js r128; archive SHA256:',digest)
