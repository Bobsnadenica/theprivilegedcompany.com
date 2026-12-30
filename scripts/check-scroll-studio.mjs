import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { visibleChapter, chapterMarker, sampledFrames, exitBlend, fieldPixelRatio } from '../scroll-studio.js';
import { chapterBlend, fieldLayout } from '../studio-field.js';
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
        assert.equal(file.toString('ascii',12,16),'VP8X');
        const size = [file.readUIntLE(24,3)+1, file.readUIntLE(27,3)+1];
        assert.deepEqual(size, layout === 'wide' ? [4*576,3*324] : [4*288,3*576]);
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

// The globe spans roughly one scale unit in clip space. Keep its silhouette
// clear of the nav and away from the copy on both sides of the layout break.
for (const [width,height] of [[320,590],[390,844],[768,1024],[820,740],[1440,900],[2560,1080]]) {
    const f=fieldLayout(width,height);
    const radius=.5*Math.min(f.limit,width/height*(f.scale+f.globeGain));
    if(f.wide){
        assert.ok(f.x-radius*height/width>.03 && f.x+radius*height/width<1);
    }else{
        assert.ok((1-f.y-radius)*height/2>120 && (1-f.y+radius)/2<.52);
    }
}

// Unequal labels and Cyrillic translations must keep the marker under the selected button.
const centres=[28,103,216,291];
for (const [progress, expected] of [[-1,28],[0,28],[.5,65.5],[1,103],[1.5,159.5],[2,216],[3,291],[4,291]]) {
    assert.equal(chapterMarker(centres,progress),expected);
}
console.log('PASS: chapter marker follows fractional scroll positions and unequal label widths.');

for (const [from,to] of [[0,3],[3,0],[1,3],[2,0]]) {
    for(let i=0;i<=100;i++) {
        const progress=from+(to-from)*i/100;
        assert.equal(visibleChapter(progress,{from,to}),i<50?from:to);
        assert.equal(visibleChapter(progress,null),Math.round(progress));
    }
}
console.log('PASS: direct jumps skip intermediate captions in both directions.');
