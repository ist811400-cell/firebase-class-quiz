/* 학생 크롬북: 답을 쓰는 곳. 문제와 정답은 TV에만 나온다 */
const app=$('#app');let net,room='',me=null,pub,fb=null,offs=[],scr='',mine={},wait=0,tick=0;
const mem={get:()=>{try{return JSON.parse(localStorage.qzMe)||{}}catch{return{}}},set:v=>localStorage.qzMe=JSON.stringify(v)};
const show=(k,h)=>{if(scr==k)return false;scr=k;app.innerHTML=h;return true};
const card=(t,p,c='')=>`<div class="card ${c}">${t}${p?`<p>${p}</p>`:''}</div>`;

function joinForm(msg=''){offs.forEach(f=>f());offs=[];me=null;pub=undefined;fb=null;$('#me').hidden=true;scr='';const m=mem.get(),code=new URLSearchParams(location.search).get('r')||'';let f=m.face??rnd(16);
 show('join',`<form class="card"><h1>우리 반 퀴즈쇼</h1><label>방 번호<input id="c" inputmode="numeric" maxlength="4" autocomplete="off" value="${esc(code.replace(/\D/g,'').slice(0,4))}"></label><label>별명<small>진짜 이름 말고 별명으로 써 주세요</small><input id="n" maxlength="8" autocomplete="off" value="${esc(m.name||'')}"></label><label id="fl">동물 고르기</label><div class="faces" role="radiogroup" aria-labelledby="fl">${AN.map((a,i)=>`<button type="button" role="radio" aria-label="${a.k}" aria-checked="${i==f}" data-i="${i}">${face(i)}</button>`).join('')}</div><button class="go">들어가기</button><div class="msg no" role="alert">${esc(msg)}</div></form>`);
 const F=$('form');($('#c').value?$('#n'):$('#c')).focus();$('.faces').onclick=e=>{const b=e.target.closest('button');if(!b)return;f=+b.dataset.i;$$('.faces button').forEach(x=>x.setAttribute('aria-checked',x==b))};
 F.onsubmit=async e=>{e.preventDefault();const c=$('#c').value.trim(),n=$('#n').value.normalize('NFC').replace(/\s+/g,' ').trim(),M=$('.msg'),B=$('.go');if(!/^\d{4}$/.test(c))return M.textContent='TV에 나온 방 번호 네 자리를 써 주세요.';if(!n)return M.textContent='별명을 써 주세요.';
  B.disabled=true;M.textContent='';try{await enter(c,n,f)}catch(x){console.warn(x);B.disabled=false;M.textContent=x.code?'들어가지 못했어요. 방 번호를 다시 확인해 주세요.':x.message}}}

async function enter(c,name,f){if(!await net.get('rooms/'+c+'/made'))throw new Error('그런 방이 없어요. TV의 방 번호를 다시 확인해 주세요.');
 room='rooms/'+c;const P=room+'/players/'+net.uid,put=()=>net.set(P,{name:me.name,face:me.face,on:true});me={name,face:f,code:c};await put();net.onDrop(P+'/on',false);mem.set({name,face:f,code:c,at:Date.now()});
 $('#me').hidden=false;let kicked=false;
 offs=[net.on(room+'/fb/'+net.uid,v=>{fb=v;if(v?.kick){kicked=true;net.onDrop(P+'/on');mem.set({name:me?.name,face:me?.face});return joinForm('선생님이 내보냈어요. 별명을 바꿔서 다시 들어올 수 있어요.')}draw()}),
  net.on(P,v=>{if(!me||kicked)return;if(!v){if(pub)setTimeout(()=>me&&!kicked&&put().catch(()=>{}),400);return}if(v.name!=me.name){me.name=v.name;mem.set({...mem.get(),name:v.name})}if(!v.on)net.set(P+'/on',true).catch(()=>{});draw()}),
  net.on(room+'/pub',v=>{const had=pub;pub=v;if(!v){if(had&&net.mode=='live'){mem.set({name:me?.name,face:me?.face});joinForm('게임이 끝났어요. 새 방 번호로 들어와 주세요.')}return}draw()})];}

function draw(){if(!me)return;$('#mf').innerHTML=face(me.face);$('#mn').textContent=me.name;$('#ms').textContent=(fb?.score||0)+'점';if(!pub)return show('w',card('<h1>들어왔어요!</h1>','TV를 봐 주세요'));
 const p=pub,F=fb?.k&&fb.k==p.k?fb:null;clearInterval(tick);
 if(p.ph=='lobby')return show('lobby',card('<h1>들어왔어요!</h1>','친구들이 모두 들어올 때까지 기다려 주세요'));
 if(p.ph=='card')return show('card'+p.k,card(`<h1>${esc(p.type)}</h1>`,`${p.no}번째 문제가 곧 나와요. TV를 봐 주세요`));
 if(p.ph=='podium')return show('pod',card(`<h1>오늘 내 점수</h1><div class="big">${fb?.score||0}점</div>`,'TV에서 시상식을 봐 주세요'));
 if(p.ph=='box'){if(p.box?.uid==net.uid&&p.box.s=='ask'){if(show('ask'+p.k,`<div class="card"><h1>점수상자가 왔어요!</h1><p>좋은 일도, 나쁜 일도 생길 수 있어요</p><div class="two"><button class="go" data-v="open">열기</button><button class="go b" data-v="pass">포기</button></div><div class="msg"></div></div>`))$('.two').onclick=async e=>{const b=e.target.closest('button');if(!b)return;$$('.two button').forEach(x=>x.disabled=true);try{await net.set(room+'/pick/'+net.uid,p.k+':'+b.dataset.v)}catch{$$('.two button').forEach(x=>x.disabled=false);$('.msg').textContent='보내지 못했어요. 다시 눌러 주세요.'}};return}
  return show('box'+p.k+p.box?.uid,card(`<h1>${p.box?.uid==net.uid?'두근두근!':'점수상자를 여는 중'}</h1>`,'TV를 봐 주세요'))}
 if(p.ph=='reveal'){const n=F?.pts||0;return show('rv'+p.k+n,n?card(`<h1>+${n}점</h1>`,`정답은 ${esc(p.ans)}`,'good'):card(`<h1>정답은 ${esc(p.ans)}</h1>`,'다음 문제에 도전해요'))}
 if(p.mode=='fast'&&F?.r=='ok')return show('ok'+p.k+F.rank,card('<h1>정답입니다!</h1>',`${F.rank}등으로 맞혔어요. 친구들이 맞힐 때까지 답은 비밀!`,'good'));
 if(p.open!=p.k){if(p.ph=='play'&&p.openAt>net.now())return show('look'+p.k,card('<h1>TV를 잘 보세요!</h1>','공이 든 컵을 눈으로 따라가요'));return show('end'+p.k,card(mine.k==p.k&&p.mode=='once'?`<h1>내 답: ${esc(mine.t)}</h1>`:'<h1>답 받기가 끝났어요</h1>','TV를 봐 주세요'))}
 if(show('in'+p.k,`<form class="card"><h1>${p.no}번 문제</h1><p>${esc(p.type)}${p.num?', 숫자로 답해요':''}</p><label for="ans" style="text-align:center">답</label><input id="ans" maxlength="30" autocomplete="off" autocapitalize="off" spellcheck="false" ${p.num?'inputmode="numeric"':''}><button class="go">제출</button><div class="msg" role="status"></div></form>`)){if(mine.k==p.k&&p.mode=='once')$('#ans').value=mine.t;$('#ans').focus();$('form').onsubmit=send;$('#ans').oninput=status}
 status();tick=setInterval(status,250)}

function status(){const B=$('form .go'),M=$('form .msg'),I=$('#ans');if(!B||!I||!pub)return;const p=pub,F=fb?.k==p.k?fb:null,now=net.now();
 if(p.mode=='once'){const left=Math.max(0,Math.ceil((p.endsAt-now)/1000)),s=mine.k==p.k&&!mine.sending,same=s&&I.value.trim()==mine.t;B.disabled=!!mine.sending||same;B.textContent=mine.sending?'보내는 중':same?'제출했어요':s?'답 고쳐서 제출':'제출';M.className='msg '+(same?'ok':'');M.textContent=mine.err||(same?`시간 안에는 고칠 수 있어요 (${left}초)`:`남은 시간 ${left}초`);return}
 const lock=F?.r=='no'?Math.ceil((F.until-now)/1000):0,pend=wait>Date.now();if(F?.r=='no'&&F.until!=mine.until){mine.until=F.until;wait=0;I.select()}
 B.disabled=lock>0||pend;B.textContent=lock>0?`${lock}초 뒤에 다시`:pend?'확인하는 중':'제출';M.className='msg '+(lock>0?'no':'');M.textContent=mine.err||(lock>0?'아쉬워요! 다시 생각해 봐요':'')}
async function send(e){e.preventDefault();const t=$('#ans').value.normalize('NFC').trim().slice(0,30),p=pub;if(!t||$('form .go').disabled)return;
 if(p.num&&parseNum(t)===null){mine={...mine,err:'숫자로 써 주세요.'};status();setTimeout(()=>{delete mine.err},2500);return}
 const old=mine;mine={k:p.k,t,sending:1,until:mine.until};if(p.mode=='fast')wait=Date.now()+4000;status();
 try{await net.set(`${room}/answers/${p.k}/${net.uid}`,{t,at:Net.TS});delete mine.sending}catch(x){mine={...old,err:'보내지 못했어요. 다시 눌러 주세요.'};wait=0;setTimeout(()=>{delete mine.err},2500)}status()}

(async()=>{app.innerHTML=card('<h1>연결하는 중이에요</h1>','');try{net=await Net.open('student')}catch(e){console.error(e);app.innerHTML=card('<h1>연결하지 못했어요</h1>','인터넷을 확인하고 새로고침해 주세요');return}
 let first=true;net.onConn(on=>{$('#net').hidden=on||first;if(on)first=false;if(on&&me)net.set(room+'/players/'+net.uid,{name:me.name,face:me.face,on:true}).catch(()=>{})});
 const m=mem.get();if(m.code&&Date.now()-m.at<108e5){try{await enter(m.code,m.name,m.face);return}catch(e){console.warn(e.message)}}joinForm()})();
