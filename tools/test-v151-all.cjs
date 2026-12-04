const {spawnSync}=require('node:child_process'),path=require('node:path');
const strict=process.argv.includes('--release');let failed=false;
for(const [cmd,file,args] of [[process.execPath,'test-v149-all.cjs',[]],[process.execPath,'test-v151.cjs',[]],[process.env.PYTHON||'python','test-v151-site.py',strict?['--require-webgl']:[]]]){const r=spawnSync(cmd,[path.join(__dirname,file),...args],{stdio:'inherit',timeout:180000});if(r.status!==0||r.error){failed=true;console.error('FAIL/BLOCKED '+file);}}
console.log('Manual voyage, collision, mobile device, interior and long-duration checks remain mandatory. No automatic release approval.');if(failed||strict)process.exitCode=1;
