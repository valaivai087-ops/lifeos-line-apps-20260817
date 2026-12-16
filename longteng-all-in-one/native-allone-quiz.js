(()=>{'use strict';const config=document.currentScript,app=config.dataset.app||'four';let host=document.getElementById('lifeos-extra-quiz');if(!host){host=document.createElement('section');document.body.prepend(host)}host.replaceChildren();const root=host.attachShadow({mode:'open'});host.addEventListener('keydown',e=>e.stopPropagation());
const css=document.createElement('style');css.textContent=`:host{display:block!important;max-width:1200px!important;margin:16px auto!important;background:#fff!important;color:#173d37!important;font:18px/1.65 system-ui!important;padding:16px!important}*{box-sizing:border-box}h2{margin:0;font-size:24px}h3{margin:8px 0;font-size:21px}button,input,select,textarea{font:inherit;max-width:100%;border:1px solid #9ebbb1;border-radius:8px;padding:10px;background:white;color:#173d37}button{cursor:pointer}button:disabled{opacity:.7;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid #e4ab35}.controls{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}.controls select{flex:1;min-width:220px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.cards button{text-align:left}.cards b,.cards small{display:block}.primary{background:#185d4b;color:#fff}.muted{font-size:15px;color:#546960}.score{font-weight:bold;background:#eaf5ee;padding:12px;font-size:22px}.identity{font-size:16px}article{padding:16px;border:1px solid #bccfc7;border-radius:10px;margin:12px 0;overflow-wrap:anywhere}.question{white-space:pre-wrap;font-size:22px}.options{display:grid;gap:8px;margin:12px 0}.options button{text-align:left}.fields{display:grid;gap:10px;margin:12px 0}.fields label{display:flex;align-items:center;gap:8px}.fields input{width:100%;min-width:0}.feedback{background:#f1f6f3;padding:12px;margin:12px 0}.feedback b{color:#b02121}.correct{background:#e4f4e8;border:2px solid #1d7a42}.wrong{background:#fff0f0;border:2px solid #b22}.passage{white-space:pre-wrap;background:#f6f8f7;padding:12px}textarea{width:100%;min-height:150px}.history{max-height:300px;overflow:auto}[hidden]{display:none!important}@media(max-width:550px){:host{margin:8px!important;padding:12px!important;font-size:17px!important}.cards{grid-template-columns:1fr}article{padding:12px}.question{font-size:20px}.controls select{width:100%}}`;
root.append(css);const heading=document.createElement('h2');heading.textContent='本 APP 原教材｜各課各題型計分測驗';root.append(heading);const main=document.createElement('div');main.textContent='載入原教材題庫…';root.append(main);
let data,unitId,run=null,closeExam=null;
function lifeosExamScreen(node,onExit){
 const parent=node.parentNode, marker=document.createComment('exam-position'), d=document.createElement('dialog'), previous=document.activeElement;
 if(typeof d.showModal!=='function')throw Error('瀏覽器不支援專注測驗');
 const css=document.createElement('style');css.textContent='dialog.lifeos-exam-lock::backdrop{background:#f4f7fa} dialog.lifeos-exam-lock [hidden]{display:none!important}';d.append(css);
 d.className='lifeos-exam-lock';d.setAttribute('aria-label','專注測驗');d.style.cssText='box-sizing:border-box;width:min(100%,1100px);height:100dvh;max-height:100%;max-width:100%;padding:16px;margin:auto;border:0;background:white;color:#173d37;overflow:auto';
 const header=document.createElement('div'), title=document.createElement('strong'), exit=document.createElement('button');title.textContent='專注測驗｜教材已遮蔽';exit.type='button';exit.textContent='退出測驗';exit.style.marginInlineStart='1em';header.append(title,exit);d.append(header);
 parent.insertBefore(marker,node);d.append(node);document.body.append(d);
 try{window.speechSynthesis?.cancel();document.querySelectorAll('audio,video').forEach(m=>m.pause());d.showModal();}catch(e){marker.replaceWith(node);d.remove();throw e;}
 const exitRequest=()=>{if(confirm('退出將放棄尚未完成的測驗，確定退出？'))onExit();};exit.onclick=exitRequest;
 const cancel=e=>{e.preventDefault();exitRequest();};d.addEventListener('cancel',cancel);
 const leave=e=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',leave);
 let closed=false;return (finished=false)=>{if(closed)return;if(finished){exit.textContent='回教材';exit.onclick=onExit;d.removeEventListener('cancel',cancel);d.addEventListener('cancel',e=>{e.preventDefault();onExit();},{once:true});window.removeEventListener('beforeunload',leave);return;}closed=true;window.removeEventListener('beforeunload',leave);d.close();marker.replaceWith(node);d.remove();previous?.focus?.();};
}

const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};const who=()=>document.getElementById('lg-person')?.textContent||'尚未綁定學生身分';
const normalize=s=>String(s).normalize('NFKC').replace(/[‘’]/g,"'").toLowerCase().trim().replace(/[.!?。]+$/,'').replace(/\s+/g,' ');
function variants(s){let a=[s],m;for(let n=0;n<8;n++){let changed=false;a=a.flatMap(t=>{m=t.match(/\(([^()]*)\)/);if(!m)return[t];changed=true;return[t.replace(m[0],m[1]),t.replace(m[0],'')]});if(!changed)break}for(let n=0;n<8;n++){let changed=false;a=a.flatMap(t=>{m=t.match(/([A-Za-z]+)\/([A-Za-z]+)/);if(!m)return[t];changed=true;return[t.replace(m[0],m[1]),t.replace(m[0],m[2])]});if(!changed)break}return [...new Set(a.map(normalize))]}
const max=q=>q.mode==='writing'?0:q.mode==='choice'?1:q.answers.length;
function menu(){if(closeExam){closeExam();closeExam=null;}run=null;main.replaceChildren();const controls=el('div',undefined,'controls'),select=el('select');select.setAttribute('aria-label','測驗課次');for(const u of data.units){const o=el('option',u.title);o.value=u.id;select.append(o)}select.value=unitId;select.onchange=()=>{unitId=select.value;menu()};controls.append(select);main.append(controls);
const bridge=window.LifeOSGrades;const questions=data.questions.filter(q=>q.unit===unitId),cats=[...new Set(questions.map(q=>q.category))];main.append(el('p','本課 '+questions.length+' 題・'+cats.length+' 個題型。依本課題型練習並記分。','muted'));
if(bridge?.isRestoringIdentity()){main.append(el('p','正在確認已綁定的身分，不用重新輸入驗證碼。','muted'));return;}if(!bridge?.hasIdentity()){const unlock=el('button','先綁定學生身分','primary');unlock.disabled=!bridge;unlock.onclick=()=>bridge.require();main.append(unlock);return;}const saved=bridge.officialScores();const cards=el('div',undefined,'cards');for(const cat of cats){const qs=questions.filter(q=>q.category===cat),last=saved.find(r=>r.unit===officialUnit(app,unitId,cat));const button=el('button');button.append(el('b',cat),el('small',qs.length+' 題｜滿分 '+qs.reduce((n,q)=>n+max(q),0)+' 分'),el('small',last?'正式紀錄 '+last.points+'/'+last.maxPoints+' 分':'尚無正式紀錄'));button.onclick=()=>start(cat);cards.append(button)}main.append(cards);
main.append(el('p','答案參照本 APP 既有教師版。選擇題每題 1 分，填空按每格計分；整句翻譯與改寫保留為不計分練習。','muted'));
const rollup=saved.filter(r=>r.unit.startsWith(app.toUpperCase()+':'+unitId+'｜'));main.append(el('p','本課累積：'+rollup.reduce((n,r)=>n+r.points,0)+'／'+rollup.reduce((n,r)=>n+r.maxPoints,0)+' 分','muted'));
}
const officialUnit=(app,id,cat)=>app.toUpperCase()+':'+id+'｜'+cat;
function start(category){if(!window.LifeOSGrades){alert('身分功能未載入，請重新整理。');return}if(!LifeOSGrades.require())return;try{closeExam=lifeosExamScreen(host,menu);}catch{alert("請用新版 Chrome 或 Safari 開啟專注測驗。");return;}run={id:LifeOSGrades.newId(),profile:LifeOSGrades.getProfile(),unit:unitId,category,identity:who(),questions:data.questions.filter(q=>q.unit===unitId&&q.category===category),index:0,points:0,done:false,submitted:false};render()}
function render(){if(run.index>=run.questions.length){finish();return}run.done=false;main.replaceChildren();const q=run.questions[run.index],answerRun=run,answerIndex=run.index;const total=run.questions.reduce((n,q)=>n+max(q),0),score=el('div',q.unitTitle+'｜'+run.category+'｜'+(total?run.points+'/'+total+' 分':'不計分練習'),'score');score.append(el('div',run.identity,'identity'));main.append(score,el('p','第 '+(run.index+1)+' / '+run.questions.length+' 題'+(max(q)?'，本題 '+max(q)+' 分。':'，本題不計分。')));
const a=el('article');a.dataset.question=q.id;if(q.passage)a.append(el('p',q.passage,'passage'));a.append(el('p',q.prompt,'question'));if(q.zh)a.append(el('p',q.zh));if(q.instruction)a.append(el('p',q.instruction,'muted'));main.append(a);
if(q.mode==='choice'){const opts=el('div',undefined,'options');for(const o of q.options){const b=el('button',o.key+'. '+o.text);b.dataset.choice=o.key;b.onclick=()=>{if(run===answerRun&&run.index===answerIndex)answer([o.key]);};opts.append(b)}a.append(opts)}else if(q.mode==='writing'){const t=el('textarea');t.setAttribute('aria-label','翻譯或改寫答案');a.append(t);const b=el('button','完成作答，查看參考答案','primary');b.onclick=()=>{if(run!==answerRun||run.index!==answerIndex||!t.value.trim()||run.done||run.submitted)return;if(!LifeOSGrades.hasIdentity()||LifeOSGrades.getProfile()!==run.profile){menu();return}t.disabled=true;b.disabled=true;run.done=true;const f=feedback();f.append(el('b','教師參考答案：'+q.answers.join('；')),el('p',q.explanation),el('p','這是開放式練習，不列入分數。'));next(f)};a.append(b)}else{const fields=el('div',undefined,'fields');q.answers.forEach((_,i)=>{const l=el('label','〔'+(i+1)+'〕'),input=el('input');input.autocomplete='off';input.spellcheck=false;input.setAttribute('aria-label','第 '+(i+1)+' 空答案');l.append(input);fields.append(l)});a.append(fields);const b=el('button','確認答案','primary');b.onclick=()=>{if(run===answerRun&&run.index===answerIndex)answer([...fields.querySelectorAll('input')].map(x=>x.value));};a.append(b)}
const quit=el('button','回課次題型（本次未完成不記分）');quit.onclick=()=>{if(confirm('離開後本次尚未完成的分數不提交，確定返回？'))menu()};main.append(quit)
}
function feedback(){const f=el('div',undefined,'feedback');f.setAttribute('aria-live','polite');main.querySelector('article').append(f);return f}
function next(f){const total=run.questions.reduce((n,q)=>n+max(q),0);if(total)f.append(el('p','目前累積：'+run.points+'／'+total+' 分'));if(run.index+1===run.questions.length){finish(f);return;}const b=el('button','下一題','primary');b.onclick=()=>{if(!run.done)return;if(!LifeOSGrades.hasIdentity()||LifeOSGrades.getProfile()!==run.profile){menu();return;}run.index++;render()};f.append(b);b.focus()}
function answer(values){if(!run||run.done||run.submitted||values.some(x=>!String(x).trim()))return;if(!LifeOSGrades.hasIdentity()||LifeOSGrades.getProfile()!==run.profile){alert('身分已變更，請重新開始。');menu();return}const q=run.questions[run.index];run.done=true;const f=feedback();let points=0;q.answers.forEach((a,i)=>{const ok=variants(a).includes(normalize(values[i]));if(ok)points++;f.append(el('p','〔'+(i+1)+'〕'+(ok?'答對，＋1 分':'未得分')+'｜你的答案：'+values[i]),el('b','答案：'+a+(q.mode==='choice'?' · '+q.options.find(o=>o.key===a).text:'')))});run.points+=points;main.querySelectorAll('article input,article button').forEach(x=>{x.disabled=true;if(x.dataset.choice)x.classList.add(q.answers.includes(x.dataset.choice)?'correct':values.includes(x.dataset.choice)?'wrong':'unselected')});f.append(el('p',q.explanation||'教師原句：'+q.reference));next(f)}
function finish(lastFeedback){
 const attempt=run;if(!attempt||attempt.submitted)return;
 const total=attempt.questions.reduce((n,q)=>n+max(q),0),bridge=window.LifeOSGrades;
 const result=lastFeedback||main;if(!lastFeedback)main.replaceChildren();result.append(el('h3',attempt.unit+'｜'+attempt.category),el('div',total?attempt.points+'/'+total+' 分':'開放式練習已完成，不列入分數。','score'),el('p',attempt.identity));
 if(!total){if(closeExam)closeExam(true);const done=el('button','回課次與題型','primary');done.onclick=menu;result.append(done);return;}
 const status=el('p','正在記錄鎖定後的分數…','muted');status.setAttribute('role','status');
 const send=el('button','重新送出原分數','primary'), back=el('button','回課次與題型');back.onclick=menu;
 if(bridge.officialScores().some(r=>r.unit===officialUnit(app,attempt.unit,attempt.category))){status.textContent='本次是練習；首次正式分數不會更改。';result.append(status,back);if(closeExam)closeExam(true);return;}
 send.hidden=true;
 send.onclick=async()=>{
 if(attempt.submitted||send.disabled||run!==attempt)return;
 if(!bridge.hasIdentity()||bridge.getProfile()!==attempt.profile){status.textContent='身分已變更，請重新測驗。';send.disabled=true;return;}
 send.disabled=true;back.disabled=true;status.textContent='正在提交，請等候雲端確認。';
 try{await bridge.recordVerified({id:attempt.id,unit:officialUnit(app,attempt.unit,attempt.category),correct:attempt.points,total,points:attempt.points,maxPoints:total,selfAssessed:false});attempt.submitted=true;status.textContent='老師成績台已收到這筆成績。';send.hidden=true;if(closeExam)closeExam(true);}
 catch{status.textContent='尚未收到雲端確認，請重試。相同交卷不會重複建立。';send.disabled=false;send.hidden=false;}
 finally{back.disabled=false;}
 };result.append(status,send,back);send.onclick();
}
window.addEventListener('lifeos-quiz-identity',()=>{if(data)menu();});
function compileAllone(list){
let normalize=s=>String(s??'').trim().replace(/[ \t]+/g,' ').replace(/\s+([.,;])/g,'$1');
let options=s=>[...s.matchAll(/[（(]([A-J])[）)]\s*([\s\S]*?)(?=[（(][A-J][）)]|$)/g)].map(m=>({key:m[1],text:normalize(m[2])})).filter(o=>o.text);
let chunks=s=>s.flatMap(x=>String(x).split(/\n(?=\s*(?:[（(]\s*[A-J]\s*[）)]\s*)?\d+[.．]\s)/));
let answerMap=ss=>Object.fromEntries(ss.flatMap(x=>[...String(x).matchAll(/(\d+)[.．]\s*([A-J])(?=\s|$)/g)].map(m=>[m[1],m[2]])));
let findBlank=s=>s.replace(/[ \t　]{2,}(\d+)[.．][ \t　]+/g,'〔$1〕');
let mask=(s,seq)=>{let cur=0,out='';for(let i=0;i<seq.length;i++){let w=seq[i],re=new RegExp('\\b'+w.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&')+'\\b','i'),t=s.slice(cur),m=t.match(re);if(!m)return null;out+=t.slice(0,m.index)+'〔'+(i+1)+'〕';cur+=m.index+m[0].length;}return out+s.slice(cur)};
let questions=[],stats=[];
for(const u of list){for(const s of u.sections){let t=s.category, rows=s.sourceTeacher??[], ans=s.sourceAnswer??[], pairs=s.pairs??[], q=[];let base=(prompt,mode,answers,x={})=>({prompt,mode,answers,...x});
const addChoice=(prompt,opts,k,passage)=>{if(opts.length>=3&&new Set(opts.map(o=>o.key)).size===opts.length&&opts.some(o=>o.key===k)&&prompt.trim())q.push(base(prompt,'choice',[k],{options:opts,passage,explanation:'回到短文或題幹核對線索。'}));};
if(/^(文意字彙|詞類變化)$/.test(t)){for(const part of rows){const m=String(part).match(/^\s*([A-Za-z][A-Za-z’'/-]*)\s+(\d+)[.．]\s*([\s\S]+)/);if(!m)continue;let p=m[3].replace(/[ 　]*　[ 　]*/,'〔1〕');if(!p.includes('〔1〕'))continue;q.push(base('填完整單字。\n'+normalize(p),'fill',[m[1]],{explanation:'依文意與空格所在的位置判斷單字或詞形。'}));}}
if(t==='句型練習'){let prompts=rows.filter(x=>/^\s*\d+[.．]/.test(x)), refs=pairs.filter(x=>x.number&&x.en);if(prompts.length===refs.length)for(let i=0;i<prompts.length;i++){let p=normalize(prompts[i]);if(p&&refs[i].en&&p!==normalize(refs[i].en))q.push(base('依原題要求改寫句子。\n'+p,'writing',[refs[i].en],{explanation:'比較題意、句型、時態與標點；可接受意思與文法相同的寫法。'}));}}
if(t==='翻譯'){const src=rows.filter(x=>/^\s*\d+[.．]/.test(x)&&/[\u4e00-\u9fff]/.test(x)), refs=pairs.filter(x=>x.en&&x.zh);if(src.length===refs.length)for(let i=0;i<src.length;i++){q.push(base('把句子翻成英文。\n'+normalize(src[i]),'writing',[refs[i].en],{explanation:'核對句意、句型與單複數；不限定只用參考答案的寫法。'}));}}
if(t==='綜合測驗'){let index=rows.findIndex(x=>/[（(]\s*[A-D]\s*[）)]\s*\d+[.．]\s*[（(]A[）)]/.test(x));let passage=rows.slice(0,index).map(findBlank).join('\n\n');if(index>=0)for(const row of chunks(rows.slice(index))){let m=row.match(/^\s*[（(]\s*([A-D])\s*[）)]\s*(\d+)[.．]\s*/);if(m&&passage.includes('〔'+m[2]+'〕'))addChoice('選出文中第 '+m[2]+' 格的答案。',options(row.slice(m[0].length)),m[1],passage);}}
if(t==='文意選填'||t==='篇章結構'){let i=0;while(i<rows.length&&/^\s*[（(][A-J][）)]/.test(rows[i]))i++;let opts=options(rows.slice(0,i).join('\n')),p=rows.slice(i).map(findBlank).join('\n\n');let keys=answerMap(ans);for(const [n,k] of Object.entries(keys))if(p.includes('〔'+n+'〕'))addChoice('選出文中第 '+n+' 格最合適的答案。',opts,k,p);}
if(t==='閱讀測驗'){let index=rows.findIndex(r=>/^\s*[（(]\s*[A-D]\s*[）)]\s*\d+[.．]/.test(r));if(index>=0){let p=rows.slice(0,index).join('\n\n'),acc=null;let flush=()=>{if(acc)addChoice(acc.prompt,options(acc.opts.join(' ')),acc.k,p)};for(const row of chunks(rows.slice(index))){let m=row.match(/^\s*[（(]\s*([A-D])\s*[）)]\s*(\d+)[.．]\s*/);if(m){flush();let after=row.slice(m[0].length),oi=after.search(/[（(]A[）)]/);acc={k:m[1],prompt:normalize(oi>=0?after.slice(0,oi):after),opts:oi>=0?[after.slice(oi)]:[]};}else if(acc)acc.opts.push(row);}flush();}}
if(t==='混合題'){let i=rows.findIndex(x=>/^\s*1[.．]/.test(x));if(i>=0){let p=rows.slice(0,i).join('\n\n'), body=rows.slice(i), groups=[];let idx=-1;for(const r of body){if(/^\s*\d+[.．]\s/.test(r)){groups.push([r]);idx++;}else if(idx>=0)groups[idx].push(r);}
let as={};for(const line of ans){for(const m of line.matchAll(/(\d+)[.．]\s*([\s\S]*?)(?=\t\s*\d+[.．]|$)/g)){if(!as[m[1]])as[m[1]]=m[2].trim();}}
for(let j=0;j<groups.length;j++){let lines=groups[j],m=lines[0].match(/^\s*(\d+)[.．]\s*/);if(!m)continue;let sol=as[m[1]],p0=lines[0].slice(m[0].length).trim();if(!sol||!p0)continue;let os=options(lines.join('\n')),k=normalize(sol);
if(os.length&&/^[A-F](?:[\s,、]+[A-F])*$/.test(k)){let ary=k.split(/[\s,、]+/);if(ary.every(key=>os.some(o=>o.key===key)))q.push(base(p0.split('\n')[0]+'（請填字母；多選按字母順序以空格隔開）\n'+os.map(o=>o.key+'．'+o.text).join('\n'),'fill',[ary.sort().join(' ')],{passage:p,explanation:'回到原文：每個被選中的選項都必須符合文本。'}));continue;}
if(/\(\d+\)/.test(sol)){let ary=[...sol.matchAll(/\((\d+)\)\s*([A-Za-z’'-]+)/g)].map(x=>x[2]);let sample=lines.slice(1).join('\n'), repl=sample.replace(/\((\d+)\)\s*([A-Za-z’'-]+)/g,'〔$1〕');if(ary.length&&(repl.match(/〔\d+〕/g)||[]).length===ary.length)q.push(base(p0+'\n'+repl,'fill',ary,{passage:p,explanation:'依文章內容及詞類提示完成兩空。'}));continue;}
if(/^[A-Za-z’'-]+(?:\s+[A-Za-z’'-]+){0,4}$/.test(k)&&/which|what|word|片語|單字/i.test(p0))q.push(base(p0,'fill',[k],{passage:p,explanation:'在文本找出符合題意的字詞。'}));
}}}
q.forEach((z,i)=>questions.push({...z,id:u.id+'-'+t+'-'+(i+1),unit:u.id,unitTitle:u.id+' '+u.title,category:t}));
stats.push({unit:u.id,t,n:q.length});}}
return {units:list.map(x=>({id:x.id,title:x.id+' '+x.title})),questions,stats};
}
try {
 data=compileAllone(window.APP_DATA);
 if(data.units.length!==12||data.stats.length!==102||data.stats.some(r=>r.n===0))throw Error('missing groups');
 const primary=document.getElementById('lesson');
 const sync=()=>{if(!run&&data.units.some(u=>u.id===primary?.value)){unitId=primary.value;menu();}};
 unitId=data.units.find(u=>u.id===location.hash.slice(1))?.id||data.units[0].id;
 primary?.addEventListener('change',sync);
 menu();
} catch { main.textContent='題庫無法載入，請重新整理。'; }
})();