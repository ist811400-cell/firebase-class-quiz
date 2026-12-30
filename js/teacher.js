/* 조종 창: 게임의 진짜 상태는 모두 여기에 있다. 정답은 공개할 때까지 밖으로 나가지 않는다 */
/* 혼자 진행(solo.html): 서버와 크롬북 없이, 선생님이 학생을 등록하고 맞힌 학생을 직접 누른다 */
const SOLO=/[?&]solo/.test(location.search),GK=SOLO?'solo':'game';
const LS=(k,d)=>{try{return JSON.parse(localStorage['qz.'+k])??d}catch{return d}},save=(k,v)=>localStorage['qz.'+k]=JSON.stringify(v);
const OPT={auto:true,eye:true,adv:'auto',zeroAll:true,bgm:true,vSfx:.8,vBgm:.4,vMedia:1,sec:20,spd:'mid',grid:'hard',cupN:3,cupLv:2,give:10,modes:{},...LS('opt',{})};
let G={code:'',no:0,pl:{},hist:[],made:0,...LS(GK,{})},done=LS('done',{}),Q=[],tab='all',sel=null,eye=OPT.eye,net=null,ph='lobby',cur=null,alertK='',x2=false,bx=false,unA=null,unP=null,timers=[];
const ch=new BroadcastChannel(SOLO?'quizshow-solo':'quizshow-tv'),FACES=AN.map((_,i)=>face(i)),R=()=>'rooms/'+G.code;
const CUPQ={id:'cup',type:'cup',q:'',a:[]};
$('#ver').textContent='버전 '+(document.currentScript.src.split('?v=')[1]||'?');
const kids=()=>Object.entries(G.pl).map(([id,p])=>({id,...p})).sort((a,b)=>a.seat-b.seat),online=()=>kids().filter(p=>p.on).length;
const toast=t=>{const e=$('#toast');e.textContent=t;e.className='on';clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='',2600)};
const later=(f,ms)=>timers.push(setTimeout(f,ms)),clear=()=>{timers.forEach(clearTimeout);timers=[]};
const keepG=()=>save(GK,G),keepO=()=>save('opt',OPT);
/* 등수로 점수를 주는 문제인지. 혼자 진행에서는 가까운 숫자도 누른 순서가 등수다 */
const ranked=c=>c.mode=='fast'||SOLO&&c.q.type=='num';
/* 혼자 진행의 선착순은 맞힌 한 명만 점수를 받는다 */
const solo1=c=>SOLO&&c.mode=='fast';
const modeOf=q=>TYPES[q.type].once?'once':OPT.modes[q.type]||'fast';
const ansText=(q,c)=>q.type=='cup'?c.cup.ans+'번':q.type=='num'?Number(parseNum(q.a[0])).toLocaleString('ko-KR')+(q.unit||''):q.a[0];
const urlOf=()=>location.href.replace(/[^/]*([?#].*)?$/,'');

/* ── 다른 창과 학생에게 보내기 ── */
function tv(){const c=cur,open=['reveal','box'].includes(ph),best=c&&open&&c.q.type=='num'?c.near:null;
 ch.postMessage({st:{solo:SOLO,code:G.code,url:urlOf(),ph,alert:alertK,bgm:OPT.bgm,vol:{sfx:OPT.vSfx,bgm:OPT.vBgm,media:OPT.vMedia},
  pl:kids().map(p=>{const s=c?.sub[p.id],w=c?c.wins.indexOf(p.id):-1;return {id:p.id,name:p.name,face:p.face,score:p.score,on:p.on,sub:!!s&&c.mode=='once',rank:c&&ranked(c)&&w>=0&&w<3?w+1:best?.find(x=>x.u==p.id)?.rank||0,t:open?s?.t||'':'',ok:open&&!!c.pts[p.id]}}),
  cur:c&&{no:c.no,q:open||['joke','cho','num','song','slide'].includes(c.q.type)||TYPES[c.q.type].pic?c.q:{type:c.q.type,id:c.q.id},mode:c.mode,x2:c.x2,bx:c.bx,sec:c.sec,prog:c.prog,play:c.play,startAt:c.startAt,openAt:c.openAt,endsAt:c.endsAt,countAt:c.countAt,hint:c.hint,chs:c.chs,cup:c.cup,grid:c.grid,wins:c.wins,good:Object.keys(c.pts).length,ans:open?ansText(c.q,c):'',box:c.box&&{uid:c.box.uid,s:c.box.s,t:c.box.t,bad:c.box.bad,id:c.box.id,line:c.box.line,vic:c.box.vic,names:c.box.names}}}})}
function pub(){const c=cur,o={ph};if(c){const off=net.now()-Date.now();Object.assign(o,{k:c.k,no:c.no,type:TYPES[c.q.type].n,num:TYPES[c.q.type].once?1:0,mode:c.mode});if(c.open)o.open=c.k;if(c.endsAt&&ph=='play'){o.openAt=c.openAt+off;o.endsAt=c.endsAt+off}if(['reveal','box'].includes(ph))o.ans=ansText(c.q,c);if(c.box)o.box={uid:c.box.uid,s:c.box.s}}
 net.set(R()+'/pub',o).catch(e=>{console.warn(e);toast('학생에게 보내지 못했어요. 인터넷을 확인해 주세요.')})}
const fbs={};
function fb(list){const o={};for(const [u,v] of list){fbs[u]={...fbs[u],...v};for(const k in fbs[u])if(fbs[u][k]===undefined)delete fbs[u][k];o[u]=fbs[u]}if(Object.keys(o).length)net.update(R()+'/fb',o).catch(console.warn)}
const pushScores=()=>fb(Object.entries(G.pl).filter(([u,p])=>fbs[u]?.score!==p.score).map(([u,p])=>[u,{score:p.score}]));
const all=(students=true)=>{ui();tv();if(students)pub()};

/* ── 점수 ── */
const scores=()=>Object.fromEntries(Object.entries(G.pl).map(([u,p])=>[u,p.score]));
function setScores(s,label,m){G.hist.push({s:scores(),label,m});G.hist=G.hist.slice(-40);for(const u in s)if(G.pl[u])G.pl[u].score=Math.max(0,s[u]);keepG();pushScores()}
function undo(){const h=G.hist.pop();if(!h)return;for(const u in h.s)if(G.pl[u])G.pl[u].score=h.s[u];if(h.m&&cur?.k==h.m.k)Object.assign(cur,{wins:h.m.wins,fix:h.m.fix,pts:h.m.pts});keepG();pushScores();toast(`되돌렸어요: ${h.label}`);all(false)}
/* 이번 문제에서 누가 몇 점을 받는지 */
function award(c){const m=c.x2?2:1,o={};if(ranked(c))c.wins.slice(0,solo1(c)?1:3).forEach((u,i)=>o[u]=PTS[i]*m);
 else if(c.q.type=='num'){c.near=nearest(parseNum(c.q.a[0]),Object.entries(c.sub).map(([u,s])=>({u,...s})));c.near.forEach(x=>o[x.u]=PTS[x.rank-1]*m)}
 else if(SOLO)for(const u in c.fix){if(c.fix[u])o[u]=ONCE*m}
 else for(const u in c.sub)if(c.fix[u]??isRight(c.q,c.sub[u].t,c.cup))o[u]=ONCE*m;return o}

/* ── 문제 진행 ── */
function pick(q){sel=q;if(q&&q.type=='cup'){}ui();$('#list li.on')?.scrollIntoView({block:'nearest'})}
const undoneOf=()=>shown().filter(q=>!done[q.id]);
function pickNext(){const l=shown(),i=l.findIndex(q=>q.id==sel?.id),rest=[...l.slice(i+1),...l.slice(0,i+1)].filter(q=>!done[q.id]);sel=rest[0]||l[(i+1)%l.length]||sel}
function intro(){if(!sel)return;clear();unA?.();unA=null;const q=sel,m=modeOf(q);G.no++;keepG();
 cur={k:'q'+G.no+'_'+Math.random().toString(36).slice(2,7),no:G.no,q,mode:m,x2,bx,sec:OPT.sec,sub:{},wins:[],pts:{},fix:{},bad:{},grid:OPT.grid,hint:false,chs:false};if(q.type=='cup')cur.cup=makeCup(OPT.cupN,OPT.cupLv);
 const A=[x2&&'x2',bx&&'box'].filter(Boolean);x2=bx=false;ph='card';alertK=A[0]||'';all();if(A.length){later(()=>{alertK=A[1]||'';tv();if(A[1])later(()=>{alertK='';tv()},2800)},2800)}}
function start(){clear();alertK='';const c=cur,now=Date.now()+250;ph='play';c.startAt=now;c.openAt=now+(c.cup?c.cup.len*1000:0);if(c.mode=='once')c.endsAt=c.openAt+c.sec*1000;
 c.prog={base:0,since:now,run:!TYPES[c.q.type].pic||OPT.adv!='hand',cap:capOf(c),dur:c.mode=='once'?c.sec:SPEED[OPT.spd].d};c.play={n:1,run:true};
 unA=net.on(R()+'/answers/'+c.k,v=>answers(c,v||{}));
 const open=()=>{c.open=true;all()};c.cup?(all(),later(open,c.cup.len*1000)):open();
 if(c.mode=='once')later(()=>{if(ph!='play')return;if(OPT.auto)count();else{c.open=false;all()}},c.endsAt-Date.now()+600)}
function answers(c,v){if(cur!=c||ph!='play'&&!(ph=='count'&&c.open))return;const out=[];
 for(const [u,s] of Object.entries(v).filter(([u])=>G.pl[u]).sort((a,b)=>a[1].at-b[1].at)){const o=c.sub[u];if(o&&o.at==s.at)continue;
  if(c.mode=='once'){c.sub[u]={t:s.t,at:s.at};continue}
  if(c.wins.includes(u))continue;if(c.bad[u]&&s.at<c.bad[u]+4500)continue;c.sub[u]={t:s.t,at:s.at};
  if(isRight(c.q,s.t)&&c.wins.length<3)out.push(win(c,u));else if(c.wins.length<3){c.bad[u]=s.at;out.push([u,{k:c.k,r:'no',rank:undefined,until:s.at+5000}])}}
 fb(out);ui();tv()}
function win(c,u){c.wins.push(u);if(c.wins.length>=Math.min(3,Math.max(1,online()))&&!c.end){c.end=1;c.open=false;c.was=c.prog?.run;c.prog&&hold(false);pub();later(reveal,2400)}return [u,{k:c.k,r:'ok',rank:c.wins.length,until:undefined}]}
function count(){if(ph!='play')return;clear();const c=cur;ph='count';c.countAt=Date.now();all();later(()=>{c.open=false;pub()},700);later(reveal,3000)}
function reveal(){if(!cur||!['play','count'].includes(ph))return;clear();unA?.();unA=null;const c=cur;c.open=false;ph='reveal';if(c.play)c.play=hasCh(c.q)?chorus(c):{...c.play,run:false,end:false};c.pts=award(c);done[c.q.id]=1;save('done',done);
 const s=scores();for(const u in c.pts)s[u]=(s[u]||0)+c.pts[u];setScores(s,`${c.no}번 문제 점수`,SOLO?{k:c.k,wins:[],fix:{},pts:{}}:undefined);
 fb(Object.keys(G.pl).map(u=>[u,{k:c.k,r:'end',pts:c.pts[u]||0,rank:undefined,until:undefined,score:G.pl[u].score}]));if(!sel||sel.id==c.q.id&&sel.id!='cup')pickNext();all()}
const chorus=c=>({n:c.play.n+1,run:true,ch:1});
/* 점수상자나 시상대로 넘어가면 후렴을 멈춘다 */
const hush=()=>{if(cur?.play?.ch)cur.play={...cur.play,run:false}};
/* 선생님이 정답·오답을 바꾼다 */
function flip(u){const c=cur;if(!c||c.q.type=='num')return;if(c.mode=='fast'){const i=c.wins.indexOf(u);if(i>=0){c.wins.splice(i,1);if(ph=='play'){fb([[u,{k:c.k,r:'no',rank:undefined,until:net.now()}],...c.wins.map((w,j)=>[w,{rank:j+1}])]);if(c.end){clear();c.end=0;c.open=true;hold(!!c.was);pub()}}}else if(ph=='play')fb([win(c,u)]);else c.wins.push(u)}else c.fix[u]=!(c.fix[u]??isRight(c.q,c.sub[u].t,c.cup));
 if(ph=='reveal'){const old=c.pts,s=scores();c.pts=award(c);for(const x of new Set([...Object.keys(old),...Object.keys(c.pts)]))if(x in s)s[x]+=(c.pts[x]||0)-(old[x]||0);setScores(s,'정답 고치기');fb(Object.keys(G.pl).map(x=>[x,{pts:c.pts[x]||0}]))}ui();tv()}
/* 혼자 진행: 맞힌 학생을 누르면 등수나 정답이 붙고, 다시 누르면 없어진다. 공개한 뒤에 누르면 점수도 바로 바뀐다 */
const canMark=()=>SOLO&&!!cur&&(ph=='reveal'&&!cur.boxDone||['play','count'].includes(ph)&&cur.q.type!='num');
const marked=(c,u)=>ranked(c)?c.wins.includes(u):!!c.fix[u];
function mark(us,on){if(!canMark())return;const c=cur,m={k:c.k,wins:[...c.wins],fix:{...c.fix},pts:c.pts};
 for(const u of us){const want=on??!marked(c,u);if(want==marked(c,u))continue;if(!ranked(c))c.fix[u]=want;else if(!want)c.wins.splice(c.wins.indexOf(u),1);else if(solo1(c))c.wins=[u];else if(c.wins.length<3)c.wins.push(u);else toast('3등까지 다 나왔어요. 바꾸려면 먼저 한 명을 눌러 빼 주세요.')}
 if(ph=='reveal'){const s=scores();c.pts=award(c);let d=0;for(const x of new Set([...Object.keys(m.pts),...Object.keys(c.pts)]))if(x in s){const v=(c.pts[x]||0)-(m.pts[x]||0);s[x]+=v;d||=v}if(d)setScores(s,'맞힌 학생 고르기',m)}
 ui();tv()}
function hold(run){const p=cur.prog;if(p.run==run)return;const n=Date.now();delete p.from;if(p.run){p.base+=n-p.since;p.run=false}else{p.since=n;p.run=true;p.cap=Math.max(capOf(cur),p.base/p.dur/1000)}}
/* 사진을 한 단계씩 직접 넘긴다. 0~10단계, 누르면 자동은 멈춘다 */
/* 자동으로 어디까지 드러낼지: 조각은 90%, 나머지는 80%. 직접 넘기면 끝까지 */
const capOf=c=>c.q.type=='tile'?.9:.8;
const STEPS=10,fracOf=p=>Math.min(p.cap,Math.max(0,p.base+(p.run?Date.now()-p.since:0))/(p.dur*1000)),stageOf=p=>Math.floor(fracOf(p)*STEPS+.001);
const canStep=()=>ph=='play'&&cur&&!cur.end&&TYPES[cur.q.type].pic;
function stage(d){if(!canStep())return;const p=cur.prog,f=fracOf(p),s=d>0?Math.min(STEPS,stageOf(p)+1):Math.max(0,Math.ceil(f*STEPS-.001)-1);cur.prog={...p,run:false,cap:1,base:s/STEPS*p.dur*1000,from:f,at:Date.now()}}

/* ── 점수상자 ── */
const boxWho=c=>{const l=ranked(c)?c.wins.slice(0,1):c.q.type=='num'?(c.near||[]).filter(x=>x.rank==1).map(x=>x.u):Object.keys(c.pts);const o=l.filter(u=>G.pl[u]);return o[rnd(o.length)]};
function boxAsk(){const c=cur,u=boxWho(c);if(!u)return;c.box={uid:u,s:'ask'};ph='box';clear();hush();net.remove(R()+'/pick/'+u).catch(()=>{}).then(()=>{unP?.();unP=net.on(R()+'/pick/'+u,v=>{if(v==c.k+':open')boxOpen();if(v==c.k+':pass')boxPass()})});all()}
function boxPass(){const b=cur?.box;if(b?.s!='ask')return;unP?.();b.s='pass';c_done();all()}
const c_done=()=>cur.boxDone=true;
function boxOpen(){const b=cur?.box;if(b?.s!='ask')return;unP?.();const me=b.uid,s=scores(),r=drawBox(me,s,OPT.zeroAll),oth=kids().filter(p=>p.id!=me);Object.assign(b,{s:'open',id:r.id});
 if(r.id=='steal'){const l=oth.filter(p=>p.score>0);b.vic=l[rnd(l.length)].id;b.names=l.map(p=>p.name)}
 if(r.id=='swap'){const t=Math.max(...oth.map(p=>p.score)),l=oth.filter(p=>p.score==t);b.vic=l[rnd(l.length)].id}
 all();const fin=()=>{const n=scores(),a=applyBox(r.id,me,n,b.vic),N=G.pl[me]?.name||'',V=G.pl[b.vic]?.name||'';b.before=n;b.t=r.t;b.bad=!!r.bad;
   b.line={none:`${N}의 점수는 그대로예요`,zeroAll:'모두의 점수가 0점이 됐어요',steal:`${N} ${n[me]}점 → ${a[me]}점, ${V} ${n[b.vic]}점 → ${a[b.vic]}점`,swap:`${N} ${n[me]}점 → ${a[me]}점, ${V} ${n[b.vic]}점 → ${a[b.vic]}점`}[r.id]||`${N} ${n[me]}점 → ${a[me]}점`;
   setScores(a,`점수상자 ${r.t}`);b.s='res';c_done();all()};
 later(()=>{if(r.id=='steal'){b.s='roul';b.t=r.t;all(false);later(fin,5000)}else fin()},2300)}
function boxSave(){const b=cur?.box;if(b?.s!='res'||!b.bad)return;setScores({...scores(),...b.before},'장기자랑으로 취소');b.s='saved';all()}

/* ── 큰 단추 하나로 진행 ── */
function step(){const c=cur;
 if(ph=='lobby')return sel?['첫 문제 소개하기',intro]:['왼쪽에서 문제를 골라 주세요'];
 if(ph=='card')return ['시작!',start];
 if(ph=='play')return c.cup&&!c.open&&Date.now()<c.openAt?['컵을 섞는 중이에요']:c.mode=='once'?['하나 둘 셋! 공개',count]:c.end?['곧 정답이 공개돼요',reveal]:['정답 공개',reveal];
 if(ph=='count')return ['하나, 둘, 셋!'];
 if(ph=='reveal'&&c.bx&&!c.boxDone&&Object.keys(c.pts).some(u=>G.pl[u]))return ['점수상자 열러 가기',boxAsk];
 if(SOLO&&ph=='box'&&c.box.s=='ask')return ['상자 열기',boxOpen];
 if(ph=='box'&&!c.boxDone)return [c.box.s=='ask'?`${G.pl[c.box.uid]?.name||''}의 선택을 기다려요`:'상자를 여는 중이에요'];
 if(ph=='podium')return ['게임으로 돌아가기',()=>{ph=cur?'reveal':'lobby';all()}];
 return sel?['다음 문제 소개하기',intro]:['왼쪽에서 문제를 골라 주세요']}

/* ── 화면 ── */
const shown=()=>[...Q.filter(q=>tab=='all'||q.type==tab),...(tab=='all'||tab=='cup'?[CUPQ]:[])];
const label=q=>q.type=='cup'?'컵 섞기 (매번 새로 섞어요)':TYPES[q.type].pic?`사진 ${Q.filter(x=>x.type==q.type).indexOf(q)+1}${q.q?': '+q.q:''}`:q.type=='cho'?chosung(q.a[0])+(q.q?` (${q.q})`:''):q.q||(q.type=='song'?`노래 ${Q.filter(x=>x.type=='song').indexOf(q)+1}`:q.yt?'유튜브 영상':`자료 ${Q.filter(x=>x.type==q.type).indexOf(q)+1}`);
/* 정답을 보일 때는 정답이 제목이고 문제는 아래에 작게 나온다 */
const side=q=>TYPES[q.type].pic&&eye?q.q:label(q),title=q=>eye&&q.type!='cup'?ansText(q):label(q),under=q=>eye&&q.type!='cup'?side(q):'';
function toc(){const n=t=>{const l=t=='all'?Q:Q.filter(q=>q.type==t);return t=='cup'?'':`<small>${l.filter(q=>done[q.id]).length}/${l.length}</small>`};
 $('#tabs').innerHTML=[['all',{n:'전체'}],...Object.entries(TYPES)].map(([k,v])=>`<button data-t="${k}" aria-pressed="${tab==k}">${v.n}${n(k)}</button>`).join('');
 const l=shown();$('#list').innerHTML=l.length?l.map((q,i)=>`<li class="${done[q.id]&&q.type!='cup'?'done ':''}${sel?.id==q.id?'on':''}" data-id="${esc(q.id)}"><button class="go"><i>${i+1}</i><span>${tab=='all'?`[${TYPES[q.type].n}] `:''}${eye&&q.type!='cup'?`<b>${esc(title(q))}</b>`:esc(label(q))}</span>${under(q)?`<em>${esc(under(q))}</em>`:''}</button>${q.type=='cup'?'':'<button class="ed">고치기</button>'}</li>`).join(''):`<li class="none">아직 문제가 없어요. ${Q.length?'"문제 만들기"로 넣어 주세요.':'"문제집 불러오기"로 기본 문제집을 열어 주세요.'}</li>`}
let pvUrl='',pvId='';
function next(){const e=$('#next');if(!sel){e.innerHTML='<h2>다음 문제</h2><p class="say2">왼쪽 목차에서 골라 주세요.</p>';return}
 if(cur&&sel.id==cur.q.id&&sel.id!='cup'&&['card','play','count'].includes(ph)){e.innerHTML='<h2>다음 문제</h2><p class="say2">지금 문제가 끝나면 안 한 문제가 자동으로 골라져요. 목차에서 미리 골라 두어도 됩니다.</p>';return}
 const q=sel,T=TYPES[q.type],m=modeOf(q),seg=(k,o,v,cls='')=>`<div class="seg" data-k="${k}">${Object.entries(o).map(([a,b])=>`<button class="${cls}" data-v="${a}" aria-pressed="${String(v)==a}">${b.n||b}</button>`).join('')}</div>`;
 if(pvId!=q.id){pvId=q.id;pvUrl='';if(T.pic||q.kind=='image')Store.url(q.media).then(u=>{if(pvId==q.id){pvUrl=u;next()}})}
 e.innerHTML=`<h2>다음 문제: ${T.n}${done[q.id]&&q.type!='cup'?' (이미 한 문제)':''}</h2><div class="pv">${pvUrl&&eye?`<img src="${pvUrl}" alt="">`:''}<div>${side(q)?`<div class="t">${esc(side(q))}</div>`:''}${q.type=='cup'?'':`<div class="an">정답 ${eye?`<b>${esc(q.a.join(', '))}${esc(q.unit||'')}</b>`:'<button class="eye2">눌러서 보기</button>'}</div>`}</div></div>
 <div class="opt"><span>답하는 방법</span>${T.once?'<span>한번에 공개 (이 퀴즈는 정해져 있어요)</span>':seg('mode',{fast:'선착순',once:'한번에 공개'},m)}
 ${m=='once'?`<span>답할 시간</span><div class="seg" data-k="sec">${[10,20,30,60].map(s=>`<button data-v="${s}" aria-pressed="${OPT.sec==s}">${s}초</button>`).join('')}<input type="number" min="5" max="600" value="${OPT.sec}" aria-label="직접 정하기(초)"></div>`:''}
 ${T.pic?`<span>사진 넘기기</span>${seg('adv',{auto:'자동',hand:'직접'},OPT.adv)}`:''}${T.pic&&m=='fast'&&OPT.adv!='hand'?`<span>드러나는 빠르기</span>${seg('spd',SPEED,OPT.spd)}`:''}${q.type=='tile'?`<span>조각 나누기</span>${seg('grid',GRID,OPT.grid)}`:''}
 ${q.type=='cup'?`<span>컵</span>${seg('cupN',{3:'3개',4:'4개',5:'5개'},OPT.cupN)}<span>빠르기</span>${seg('cupLv',{1:'1단계',2:'2단계',3:'3단계',4:'4단계'},OPT.cupLv)}`:''}
 <span>이벤트</span><div class="seg"><button class="ev" data-e="x2" aria-pressed="${x2}">점수 2배</button><button class="ev" data-e="bx" aria-pressed="${bx}">점수상자</button></div></div>`}
const canChs=q=>!['cho','num','cup'].includes(q.type)&&/[가-힣]/.test(q.a[0]||'');
function now(){const c=cur,e=$('#now');let h='';if(SOLO&&(ph=='lobby'||!c))h=kids().length?`<h2>지금</h2><p class="stat">시작할 준비가 됐어요</p><p class="say2">왼쪽에서 문제를 고르고 아래 큰 단추를 누르세요.</p>`:`<h2>지금</h2><p class="stat">학생을 먼저 등록해 주세요</p><p class="say2">오른쪽 "학생 등록"에서 이름을 넣으면 TV에 나와요.</p>`;
 else if(ph=='lobby'||!c)h=`<h2>지금</h2><p class="stat">학생들이 들어오는 중</p><p class="say2">TV에 주소와 방 번호가 나와요. 다 모이면 문제를 시작하세요.</p>`;
 else{const w=c.wins.map((u,i)=>`${i+1}등 ${G.pl[u]?.name||''}`).join(', '),n=Object.keys(c.sub).length,b=c.box;
  const s=SOLO&&soloSay(c,w)||(ph=='card'?'문제를 소개하고 있어요':ph=='play'?(c.mode=='fast'?(w||'아직 맞힌 사람이 없어요'):c.open?`${n}명 제출, ${Math.max(0,online()-n)}명 남음`:Date.now()<c.openAt?'컵을 섞고 있어요':`시간 끝! ${n}명 제출`):ph=='count'?'하나, 둘, 셋!':ph=='podium'?'시상대를 보여 주고 있어요':ph=='box'?({ask:`${G.pl[b.uid]?.name}: 열까, 포기할까?`,open:'상자를 여는 중',roul:'누구의 점수를 뺏을까?',pass:'상자를 포기했어요',res:b.t,saved:'장기자랑으로 취소했어요'}[b.s]):c.mode=='fast'?w||'맞힌 사람이 없어요':`${Object.keys(c.pts).length}명이 점수를 받았어요`);
  const B=[];if(ph=='play'&&TYPES[c.q.type].pic)B.push(['hold',c.prog.run?'자동 멈추기':'자동으로 넘기기']);
  if(['play','reveal'].includes(ph)&&(c.q.type=='song'||ytHere(c.q)||c.q.media&&['video','audio'].includes(c.q.kind))){if(ph=='reveal'&&hasCh(c.q))B.push(['cho','후렴 다시 듣기']);B.push(['again','처음부터 다시']);if(!c.play.end)B.push(['playp',c.play.run?'소리 멈추기':'이어서 듣기']);if(ph=='play'&&+c.q.to)B.push(['more05','0.5초 더 듣기'],['more1','1초 더 듣기'],['more3','3초 더 듣기'])}
  if(ph=='play'&&c.q.hint)B.push(['hint',c.hint?'힌트 숨기기':'힌트 보여 주기']);if(ph=='play'&&canChs(c.q))B.push(['chs',c.chs?'초성 숨기기':'초성 보여 주기']);
  if(ph=='box'&&b.s=='ask')B.push(['bo',SOLO?'열기':'대신 열기'],['bp',SOLO?'포기':'대신 포기']);if(ph=='box'&&b.s=='res'&&b.bad)B.push(['bs','장기자랑 성공! 취소해 주기']);
  if(canMark()&&!ranked(c)&&kids().length)B.push(['allok','모두 정답'],['nook','모두 지우기']);
  if(['card','play'].includes(ph))B.push(['stop','이 문제 그만두기']);
  h=`<h2>지금: ${c.no}번째 문제, ${TYPES[c.q.type].n}${c.x2?', 점수 2배':''}${c.bx?', 점수상자':''}</h2><p class="stat">${esc(s)}</p><p class="say2">${esc(side(c.q))}</p>${SOLO&&ph=='reveal'&&c.bx&&!c.boxDone&&!Object.keys(c.pts).length?'<p class="say2"><b>점수상자가 걸려 있어요. 맞힌 학생을 먼저 눌러 주세요.</b></p>':''}<div class="an">정답 ${eye||['reveal','box'].includes(ph)?`<b>${esc(ansText(c.q,c))}</b>`:'<button class="eye2">눌러서 보기</button>'}</div>${ph=='play'&&TYPES[c.q.type].pic?`<div class="stg"><button data-c="prev" aria-label="이전 단계">◀ 이전</button><span>사진 <b id="stgN">${stageOf(c.prog)}</b>/${STEPS}단계</span><button data-c="more" class="strong">다음 단계 ▶</button></div><p class="key">키보드 ← → 로도 넘길 수 있어요</p>`:''}<div class="ctl">${B.map(([k,t])=>`<button data-c="${k}" class="${k=='bs'?'strong':''}">${t}</button>`).join('')}</div>`}
 e.innerHTML=h}
function soloSay(c,w){const one=c.wins[0]&&`정답! ${G.pl[c.wins[0]]?.name||''}`;if(ph=='play')return ranked(c)&&c.mode=='fast'?one||'맞힌 학생을 누르세요':Date.now()<c.openAt?'컵을 섞고 있어요':Date.now()<c.endsAt?'학생들이 답을 쓰고 있어요':'시간 끝!';
 if(ph=='reveal'){const n=Object.keys(c.pts).length;return solo1(c)?one||'맞힌 학생을 누르세요':ranked(c)?w||'가까운 순서대로 학생을 누르세요':n?`${n}명이 점수를 받았어요`:'맞힌 학생을 모두 누르세요'}}
function soloKids(){const c=cur,l=kids(),can=canMark();$('#give').innerHTML=[5,10,20,30,50].map(v=>`<button data-v="${v}" aria-pressed="${OPT.give==v}">${v}점</button>`).join('');
 $('#klist').innerHTML=l.map(p=>{const m=can&&marked(c,p.id),i=c?c.wins.indexOf(p.id):-1;return `<div class="kid" data-u="${esc(p.id)}">${FACES[p.face]}<button class="nm" title="이름과 동물 고치기, 빼기">${esc(p.name)}</button>${can?`<button class="mk ${m?'on':''}" aria-pressed="${m}">${ranked(c)&&!solo1(c)?m?`${i+1}등`:'등수':'정답'}</button>`:'<span></span>'}<div class="pt"><button data-d="${-OPT.give}" aria-label="${esc(p.name)} ${OPT.give}점 빼기">−</button><b>${p.score}</b><button data-d="${OPT.give}" aria-label="${esc(p.name)} ${OPT.give}점 더하기">+</button></div></div>`}).join('')||'<p class="say2" style="padding:14px 4px">아직 등록한 학생이 없어요.</p>'}
function kidsUi(){const c=cur,l=kids();$('#kn').textContent=l.length;$('#undo').disabled=!G.hist.length;$('#undo').title=G.hist.at(-1)?.label||'';if(SOLO)return soloKids();
 $('#klist').innerHTML=l.map(p=>{const s=c?.sub[p.id],ok=s&&(c.mode=='fast'?c.wins.includes(p.id):c.q.type=='num'?!!c.pts[p.id]:c.fix[p.id]??isRight(c.q,s.t,c.cup));
  return `<div class="kid ${p.on?'':'off'}" data-u="${esc(p.id)}">${FACES[p.face]}<div style="min-width:0"><button class="nm" title="이름 고치기, 내보내기">${esc(p.name)}</button><div class="aw">${s?`<b>${esc(s.t)}</b>`:p.on?'':'접속이 끊겼어요'}</div></div>${s&&c.q.type!='num'&&ph!='box'&&ph!='podium'?`<button class="ox ${ok?'o':'x'}" title="눌러서 정답과 오답 바꾸기">${ok?'정답':'오답'}</button>`:'<span></span>'}<div class="pt"><button data-d="-10" aria-label="10점 빼기">−</button><b>${p.score}</b><button data-d="10" aria-label="10점 더하기">+</button></div></div>`}).join('')||'<p class="say2" style="padding:14px 4px">아직 들어온 학생이 없어요.</p>'}
function ui(){$('#code').textContent=G.code;toc();now();next();kidsUi();const [t,f]=step(),m=$('#main');m.textContent=t;m.disabled=!f;m.onclick=f?()=>f():null;$('#eye').textContent=eye?'정답 가리기':'정답 보기';$('#btnPodium').disabled=['card','play','count'].includes(ph)||!kids().length;ytSync()}
const songEnd=(no,x,n)=>{const c=cur;if(!c||c.no!=no||!c.play?.run||c.play.n!=n||(c.play.x||0)!=x||!['play','count','reveal'].includes(ph))return;c.play={...c.play,run:false,end:true};ui();tv()};

/* ── 유튜브 전주: 영상은 이 창에만 나오고 TV에는 소리 막대만 나온다 ── */
let yt=null,ytAt=0,ytNo=0,ytKey='',ytOk=false,ytLib=null;
const ytLoad=()=>ytLib??=new Promise((y,n)=>{const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{ytLib=null;n()};window.onYouTubeIframeAPIReady=y;document.head.append(s)});
const ytSay=t=>{const e=$('#ytMsg');e.textContent=t;e.classList.toggle('bad',t!=YTIP)},YTIP='이 영상은 TV에 나오지 않고 소리만 나요.';
/* 유튜브 영상을 이 창에서 트는 문제인지. 자유 문제는 'TV에도 보여 주기'를 골랐을 때만 TV에 나온다 */
const ytHere=q=>!!q.yt&&(q.type=='song'||q.type=='slide'&&!q.ytTv);
function ytSync(){const c=cur,on=c&&ytHere(c.q)&&!['lobby','podium'].includes(ph);$('#ytBox').hidden=!on;
 if(!on){if(ytNo){ytNo=0;ytOk=false;try{yt?.destroy()}catch{}yt=null;$('#ytP').innerHTML=''}return}
 if(ytNo!=c.no){const no=ytNo=c.no;ytOk=false;ytKey='';try{yt?.destroy()}catch{}yt=null;$('#ytP').innerHTML='<div></div>';ytSay(YTIP);
  ytLoad().then(()=>{if(ytNo!=no)return;yt=new YT.Player($('#ytP div'),{width:'100%',height:220,videoId:c.q.yt,playerVars:{start:Math.floor(+c.q.from||0),rel:0,playsinline:1},events:{onReady(){if(ytNo!=no)return;ytOk=true;yt.setVolume(OPT.vMedia*100);ytPlay()},
   onStateChange(e){const p=cur?.play;if(ytNo==no&&e.data==0&&ph=='reveal'&&p)songEnd(no,p.x||0,p.n)},
   onError(e){if(ytNo==no)ytSay(location.protocol=='file:'?'파일을 바로 열었을 때는 유튜브가 나오지 않아요. 노래 파일(MP3)을 넣거나, 인터넷 주소로 열어 주세요.':e.data==100||e.data==2?'영상을 찾지 못했어요. 유튜브 주소를 확인해 주세요.':'이 영상은 유튜브 밖에서 틀 수 없게 막혀 있어요. 같은 노래의 다른 영상으로 바꿔 주세요.')}}})},()=>ytSay('유튜브에 연결하지 못했어요. 인터넷이나 학교 차단을 확인해 주세요.'));return}
 ytPlay()}
function ytPlay(){const c=cur,p=c?.play;if(!ytOk||!p)return;const k=[p.n,p.x||0,p.run].join('/');if(k==ytKey)return;if(ytKey.split('/')[0]!=p.n){yt.seekTo(clipFrom(c.q,p),true);ytAt=Date.now()}ytKey=k;p.run?yt.playVideo():yt.pauseVideo()}
/* 후렴으로 막 옮긴 직후에는 옛 위치가 잠깐 읽히므로 1.5초 동안은 끝을 재지 않는다 */
setInterval(()=>{const c=cur,p=c?.play;if(!ytOk||!p?.run||!['play','count','reveal'].includes(ph)||p.ch&&Date.now()-ytAt<1500)return;const end=clipTo(c.q,p,ph=='reveal');if(end&&yt.getPlayerState()==1&&yt.getCurrentTime()>=end){yt.pauseVideo();songEnd(c.no,p.x||0,p.n)}},80);

/* ── 누르기 ── */
$('#tabs').onclick=e=>{const t=e.target.closest('button')?.dataset.t;if(t){tab=t;ui()}};
$('#list').onclick=e=>{const id=e.target.closest('li')?.dataset.id,q=shown().find(x=>x.id==id);if(!q)return;e.target.closest('.ed')?openMaker(q,madeQ):pick(q)};
const madeQ=async(q,n)=>{pvId='';Q=await Store.all();sortQ();sel=q?Q.find(x=>x.id==q.id):Q.find(x=>x.id==sel?.id)||null;if(q&&tab!='all')tab=q.type;ui();toast(n?`${n}개를 넣었어요`:q?'저장했어요':'지웠어요')};
const sortQ=()=>{const o=Object.keys(TYPES);Q.sort((a,b)=>o.indexOf(a.type)-o.indexOf(b.type)||(a.mine||0)-(b.mine||0)||(a.id<b.id?-1:1))};
$('#pickAny').onclick=()=>{const l=undoneOf().filter(q=>q.id!=sel?.id&&q.id!='cup');l.length?pick(l[rnd(l.length)]):toast('안 한 문제가 없어요')};
$('#eye').onclick=()=>{eye=OPT.eye=!eye;keepO();ui()};
$('#mk').onclick=()=>openMaker(null,madeQ);
$('#imp').onclick=()=>$('#impFile').click();
$('#impFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const n=await Store.load(f);Q=await Store.all();sortQ();sel=Q.find(x=>x.id==sel?.id)||Q[0];pvId='';for(const q of Q)if(q.media)ch.postMessage({forget:q.media});ui();toast(`${n}문제를 불러왔어요`)}catch(x){toast(x.message)}};
$('#exp').onclick=async()=>{if(!Q.length)return toast('저장할 문제가 없어요');const b=await Store.save(Q),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`우리 반 문제집 ${new Date().toLocaleDateString('sv')}.quizshow`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);toast('컴퓨터에 저장했어요')};
$('#wipe').onclick=()=>ask('한 표시를 지울까요?',`${tab=='all'?'모든':TYPES[tab].n} 문제의 한 표시가 없어지고, 문제는 그대로 남아요.`,'지우기',()=>{for(const q of shown())delete done[q.id];save('done',done);ui()});
$('#next').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('eye2')){eye=true;return ui()}if(b.dataset.e){b.dataset.e=='x2'?x2=!x2:bx=!bx;return ui()}const k=b.parentNode.dataset.k,v=b.dataset.v;if(!k)return;if(k=='mode')OPT.modes[sel.type]=v;else OPT[k]=isNaN(v)?v:+v;keepO();ui()};
$('#next').onchange=e=>{if(e.target.type=='number'){OPT.sec=Math.max(5,Math.min(600,+e.target.value||20));keepO();ui()}};
$('#now').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c=='allok'||b.dataset.c=='nook')return mark(kids().map(p=>p.id),b.dataset.c=='allok');if(b.classList.contains('eye2')){eye=true;return ui()}const c=cur,longer=s=>()=>{c.play={...c.play,run:true,end:false,x:(c.play.x||0)+s}};
 ({hold(){hold(!c.prog.run)},hint(){c.hint=!c.hint},chs(){c.chs=!c.chs},more(){stage(1)},prev(){stage(-1)},cho(){c.play=chorus(c)},again(){c.play={n:c.play.n+1,run:true,x:c.play.x||0}},more05:longer(.5),more1:longer(1),more3:longer(3),playp(){c.play={...c.play,run:!c.play.run}},bo:boxOpen,bp:boxPass,bs:boxSave,stop(){clear();unA?.();unA=null;alertK='';sel=c.q;cur=null;ph='lobby';G.no--;keepG();pub()}})[b.dataset.c]?.();ui();tv()};
$('#klist').onclick=e=>{const r=e.target.closest('.kid');if(!r)return;const u=r.dataset.u,b=e.target.closest('button');if(b?.dataset.d){const s=scores();s[u]=Math.max(0,s[u]+ +b.dataset.d);setScores(s,`${G.pl[u].name} 점수 고치기`);ui();tv()}else if(b?.classList.contains('mk'))mark([u]);else if(b?.classList.contains('ox'))flip(u);else if(b?.classList.contains('nm'))kidDlg(u)};
$('#undo').onclick=undo;
$('#zero').onclick=()=>ask('점수를 모두 0점으로 할까요?','학생은 그대로 남아 있어요. 되돌리기로 다시 살릴 수 있어요.','0점으로',()=>{setScores(Object.fromEntries(Object.keys(G.pl).map(u=>[u,0])),'점수 모두 0');ui();tv()});
$('#btnPodium').onclick=()=>{hush();ph='podium';all()};
$('#copyUrl').onclick=async()=>{const u=urlOf()+'?r='+G.code;try{await navigator.clipboard.writeText(u);toast('복사했어요. 학급 게시판에 붙여 주세요.')}catch{ask('학생 주소',u,'닫기',()=>{})}};
let tvWin=null;$('#openTv').onclick=()=>{tvWin=window.open(SOLO?'tv.html?solo':'tv.html',SOLO?'quizshowSolo':'quizshowTv',`popup,width=1280,height=760,left=${screen.availLeft+screen.availWidth-1300},top=40`);tvWin?toast('TV 창을 TV 쪽 모니터로 옮긴 뒤 한 번 눌러 주세요'):toast('팝업이 막혔어요. 주소창 오른쪽에서 팝업을 허용해 주세요.')};
$('#btnNew').onclick=()=>ask('새 게임을 시작할까요?',SOLO?'점수와 문제 번호가 처음으로 돌아가요. 등록한 학생과 문제는 그대로 남아요.':'방 번호가 바뀌고 점수와 학생이 모두 지워져요. 문제와 한 표시는 남아요.','새 게임',newGame);
$('#btnSet').onclick=()=>{const d=$('#dlg'),r=(k,t)=>`<label>${t}<input type="range" min="0" max="1" step="0.05" value="${OPT[k]}" data-k="${k}"></label>`,c=(k,t)=>`<label class="chk"><input type="checkbox" data-k="${k}" ${OPT[k]?'checked':''}>${t}</label>`;
 d.innerHTML=`<h2>설정</h2>${c('auto','시간이 끝나면 자동으로 하나 둘 셋')}${c('zeroAll','점수상자에 "모두 초기화" 넣기')}${c('bgm','배경 음악')}${r('vBgm','배경 음악 크기')}${r('vSfx','효과음 크기')}${r('vMedia','문제에 나오는 노래와 영상 크기')}<div class="end"><button class="strong" id="ok">닫기</button></div>`;
 d.oninput=e=>{const k=e.target.dataset.k;if(!k)return;OPT[k]=e.target.type=='checkbox'?e.target.checked:+e.target.value;keepO();if(ytOk)yt.setVolume(OPT.vMedia*100);tv()};$('#ok',d).onclick=()=>d.close();d.onclose=()=>{d.oninput=d.onclose=null};d.showModal()};
function ask(t,m,yes,f){const d=$('#dlg');d.innerHTML=`<h2>${esc(t)}</h2><p style="overflow-wrap:anywhere">${esc(m)}</p><div class="end"><button id="n">취소</button><button id="y" class="strong">${esc(yes)}</button></div>`;$('#n',d).onclick=()=>d.close();$('#y',d).onclick=()=>{d.close();f()};d.showModal()}
/* 학생 등록: 한 줄에 한 명. 이미 있는 이름은 점수와 동물을 그대로 둔다 */
function regDlg(){const d=$('#dlg');d.innerHTML=`<h2>학생 등록</h2><label>이름<small>한 줄에 한 명씩 쓰세요. 명렬표에서 복사해 붙여넣어도 됩니다. 쓴 순서대로 TV에 나와요.</small><textarea id="names" style="height:300px">${esc(kids().map(p=>p.name).join('\n'))}</textarea></label><p class="say2" style="margin-top:8px;font-size:14px">이름을 지우면 그 학생의 점수도 없어져요. 이름만 고치려면 목록에서 학생 이름을 누르세요. 이름은 이 컴퓨터에만 저장돼요.</p><p class="err" hidden></p><div class="end"><button id="x">닫기</button><button id="s" class="strong">저장</button></div>`;
 $('#x',d).onclick=()=>d.close();$('#s',d).onclick=()=>{const L=$('#names',d).value.split(/[\n,]+/).map(x=>x.trim().replace(/^\d+[.)\s]+/,'').trim().slice(0,8)).filter(Boolean);if(L.length>35){const e=$('.err',d);e.hidden=false;e.textContent=`35명까지 등록할 수 있어요. 지금은 ${L.length}명이에요.`;return}
  const old=kids(),used=new Set(),pl={};L.forEach((n,i)=>{let nm=n,k=2;while(used.has(nm))nm=n.slice(0,7)+k++;used.add(nm);const o=old.find(p=>p.name==nm);pl[o?.id||'s'+Math.random().toString(36).slice(2,9)]={name:nm,face:o?.face??freeFace(old.filter(p=>L.includes(p.name)),pl,i),score:o?.score||0,seat:i,on:true}});
  G.pl=pl;if(cur&&['play','count'].includes(ph))cur.wins=cur.wins.filter(u=>pl[u]);keepG();d.close();ui();tv();toast(`${L.length}명을 등록했어요`)};d.showModal();$('#names',d).focus()}
const freeFace=(old,pl,i)=>{const t=new Set([...old,...Object.values(pl)].map(p=>p.face));for(let k=0;k<AN.length;k++)if(!t.has(k))return k;return i%AN.length};
function soloDlg(u){const d=$('#dlg'),p=G.pl[u];let f=p.face;d.innerHTML=`<h2>${esc(p.name)}</h2><div class="two"><label>이름<input id="n" maxlength="8" value="${esc(p.name)}"></label><label>점수<input id="p" type="number" min="0" step="1" value="${p.score}"></label></div><label>동물</label><div class="faces">${FACES.map((s,i)=>`<button data-f="${i}" aria-label="${AN[i].k}" aria-pressed="${i==f}">${s}</button>`).join('')}</div><p class="err" hidden></p><div class="end"><button id="k">학생 빼기</button><span class="sp"></span><button id="x">닫기</button><button id="s" class="strong">저장</button></div>`;
 $('.faces',d).onclick=e=>{const b=e.target.closest('button');if(!b)return;f=+b.dataset.f;$$('.faces button',d).forEach(x=>x.setAttribute('aria-pressed',x==b))};
 $('#x',d).onclick=()=>d.close();$('#k',d).onclick=()=>{d.close();delete G.pl[u];if(cur&&['play','count'].includes(ph))cur.wins=cur.wins.filter(x=>x!=u);keepG();ui();tv();toast(`${p.name} 학생을 뺐어요`)};
 $('#s',d).onclick=()=>{const v=$('#n',d).value.trim(),n=Math.max(0,Math.round(+$('#p',d).value||0));if(!v||kids().some(x=>x.id!=u&&x.name==v)){const e=$('.err',d);e.hidden=false;e.textContent=v?'같은 이름이 이미 있어요.':'이름을 써 주세요.';return}p.name=v;p.face=f;if(n!=p.score)setScores({...scores(),[u]:n},`${v} 점수 고치기`);keepG();d.close();ui();tv()};d.showModal()}
if(SOLO){document.body.classList.add('solo');document.title='퀴즈쇼 혼자 진행 (선생님)';$('#ttl').textContent='퀴즈쇼 혼자 진행';$('#solo').hidden=false;$('#reg').hidden=false;$('#reg').onclick=regDlg;$('#give').onclick=e=>{const v=e.target.dataset.v;if(v){OPT.give=+v;keepO();ui()}}}
function kidDlg(u){if(SOLO)return soloDlg(u);const d=$('#dlg'),p=G.pl[u];d.innerHTML=`<h2>${esc(p.name)}</h2><label>별명 고치기<input id="n" maxlength="8" value="${esc(p.name)}"></label><div class="end"><button id="k">내보내기</button><span class="sp"></span><button id="x">닫기</button><button id="s" class="strong">저장</button></div>`;
 $('#x',d).onclick=()=>d.close();$('#k',d).onclick=()=>{d.close();delete G.pl[u];delete fbs[u];keepG();net.update(R(),{['fb/'+u]:{kick:1},['players/'+u]:null});ui();tv()};
 $('#s',d).onclick=()=>{const v=$('#n',d).value.trim().slice(0,8);if(v){p.name=v;keepG();net.set(R()+'/players/'+u+'/name',v)}d.close();ui();tv()};d.showModal()}
addEventListener('keydown',e=>{if(e.code!='Space'||e.repeat||$('#dlg').open||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;e.preventDefault();$('#main').click()});
addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d||$('#dlg').open||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||!canStep())return;e.preventDefault();stage(d);ui();tv()});
addEventListener('keyup',e=>{if(e.code=='Space'&&document.activeElement.tagName=='BUTTON'&&!$('#dlg').open)e.preventDefault()});
addEventListener('beforeunload',e=>{if(['card','play','count','box'].includes(ph))e.preventDefault()});
ch.onmessage=({data})=>{if(data.hello||data.awake)tv();if(data.ended)songEnd(data.ended,data.x,data.n)};

/* ── 방 만들기와 학생 받기 ── */
let unK=null;
async function room(){for(let i=0;i<12;i++){const c=String(1000+rnd(9000)),h=await net.get('rooms/'+c+'/made').catch(()=>1);if(h&&h>net.now()-432e5)continue;G.code=c;G.made=Date.now();try{await net.set('rooms/'+c,{host:net.uid,made:Net.TS,pub:{ph:'lobby'}});keepG();return}catch(e){if(i>9)throw e}}throw new Error('방을 만들지 못했어요.')}
function join(v){const fresh=[];let ch2=false;for(const [u,p] of Object.entries(v||{})){if(typeof p.name!='string')continue;const o=G.pl[u];
  if(!o){const same=Object.entries(G.pl).find(([,x])=>x.name==p.name);let nm=p.name.slice(0,8),old=null;
   if(same&&!same[1].on){old=same[1];delete G.pl[same[0]];net.remove(R()+'/players/'+same[0]).catch(()=>{});if(cur){const c=cur;if(c.sub[same[0]]){c.sub[u]=c.sub[same[0]];delete c.sub[same[0]]}const w=c.wins.indexOf(same[0]);if(w>=0)c.wins[w]=u;if(c.pts[same[0]]){c.pts[u]=c.pts[same[0]];delete c.pts[same[0]]}}G.hist.forEach(h=>{if(same[0] in h.s){h.s[u]=h.s[same[0]];delete h.s[same[0]]}})}
   else if(same){let k=2;while(Object.values(G.pl).some(x=>x.name==nm.slice(0,7)+k))k++;nm=nm.slice(0,7)+k;net.set(R()+'/players/'+u+'/name',nm)}
   G.pl[u]={name:nm,face:p.face|0,score:old?.score||0,seat:old?.seat??Math.max(-1,...Object.values(G.pl).map(x=>x.seat))+1,on:p.on};fresh.push([u,{score:G.pl[u].score}]);ch2=true}
  else if(o.on!=p.on||o.face!=p.face||o.name!=p.name){Object.assign(o,{on:p.on,face:p.face|0,name:p.name});ch2=true}}
 for(const u in G.pl)if(!v?.[u]&&G.pl[u].on){G.pl[u].on=false;ch2=true}
 if(ch2){keepG();fb(fresh);ui();tv()}}
const listen=()=>{unK?.();unK=net.on(R()+'/players',join,()=>tip('이 방의 주인이 아니에요. "새 게임"을 눌러 주세요.'))};
async function newGame(){if(SOLO){clear();unP?.();for(const p of Object.values(G.pl))p.score=0;G.no=0;G.hist=[];cur=null;ph='lobby';alertK='';keepG();return all()}clear();unA?.();unP?.();unK?.();if(G.code)net.remove(R()).catch(()=>{});for(const k in fbs)delete fbs[k];G={code:'',no:0,pl:{},hist:[],made:0};cur=null;ph='lobby';alertK='';await room();listen();all();bots.length=0}
const tip=t=>{const e=$('#tip');e.hidden=!t;e.innerHTML=t||''};

/* ── 가짜 학생(연습 모드) ── */
const bots=[],BN='졸린곰 번개토끼 초코송이 감자왕 달빛여우 김치만두 구름이 민트초코 떡볶이 별사탕 콩나물 바람개비 호두과자 파도소리 딱풀 우주먼지 솜사탕 누룽지 레몬 도토리'.split(' ');
$('#addBots').onclick=()=>{if(bots.length)return toast('이미 들어와 있어요');BN.forEach((n,i)=>{const a=net.as('bot'+i);bots.push(a);setTimeout(()=>a.set(R()+'/players/bot'+i,{name:n,face:i%16,on:true}),i*70);let seen='',bseen='';
  a.on(R()+'/pub',p=>{if(!p)return;if(p.open&&p.open!=seen){seen=p.open;const go=(ms,left)=>setTimeout(()=>{if(cur?.k!=seen||!cur.open)return;const right=Math.random()<(cur.mode=='fast'?.3:.6),c=cur,t=c.q.type=='num'?String(Math.max(1,Math.round(parseNum(c.q.a[0])*(.4+Math.random()*1.3)))):c.q.type=='cup'?String(right?c.cup.ans:1+rnd(c.cup.n)):right?c.q.a[0]:['몰라요','사과','글쎄','고양이','비밀'][rnd(5)];
     a.set(R()+`/answers/${seen}/bot${i}`,{t,at:Net.TS}).catch(()=>{});if(c.mode=='fast'&&!right&&left)go(6000+rnd(5000),left-1)},ms);if(i%11!=7)go((cur?.mode=='fast'?4000:1500)+rnd(cur?.mode=='fast'?16000:Math.min(12000,OPT.sec*700)),4)}
   if(p.box?.s=='ask'&&p.box.uid=='bot'+i&&bseen!=p.k){bseen=p.k;setTimeout(()=>a.set(R()+'/pick/bot'+i,p.k+(Math.random()<.85?':open':':pass')).catch(()=>{}),2500)}})})};

(async()=>{ui();Q=await Store.all();sortQ();sel=Q.find(q=>!done[q.id])||Q[0]||null;ui();
 if(SOLO){const no=async()=>null;net={uid:'solo',mode:'solo',now:Date.now,on:()=>()=>{},get:no,set:no,update:no,remove:no};all();setInterval(()=>{if(ph!='play')return;if(cur?.mode=='once'&&!TYPES[cur.q.type].pic)now();else{const n=$('#stgN');if(n)n.textContent=stageOf(cur.prog)}},500);return}
 try{net=await Net.open('teacher');$('#bots').hidden=net.mode!='practice';
  if(net.mode=='practice')tip('<b>연습 모드</b>: 이 컴퓨터에서만 됩니다. 학생 크롬북을 연결하려면 Firebase 설정이 필요해요.');
  let keep=false;if(G.code&&Date.now()-G.made<432e5){if(net.mode=='practice'){for(const p of Object.values(G.pl))p.on=false;for(const u in G.pl)if(u.startsWith('bot'))delete G.pl[u];await net.set(R(),{host:net.uid,made:Net.TS,pub:{ph:'lobby'}});keep=true}else keep=await net.get(R()+'/host').catch(()=>null)==net.uid}
  if(!keep){G={code:'',no:0,pl:{},hist:[],made:0};await room()}
  net.onConn(on=>{const e=$('#conn');e.textContent=net.mode=='practice'?'연습 모드':on?'연결됨':'인터넷이 끊겼어요';e.className=on?'':'bad'});
  listen();all();pushScores()}
 catch(e){console.error(e);$('#conn').textContent='연결하지 못했어요';$('#conn').className='bad';tip('연결하지 못했어요: '+esc(e.message)+' 인터넷과 Firebase 설정을 확인한 뒤 새로고침해 주세요.')}
 setInterval(()=>{if(ph!='play')return;if(cur?.mode=='once'&&!TYPES[cur.q.type].pic)now();else{const n=$('#stgN');if(n)n.textContent=stageOf(cur.prog)}},500)})();
