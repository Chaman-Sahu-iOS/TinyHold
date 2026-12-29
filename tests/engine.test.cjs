const test=require('node:test'),A=require('node:assert');const {Engine,W,H}=require('../web/engine.js');
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function scene(x,y,{light=110,noise=5,size=12}={}){const g=new Uint8Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){let v=light+((i>>3)+(j>>3))%2*30+(rnd()-.5)*noise;if(x!==null&&Math.abs(i-x)<size/2&&Math.abs(j-y)<size/2)v+=60;g[j*W+i]=Math.max(0,Math.min(255,v))}return g}
const run=(o,secs,fn)=>{const a=[];const e=new Engine({...o,onAlert:x=>a.push(x.kind+'@'+Math.round(x.t/1000))});let s;for(let t=0;t<secs*1000;t+=250)s=fn(e,t)||s;return{a,s,e}};
test('still room, 30 minutes with camera noise: no alerts',()=>{const r=run({mode:'play',move:5,danger:{x0:.8,y0:0,x1:1,y1:1}},1800,(e,t)=>e.frame(scene(48,36,{noise:12}),t));A.deepEqual(r.a,[]);A.equal(r.s,'quiet')});
test('baby moving in the middle: moving, no alert',()=>{const r=run({mode:'play',danger:{x0:.9,y0:0,x1:1,y1:1}},60,(e,t)=>e.frame(scene(48+Math.sin(t/900)*8,36),t));A.deepEqual(r.a,[]);A.equal(r.s,'moving')});
test('moves then falls asleep in the middle: no "left" alert',()=>{const r=run({mode:'play'},60,(e,t)=>e.frame(scene(t<15e3?48+Math.sin(t/500)*8:48,36),t));A.deepEqual(r.a,[])});
test('crawls out of the zone: "left" about 10 s later',()=>{const r=run({mode:'play'},40,(e,t)=>{const x=t<5e3?48+Math.sin(t/500)*6:48+(t-5e3)/60;return e.frame(scene(x>112?null:x,36),t)});A.equal(r.a.length,1);A.match(r.a[0],/^left@(1[5-9]|2[0-2])$/)});
test('cot mode never raises "left"',()=>{const r=run({mode:'cot'},40,(e,t)=>{const x=48+t/60;return e.frame(scene(x>112?null:x,36),t)});A.deepEqual(r.a,[])});
test('movement in the danger zone: alert within 2 s, then cooldown',()=>{const r=run({danger:{x0:.8,y0:0,x1:1,y1:1}},20,(e,t)=>e.frame(scene(t<5e3?48:86+Math.sin(t/300)*5,36),t));A.equal(r.a.length,1);A.match(r.a[0],/^danger@[56]$/)});
test('small slow movement in the danger zone at high sensitivity is caught',()=>{const r=run({move:4,danger:{x0:.8,y0:0,x1:1,y1:1}},30,(e,t)=>e.frame(scene(86+Math.sin(t/900)*4,36,{size:9}),t));A.ok(r.a.length>=1)});
test('light switched on, and slow dawn: no alert',()=>{const r=run({mode:'play',danger:{x0:.8,y0:0,x1:1,y1:1}},120,(e,t)=>e.frame(scene(48,36,{light:t<3e4?60:t<6e4?150:150-(t-6e4)/1500}),t));A.deepEqual(r.a,[])});
test('camera covered: "dark" after 5 s',()=>{const r=run({},20,(e,t)=>e.frame(t<5e3?scene(48,36):new Uint8Array(W*H).fill(4),t));A.match(r.a[0],/^dark@1[01]$/)});
const cry=t=>(t%1400<900?-22:-50)+(rnd()-.5)*3;
test('crying with breaths: "sound" at about 10 s',()=>{const r=run({},60,(e,t)=>e.sound(t<2e4?-58+rnd()*3:cry(t),t));A.match(r.a[0],/^sound@(2[4-9]|30)$/)});
test('short bangs and steady fan: no alert',()=>{const r=run({hear:4},600,(e,t)=>e.sound(t%2e4<800?-15:-42+rnd()*3,t));A.deepEqual(r.a,[])});
test('own lori playing is ignored; pause silences, then resumes',()=>{const r=run({},120,(e,t)=>{if(t===0)e.muteUntil=30e3;if(t===30e3)e.pause(t,30e3);return e.sound(cry(t),t)});A.equal(r.a.length>=1,true);A.ok(+r.a[0].split('@')[1]>=60,r.a[0])});
test('crying from the very first second is still caught',()=>{const r=run({},40,(e,t)=>e.sound(cry(t),t));A.ok(r.a.length>=1)});
