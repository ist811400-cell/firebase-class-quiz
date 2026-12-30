/* 문제 만들기 창 */
const newId=()=>'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
/* 큰 사진은 TV 크기에 맞게 줄여서 보관한다 */
async function slim(file){if(!file.type.startsWith('image/')||file.type=='image/svg+xml'||file.type=='image/gif')return file;
 const b=await createImageBitmap(file).catch(()=>null);if(!b)throw new Error('이 사진은 열 수 없어요. JPG나 PNG로 바꿔 주세요.');
 const k=Math.min(1,1920/Math.max(b.width,b.height));if(k==1&&file.size<9e5)return file;
 const c=new OffscreenCanvas(Math.round(b.width*k),Math.round(b.height*k));c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.convertToBlob({type:'image/webp',quality:.86})}
const kindOf=t=>t.startsWith('video/')?'video':t.startsWith('audio/')?'audio':'image';
const ytId=u=>(String(u).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)||[])[1]||'';
const baseName=n=>n.normalize('NFC').replace(/\.[^.]+$/,'').trim();

function openMaker(old,after){const d=$('#dlg'),q=old?structuredClone(old):{id:newId(),type:TYPES[tab]&&tab!='cup'?tab:'zoom',q:'',a:[],mine:1};let files=[],prev='';
 const T=Object.entries(TYPES).filter(([k])=>k!='cup');
 const view=async()=>{const t=q.type,pic=TYPES[t].pic,needFile=pic||t=='song'||t=='slide';
  const have=!files.length&&q.media?await Store.url(q.media):prev,kind=files.length?kindOf(files[0].type):q.kind||(pic?'image':'audio'),many=files.length>1,av=have&&!many&&kind!='image';
  d.innerHTML=`<h2>${old?'문제 고치기':'문제 만들기'}</h2>
  <label>퀴즈 종류<select id="mT">${T.map(([k,v])=>`<option value="${k}" ${k==t?'selected':''}>${v.n}</option>`).join('')}</select></label>
  ${needFile?`<label>${pic?'사진':t=='song'?'노래 파일':'사진, 영상, 소리'}<small>${pic||t=='slide'?'여러 장을 한꺼번에 넣으면 파일 이름이 정답이 됩니다.':'MP3 같은 소리 파일을 넣어 주세요.'}${t=='slide'?' PPT는 "다른 이름으로 저장"에서 PNG로 저장한 뒤 넣어 주세요.':''}</small></label><div class="drop" tabindex="0" role="button">${many?`${files.length}개를 골랐어요`:files.length?esc(files[0].name):have?'다른 파일로 바꾸기':'여기에 끌어다 놓거나 눌러서 고르세요'}</div><input type="file" id="mF" hidden ${pic||t=='slide'?'multiple':''} accept="${pic?'image/*':t=='song'?'audio/*':'image/*,video/*,audio/*'}">`:''}
  ${have&&!many?`<div class="pvm">${kind=='image'?`<img src="${have}" alt="">${t=='zoom'?'<i></i>':''}`:kind=='video'?`<video src="${have}" controls></video>`:`<audio src="${have}" controls></audio>`}</div>`:''}
  ${t=='zoom'&&have&&!many?`<label>확대해서 시작할 곳을 사진에서 눌러 주세요</label><label>처음 확대 크기 <span id="mZo">${q.z||14}배</span><input type="range" id="mZ" min="4" max="30" value="${q.z||14}"></label>`:''}
  ${(t=='slide'||t=='song')&&!files.length&&!q.media?`<label>또는 유튜브 주소<small>영상은 선생님 창에만 보이고 TV에는 소리만 나와요.</small><input id="mY" value="${q.yt?'https://youtu.be/'+esc(q.yt):''}" placeholder="https://youtu.be/..."></label>${t=='slide'&&q.yt?`<label class="chk"><input type="checkbox" id="mTv" ${q.ytTv?'checked':''}>영상을 TV에도 보여 주기</label>`:''}${q.yt?`<iframe class="ytv" title="유튜브 미리 보기" allow="encrypted-media" src="https://www.youtube.com/embed/${esc(q.yt)}?rel=0"></iframe><small>여기서 재생되지 않는 영상은 수업에서도 나오지 않아요.</small>`:''}`:''}
  ${av||(t=='slide'||t=='song')&&!many&&!have?`<div class="two"><label>시작(초)<input id="mA" type="number" min="0" step="0.5" value="${q.from??''}" placeholder="0"></label><label>끝(초)<input id="mB" type="number" min="0" step="0.5" value="${q.to??''}" placeholder="끝까지"></label></div>${t=='song'?`<div class="two"><label>후렴 시작(초)<small>정답을 공개하면 여기부터 나와요</small><input id="mC" type="number" min="0" step="0.5" value="${q.cf??''}" placeholder="비워 두면 안 나와요"></label><label>후렴 끝(초)<small>여기서 멈춰요</small><input id="mD" type="number" min="0" step="0.5" value="${q.ct??''}" placeholder="끝까지"></label></div>`:''}`:''}
  ${many?'':`${t=='cho'?`<label>도움말<small>초성 아래에 보여요. 예: 분식</small><input id="mQ" value="${esc(q.q)}"></label>`:`<label>문제 글${pic?'<small>비워 두어도 됩니다</small>':''}<textarea id="mQ">${esc(q.q)}</textarea></label>`}
  <label>정답<small>${t=='num'?'숫자만 적어 주세요. 단위는 아래 칸에 적습니다.':'인정할 답이 여러 개면 쉼표로 나눠 주세요. 맨 앞의 답이 TV에 나옵니다.'}</small><input id="mAns" value="${esc((q.a||[]).join(', '))}"></label>
  ${t=='num'?`<label>단위<input id="mU" value="${esc(q.unit||'')}" placeholder="시간, 개, m"></label>`:''}
  <div class="two"><label>힌트<small>단추를 누르면 나와요</small><input id="mH" value="${esc(q.hint||'')}"></label><label>풀이<small>정답과 함께 나와요</small><input id="mN" value="${esc(q.note||'')}"></label></div>`}
  <p class="err" hidden></p>
  <div class="end">${old?'<button id="mDel">지우기</button><span class="sp"></span>':''}<button id="mX">닫기</button><button id="mOk" class="strong">저장</button></div>`;
  const keep=()=>{const v=(i,k)=>{const e=$('#'+i,d);if(e)q[k]=e.value.trim()};v('mQ','q');v('mH','hint');v('mN','note');v('mU','unit');v('mA','from');v('mB','to');v('mC','cf');v('mD','ct');const a=$('#mAns',d);if(a)q.a=(t=='num'?[a.value.replace(/,/g,'')]:a.value.split(',')).map(x=>x.trim()).filter(Boolean);const y=$('#mY',d);if(y)q.yt=ytId(y.value);const tv=$('#mTv',d);if(tv)q.ytTv=tv.checked};
  const err=m=>{const e=$('.err',d);e.hidden=false;e.textContent=m;e.scrollIntoView({block:'nearest'})};
  $('#mT',d).onchange=e=>{keep();const was=TYPES[q.type].pic,now=TYPES[e.target.value].pic;q.type=e.target.value;if(!!was!=!!now&&!(was&&q.type=='slide')){files=[];if(prev)URL.revokeObjectURL(prev);prev=''}view()};
  const take=l=>{keep();const okk=x=>pic?x.type.startsWith('image/'):t=='song'?x.type.startsWith('audio/'):/^(image|video|audio)\//.test(x.type);const g=[...l].filter(okk);if(!g.length)return err('이 퀴즈에 쓸 수 없는 파일이에요.');files=pic||t=='slide'?g:g.slice(0,1);if(prev)URL.revokeObjectURL(prev);prev=files.length==1?URL.createObjectURL(files[0]):'';if(files.length==1&&!q.a.length&&t!='song')q.a=[baseName(files[0].name)];q.yt='';view()};
  const dr=$('.drop',d);if(dr){const f=$('#mF',d);dr.onclick=()=>f.click();dr.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();f.click()}};f.onchange=()=>take(f.files);dr.ondragover=e=>{e.preventDefault();dr.classList.add('in')};dr.ondragleave=()=>dr.classList.remove('in');dr.ondrop=e=>{e.preventDefault();take(e.dataTransfer.files)}}
  const im=$('.pvm img',d),dot=$('.pvm i',d);if(dot){const put=()=>{dot.style.left=im.offsetLeft+im.offsetWidth*(q.fx??.5)+'px';dot.style.top=im.offsetTop+im.offsetHeight*(q.fy??.5)+'px'};im.onload=put;if(im.complete)put();im.onclick=e=>{q.fx=e.offsetX/im.offsetWidth;q.fy=e.offsetY/im.offsetHeight;put()}}
  const z=$('#mZ',d);if(z)z.oninput=()=>{q.z=+z.value;$('#mZo',d).textContent=z.value+'배'};
  const yi=$('#mY',d);if(yi)yi.onchange=()=>{if(yi.value.trim()&&!ytId(yi.value))return err('유튜브 주소를 확인해 주세요.');const o=q.yt;keep();if(o!=q.yt)view()};
  $('#mX',d).onclick=()=>d.close();
  if(old)$('#mDel',d).onclick=async e=>{if(e.target.dataset.sure){await Store.del(old);d.close();after(null)}else{e.target.dataset.sure=1;e.target.textContent='한 번 더 누르면 지워져요'}};
  $('#mOk',d).onclick=async()=>{keep();try{
   if(files.length>1){for(const f of files){const id=newId(),b=await slim(f);await Store.putMedia('m'+id,b,f.name);await Store.put({id,type:t,q:'',a:[baseName(f.name)],media:'m'+id,kind:kindOf(f.type),mine:1})}d.close();after(null,files.length);return}
   if((pic||t=='song'&&!q.yt)&&!files.length&&!q.media)return err(pic?'사진을 넣어 주세요.':'노래 파일이나 유튜브 주소를 넣어 주세요.');if((t=='song'||t=='slide')&&+q.to&&+q.to<=(+q.from||0))return err('끝(초)은 시작(초)보다 커야 해요.');
   if(t=='song'){if(+q.ct&&!hasCh(q))return err('후렴 시작(초)을 적어 주세요.');if(+q.ct&&+q.ct<=+q.cf)return err('후렴 끝(초)은 후렴 시작(초)보다 커야 해요.');if(hasCh(q)&&+q.cf>=$('.pvm audio',d)?.duration)return err('후렴 시작(초)이 노래 길이보다 길어요.')}else{delete q.cf;delete q.ct}
   if(!q.a.length)return err('정답을 적어 주세요.');if(t=='num'&&parseNum(q.a[0])===null)return err('정답은 숫자로 적어 주세요.');
   if((t=='joke'||t=='num')&&!q.q)return err('문제 글을 적어 주세요.');if(t=='slide'&&!q.q&&!files.length&&!q.media&&!q.yt)return err('문제 글이나 파일을 넣어 주세요.');
   if(files.length){const b=await slim(files[0]);q.media='m'+newId();q.kind=kindOf(files[0].type);await Store.putMedia(q.media,b,files[0].name)}
   if(!needFile){delete q.media;delete q.kind}if(t!='song'&&t!='slide')delete q.yt;if(t!='slide'||!q.yt)delete q.ytTv;
   await Store.put(q);d.close();after(q)}catch(e){err(e.name=='QuotaExceededError'?'이 컴퓨터의 저장 공간이 모자라요.':e.message)}}};
 d.onclose=()=>{if(prev)URL.revokeObjectURL(prev);d.onclose=null;if(!d.open)d.innerHTML=''};view();d.showModal()}
