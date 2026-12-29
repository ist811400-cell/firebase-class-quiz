/* TV 창에서만 나는 소리. 효과음은 코드로 만들고, 배경 음악은 bgm 폴더의 파일을 쓴다 */
const Sound=(()=>{let C,G,vol={sfx:.8,bgm:.45},cur=null,name='';
 const on=()=>{C??=new AudioContext();G??=(()=>{const g=C.createGain(),k=C.createDynamicsCompressor();g.connect(k).connect(C.destination);return g})();G.gain.value=vol.sfx;return C.resume()};
 const note=(f,t,d,type='triangle',v=.25,to)=>{const o=C.createOscillator(),g=C.createGain(),s=C.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.008);g.gain.exponentialRampToValueAtTime(.0006,s+d);o.connect(g).connect(G);o.start(s);o.stop(s+d+.02)};
 const noise=(t,d,v=.2,f=1800,q=.8)=>{const n=C.createBufferSource(),b=C.createBuffer(1,C.sampleRate*d,C.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**2;n.buffer=b;const l=C.createBiquadFilter(),g=C.createGain();l.type='bandpass';l.frequency.value=f;l.Q.value=q;g.gain.value=v;n.connect(l).connect(g).connect(G);n.start(C.currentTime+t)};
 const F={
  tick:()=>note(1100,0,.06,'square',.05),
  start:()=>[523,659,784,1047].forEach((f,i)=>note(f,i*.08,.3)),
  sub:()=>{note(700,0,.08,'sine',.14);note(1050,.05,.1,'sine',.12)},
  ding:()=>{[1319,1568,2093].forEach((f,i)=>note(f,i*.07,.6,'triangle',.24))},
  beat:()=>{note(150,0,.5,'sine',.75,58);noise(0,.16,.3,900)},
  open:()=>{noise(0,.7,.4,5200,.5);[523,659,784,1047,1319].forEach(f=>note(f,0,1.1,'triangle',.15))},
  event:()=>{[392,523,659,784].forEach((f,i)=>note(f,i*.1,.2,'square',.09));[784,988,1175].forEach(f=>note(f,.42,.9,'triangle',.2))},
  roll:()=>{for(let i=0;i<44;i++)noise(i*.05,.09,.08+i*.004,420,1.3)},
  good:()=>{[659,784,988,1319].forEach((f,i)=>note(f,i*.09,.5,'triangle',.25));noise(.3,.6,.2,6000,.5)},
  bad:()=>{[330,311,294].forEach((f,i)=>note(f,i*.26,.27,'sawtooth',.14));note(277,.78,1.1,'sawtooth',.16,196)},
  blank:()=>note(300,0,.45,'sine',.3,110),
  save:()=>[523,587,659,784,1047,1319].forEach((f,i)=>note(f,i*.06,.35)),
  swap:()=>noise(0,.12,.1,1500,1),
  cup:()=>{note(190,0,.09,'sine',.4,110);noise(0,.06,.12,700)}};
 return {unlock:on,ready:()=>C?.state=='running',play:n=>{if(C?.state=='running'&&vol.sfx>0)try{F[n]?.()}catch(e){console.warn(e)}},
  vol(v){vol=v;if(G)G.gain.value=v.sfx;if(cur)cur.volume=v.bgm},
  bgm(n){if(n==name)return;name=n;const old=cur;cur=null;if(old){let k=old.volume;const t=setInterval(()=>{k-=.06;if(k<=0){old.pause();clearInterval(t)}else old.volume=k},40)}
   if(n){const a=new Audio('bgm/'+n+'.mp3');a.loop=true;a.volume=vol.bgm;a.play().catch(()=>{if(cur==a){cur=null;name=''}});cur=a}}}})();
