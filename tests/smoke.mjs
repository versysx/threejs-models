import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const root=fs.mkdtempSync(path.resolve('smoke-'));
const dir=path.join(root,'project');
const node=(...args)=>execFileSync(process.execPath,args,{cwd:dir,stdio:'pipe'});
test('scaffold, guard against overwrite, PNG and indexed frames',()=>{
  const init=()=>execFileSync(process.execPath,['scripts/init.mjs',dir,'forest'],{stdio:'pipe'});
  init();assert.throws(init);
  fs.cpSync(path.resolve('template/node_modules'),path.join(dir,'node_modules'),{recursive:true});
  const write=c=>fs.writeFileSync(path.join(dir,'scene.json'),JSON.stringify(c));
  const out=path.join(dir,'out/scene');
  for(const preset of ['road','city','valley','forest','room','studio']){
    const config=JSON.parse(fs.readFileSync('template/examples/'+preset+'.json'));
    write({...config,width:480,height:270,items:[],trees:20,light:{shadowSize:512}});
    node('render.mjs','still');
    const png=fs.readFileSync(path.join(out,'still.png'));
    assert.equal(png.readUInt32BE(16),480);assert.equal(png.readUInt32BE(20),270);
    assert.ok(png.length>1000);
    fs.unlinkSync(path.join(out,'still.png'));
  }
  write({preset:'forest',width:320,height:180,trees:12,seconds:1,fps:12});
  node('render.mjs','frames','scene.json','4','5');
  const frames=path.join(out,'frames');
  assert.deepEqual(fs.readdirSync(frames).sort(),['000004.png','000005.png']);
  assert.notDeepEqual(fs.readFileSync(path.join(frames,'000004.png')),fs.readFileSync(path.join(frames,'000005.png')));
  assert.throws(()=>node('render.mjs','frames','scene.json','4','12'));
  write({width:319});assert.throws(()=>node('render.mjs','still'));
});
