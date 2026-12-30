/* 함께 쓰는 것: 퀴즈 종류, 채점, 점수상자, 야바위, 동물 얼굴 */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const rnd=n=>Math.floor(Math.random()*n);

const TYPES={
 zoom:{n:'줌아웃',pic:1,ask:'무엇일까요?'},mosaic:{n:'모자이크',pic:1,ask:'무엇일까요?'},tile:{n:'조각 열기',pic:1,ask:'무엇일까요?'},
 song:{n:'전주 듣기',ask:'이 노래의 제목은?'},joke:{n:'넌센스'},cho:{n:'초성'},cup:{n:'야바위',once:1,ask:'공은 몇 번 컵에 있을까요?'},
 num:{n:'가장 가까운 숫자',once:1},slide:{n:'자유 문제'}};
const SPEED={slow:{n:'느리게',d:60},mid:{n:'보통',d:40},fast:{n:'빠르게',d:22}};
const GRID={easy:{n:'쉬움',g:[6,4]},mid:{n:'보통',g:[8,5]},hard:{n:'어려움',g:[12,7]},max:{n:'아주 어려움',g:[16,10]}};
const PTS=[30,20,10], ONCE=20;

/* 노래의 후렴: 정답을 공개할 때 cf초부터 ct초까지 들려준다. play.ch가 있으면 후렴을 트는 중 */
const hasCh=q=>q.type=='song'&&String(q.cf??'')!=='';
const clipFrom=(q,p)=>+(p?.ch?q.cf:q.from)||0;
/* 멈출 곳(초). 0이면 멈추지 않는다 */
const clipTo=(q,p,open)=>p?.ch?+q.ct||0:!open&&+q.to?+q.to+(p?.x||0):0;

/* 글자 답 비교: 띄어쓰기, 문장 부호, 대소문자는 보지 않는다 */
const norm=s=>String(s??'').normalize('NFC').toLowerCase().replace(/[\s.,!?~·ㆍ'"“”‘’()\[\]\-_:;/\\]/g,'');
function isRight(q,text,cup){
 if(q.type=='cup')return parseNum(text)===cup.ans;
 const t=norm(text);return !!t&&q.a.some(a=>norm(a)===t)}
/* "3만 5천", "8,760시간" 같은 숫자 읽기 */
function parseNum(s){s=String(s??'').normalize('NFC').replace(/[,\s]/g,'');
 if(!/\d/.test(s))return null;
 if(!/\d[억만천백]/.test(s)){const m=s.match(/-?\d+(\.\d+)?/);return m?+m[0]:null}
 const U={천:1e3,백:100,십:10};let total=0,sec=0;
 for(const m of s.matchAll(/(\d+(?:\.\d+)?)?(억|만|천|백|십)?/g)){if(!m[0])continue;const n=m[1]===undefined?1:+m[1];
  if(m[2]=='억'||m[2]=='만'){sec+=m[1]===undefined?0:n;total+=(sec||1)*(m[2]=='억'?1e8:1e4);sec=0}else sec+=n*(U[m[2]]||1)}
 return total+sec}
/* 정답에 가까운 순서. 똑같이 가까우면 같은 등수 */
function nearest(target,list){const s=list.map(x=>({...x,v:parseNum(x.t)})).filter(x=>x.v!==null).map(x=>({...x,d:Math.abs(x.v-target)})).sort((a,b)=>a.d-b.d||a.at-b.at);
 const out=[];s.forEach((x,i)=>{const r=i&&x.d===s[i-1].d?out[i-1].rank:i+1;out.push({...x,rank:r})});return out.filter(x=>x.rank<=3)}
const CH='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const chosung=s=>[...s].map(c=>{const k=c.charCodeAt(0)-44032;return k>=0&&k<11172?CH[Math.floor(k/588)]:c}).join('');

/* 점수상자. w는 나올 확률(%) */
const BOX=[
 {id:'p20',w:20,t:'+20점'},{id:'p50',w:10,t:'+50점!'},{id:'dbl',w:5,t:'내 점수 2배!'},{id:'none',w:10,t:'꽝'},
 {id:'m20',w:20,t:'−20점',bad:1},{id:'steal',w:17,t:'20점 뺏기!'},{id:'swap',w:8,t:'1등과 점수 바꾸기!'},
 {id:'zero',w:5,t:'내 점수 초기화',bad:1},{id:'zeroAll',w:5,t:'모두 초기화!',bad:1}];
/* scores: {uid:점수}. 아무 일도 안 일어나는 결과(1등이 1등과 바꾸기, 뺏을 점수가 없음)는 빼고 뽑는다 */
function drawBox(me,scores,allowAll,r=Math.random()){
 const others=Object.keys(scores).filter(u=>u!=me),top=Math.max(0,...others.map(u=>scores[u]));
 const list=BOX.filter(b=>!(b.id=='zeroAll'&&!allowAll)&&!(b.id=='swap'&&top<=scores[me])&&!(b.id=='steal'&&top<=0));
 let x=r*list.reduce((a,b)=>a+b.w,0);for(const b of list){x-=b.w;if(x<0)return b}return list.at(-1)}
function applyBox(id,me,scores,victim){const s={...scores};const add=(u,d)=>s[u]=Math.max(0,s[u]+d);
 if(id=='p20')add(me,20);if(id=='p50')add(me,50);if(id=='dbl')s[me]*=2;if(id=='m20')add(me,-20);if(id=='zero')s[me]=0;
 if(id=='zeroAll')for(const u in s)s[u]=0;
 if(id=='steal'&&victim){const d=Math.min(20,s[victim]);s[victim]-=d;s[me]+=d}
 if(id=='swap'&&victim)[s[me],s[victim]]=[s[victim],s[me]];
 return s}

/* 야바위: 실제로 섞은 순서를 그대로 보여 준다 */
const CUPSPD=[{n:'1단계',d:.8,k:6},{n:'2단계',d:.52,k:9},{n:'3단계',d:.34,k:13},{n:'4단계',d:.21,k:20}];
function makeCup(n,lv){const {d,k}=CUPSPD[lv-1],start=rnd(n);let at=start,last='';const sw=[];
 while(sw.length<k){const a=rnd(n);let b=rnd(n);if(a==b)continue;const key=[a,b].sort().join();if(key==last)continue;
  if(sw.length>=2&&![a,b].includes(at)&&Math.random()<.45)continue;   // 공이 든 컵이 충분히 움직이게
  last=key;sw.push([a,b]);if(a==at)at=b;else if(b==at)at=a}
 return {n,lv,d,start,sw,ans:at+1,len:2.6+k*d+.4}}

/* 동물 얼굴 16 */
const AN=[
 {k:'곰',c:'#b77b4b',b:'#ecd0ac',e:'round'},{k:'토끼',c:'#fbf3f3',b:'#fff',e:'long',i:'#ffb3c1'},{k:'고양이',c:'#f4b45f',b:'#fff1da',e:'tri'},{k:'강아지',c:'#e8cfa6',b:'#fff8ea',e:'flop',i:'#9c6a3d'},
 {k:'여우',c:'#f07f3c',b:'#fff4e8',e:'tri',i:'#5b3420',fox:1},{k:'판다',c:'#fff',b:'#fff',e:'round',i:'#2c2e36',eye:'#2c2e36'},{k:'돼지',c:'#ffb0bd',b:'#ff8fa3',e:'tri2',pig:1},{k:'개구리',c:'#7ccb62',b:'#d6f2b7',e:'frog'},
 {k:'코알라',c:'#a7b1c0',b:'#dfe4ec',e:'big',ko:1},{k:'호랑이',c:'#ffb13d',b:'#fff3dc',e:'round',st:1},{k:'펭귄',c:'#34435e',b:'#fff',e:'none',peng:1},{k:'병아리',c:'#ffdc4a',b:'#ffdc4a',e:'none',beak:1},
 {k:'사자',c:'#f7bd5a',b:'#fff0d2',e:'round',mane:1},{k:'원숭이',c:'#8d5a3b',b:'#f3cfa8',e:'side',face:1},{k:'햄스터',c:'#efc08a',b:'#fff6ea',e:'round',i:'#ffb3a0'},{k:'너구리',c:'#8f8d96',b:'#f0eef2',e:'round',mask:1}];
function face(k){const a=AN[k%AN.length],i=a.i||a.b,L=[];
 const two=(f)=>f(1)+`<g transform="matrix(-1 0 0 1 100 0)">${f(1)}</g>`;
 if(a.mane)L.push(`<circle cx="50" cy="55" r="44" fill="#b8641f"/>`);
 if(a.e=='round')L.push(two(()=>`<circle cx="22" cy="28" r="13" fill="${a.eye?i:a.c}"/><circle cx="22" cy="29" r="7" fill="${i}"/>`));
 if(a.e=='big')L.push(two(()=>`<circle cx="18" cy="36" r="18" fill="${a.c}"/><circle cx="18" cy="37" r="10" fill="#f6c9d0"/>`));
 if(a.e=='side')L.push(two(()=>`<circle cx="13" cy="54" r="12" fill="${a.c}"/><circle cx="13" cy="54" r="7" fill="${a.b}"/>`));
 if(a.e=='long')L.push(two(()=>`<ellipse cx="34" cy="20" rx="10" ry="22" fill="${a.c}" transform="rotate(-8 34 20)"/><ellipse cx="34" cy="22" rx="5" ry="15" fill="${i}" transform="rotate(-8 34 22)"/>`));
 if(a.e=='tri')L.push(two(()=>`<path d="M14 44 18 10 44 27Z" fill="${a.c}" stroke="${a.c}" stroke-width="5" stroke-linejoin="round"/><path d="M20 34 22 18 35 27Z" fill="${a.i||'#ffd0c2'}"/>`));
 if(a.e=='tri2')L.push(two(()=>`<path d="M18 40 16 14 42 26Z" fill="${a.b}" stroke="${a.b}" stroke-width="5" stroke-linejoin="round"/>`));
 if(a.e=='frog')L.push(two(()=>`<circle cx="28" cy="27" r="14" fill="${a.c}"/>`));
 L.push(`<ellipse cx="50" cy="57" rx="37" ry="33" fill="${a.c}"/>`);
 if(a.e=='flop')L.push(two(()=>`<path d="M22 30Q4 34 8 62Q18 70 24 54Z" fill="${i}"/>`));
 if(a.fox)L.push(`<path d="M14 62Q34 58 50 76Q66 58 86 62Q78 90 50 90Q22 90 14 62Z" fill="${a.b}"/>`);
 else if(a.peng)L.push(two(()=>`<ellipse cx="36" cy="60" rx="18" ry="22" fill="#fff"/>`));
 else if(a.face)L.push(two(()=>`<circle cx="37" cy="50" r="16" fill="${a.b}"/>`)+`<ellipse cx="50" cy="69" rx="25" ry="17" fill="${a.b}"/>`);
 else if(a.e=='frog')L.push(`<ellipse cx="50" cy="73" rx="26" ry="13" fill="${a.b}"/>`);
 else if(!a.beak&&!a.pig)L.push(`<ellipse cx="50" cy="69" rx="17" ry="13" fill="${a.b}"/>`);
 if(a.st)L.push(`<path d="M50 25v12M40 27v8M60 27v8M14 54h10M15 63h9M86 54H76M85 63h-9" stroke="#5a3210" stroke-width="5" stroke-linecap="round"/>`);
 if(a.mask)L.push(two(()=>`<ellipse cx="33" cy="54" rx="14" ry="10" fill="#45434e" transform="rotate(-18 33 54)"/>`));
 if(a.eye)L.push(two(()=>`<ellipse cx="34" cy="54" rx="10" ry="12" fill="${a.eye}" transform="rotate(22 34 54)"/>`));
 const ey=a.e=='frog'?27:54,ex=a.e=='frog'?28:35;
 L.push(two(()=>`<circle cx="${ex}" cy="${ey}" r="${a.e=='frog'?8:5.6}" fill="${a.eye||a.mask?'#fff':'#23252e'}"/><circle cx="${a.eye||a.mask?ex:ex-1.6}" cy="${a.eye||a.mask?ey:ey-1.8}" r="${a.eye||a.mask?3.4:2}" fill="${a.eye||a.mask?'#23252e':'#fff'}"/>`));
 L.push(two(()=>`<ellipse cx="22" cy="67" rx="6" ry="4" fill="#ff7d86" opacity=".5"/>`));
 if(a.pig)L.push(`<ellipse cx="50" cy="67" rx="14" ry="10" fill="${a.b}"/><circle cx="45" cy="67" r="2.8" fill="#a3374c"/><circle cx="55" cy="67" r="2.8" fill="#a3374c"/><path d="M44 81q6 5 12 0" fill="none" stroke="#a3374c" stroke-width="3" stroke-linecap="round"/>`);
 else if(a.beak||a.peng)L.push(`<path d="M41 63h18l-9 11Z" fill="#ff9a2e" stroke="#ff9a2e" stroke-width="3" stroke-linejoin="round"/>`);
 else if(a.e=='frog')L.push(`<path d="M34 68q16 14 32 0" fill="none" stroke="#2f6b24" stroke-width="3.6" stroke-linecap="round"/>`);
 else L.push(`<ellipse cx="50" cy="${a.ko?62:63}" rx="${a.ko?7:5}" ry="${a.ko?10:3.8}" fill="#3a2a2a"/><path d="M42 ${a.ko?76:70}q4 5 8 0q4 5 8 0" fill="none" stroke="#3a2a2a" stroke-width="2.8" stroke-linecap="round"/>`);
 return `<svg viewBox="0 0 100 100" aria-hidden="true">${L.join('')}</svg>`}
