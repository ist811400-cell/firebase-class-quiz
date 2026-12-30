/* TV 화면: 조종 창이 보내 주는 상태(st)를 그리기만 한다 */
const ch=new BroadcastChannel(/[?&]solo/.test(location.search)?'quizshow-solo':'quizshow-tv');
let st=null,url='',keyBody='',keyFoot='',keyOver='',order=[],pieces=[],vid=null,lastBeat='',lastSec=-1,swapNo=-1;
const PAL=['#e2473f','#2f78c9','#f2b321','#0f8a55'];
(function bg(){$('#bg').innerHTML=`<svg width="1920" height="1080" viewBox="0 0 1920 1080"><rect width="1920" height="1080" fill="#a9d8dc"/>${seq(8,i=>`<g transform="translate(${i*245+20} 60)"><rect width="200" height="190" fill="#e9fbff" stroke="#fff" stroke-width="12"/><path d="M100 0V190M0 95H200" stroke="#fff" stroke-width="8"/></g>`)}<rect y="330" width="1920" height="180" fill="#3b8f97"/><rect y="500" width="1920" height="16" fill="#2b6d74"/><rect y="516" width="1920" height="564" fill="#dda25d"/>${seq(12,i=>`<path d="M0 ${516+i*i*4.4+i*6}H1920" stroke="#c4853f" stroke-width="4"/>`)}<path d="M960 516 700 1080M960 516 1220 1080M-200 900H2120" stroke="#fff" stroke-width="12" opacity=".6"/><ellipse cx="960" cy="900" rx="430" ry="95" fill="none" stroke="#fff" stroke-width="12" opacity=".6"/><path d="M0 8Q480 70 960 8T1920 8" fill="none" stroke="#fff" stroke-width="5"/>${seq(32,i=>`<path d="M${i*60+4} ${18+Math.sin(i/32*Math.PI*2)*18}h44l-22 42z" fill="${PAL[i%4]}"/>`)}</svg>`})();
const FACES=AN.map((_,i)=>face(i));
function fit(){const k=Math.min(innerWidth/1920,innerHeight/1080);$('#stage').style.transform=`scale(${k}) translate(-50%,-50%)`}
addEventListener('resize',fit);fit();

/* 그림이 얼마나 드러났는지 0~1 (멈추기 단추를 지원) */
const prog=()=>{const p=st?.cur?.prog;if(!p)return 0;if(p.from!==undefined){const u=Math.min(1,Math.max(0,(Date.now()-p.at)/700)),to=p.base/p.dur/1000;return p.from+(to-p.from)*u*u*(3-2*u)}return Math.min(p.cap??.8,(p.base+(p.run?Date.now()-p.since:0))/(p.dur*1000))};
/* 혼자 진행의 선착순은 1등만 점수를 받는다 */
const fastPts=()=>st.solo?PTS.slice(0,1):PTS;
const revealed=()=>['reveal','box'].includes(st?.ph);

/* ── 문제 칸 ── */
const shrink=(el,css,from,min,okf)=>{let v=from;const set=()=>el.style.setProperty(css,v+'px');set();while(!okf()&&v>min){v-=4;set()}};
async function body(){const b=$('#body'),c=st.cur,ph=st.ph,q=c?.q;
 const k=ph=='lobby'?'lobby'+st.code+st.url:ph=='podium'?keyBody:ph=='card'?'card'+c.no:c?'q'+c.no+q.id+(revealed()?'r':''):'none';
 if(k==keyBody)return;const same=keyBody==k.slice(0,-1)&&k.endsWith('r');keyBody=k;
 const mode=c?(c.mode=='fast'?`선착순 ${fastPts().map(p=>p*(c.x2?2:1)).join('·')}점`:q.type=='num'?`가까운 순서 ${PTS.map(p=>p*(c.x2?2:1)).join('·')}점`:`한번에 공개 ${ONCE*(c.x2?2:1)}점`):'';
 $('#head').innerHTML=ph=='lobby'||!c?'':`<span class="no">문제 ${c.no}</span><span>${TYPES[q.type].n}</span><span class="sp"></span>${c.x2?'<span class="tag x2">점수 2배</span>':''}${c.bx?'<span class="tag bx">점수상자</span>':''}<span class="tag">${mode}</span>`;
 if(same){answer();return}
 vid?.pause?.();vid=null;pieces=[];swapNo=-1;
 if(ph=='lobby'&&st.solo){b.innerHTML='<div class="lobby"><h1>우리 반 퀴즈쇼</h1><div style="font-size:64px">곧 시작해요!</div></div>';return}
 if(ph=='lobby'){b.innerHTML=`<div class="lobby"><h1>우리 반 퀴즈쇼</h1><div>크롬북으로 들어오세요</div><div class="url">${esc(decodeURI(st.url).replace(/^https?:\/\//,''))}</div><div style="margin-top:22px">방 번호</div><div class="code">${esc(st.code)}</div></div>`;return}
 if(!c){b.innerHTML='';return}
 if(ph=='card'){b.innerHTML=`<div class="cardq"><div>${c.no}번째 문제</div><h1>${TYPES[q.type].n}</h1><div>${c.mode=='fast'?(st.solo?'가장 먼저 맞힌 한 명이 점수를 받아요':'먼저 맞힌 세 명이 점수를 받아요'):q.type=='num'?'정답에 가장 가까운 세 명이 점수를 받아요':'답을 쓰고, 하나 둘 셋에 같이 공개해요'}</div></div>`;return}
 const media=q.media?await Store.url(q.media):'';if(keyBody!=k)return;url=media;
 const T={joke:()=>text(q.q),num:()=>text(q.q),slide:()=>slide(),song:()=>`<div class="q"><div class="eq">${seq(17,()=>'<i></i>')}</div><div>${esc(q.q||TYPES.song.ask)}</div>${hint()}</div>`,
  cho:()=>`<div class="q"><div class="cho">${[...chosung(q.a[0])].map(x=>x==' '?'<i></i>':`<b>${esc(x)}</b>`).join('')}</div>${q.q?`<small>${esc(q.q)}</small>`:''}${hint()}</div>`,cup:()=>cupsSvg(c.cup)};
 if(TYPES[q.type].pic)await picture(b,k);else{b.innerHTML=T[q.type]();sizeText()}
 if(q.type=='song'&&media){vid=new Audio(media);clip()}
 if(q.type=='slide'){vid=$('#body video')||(q.kind=='audio'?new Audio(media):null);if(vid)clip()}
 if(revealed())answer()}
const hints=()=>{const c=st.cur;return [c.hint&&c.q.hint&&'힌트: '+c.q.hint,c.chs&&'초성: '+chosung(c.q.a[0])].filter(Boolean)},hint=()=>hints().map(t=>`<small class="hint">${esc(t)}</small>`).join('');
function putHint(){const c=st.cur;if(!c||!['play','count'].includes(st.ph))return;const b=$('#body'),h=hints();if($$('.hint',b).map(e=>e.textContent).join('|')==h.join('|'))return;$$('.hint',b).forEach(e=>e.remove());$('.hcap',b)?.remove();if(!h.length)return sizeText();
 const w=$('.q',b);if(w){w.insertAdjacentHTML('beforeend',hint());sizeText()}else b.insertAdjacentHTML('beforeend',`<div class="cap hcap">${hint()}</div>`)}
const text=t=>`<div class="q"><div>${esc(t).replace(/\n/g,'<br>')}</div>${hint()}</div>`;
const EQ=()=>`<div class="eq">${seq(17,()=>'<i></i>')}</div>`;
function slide(){const q=st.cur.q;if(q.yt&&!q.ytTv)return `<div class="q">${EQ()}<div>${esc(q.q||'소리를 잘 들어 보세요!').replace(/\n/g,'<br>')}</div>${hint()}</div>`;
 if(q.yt)return `<div class="pic"><iframe style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="autoplay;encrypted-media" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(q.yt)}?autoplay=1&rel=0&start=${+q.from||0}${q.to?'&end='+ +q.to:''}"></iframe></div>${q.q?`<div class="cap" style="bottom:auto">${esc(q.q)}</div>`:''}`;
 if(!url)return text(q.q);const cap=q.q?`<div class="cap" style="bottom:auto">${esc(q.q)}</div>`:'';
 if(q.kind=='video')return `<div class="pic"><video src="${url}" playsinline style="object-fit:contain;background:#10181a"></video></div>${cap}`;
 if(q.kind=='audio')return `<div class="q"><div class="eq">${seq(17,()=>'<i></i>')}</div><div>${esc(q.q)}</div>${hint()}</div>`;
 return `<div class="pic"><img src="${url}" alt="" style="object-fit:contain"></div>${cap}`}
function sizeText(){const w=$('#body .q');if(!w)return;const B=$('#body'),okf=()=>w.scrollWidth<=B.clientWidth+1&&[...w.children].reduce((a,e)=>a+e.offsetHeight+34,0)<=B.clientHeight-(revealed()?140:0);
 const C=[...(st.cur.q.a?.[0]||'')],n=C.length,sp=C.filter(c=>c==' ').length;w.style.setProperty('--cs',Math.max(44,Math.min(146,(B.clientWidth-90-18*n)/(1.42*(n-sp)+.36*sp)))+'px');shrink(w,'--qs',106,40,okf)}
/* 앞부분만 들려주기 */
function clip(){const c=st.cur;vid.currentTime=clipFrom(c.q,c.play);vid.volume=st.vol?.media??1;vid.ontimeupdate=clipEnd;vid.onended=()=>{if(revealed())ended()};media()}
const ended=()=>{const c=st?.cur,p=c?.play;if(p)ch.postMessage({ended:c.no,x:p.x||0,n:p.n})};
/* 정한 끝(+더 듣기)에 닿으면 멈추고 조종 창에 알린다 */
function clipEnd(){const c=st?.cur,p=c?.play;if(!vid||vid.paused||!p||!playNo?.startsWith(c.no+'/'+p.n+'/'))return;const end=clipTo(c.q,p,revealed());if(!end||vid.currentTime<end)return;vid.pause();ended()}
let playNo=null;
function media(){const p=st?.cur?.play;if(!vid||!p)return;vid.volume=st.vol?.media??1;const k=st.cur.no+'/'+p.n+'/'+(p.x||0)+p.run;if(k==playNo&&vid.dataset2)return;
 if(playNo===null||!playNo.startsWith(st.cur.no+'/'+p.n+'/'))vid.currentTime=clipFrom(st.cur.q,p);playNo=k;vid.dataset2=1;p.run?vid.play().catch(e=>console.warn('재생',e.name)):vid.pause()}

/* 사진 퀴즈: 사진 비율 그대로 칸에 맞춘다 */
async function picture(b,k){const im=new Image();im.src=url;try{await im.decode()}catch{b.innerHTML='<div class="q">사진을 찾지 못했어요</div>';sizeText();return}
 if(keyBody!=k)return;const W=b.clientWidth,H=b.clientHeight,r=Math.min(W/im.naturalWidth,H/im.naturalHeight),w=Math.round(im.naturalWidth*r),h=Math.round(im.naturalHeight*r),c=st.cur,t=c.q.type;
 b.innerHTML=`<div class="fill"><div class="pic" style="width:${w}px;height:${h}px"></div></div>`;const p=$('.pic',b);p.im=im;
 if(t=='mosaic'){p.innerHTML='<canvas></canvas>'}else p.append(im);
 if(t=='zoom')im.style.transformOrigin=`${(c.q.fx??.5)*100}% ${(c.q.fy??.5)*100}%`;
 if(t=='tile'){let [gx,gy]=GRID[c.grid||'hard'].g;if(h>w)[gx,gy]=[gy,gx];p.insertAdjacentHTML('beforeend',`<div class="tiles" style="grid-template:repeat(${gy},1fr)/repeat(${gx},1fr);font-size:${Math.min(w/gx,h/gy)*.42}px">${seq(gx*gy,i=>`<b>${i+1}</b>`)}</div>`);pieces=$$('.tiles b',p);order=dull(im,gx,gy)}
 frame()}
/* 처음 30%는 밋밋한 배경 조각(색 변화가 적고 가장자리)부터, 그 뒤로는 정답이 있는 조각도 섞어서 연다. 가장 알아보기 쉬운 조각은 대체로 늦게 열린다 */
function dull(im,gx,gy){const s=10,c=document.createElement('canvas');c.width=gx*s;c.height=gy*s;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data,a=[];
 for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const m=[0,0,0],v=[0,0,0];for(let y=0;y<s;y++)for(let z=0;z<s;z++){const o=((j*s+y)*c.width+i*s+z)*4;for(let q=0;q<3;q++){m[q]+=d[o+q];v[q]+=d[o+q]**2}}
  const sd=[0,1,2].reduce((t,q)=>t+Math.sqrt(Math.max(0,v[q]/100-(m[q]/100)**2)),0)/3,mid=1-Math.hypot((i+.5)/gx-.5,(j+.5)/gy-.5)/.71;a.push([j*gx+i,sd+mid*34+Math.random()*9])}
 const l=a.sort((p,q)=>p[1]-q[1]).map(p=>p[0]),n=Math.round(l.length*.3),m=l.length-n;return [...l.slice(0,n),...l.slice(n).map((o,i)=>[o,i/m+Math.random()*.9]).sort((p,q)=>p[1]-q[1]).map(p=>p[0])]}

function cupsSvg(g){const s=Math.min(1,3.3/g.n);return `<svg id="cups" viewBox="0 0 1000 540" preserveAspectRatio="xMidYMid meet"><path d="M20 430H980L1000 480H0Z" fill="var(--acc)" opacity=".28"/><g id="nums" font-family="Jua" font-size="62" text-anchor="middle" fill="var(--ink)" opacity="0">${seq(g.n,i=>`<text x="${cx(i,g.n)}" y="532">${i+1}번</text>`)}</g><circle id="ball" r="${32*s}" cy="${424-30*s}" fill="#ffb52e" stroke="#c77f0a" stroke-width="6"/><g id="cg">${seq(g.n,i=>`<g class="cup" data-i="${i}"><path d="M-78 -230H78L112 20H-112Z" fill="#e2473f"/><path d="M-78 -230H-40L-62 20H-112Z" fill="#fff" opacity=".28"/><rect x="-120" y="4" width="240" height="30" rx="15" fill="#a92d27"/></g>`)}</g></svg>`}
const cx=(i,n)=>1000*(i+.5)/n;
function cups(){const g=st.cur.cup,els=$$('.cup');if(!els.length)return;const s=Math.min(1,3.3/g.n),t=revealed()?99:st.ph=='count'?50:(Date.now()-st.cur.startAt)/1000,at=[...Array(g.n).keys()],pos=at.map(i=>cx(i,g.n)),arc=at.map(()=>0),t0=2.6;let done=0;
 for(let i=0;i<g.sw.length;i++){const u=(t-t0-i*g.d)/g.d;if(u<=0)break;const [a,b]=g.sw[i],p=at.indexOf(a),q=at.indexOf(b);done=i;
  if(u>=1){at[p]=b;at[q]=a;pos[p]=cx(b,g.n);pos[q]=cx(a,g.n)}else{const e=u*u*(3-2*u);pos[p]=cx(a,g.n)+(cx(b,g.n)-cx(a,g.n))*e;pos[q]=cx(b,g.n)+(cx(a,g.n)-cx(b,g.n))*e;arc[p]=Math.sin(u*Math.PI)*50;arc[q]=-arc[p];
   if(swapNo!=i){swapNo=i;Sound.play('swap')}break}}
 const lift=t==99?1:t<2.3?Math.min(1,Math.max(0,(2.3-t)*2.2)):0;
 els.forEach(e=>{const i=+e.dataset.i;e.setAttribute('transform',`translate(${pos[i]} ${424-6*s+arc[i]*.7*s-(i==g.start?lift*190*s:0)}) scale(${s*(1+arc[i]/420)})`);e.ord=arc[i]});
 const G=$('#cg'),want=[...els].sort((a,b)=>a.ord-b.ord);if(want.some((e,i)=>G.children[i]!=e))G.append(...want);
 const B=$('#ball');B.setAttribute('cx',pos[g.start]);B.style.opacity=lift>0?1:0;$('#nums').setAttribute('opacity',t>g.len-.3?1:0)}

function answer(){const c=st.cur,b=$('#body');$('.answer',b)?.remove();$('.hcap',b)?.remove();b.insertAdjacentHTML('beforeend',`<div class="answer">정답은 ${esc(c.ans)}!${c.q.note?`<small>${esc(c.q.note)}</small>`:''}${c.q.credit?`<small class="cr">${esc(c.q.credit)}</small>`:''}</div>`);$('.q',b)?.classList.add('ansOn');sizeText();
 const p=$('.pic',b);if(p&&p.im){const h=b.clientHeight-$('.answer',b).offsetHeight-14,k=Math.min(1,h/p.offsetHeight);p.style.width=p.offsetWidth*k+'px';p.style.height=p.offsetHeight*k+'px';p.parentNode.style.alignItems='start'}
 const C=$('#cups');if(C)C.style.height=`calc(100% - ${$('.answer',b).offsetHeight+10}px)`;frame()}

/* ── 아래 띠 ── */
function foot(){const c=st.cur,ph=st.ph,f=$('#foot'),num=st.solo&&c?.q.type=='num'&&revealed(),rk=c?.mode=='fast'||num;let h;
 if(ph=='lobby'&&st.solo)h=`<div class="say">${st.pl.length?`${st.pl.length}명이 함께해요`:'선생님이 준비하고 있어요'}</div>`;else
 if(ph=='lobby')h=`<div class="say">${st.pl.length?`${st.pl.length}명이 들어왔어요`:'별명을 정하고 동물을 골라 주세요'}</div>`;
 else if(!c)h='';
 else if(rk)h=`<div class="podium3${num||!st.solo?'':' one'}">${(num?PTS:fastPts()).map((p,i)=>{const u=st.pl.find(x=>x.id==c.wins[i]);return `<div class="${u?'hit':'wait'}"><em>${i+1}등</em><span>${u?esc(u.name):'누구일까?'}</span><small>${u?num?p*(c.x2?2:1)+'점!':'정답입니다!':p*(c.x2?2:1)+'점'}</small></div>`}).join('')}</div>`;
 else if(ph=='card')h=`<div class="say">답할 시간은 ${c.sec}초예요</div>`;
 else if(ph=='play'||ph=='count'){if(!$('.timer',f)){f.innerHTML='<div class="timer"><div class="n"></div><div class="t"><i></i></div><div class="m"></div></div>'}keyFoot='timer';const n=st.pl.filter(p=>p.sub).length,left=st.pl.filter(p=>p.on).length-n;$('.m',f).textContent=st.solo&&ph!='count'?(Date.now()>c.endsAt?'시간이 끝났어요!':c.cup?'몇 번 컵인지 정하세요!':'답을 크게 써 주세요!'):ph=='count'?'다 같이 공개해요!':left<=0&&n?'모두 제출했어요':`${n}명 제출, ${Math.max(0,left)}명 남았어요`;return}
 else h=`<div class="say">${c.good?`${c.good}명이 점수를 받았어요!`:st.solo?'맞힌 사람은 손을 들어 주세요!':'이번에는 맞힌 사람이 없어요'}</div>`;
 if(h!=keyFoot){const old=keyFoot;keyFoot=h;f.innerHTML=h;if(rk&&old.includes('podium3')){const o=(old.match(/class="hit"/g)||[]).length;$$('.podium3 .hit',f).slice(0,o).forEach(e=>e.style.animation='none')}}}

/* ── 학생 자리 ── */
let grid='';
function seats(){const el=$('#seats'),pl=st.pl,n=Math.max(20,pl.length),cols=n<=24?4:5,rows=Math.ceil(n/cols),W=el.clientWidth,H=1012,cw=W/cols,chh=H/rows,name=x=>Math.max(23,Math.min(34,x*.29));
 let s=Math.floor(Math.min(cw*.78,150));while(s*1.02+name(s)*2.6+24>chh&&s>40)s--;const g=[cols,rows,s].join();
 if(g!=grid){grid=g;el.style.cssText=`grid-template:repeat(${rows},1fr)/repeat(${cols},1fr);--s:${s}px;--cw:${cw}px`;$$('.seat',el).forEach(e=>e.c={})}
 const top=Math.max(...pl.map(p=>p.score),0),have=new Map($$('.seat',el).map(e=>[e.dataset.id,e]));
 pl.forEach((p,i)=>{let e=have.get(p.id);if(!e){e=document.createElement('div');e.className='seat';e.dataset.id=p.id;e.c={};e.innerHTML='<div class="disc"><div style="display:contents" class="fc"></div><div style="display:contents" class="fl"></div><div style="display:contents" class="an"></div></div><div class="plate"><span class="nm"></span><span class="sc"></span></div>'}have.delete(p.id);
  if(el.children[i]!=e)el.insertBefore(e,el.children[i]||null);e.style.setProperty('--c',PAL[(i+Math.floor(i/cols))%4]);
  const put=(k,v,f)=>{if(e.c[k]!==v){const old=e.c[k];e.c[k]=v;f(v,old)}};
  put('face',p.face,v=>{const o=$('.disc>svg',e);o?.remove();$('.disc',e).insertAdjacentHTML('afterbegin',FACES[v])});
  put('name',p.name+s,()=>{const L=[...p.name].reduce((a,c)=>a+(/[ -~]/.test(c)?.6:1),0);$('.nm',e).textContent=p.name;$('.plate',e).style.setProperty('--nf',name(s)+'px');$('.nm',e).style.fontSize=Math.min(name(s),(cw-32)/Math.max(L,3.2))+'px'});
  put('score',p.score,(v,old)=>{$('.sc',e).textContent=v;if(old!==undefined&&old!==v){const k=v>old?'up':'down';e.classList.remove('up','down');void e.offsetWidth;e.classList.add(k);setTimeout(()=>e.classList.remove(k),1600)}});
  put('flag',p.rank?'m'+p.rank:p.sub&&['play','count'].includes(st.ph)&&st.cur.mode!='fast'?'done':st.solo&&p.ok&&st.cur.mode!='fast'?'good':'',v=>$('.fl',e).innerHTML=v?`<span class="flag ${v=='good'?'done':v}">${v=='done'?'제출':v=='good'?'정답':v[1]+'등'}</span>`:'');
  const showA=!st.solo&&revealed()&&st.cur.mode!='fast';
  put('ans',showA?(p.ok?'ok':p.t?'no':'nil')+'|'+(p.t||'안 씀')+s:'',v=>{if(!v){$('.an',e).innerHTML='';return}const t=p.t||'안 씀',L=[...t].reduce((a,c)=>a+(/[ -~]/.test(c)?.58:1),0);$('.an',e).innerHTML=`<span class="ans ${v.split('|')[0]}" style="font-size:${Math.max(17,Math.min(s*.3,(cw-28)/Math.max(L,2)))}px">${esc(t)}</span>`});
  e.classList.toggle('away',!p.on);e.classList.toggle('first',top>0&&p.score==top)});
 have.forEach(e=>e.remove())}

/* ── 크게 덮는 장면 ── */
const GIFT=k=>`<svg class="gift ${k}" viewBox="0 0 430 400"><rect x="50" y="170" width="330" height="210" rx="16" fill="#e2473f"/><rect x="185" y="170" width="60" height="210" fill="#ffd23c"/><rect x="28" y="112" width="374" height="78" rx="16" fill="#f2695f"/><rect x="185" y="112" width="60" height="78" fill="#ffe27a"/><path d="M215 112C150 110 96 70 122 34C152 4 206 60 215 112C224 60 278 4 308 34C334 70 280 110 215 112Z" fill="none" stroke="#ffd23c" stroke-width="26"/><text x="215" y="318" font-size="120" text-anchor="middle" fill="#6d1210" font-family="Jua">?</text></svg>`;
const confetti=()=>seq(46,i=>`<i class="conf" style="left:${(i*41.7)%100}%;background:${PAL[i%4]};--dx:${(i%7-3)*60}px;animation-duration:${3.2+(i%9)*.35}s;animation-delay:-${(i*.53)%5}s"></i>`);
const nm=u=>esc(st.pl.find(p=>p.id==u)?.name||'');
let roulT=0;
function over(){const o=$('#over'),c=st.cur,B=c?.box;let h='';
 if(st.ph=='card'&&st.alert)h=st.alert=='x2'?`<div class="card"><h3>점수 2배!</h3><p>${st.solo&&c.mode=='fast'?'이번 문제는 60점이에요':c.mode=='fast'||c.q.type=='num'?'이번 문제는 60점, 40점, 20점이에요':'이번 문제는 40점이에요'}</p></div>`:`<div class="card">${GIFT('')}<p style="font-size:100px" class="y">점수상자가 걸린 문제!</p><p>${c.mode=='fast'||c.q.type=='num'?'1등이 상자를 열 수 있어요':'맞힌 사람 중 한 명이 상자를 열 수 있어요'}</p></div>`;
 if(st.ph=='box'&&B){const who=nm(B.uid);
  if(B.s=='ask')h=`<div class="card">${GIFT('')}<p style="margin-top:6px"><span style="color:var(--big)">${who}</span>의 선택은?</p><div class="btn"><b>열기</b><b>포기</b></div></div>`;
  if(B.s=='open')h=`<div class="card">${GIFT('go')}<p>두구두구두구...</p></div>`;
  if(B.s=='pass')h=`<div class="card"><h3 class="long">상자 포기!</h3><p>${who}의 점수는 그대로예요</p></div>`;
  if(B.s=='roul')h=`<div class="card"><h3 class="long">${esc(B.t)}</h3><p>누구의 점수일까?</p><div class="roul"></div></div>`;
  if(B.s=='res')h=`<div class="card"><h3 class="${B.t.length>7?'long ':''}${B.bad?'bad':''}">${esc(B.t)}</h3><p>${B.line?esc(B.line):who}</p>${B.bad?'<p class="y" style="font-size:80px">장기자랑 찬스!</p><p style="margin-top:4px">장기자랑을 하면 취소할 수 있어요</p>':''}</div>`;
  if(B.s=='saved')h=`<div class="card"><h3 class="long">취소 성공!</h3><p>${who}의 장기자랑으로 점수가 돌아왔어요</p></div>${confetti()}`}
 if(st.ph=='podium'){const top=[...new Set(st.pl.map(p=>p.score))].filter(x=>x>0).sort((a,b)=>b-a).slice(0,3),G=top.map(x=>st.pl.filter(p=>p.score==x));
  h=top.length?`<div class="win">${[1,0,2].map(i=>{const g=G[i];if(!g)return '<div></div>';const n=g.length,w=n==1?260:n==2?170:n<=4?118:92,m=g.slice(0,n>6?5:6);return `<div style="animation-delay:${[1.5,.8,.1][i]}s"><span class="who" style="--w:${w}px;font-size:${n==1?62:n==2?40:28}px">${m.map(p=>`<span>${FACES[p.face]}${esc(p.name)}</span>`).join('')}${n>6?`<span class="more">외 ${n-5}명</span>`:''}</span><b style="height:${[400,290,210][i]}px;--c:${['#ffcb2e','#b9c3d2','#e59a5f'][i]}">${n>1?'공동 ':''}${i+1}등<small>${top[i]}점</small></b></div>`}).join('')}</div>${confetti()}`:'<div class="card"><h3 class="long">오늘도 즐거웠어요!</h3></div>'}
 if(h==keyOver)return;keyOver=h;o.className=h?'on':'';o.innerHTML=h;clearTimeout(roulT);
 if(B?.s=='roul'){const names=B.names,el=$('.roul',o),t0=Date.now();let i=0;(function go(){const u=(Date.now()-t0)/3600;if(u>=1){el.textContent=st.pl.find(p=>p.id==B.vic)?.name||'';Sound.play('open');return}el.textContent=names[i++%names.length];Sound.play('tick');roulT=setTimeout(go,60+u*u*u*420)})()}}

/* ── 상태 받기 ── */
let prev={};
function sounds(){const c=st.cur,ph=st.ph,B=c?.box?.s||'',k=ph+(st.alert||'')+B,w=c?.wins?.length||0,subs=c?.mode=='once'?st.pl.filter(p=>p.sub).length:0;
 if(k!=prev.k){if(ph=='card')Sound.play(st.alert?'event':'start');if(ph=='play')Sound.play('start');if(ph=='reveal')Sound.play('open');
  if(B=='ask')Sound.play('event');if(B=='open')Sound.play('roll');if(B=='pass')Sound.play('blank');if(B=='res')Sound.play(c.box.bad?'bad':c.box.id=='none'?'blank':'good');if(B=='saved')Sound.play('save');if(ph=='podium')Sound.play('good')}
 else{if(w>prev.w)Sound.play('ding');if(ph=='play'&&subs>prev.s)Sound.play('sub')}
 prev={k,w,s:subs};
 const quiet=c&&ph=='reveal'&&c.q.type=='song'&&c.play?.run||c&&['play','count'].includes(ph)&&(c.q.type=='song'||c.q.type=='slide'&&(c.q.yt||c.q.kind=='video'||c.q.kind=='audio'));
 Sound.bgm(!Sound.ready()||!st.bgm||quiet?'':ph=='podium'?'podium':['play','count'].includes(ph)?'think':'lobby')}
async function draw(s){st=s;if(s.vol)Sound.vol(s.vol);seats();foot();over();await body();
 putHint();
 media();sounds();frame()}
function frame(){const c=st?.cur;if(!c)return;clipEnd();const p=prog(),r=revealed(),P=$('#body .pic');
 if(P?.im){if(c.q.type=='zoom')P.im.style.transform=`scale(${r?1:1+((c.q.z||14)-1)*Math.pow(1-p,2.3)})`;
  if(c.q.type=='mosaic'){const cv=$('canvas',P),w=r?Math.min(1400,P.im.naturalWidth):Math.round(6*Math.pow(9,Math.floor(p*14)/14)),h=Math.max(1,Math.round(w*P.im.naturalHeight/P.im.naturalWidth));if(cv.width!=w||cv.v!=c.no){cv.v=c.no;cv.width=w;cv.height=h;const x=cv.getContext('2d');x.imageSmoothingQuality='high';shrinkDraw(x,P.im,w,h);cv.style.imageRendering=r?'auto':'pixelated'}}
  if(pieces.length){const n=r?1e9:Math.round(p*pieces.length);order.forEach((o,i)=>pieces[o].classList.toggle('off',i<n))}}
 if(c.q.type=='cup'&&['play','count','reveal','box'].includes(st.ph))cups();
 const E=$$('#body .eq i');if(E.length){const live=vid?!vid.paused:(c.q.type=='song'||!c.q.ytTv)&&c.q.yt&&c.play?.run&&st.ph!='card';E.forEach((e,i)=>e.style.height=(live?18+72*Math.abs(Math.sin(Date.now()/1000*(2.1+i%4*.7)+i*1.3)):10)+'%')}
 const T=$('.timer');if(T&&c.endsAt){const left=st.ph=='count'?0:Math.max(0,(c.endsAt-Date.now())/1000),wait=Date.now()<c.openAt,s=Math.ceil(Math.min(left,c.sec));T.style.setProperty('--k',Math.min(1,left/c.sec));$('.n',T).textContent=s;T.classList.toggle('lo',s<=5);if(st.ph=='play'&&!wait&&s!=lastSec){if(s<=5&&s>0)Sound.play('tick');lastSec=s}if(wait)$('.m',T).textContent='공이 어디로 가는지 잘 보세요!';else if($('.m',T).textContent.startsWith('공이'))foot()}
 const C=$('#count');if(st.ph=='count'){const i=Math.floor((Date.now()-c.countAt)/900),w=['하나','둘','셋!'][Math.min(2,i)]||'';if(w!=lastBeat){lastBeat=w;C.className='on';C.innerHTML=`<span>${w}</span>`;if(w)Sound.play('beat')}}else if(lastBeat||C.className){lastBeat='';C.className=''}}
/* 큰 사진을 아주 작게 줄일 때 색이 튀지 않게 두 번 나눠 줄인다 */
function shrinkDraw(x,im,w,h){if(w>200)return x.drawImage(im,0,0,w,h);const m=document.createElement('canvas');m.width=w*12;m.height=h*12;const y=m.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(im,0,0,m.width,m.height);const d=y.getImageData(0,0,m.width,m.height).data,o=x.createImageData(w,h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=[0,0,0];for(let v=0;v<12;v+=2)for(let u=0;u<12;u+=2){const k=((j*12+v)*m.width+i*12+u)*4;a[0]+=d[k];a[1]+=d[k+1];a[2]+=d[k+2]}const k=(j*w+i)*4;o.data[k]=a[0]/36;o.data[k+1]=a[1]/36;o.data[k+2]=a[2]/36;o.data[k+3]=255}x.putImageData(o,0,0)}
let busy=Promise.resolve();
ch.onmessage=({data})=>{if(data.st)busy=busy.then(()=>draw(data.st)).catch(e=>console.error(e));if(data.forget)Store.forget(data.forget)};
ch.postMessage({hello:1});
(function loop(){try{if(st)frame()}catch(e){console.error(e)}requestAnimationFrame(loop)})();
$('#wake').onclick=()=>{Sound.unlock();$('#wake').remove();document.documentElement.requestFullscreen?.().catch(()=>{});if(st){prev.k=prev.k||'';setTimeout(()=>{sounds();media()},200)}ch.postMessage({awake:1})};
addEventListener('dblclick',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.());
