import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { sampledFrames, exitBlend, fieldPixelRatio } from '../scroll-studio.js';
import { chapterBlend } from '../studio-field.js';
for (const start of [0, 1, 2]) {
    assert.equal(chapterBlend(start, start), 0);
    assert.equal(chapterBlend(start + 1, start), 1);
    let previous = 0;
    for (let step = 1; step < 100; step++) {
        const t = step / 100;
        const blend = chapterBlend(start + t, start);
        assert.ok(blend > previous && blend < 1);
        assert.ok(Math.abs(blend + chapterBlend(start + 1 - t, start) - 1) < 1e-12);
        previous = blend;
    }
}
console.log('PASS: uninterrupted, reversible blends across all three chapter intervals.');
const frames = new Set();
for (let i=0; i<=1500; i++) {
    const {left,right,blend}=sampledFrames(3*i/1500);
    assert.ok(right-left<=1 && right>=left && blend>=0 && blend<=1);
    frames.add(left);
}
assert.equal(frames.size,144);
assert.equal(sampledFrames(-.1).left,0);
assert.equal(sampledFrames(3.1).right,143);
for (const layout of ['wide','tall']) {
    for(let sheet=0;sheet<12;sheet++){
        const file=await readFile(new URL('../assets/field/'+layout+'-'+sheet+'.webp',import.meta.url));
        assert.equal(file.toString('ascii',8,12),'WEBP');
    }
}
console.log('PASS: 144 consecutive camera frames, interpolation and all 24 WebP sheets.');

for (const height of [650,900]) {
    assert.equal(exitBlend(-1,height),0);
    assert.equal(exitBlend(height*.72,height),1);
    assert.ok(Math.abs(exitBlend(height*.36,height)-.5)<1e-6);
}

for(const [width,height,budget] of [[390,844,480000],[1440,900,1650000],[3840,2160,1650000]]){
    const ratio=fieldPixelRatio(width,height,3,true);
    assert.ok(width*height*ratio**2<=budget+1);
    assert.ok(fieldPixelRatio(width,height,3,false)<=1);
}
assert.equal(fieldPixelRatio(640,360,1,true),1);
console.log('PASS: reversible exit blend and bounded phone, desktop and fallback resolution.');
