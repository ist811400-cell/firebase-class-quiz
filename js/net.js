/* 통신. Firebase 설정이 있으면 인터넷으로, 없으면 이 컴퓨터의 창끼리만(연습 모드) 주고받는다 */
const Net=(()=>{
 const TS={'.sv':'timestamp'}, FV='13.5.1', live=!!(window.FIREBASE_CONFIG&&FIREBASE_CONFIG.apiKey&&FIREBASE_CONFIG.databaseURL);
 const ready=(p,ms,msg)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error(msg)),ms))]);

 async function fire(){
  const base=`https://www.gstatic.com/firebasejs/${FV}/`;
  const [A,U,D]=await ready(Promise.all(['app','auth','database'].map(x=>import(`${base}firebase-${x}.js`))),15000,'Firebase 파일을 받지 못했어요.');
  const app=A.initializeApp(FIREBASE_CONFIG),auth=U.getAuth(app),db=D.getDatabase(app);
  await auth.authStateReady();
  const uid=(auth.currentUser||(await ready(U.signInAnonymously(auth),15000,'Firebase 로그인이 되지 않아요.')).user).uid;
  let off=0,drops=[],now=null;const conn=[];
  D.onValue(D.ref(db,'.info/serverTimeOffset'),s=>off=s.val()||0);
  D.onValue(D.ref(db,'.info/connected'),s=>{const on=now=s.val()===true;if(on)drops.forEach(([p,v])=>D.onDisconnect(D.ref(db,p)).set(v));conn.forEach(f=>f(on))});
  return {uid,mode:'live',now:()=>Date.now()+off,
   on:(p,f,bad)=>D.onValue(D.ref(db,p),s=>f(s.val()),bad||(e=>console.warn(p,e.code))),
   get:async p=>(await D.get(D.ref(db,p))).val(),
   set:(p,v)=>D.set(D.ref(db,p),v),update:(p,o)=>D.update(D.ref(db,p),o),remove:p=>D.remove(D.ref(db,p)),
   onDrop:(p,v)=>{drops=drops.filter(d=>d[0]!=p);if(v!==undefined){drops.push([p,v]);D.onDisconnect(D.ref(db,p)).set(v)}else D.onDisconnect(D.ref(db,p)).cancel()},
   onConn:f=>{conn.push(f);if(now!==null)f(now)}}}

 /* ── 연습 모드 ── 선생님 창이 서버 노릇을 한다 */
 const parts=p=>p.split('/').filter(Boolean);
 class Tree{constructor(){this.v={};this.ls=[]}
  get(p){let o=this.v;for(const k of parts(p)){if(o==null||typeof o!='object')return null;o=o[k]}return o===undefined?null:o}
  clean(v){if(v===TS||v&&typeof v=='object'&&v['.sv'])return Date.now();if(v===null||v===undefined)return null;
   if(typeof v=='object'){const o={};let n=0;for(const k in v){const x=this.clean(v[k]);if(x!==null){o[k]=x;n++}}return n?(Array.isArray(v)?Object.assign([],o):o):null}return v}
  put(p,v){const ks=parts(p),trail=[this.v];let o=this.v;for(const k of ks.slice(0,-1)){if(o[k]==null||typeof o[k]!='object')o[k]={};o=o[k];trail.push(o)}
   v=this.clean(v);const last=ks.at(-1);if(v===null)delete o[last];else o[last]=v;
   for(let i=trail.length-1;i>0;i--)if(!Object.keys(trail[i]).length)delete trail[i-1][ks[i-1]]}
  write(list){for(const [p,v] of list)this.put(p,v);
   for(const l of [...this.ls])if(list.some(([p])=>(p+'/').startsWith(l.p+'/')||(l.p+'/').startsWith(p+'/'))){const j=JSON.stringify(this.get(l.p));if(j!==l.j){l.j=j;l.f(JSON.parse(j))}}}
  on(p,f){const l={p,f,j:JSON.stringify(this.get(p))};this.ls.push(l);queueMicrotask(()=>f(JSON.parse(l.j)));return()=>this.ls=this.ls.filter(x=>x!=l)}}
 const ok=(op,p,v,uid,t)=>!window.RULE_CHECK||window.RULE_CHECK(op,p,v,uid,t);
 const no=(p)=>Object.assign(new Error('PERMISSION_DENIED '+p),{code:'PERMISSION_DENIED'});

 function api(tree,uid){const w=async list=>{for(const [p,v] of list)if(!ok('write',p,tree.clean(v),uid,tree)){console.warn('거절됨',uid,p);throw no(p)}tree.write(list)};
  return {uid,mode:'practice',now:()=>Date.now(),
   on:(p,f,bad)=>{if(!ok('read',p,null,uid,tree)){console.warn('읽기 거절됨',uid,p);bad?.(no(p));return()=>{}}return tree.on(p,f)},get:async p=>tree.get(p),
   set:(p,v)=>w([[p,v]]),update:(p,o)=>w(Object.entries(o).map(([k,v])=>[p+'/'+k,v])),remove:p=>w([[p,null]]),onDrop(){},onConn:f=>f(true)}}

 function hub(){const tree=new Tree(),ch=new BroadcastChannel('quizshow-net'),subs={},me=api(tree,'teacher');
  me.tree=tree;me.as=uid=>api(tree,uid);
  ch.onmessage=async({data:m})=>{if(m.to!='hub')return;const a=api(tree,m.uid),re=x=>ch.postMessage({to:m.uid,id:m.id,...x});
   if(m.op=='on'){subs[m.uid+m.id]?.();subs[m.uid+m.id]=a.on(m.p,v=>re({v}),()=>re({deny:1}));return}
   if(m.op=='get')return re({v:tree.get(m.p)});
   if(m.op=='drop'){(hub.drops??={})[m.uid]=[m.p,m.v];return}
   if(m.op=='bye'){const d=hub.drops?.[m.uid];if(d&&tree.get(d[0])!==null)tree.write([d]);for(const k in subs)if(k.startsWith(m.uid)){subs[k]();delete subs[k]}return}
   try{await a[m.op](m.p,m.v);re({v:null})}catch{re({deny:1})}};
  ch.postMessage({to:'all',hub:1});return me}

 function spoke(){const ch=new BroadcastChannel('quizshow-net');let uid=sessionStorage.qzUid||(sessionStorage.qzUid='s'+Math.random().toString(36).slice(2,10)),n=0;const wait={},on={},conn=[];let drop=null;
  const call=(op,p,v)=>new Promise((y,x)=>{const id=++n;wait[id]=[y,x];ch.postMessage({to:'hub',uid,id,op,p,v});setTimeout(()=>{if(wait[id]){delete wait[id];x(new Error('선생님 창이 열려 있지 않아요.'))}},4000)});
  ch.onmessage=({data:m})=>{if(m.to=='all'&&m.hub){for(const id in on)ch.postMessage({to:'hub',uid,id:+id,op:'on',p:on[id].p});if(drop)ch.postMessage({to:'hub',uid,op:'drop',p:drop[0],v:drop[1]});conn.forEach(f=>f(true));return}
   if(m.to!=uid)return;if(on[m.id])return m.deny?on[m.id].bad?.():on[m.id].f(m.v);const w=wait[m.id];if(w){delete wait[m.id];m.deny?w[1](no('')):w[0](m.v)}};
  addEventListener('pagehide',()=>ch.postMessage({to:'hub',uid,op:'bye'}));
  return {uid,mode:'practice',now:()=>Date.now(),on(p,f,bad){const id=++n;on[id]={p,f,bad};ch.postMessage({to:'hub',uid,id,op:'on',p});return()=>delete on[id]},
   get:p=>call('get',p),set:(p,v)=>call('set',p,v),update:(p,v)=>call('update',p,v),remove:p=>call('remove',p),
   onDrop(p,v){drop=v===undefined?null:[p,v];ch.postMessage({to:'hub',uid,op:'drop',p,v:v??null})},onConn:f=>{conn.push(f);f(true)}}}

 return {TS,live,open:role=>live?fire():Promise.resolve(role=='teacher'?hub():spoke())}})();
