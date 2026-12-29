/* 문제와 사진·영상·소리를 이 컴퓨터(브라우저 저장소)에 보관하고, 문제집 파일로 내보내고 불러온다 */
const Store=(()=>{
 let db;const open=()=>db??=new Promise((y,n)=>{const r=indexedDB.open('quizshow',1);r.onupgradeneeded=()=>{r.result.createObjectStore('q',{keyPath:'id'});r.result.createObjectStore('m',{keyPath:'id'})};r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
 const tx=async(s,mode,f)=>{const t=(await open()).transaction(s,mode),r=f(t.objectStore(s));return new Promise((y,n)=>{t.oncomplete=()=>y(r?.result);t.onerror=t.onabort=()=>n(t.error)})};
 const urls={};
 const S={
  all:()=>tx('q','readonly',s=>s.getAll()),
  put:q=>tx('q','readwrite',s=>s.put(q)),
  del:async q=>{await tx('q','readwrite',s=>s.delete(q.id));if(q.media)await tx('m','readwrite',s=>s.delete(q.media))},
  media:id=>tx('m','readonly',s=>s.get(id)),
  putMedia:(id,blob,name)=>tx('m','readwrite',s=>s.put({id,blob,name,type:blob.type})),
  async url(id){if(!id)return'';if(!urls[id]){const m=await S.media(id);if(!m)return'';urls[id]=URL.createObjectURL(m.blob)}return urls[id]},
  forget(id){if(urls[id]){URL.revokeObjectURL(urls[id]);delete urls[id]}},
  /* 파일 모양: "QZSHOW1\n" + 목록 길이(12자리) + "\n" + 목록(JSON) + 사진·영상·소리 */
  async save(list){const media=[],blobs=[];for(const q of list)if(q.media){const m=await S.media(q.media);if(m){media.push({id:m.id,name:m.name,type:m.type,size:m.blob.size});blobs.push(m.blob)}}
   const j=new TextEncoder().encode(JSON.stringify({v:1,q:list,media}));return new Blob(['QZSHOW1\n',String(j.length).padStart(12,'0'),'\n',j,...blobs],{type:'application/octet-stream'})},
  async load(file){if(await file.slice(0,8).text()!='QZSHOW1\n')throw new Error('퀴즈쇼 문제집 파일이 아니에요.');
   const n=+await file.slice(8,20).text();const b=JSON.parse(await file.slice(21,21+n).text());let at=21+n;
   if(at+b.media.reduce((a,m)=>a+m.size,0)>file.size)throw new Error('파일이 중간에 잘렸어요. 다시 복사해 주세요.');
   for(const m of b.media){const bytes=await file.slice(at,at+m.size).arrayBuffer();await S.putMedia(m.id,new Blob([bytes],{type:m.type}),m.name);S.forget(m.id);at+=m.size}
   for(const q of b.q)await S.put(q);return b.q.length}};
 return S})();
