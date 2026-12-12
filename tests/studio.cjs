const assert = require('node:assert/strict');
const {validate,fromText,fromSrt,subtitles} = require('../static/js/studio.js');
const project = fromText('Intro\nEvidence\nConclusion', 12, 5);
assert.deepEqual(project.shots.map(s=>s.start), [0,4,8]);
assert.deepEqual(fromSrt(subtitles(project)).captions,project.captions);
assert.equal(fromText('one\ntwo',0,5).duration,10);
assert.equal(fromSrt('1\r\n00:00:00,150 --> 00:00:01,700\r\nScene one').captions[0][0],.15);
assert.throws(()=>fromSrt('invalid'));
assert.throws(()=>fromText('',0,5));
assert.throws(()=>validate({...project, duration:2}));
assert.throws(()=>validate({...project, shots:[{name:'Bad', start:1}]}));
assert.throws(()=>validate({...project, captions:[[2,1,"Oops"]]}));
const episode = {...project, actions:[{type:'move', start:0}], music_gain:.7};
episode.shots[0].from = [1,2,3,4,5,6];
assert.deepEqual(validate(structuredClone(episode)), episode);
console.log('Studio timing and episode checks passed.');

const {presets,makePreset,artwork}=require('../static/js/studio.js');
assert.equal(presets.length,12);
assert.equal(new Set(presets.map(p=>p.name)).size,12);
assert.equal(presets.filter(p=>p.name.includes('Blender')).length,1);
for(const p of presets){
  const edit=validate(makePreset(p));
  assert.equal(edit.shots.length,p.lines.length);
  assert.equal(edit.duration,p.lines.length*p.step);
  assert.equal(edit.studio.ratio,p.ratio);
  assert.equal(edit.captions.at(-1)[1],edit.duration);
  assert.deepEqual(fromSrt(subtitles(edit)).captions,edit.captions);
  const ctx = new Proxy({}, {get:(o,k)=>o[k]||(()=>{})});
  for(const cover of [true,false])artwork(ctx,p,640,360,1.5,cover);
}
console.log('12 template timelines, subtitles and drawing routines passed.');
