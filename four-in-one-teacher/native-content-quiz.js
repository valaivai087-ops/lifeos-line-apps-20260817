(()=>{'use strict';const config=document.currentScript,app=config.dataset.app||'four';let host=document.getElementById('lifeos-extra-quiz');if(!host){host=document.createElement('section');document.body.prepend(host)}host.replaceChildren();const root=host.attachShadow({mode:'open'});host.addEventListener('keydown',e=>e.stopPropagation());
const css=document.createElement('style');css.textContent=`:host{display:block!important;max-width:1200px!important;margin:16px auto!important;background:#fff!important;color:#173d37!important;font:18px/1.65 system-ui!important;padding:16px!important}*{box-sizing:border-box}h2{margin:0;font-size:24px}h3{margin:8px 0;font-size:21px}button,input,select,textarea{font:inherit;max-width:100%;border:1px solid #9ebbb1;border-radius:8px;padding:10px;background:white;color:#173d37}button{cursor:pointer}button:disabled{opacity:.7;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid #e4ab35}.controls{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}.controls select{flex:1;min-width:220px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.cards button{text-align:left}.cards b,.cards small{display:block}.primary{background:#185d4b;color:#fff}.muted{font-size:15px;color:#546960}.score{font-weight:bold;background:#eaf5ee;padding:12px;font-size:22px}.identity{font-size:16px}article{padding:16px;border:1px solid #bccfc7;border-radius:10px;margin:12px 0;overflow-wrap:anywhere}.question{white-space:pre-wrap;font-size:22px}.options{display:grid;gap:8px;margin:12px 0}.options button{text-align:left}.fields{display:grid;gap:10px;margin:12px 0}.fields label{display:flex;align-items:center;gap:8px}.fields input{width:100%;min-width:0}.feedback{background:#f1f6f3;padding:12px;margin:12px 0}.feedback b{color:#b02121}.correct{background:#e4f4e8;border:2px solid #1d7a42}.wrong{background:#fff0f0;border:2px solid #b22}.passage{white-space:pre-wrap;background:#f6f8f7;padding:12px}textarea{width:100%;min-height:150px}.history{max-height:300px;overflow:auto}[hidden]{display:none!important}@media(max-width:550px){:host{margin:8px!important;padding:12px!important;font-size:17px!important}.cards{grid-template-columns:1fr}article{padding:12px}.question{font-size:20px}.controls select{width:100%}}`;
root.append(css);const heading=document.createElement('h2');heading.textContent='本 APP 原教材｜各課各題型計分測驗';root.append(heading);const main=document.createElement('div');main.textContent='載入原教材題庫…';root.append(main);
let data,unitId,run=null,closeExam=null;
function lifeosExamScreen(node,onExit){
 const parent=node.parentNode, marker=document.createComment('exam-position'), d=document.createElement('dialog'), previous=document.activeElement;
 if(typeof d.showModal!=='function')throw Error('瀏覽器不支援專注測驗');
 const css=document.createElement('style');css.textContent='dialog.lifeos-exam-lock::backdrop{background:#f4f7fa} dialog.lifeos-exam-lock [hidden]{display:none!important}';d.append(css);
 d.className='lifeos-exam-lock';d.setAttribute('aria-label','專注測驗');d.style.cssText='box-sizing:border-box;width:min(100%,1100px);height:100dvh;max-height:100%;max-width:100%;padding:16px;margin:auto;border:0;background:white;color:#173d37;overflow:auto';
 const header=document.createElement('div'), title=document.createElement('strong'), exit=document.createElement('button');title.textContent='專注測驗｜教材已遮蔽';exit.type='button';exit.textContent='提前交卷';exit.style.marginInlineStart='1em';const clock=window.LifeOSExamTimer.indicator();header.append(title,clock,exit);d.append(header);
 parent.insertBefore(marker,node);d.append(node);document.body.append(d);
 try{window.speechSynthesis?.cancel();document.querySelectorAll('audio,video').forEach(m=>m.pause());d.showModal();}catch(e){marker.replaceWith(node);d.remove();throw e;}
 const exitRequest=()=>{if(confirm('提前交卷？未確認的空格以現有答案計分，交卷後不可修改。'))onExit();};exit.onclick=exitRequest;
 const cancel=e=>{e.preventDefault();exitRequest();};d.addEventListener('cancel',cancel);
 const leave=e=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',leave);
 let closed=false;return (finished=false)=>{if(closed)return;if(finished){exit.textContent='回教材';exit.onclick=onExit;d.removeEventListener('cancel',cancel);d.addEventListener('cancel',e=>{e.preventDefault();onExit();},{once:true});window.removeEventListener('beforeunload',leave);return;}closed=true;window.removeEventListener('beforeunload',leave);d.close();marker.replaceWith(node);d.remove();previous?.focus?.();};
}

const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};const who=()=>document.getElementById('lg-person')?.textContent||'尚未綁定學生身分';
const normalize=s=>String(s).normalize('NFKC').replace(/[‘’]/g,"'").toLowerCase().trim().replace(/[.!?。]+$/,'').replace(/\s+/g,' ');
function variants(s){let a=[s],m;for(let n=0;n<8;n++){let changed=false;a=a.flatMap(t=>{m=t.match(/\(([^()]*)\)/);if(!m)return[t];changed=true;return[t.replace(m[0],m[1]),t.replace(m[0],'')]});if(!changed)break}for(let n=0;n<8;n++){let changed=false;a=a.flatMap(t=>{m=t.match(/([A-Za-z]+)\/([A-Za-z]+)/);if(!m)return[t];changed=true;return[t.replace(m[0],m[1]),t.replace(m[0],m[2])]});if(!changed)break}return [...new Set(a.map(normalize))]}
const max=q=>q.mode==='writing'?0:q.mode==='choice'?1:q.answers.length;

const FULL='全課混合卷（50 題）';
function mixed(questions, unit) {
 const eligible=questions.filter(q=>q.unit===unit&&q.mode==='fill'&&Array.isArray(q.answers)&&q.answers.length);
 const buckets=new Map(), seen=new Set();
 for(const q of eligible){
  const key=[q.prompt,q.passage||'',q.answers.join('|')].map(s=>String(s).normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim()).join('••');
  if(seen.has(key))continue;
  seen.add(key);
  if(!buckets.has(q.category))buckets.set(q.category,[]);
  buckets.get(q.category).push(q);
 }
 const result=[];
 while(result.length<50&&[...buckets.values()].some(a=>a.length))
  for(const group of buckets.values())if(result.length<50&&group.length)result.push(group.shift());
 return result.length===50?result:[];
}

function menu(){run?.timer?.stop();if(closeExam){closeExam();closeExam=null;}run=null;main.replaceChildren();const controls=el('div',undefined,'controls'),select=el('select');select.setAttribute('aria-label','測驗課次');for(const u of data.units){const o=el('option',u.title);o.value=u.id;select.append(o)}select.value=unitId;select.onchange=()=>{unitId=select.value;menu()};controls.append(select);main.append(controls);
const bridge=window.LifeOSGrades;const questions=mixed(data.questions,unitId);
main.append(el('p','全課混合卷：'+questions.length+' 題。只出可自動判分的填答題，沒有單選、自評或分題型入口。','muted'));
main.append(el('p','限時 30 分鐘｜開始後持續倒數，離開或重新整理不重算時間，時間到自動交卷。','muted'));
if(bridge?.isRestoringIdentity()){main.append(el('p','正在確認已綁定的身分，不用重新輸入驗證碼。','muted'));return;}
if(!bridge?.hasIdentity()){const unlock=el('button','先綁定學生身分','primary');unlock.disabled=!bridge;unlock.onclick=()=>bridge.require();main.append(unlock);return;}
const saved=bridge.officialScores();
const prior=saved.find(r=>r.unit===officialUnit(app,unitId,FULL));const b=el('button',prior?'重練全課混合卷（不改首次成績）':'開始全課混合卷（50 題）','primary');
if(window.LifeOSExamTimer.exists(app,bridge.getProfile(),officialUnit(app,unitId,FULL)))b.textContent='繼續未完成測驗（原倒數）';b.disabled=questions.length!==50;b.onclick=()=>start(FULL);main.append(b);
if(prior)main.append(el('p','全課混合卷首次正式紀錄：'+prior.points+'/'+prior.maxPoints+' 分','muted'));

const rollup=saved.filter(r=>r.unit.startsWith(app.toUpperCase()+':'+unitId+'｜'));main.append(el('p','本課累積：'+rollup.reduce((n,r)=>n+r.points,0)+'／'+rollup.reduce((n,r)=>n+r.maxPoints,0)+' 分','muted'));
}
const officialUnit=(app,id,cat)=>app.toUpperCase()+':'+id+'｜'+cat;
function start(category){if(mixed(data.questions,unitId).length!==50)return;if(!window.LifeOSGrades){alert('身分功能未載入，請重新整理。');return}if(!LifeOSGrades.require())return;try{closeExam=lifeosExamScreen(host,()=>run?.locked?menu():expire('提前交卷'));}catch{alert("請用新版 Chrome 或 Safari 開啟專注測驗。");return;}const bridge=window.LifeOSGrades,profile=bridge.getProfile(),unit=officialUnit(app,unitId,category);let timer;try{timer=window.LifeOSExamTimer.open(app,profile,unit,()=>bridge.newId(),bridge.officialScores().some(r=>r.unit===unit));}catch{closeExam();closeExam=null;alert('無法保存測驗進度，請確認瀏覽器允許網站儲存後再開始。');return;}run={id:timer.state.id,timer,profile,unit:unitId,category,identity:who(),questions:mixed(data.questions,unitId),index:timer.state.index,points:timer.state.points,done:false,submitted:false,locked:false};if(timer.state.finished||run.index>=run.questions.length){finish();return;}if(timer.remaining()<=0){expire('時間到');return;}render();timer.watch(document.querySelector('dialog.lifeos-exam-lock .lifeos-exam-countdown'),reason=>{if(reason==='replaced'){alert('這份測驗已在其他分頁開啟，請回到該分頁繼續。');menu();}else expire('時間到');});}
function render(){if(run.locked)return;if(run.timer.remaining()<=0){expire('時間到');return}if(run.index>=run.questions.length){finish();return}run.done=false;main.replaceChildren();const q=run.questions[run.index],answerRun=run,answerIndex=run.index;const total=run.questions.reduce((n,q)=>n+max(q),0),score=el('div',q.unitTitle+'｜'+run.category+'｜'+(total?run.points+'/'+total+' 分':'不計分練習'),'score');score.append(el('div',run.identity,'identity'));main.append(score,el('p','第 '+(run.index+1)+' / '+run.questions.length+' 題'+(max(q)?'，本題 '+max(q)+' 分。':'，本題不計分。')));
const a=el('article');a.dataset.question=q.id;if(q.passage)a.append(el('p',q.passage,'passage'));a.append(el('p',q.prompt,'question'));if(q.zh)a.append(el('p',q.zh));if(q.instruction)a.append(el('p',q.instruction,'muted'));main.append(a);
if(q.mode==='choice'){const opts=el('div',undefined,'options');for(const o of q.options){const b=el('button',o.key+'. '+o.text);b.dataset.choice=o.key;b.onclick=()=>{if(run===answerRun&&run.index===answerIndex)answer([o.key]);};opts.append(b)}a.append(opts)}else if(q.mode==='writing'){const t=el('textarea');t.setAttribute('aria-label','翻譯或改寫答案');a.append(t);const b=el('button','完成作答，查看參考答案','primary');b.onclick=()=>{if(run!==answerRun||run.index!==answerIndex||!t.value.trim()||run.done||run.submitted)return;if(!LifeOSGrades.hasIdentity()||LifeOSGrades.getProfile()!==run.profile){menu();return}t.disabled=true;b.disabled=true;run.done=true;const f=feedback();f.append(el('b','教師參考答案：'+q.answers.join('；')),el('p',q.explanation),el('p','這是開放式練習，不列入分數。'));next(f)};a.append(b)}else{const fields=el('div',undefined,'fields');q.answers.forEach((_,i)=>{const l=el('label','〔'+(i+1)+'〕'),input=el('input');input.autocomplete='off';input.spellcheck=false;input.setAttribute('aria-label','第 '+(i+1)+' 空答案');l.append(input);fields.append(l)});a.append(fields);const inputs=[...fields.querySelectorAll('input')];if(run.timer.state.index===run.index)inputs.forEach((input,i)=>{input.value=run.timer.state.draft[i]||''});inputs.forEach(input=>input.addEventListener('input',()=>{if(run===answerRun&&run.index===answerIndex&&!run.done&&!run.locked){if(!run.timer.draft(inputs.map(x=>x.value)))expire('時間到');}}));const b=el('button','確認答案','primary');b.onclick=()=>{if(run===answerRun&&run.index===answerIndex)answer([...fields.querySelectorAll('input')].map(x=>x.value));};a.append(b)}
const quit=el('button','提前交卷');quit.onclick=()=>{if(confirm('確定提前交卷？已作答分數會鎖定，未作答為零分。'))expire('提前交卷')};main.append(quit)
}
function feedback(){const f=el('div',undefined,'feedback');f.setAttribute('aria-live','polite');main.querySelector('article').append(f);return f}
function next(f){const total=run.questions.reduce((n,q)=>n+max(q),0);if(total)f.append(el('p','目前累積：'+run.points+'／'+total+' 分'));if(run.index+1===run.questions.length){finish(f);return;}const b=el('button','下一題','primary');b.onclick=()=>{if(!run.done||run.locked)return;if(run.timer.remaining()<=0){expire('時間到');return;}if(!LifeOSGrades.hasIdentity()||LifeOSGrades.getProfile()!==run.profile){menu();return;}run.index++;render();const scroller=document.querySelector('dialog.lifeos-exam-lock[open]');if(scroller)scroller.scrollTop=0};f.append(b);b.focus()}
function answer(values){if(!run||run.done||run.submitted||run.locked||values.some(x=>!String(x).trim()))return;if(run.timer.remaining()<=0){expire('時間到');return;}if(!LifeOSGrades.hasIdentity()||LifeOSGrades.getProfile()!==run.profile){alert('身分已變更，請重新開始。');menu();return}const q=run.questions[run.index];run.done=true;const f=feedback();let points=0;q.answers.forEach((a,i)=>{const ok=variants(a).includes(normalize(values[i]));if(ok)points++;f.append(el('p','〔'+(i+1)+'〕'+(ok?'答對，＋1 分':'未得分')+'｜你的答案：'+values[i]),el('b','答案：'+a+(q.mode==='choice'?' · '+q.options.find(o=>o.key===a).text:'')))});if(!run.timer.score(run.index+1,run.points+points)){expire('時間到');return;}run.points+=points;const itemMax=max(q),verdict=points===itemMax?'答對':points===0?'答錯':'部分正確';f.prepend(el('strong',verdict+'｜本題得分 '+points+'／'+itemMax+' 分','item-score'));main.querySelectorAll('article input,article button').forEach(x=>{x.disabled=true;if(x.dataset.choice)x.classList.add(q.answers.includes(x.dataset.choice)?'correct':values.includes(x.dataset.choice)?'wrong':'unselected')});f.append(el('p',q.explanation||'教師原句：'+q.reference));next(f)}
function expire(reason){const attempt=run;if(!attempt||attempt.locked||!attempt.timer.current())return;const st=attempt.timer.state;let points=st.points;const q=attempt.questions[st.index];if(q&&Array.isArray(st.draft)&&!st.finished){q.answers.forEach((a,i)=>{const v=st.draft[i];if(String(v||'').trim()&&variants(a).includes(normalize(v)))points++;});}attempt.points=points;attempt.index=st.index;if(!attempt.timer.finish(points,st.index))return;attempt.reason=reason;finish();}
function finish(lastFeedback){
 const attempt=run;if(!attempt||attempt.submitted||attempt.locked)return;if(!attempt.timer.finish(attempt.points,attempt.timer.state.index))return;attempt.locked=true;const clock=document.querySelector('dialog.lifeos-exam-lock .lifeos-exam-countdown');if(clock)clock.textContent='已鎖定交卷';
 const total=attempt.questions.reduce((n,q)=>n+max(q),0),bridge=window.LifeOSGrades;
 const result=lastFeedback||main;if(!lastFeedback)main.replaceChildren();if(attempt.reason)result.append(el('p',attempt.reason+'｜未作答為零分，答案已鎖定。','muted'));result.append(el('h3',attempt.unit+'｜'+attempt.category),el('div',total?attempt.points+'/'+total+' 分':'開放式練習已完成，不列入分數。','score'),el('p',attempt.identity));
 if(!total){if(closeExam)closeExam(true);const done=el('button','回課次','primary');done.onclick=menu;result.append(done);return;}
 const status=el('p','正在記錄鎖定後的分數…','muted');status.setAttribute('role','status');
 const send=el('button','重新送出原分數','primary'), back=el('button','回課次');back.onclick=menu;
 if(bridge.officialScores().some(r=>r.unit===officialUnit(app,attempt.unit,attempt.category))){attempt.timer.sent();status.textContent='本次是練習；首次正式分數不會更改。';result.append(status,back);if(closeExam)closeExam(true);return;}
 send.hidden=true;
 send.onclick=async()=>{
 if(attempt.submitted||send.disabled||run!==attempt)return;
 if(!bridge.hasIdentity()||bridge.getProfile()!==attempt.profile){status.textContent='身分已變更，請重新測驗。';send.disabled=true;return;}
 send.disabled=true;back.disabled=true;status.textContent='正在提交，請等候雲端確認。';
 try{await bridge.recordVerified({id:attempt.id,unit:officialUnit(app,attempt.unit,attempt.category),correct:attempt.points,total,points:attempt.points,maxPoints:total,selfAssessed:false});attempt.submitted=true;attempt.timer.sent();status.textContent='老師成績台已收到這筆成績。';send.hidden=true;if(run===attempt&&closeExam)closeExam(true);}
 catch{status.textContent='尚未收到雲端確認，請重試。相同交卷不會重複建立。';send.disabled=false;send.hidden=false;}
 finally{back.disabled=false;}
 };result.append(status,send,back);send.onclick();
}
window.addEventListener('lifeos-quiz-identity',()=>{if(data)menu();});
fetch(new URL(config.dataset.bank,config.src)).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{data=d;unitId=d.units.find(u=>u.id===location.hash.slice(1))?.id||d.units[0].id;menu()}).catch(()=>{main.textContent='題庫載入失敗，請重新整理。'});
})();