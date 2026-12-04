// Run from any directory: node tools/install-three-v137.mjs
import {mkdir,copyFile,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdtemp,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const dest=fileURLToPath(new URL('../assets/js/vendor/',import.meta.url));
const tmp=await mkdtemp(join(tmpdir(),'pr-three-'));
try {
 const npm=process.platform==='win32'?'npm.cmd':'npm';
 execFileSync(npm,['install','--prefix',tmp,'--ignore-scripts','--no-audit','--no-fund','--save-exact','three@0.128.0'],{stdio:'inherit',shell:process.platform==='win32'});
 const pkg=join(tmp,'node_modules','three');
 if(JSON.parse(await readFile(join(pkg,'package.json'),'utf8')).version!=='0.128.0')throw Error('Unexpected Three.js version');
 await mkdir(dest,{recursive:true});
 await copyFile(join(pkg,'build','three.min.js'),join(dest,'three.r128.min.js'));
 await copyFile(join(pkg,'LICENSE'),join(dest,'THREE-LICENSE.txt'));
 console.log('Three.js r128 installed:',dest);
} finally {await rm(tmp,{recursive:true,force:true});}
