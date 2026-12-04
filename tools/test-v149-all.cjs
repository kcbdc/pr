const {spawnSync}=require('node:child_process');const path=require('node:path');const fs=require('node:fs');const assert=require('node:assert/strict');const root=path.join(__dirname,'..');
for(const file of fs.readdirSync(path.join(root,'assets/js')).filter(f=>f.endsWith('.js'))){const r=spawnSync(process.execPath,['--check',path.join(root,'assets/js',file)],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);}
for(const [cmd,file] of [[process.execPath,'test-v146.cjs'],[process.execPath,'test-v148.cjs'],[process.env.PYTHON||'python','test-v149-browser.py']]){const r=spawnSync(cmd,[path.join(__dirname,file)],{stdio:'inherit',timeout:120000});if(r.error||r.status!==0)throw Error('Failed '+file);}
console.log('PASS V149 available checks; WebGL integration NOT tested');
