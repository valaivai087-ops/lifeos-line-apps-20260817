(()=>{'use strict';const C=window.LGCore,APP=document.currentScript.dataset.app,NAME=document.currentScript.dataset.name;let auth=null,profile=null,records=[];let bindingShown=null,restoringShown=false,restoring=false;const key='lifeos-grade-student-v1';
async function token(){if(!auth)auth=JSON.parse(localStorage.getItem(key)||'null');if(!auth)throw Error('請先輸入老師發的專屬驗證碼');if(auth.expires<Date.now()+60000){const refreshing=auth;const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+C.APIKEY,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:auth.refreshToken})});const d=await r.json();if(!r.ok)throw Error('身分連線失效，請重新開啟或聯絡老師');if(auth!==refreshing||storedIdentity()?.uid!==refreshing.uid||(d.user_id&&d.user_id!==refreshing.uid))throw Error('identity changed');auth.idToken=d.id_token;auth.refreshToken=d.refresh_token;auth.expires=Date.now()+Number(d.expires_in)*1000;localStorage.setItem(key,JSON.stringify(auth))}return auth.idToken}

let restoreState='checking',restoreFlight=null,lastAuto=0;
function storedIdentity(){
 const raw=localStorage.getItem(key);
 if(raw==null)return null;
 const parsed=JSON.parse(raw);
 if(!parsed?.uid||!parsed?.idToken)throw Error('手機上的綁定資料目前無法讀取');
 return parsed;
}
function statusForIdentity(){
 if(profile)return '身分已確認｜只累計成功送出的測驗';
 if(restoring)return '正在確認原本綁定，不用輸入新碼。';
 if(restoreState==='retry')return '原綁定還在，這次未能完成雲端確認。按「重試原綁定」，不要重綁。';
 if(restoreState==='blocked')return '無法讀取這個瀏覽器的綁定資料。請回到原本的 LINE 或 Safari 一般分頁，不要清除網站資料。';
 if(restoreState==='review')return '原綁定目前未獲雲端確認。先重試，若仍失敗請老師查身分，不要自行換碼。';
 return '這個瀏覽器未找到綁定。換回原本的入口，或首次使用時再輸入老師發的碼。';
}
function load(){
 if(restoreFlight)return restoreFlight;
 restoreFlight=(async()=>{
  let stage='storage';
  try{
   const cached=storedIdentity();
   if(cached?.uid!==auth?.uid){auth=cached;profile=null;records=[];}
   if(!auth){profile=null;records=[];restoreState='missing';return false;}
   restoreState='retry';restoring=true;render();
   stage='network';const t=await token();
   const next=C.unpack(await C.request(C.DB+'/englishGradeProfiles/'+auth.uid,t));
   if(!next?.studentKey||next.uid!==auth.uid){restoreState='review';return false;}
   const rows=await C.query('englishGradeAttempts',t,C.equal('studentKey',next.studentKey));
   if(storedIdentity()?.uid!==next.uid){restoreState='retry';return false;}profile=next;records=rows;restoreState='verified';return true;
  }catch(e){
   restoreState=stage==='storage'?'blocked':([401,403,404].includes(e?.status)?'review':'retry');
   return false;
  }finally{
   if(restoreState!=='verified'){profile=null;records=[];}
   restoring=false;render();
  }
 })().finally(()=>{restoreFlight=null;if(profile&&globalThis.navigator?.onLine!==false)void flush();});
 return restoreFlight;
}
function retryOnReturn(){
 if(profile&&!owned(profile)){void load();return;}
 if(profile&&globalThis.navigator?.onLine!==false&&Date.now()-lastAuto>1500){lastAuto=Date.now();void flush();return;}
 if(!profile&&!restoring&&(restoreState==='retry'||restoreState==='review')&&Date.now()-lastAuto>3000){lastAuto=Date.now();void load();}
}

function totals(){let a=officialScores();return{points:a.reduce((n,x)=>n+x.points,0),max:a.reduce((n,x)=>n+x.maxPoints,0),count:a.length}}
function identity(){return profile?[profile.className,profile.seat+'號',profile.studentName].join(' · '):(restoring?'確認原本綁定中':restoreState==='missing'?'此瀏覽器尚未綁定':'原綁定待確認')}
function status(s){const e=document.querySelector('#lg-status');if(e)e.textContent=s}
function render(){if(bindingShown!==profile||restoringShown!==restoring){bindingShown=profile;restoringShown=restoring;window.dispatchEvent(new Event('lifeos-quiz-identity'));}const bar=document.getElementById('lg-bar');if(!bar)return;const t=totals();bar.querySelector('#lg-person').textContent=identity();bar.querySelector('#lg-identify').hidden=!!profile||restoring;bar.querySelector('#lg-total').textContent='雲端累積測驗 '+t.points+' / '+t.max+' 分 · '+t.count+' 次';const btn=bar.querySelector('#lg-identify');btn.textContent=profile?'查看本機綁定':(restoreState==='missing'?'首次綁定':'重試原綁定');status(statusForIdentity());stamp()}
function stamp(){document.querySelectorAll('[data-lg-score]').forEach(el=>{let badge=el.querySelector(':scope > .lg-stamp');if(!badge){badge=document.createElement('div');badge.className='lg-stamp';el.append(badge)}const t=totals(),text=identity()+'｜雲端累積 '+t.points+' 分';if(badge.textContent!==text)badge.textContent=text})}
function dialog(){let d=document.getElementById('lg-dialog');if(!d){d=document.createElement('dialog');d.id='lg-dialog';document.body.append(d)}return d}
function bindForm(){const d=dialog();d.innerHTML='<h2>綁定學生身分</h2><p>請使用老師發給本人的專屬驗證碼。綁定後學生端不能改姓名、班級或座號。</p><form id="lg-bind"><label>姓名<input name="studentName" required maxlength="40" autocomplete="name"></label><label>班級<input name="className" required maxlength="30"></label><label>座號<input name="seat" required maxlength="6"></label><label>老師發的驗證碼<input name="code" required autocomplete="off"></label><button>確認綁定</button><button type="button" id="lg-cancel">先閱讀教材</button><p id="lg-bind-error" role="alert"></p></form>';d.querySelector('#lg-cancel').onclick=()=>d.close();d.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),data=Object.fromEntries([...f].map(([k,v])=>[k,String(v).trim()]));const btn=e.target.querySelector('button');btn.disabled=true;try{if(!auth){let a=await C.request('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+C.APIKEY,null,{returnSecureToken:true});auth={uid:a.localId,idToken:a.idToken,refreshToken:a.refreshToken,expires:Date.now()+Number(a.expiresIn)*1000};localStorage.setItem(key,JSON.stringify(auth))}const t=await token(),hash=await C.digest(data.code.replace(/[-\s]/g,'').toUpperCase());const p={uid:auth.uid,studentName:data.studentName,className:data.className,seat:data.seat,studentKey:await C.digest(data.className+'\0'+data.seat+'\0'+data.studentName),codeHash:hash};await C.request(C.DB+':commit',t,{writes:[C.write('englishGradeProfiles/'+auth.uid,p,'boundAt',false),{update:{name:C.ROOT+'/englishGradeCodes/'+hash,fields:C.fields({ownerUid:auth.uid})},updateMask:{fieldPaths:['ownerUid']},updateTransforms:[{fieldPath:'boundAt',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:true}}]});await load();if(!profile)throw Error('身分紀錄尚未成功載入');d.close()}catch(err){d.querySelector('#lg-bind-error').textContent='綁定未成功：請核對姓名、班級、座號及驗證碼；已綁定其他裝置時請老師重發。'}finally{btn.disabled=false}};d.showModal()}
function requireIdentity(){if(owned(profile))return true;if(profile){void load();return false;}if(restoring||restoreFlight)return false;if(restoreState!=='missing'){void load();return false;}if(!dialog().open)bindForm();return false}
function receipt(r){const t=totals();return '<div class="lg-receipt"><h3>測驗提交紀錄</h3><b>'+C.escape(identity())+'</b><p>'+C.escape(r.appName)+'｜'+C.escape(r.unit)+'</p><p class="lg-large">本次 '+r.points+' / '+r.maxPoints+' 分</p><p>本 APP 雲端累積：'+t.points+' / '+t.max+' 分（'+t.count+' 次）</p><p>雲端日期：'+C.date(r.submittedAt)+'</p><p>查核碼：<code>'+C.escape(r.id)+'</code></p><p>'+ (r.selfAssessed?'自評紀錄，不計入客觀測驗累積。':'本次計分由原APP產生；此憑證證明提交身分與時間，不代表監考認證。')+'</p><p>老師以成績台核對，截圖本身不是唯一依據。</p></div>'}

const outboxRoot='lifeos-grade-outbox-v2:';
let sendingFlight=null;
const encKey=x=>encodeURIComponent(String(x));
function ownerScope(owner){return outboxRoot+[APP,owner.uid,owner.studentKey,owner.codeHash].map(encKey).join(':')+':';}
function owned(owner){try{return !!owner&&profile===owner&&auth?.uid===owner.uid&&storedIdentity()?.uid===owner.uid;}catch{return false;}}
function goodId(x){return typeof x==='string'&&/^[a-zA-Z0-9_-]{12,120}$/.test(x);}
function validPayload(x){return !!x && goodId(x.id) && typeof x.unit==='string' && !!x.unit && x.unit.length<=150 && Number.isInteger(x.correct) && Number.isInteger(x.total) && x.total>=1 && x.correct>=0 && x.correct<=x.total && Number.isInteger(x.points) && Number.isInteger(x.maxPoints) && x.maxPoints>=1 && x.points>=0 && x.points<=x.maxPoints;}
function rowMatches(row,owner,x){return row?.id===x.id&&row.attemptKey===x.id&&row.uid===owner.uid&&row.studentKey===owner.studentKey&&row.codeHash===owner.codeHash&&row.appId===APP&&row.unit===x.unit&&row.correct===x.correct&&row.total===x.total&&row.points===x.points&&row.maxPoints===x.maxPoints&&row.selfAssessed===false&&!!row.submittedAt&&Number.isFinite(Date.parse(row.submittedAt));}
function pendingRows(owner){
 if(!owned(owner))return [];
 const scope=ownerScope(owner),out=[];
 for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);if(!k?.startsWith(scope))continue;
   let x;try{x=JSON.parse(localStorage.getItem(k)||'null');}catch{continue;}
   if(validPayload(x)&&k===scope+encKey(x.id))out.push({k,x});
 }
 return out;
}
function samePayload(a,b){return a.unit===b.unit&&a.correct===b.correct&&a.total===b.total&&a.points===b.points&&a.maxPoints===b.maxPoints;}
async function sendOne(owner,{k,x}){
 if(!owned(owner))throw Error('identity changed');
 const t=await token();
 if(!owned(owner))throw Error('identity changed');
 const docPath='englishGradeAttempts/'+x.id;
 const data={uid:owner.uid,studentName:owner.studentName,className:owner.className,seat:owner.seat,studentKey:owner.studentKey,codeHash:owner.codeHash,appId:APP,appName:NAME,unit:x.unit,correct:x.correct,total:x.total,points:x.points,maxPoints:x.maxPoints,selfAssessed:false,sourceVersion:'2026-12-10',attemptKey:x.id};
 // Create-only write and immutable attempt id; even lost responses verify using exact read-back.
 try{await C.request(C.DB+':commit',t,{writes:[C.write(docPath,data,'submittedAt',false)]});}catch{}
 if(!owned(owner))throw Error('identity changed');
 const r=C.unpack(await C.request(C.DB+'/'+docPath,t));
 if(!owned(owner)||!rowMatches(r,owner,x))throw Error('not confirmed');
 if(!records.some(a=>a.id===r.id))records.push(r);
 try{localStorage.removeItem(k);}catch{}
 return r;
}
async function flush(){
 if(sendingFlight)return sendingFlight;
 const owner=profile;
 if(!owned(owner))return;
 sendingFlight=(async()=>{
   let rows;try{rows=pendingRows(owner);}catch{status('無法讀取本機待提交紀錄，請保留網站資料並聯絡老師。');return;}
   if(!rows.length)return;
   let failed=false,uploaded=false;
   status('正在提交雲端並確認回傳…');
   const attempted=new Set();
   for(;;){
     if(!owned(owner))break;
     let row;try{row=pendingRows(owner).find(x=>!attempted.has(x.k));}catch{failed=true;break;}
     if(!row)break;
     attempted.add(row.k);
     try{await sendOne(owner,row);uploaded=true;}catch{failed=true;}
   }
   if(owned(owner)){
     if(uploaded)render();
     if(failed)status('有待提交成績已留在本機。連網時會重試，也可按「重試提交」。');
     else if(uploaded)status('待提交的成績已讀回確認，可在累積成績查看查核碼。');
   }
 })().finally(()=>{sendingFlight=null;});
 return sendingFlight;
}
async function recordVerified(input){
 const owner=profile;
 if(input?.selfAssessed||!owned(owner))throw Error('invalid or changed identity');
 const x={id:input.id,unit:String(input.unit||'測驗').slice(0,150),correct:input.correct,total:input.total,points:input.points??input.correct,maxPoints:input.maxPoints??input.total};
 if(!validPayload(x))throw Error('invalid');
 const exact=()=>records.find(r=>rowMatches(r,owner,x));
 if(exact())return exact();
 if(records.some(r=>r.id===x.id))throw Error('attempt mismatch');
 const k=ownerScope(owner)+encKey(x.id);
 try{
   const old=localStorage.getItem(k);
   if(old){const prior=JSON.parse(old);if(!validPayload(prior)||!samePayload(prior,x))throw Error('attempt mismatch');}
   else localStorage.setItem(k,JSON.stringify(x));
   if(!samePayload(JSON.parse(localStorage.getItem(k)),x))throw Error('storage write failed');
 }catch(e){if(exact())return exact();status('本機無法保存這次交卷；請保持本頁開啟，確認能儲存後重試。');throw e;}
 await flush();
 // A new attempt may have been queued while an earlier flush was active.
 if(!exact()&&owned(owner)&&sendingFlight)await sendingFlight;
 if(!owned(owner)||!exact())throw Error('not confirmed');
 return exact();
}
async function record(x){
 if(x?.selfAssessed)return;
 const r=await recordVerified({...x,id:x?.id||C.uuid()});
 const d=dialog();if(d.open)d.close();d.innerHTML=receipt(r)+'<button id="lg-close">完成</button>';d.querySelector('#lg-close').onclick=()=>d.close();d.showModal();return r;
}
function history(){const d=dialog(),a=records.filter(x=>x.appId===APP&&!x.selfAssessed).sort((x,y)=>y.submittedAt.localeCompare(x.submittedAt));d.innerHTML='<h2>'+C.escape(identity())+'｜測驗紀錄</h2><p>日期為雲端提交時間，只顯示已提交成功的客觀測驗分數。</p>'+a.map(r=>'<details><summary>'+C.date(r.submittedAt)+'｜'+C.escape(r.unit)+'｜'+r.points+'/'+r.maxPoints+'</summary>'+receipt(r)+'</details>').join('')+'<button id="lg-close">關閉</button>';d.querySelector('#lg-close').onclick=()=>d.close();d.showModal()}
function boot(){const style=document.createElement('style');style.textContent='#lg-bar{background:#fff!important;color:#173c53!important;border:2px solid #31617a;border-radius:12px;padding:12px;margin:14px;font:16px/1.6 system-ui;position:relative;z-index:100}#lg-bar button,#lg-dialog button{padding:9px 13px;margin:4px;border:1px solid #376782;border-radius:8px;background:#fff;color:#173c53;cursor:pointer}#lg-person,#lg-total{display:inline-block;margin-right:18px;font-weight:700}#lg-status{font-size:13px}#lg-dialog{max-width:680px;width:calc(100% - 48px);max-height:85vh;overflow:auto;border:2px solid #31617a;border-radius:12px;padding:22px;background:#fff;color:#172f40;font:17px/1.7 system-ui}#lg-dialog::backdrop{background:#0008}#lg-dialog label{display:block}#lg-dialog input{display:block;width:95%;padding:8px;border:1px solid #aaa;font:inherit}.lg-stamp{font:700 15px/1.6 system-ui!important;color:#173c53!important;background:white!important;border:1px solid #aac1cf;padding:6px;margin-top:8px}.lg-large{font-size:28px;font-weight:bold}.lg-receipt code{overflow-wrap:anywhere}';document.head.append(style);const bar=document.createElement('aside');bar.id='lg-bar';bar.innerHTML='<span id="lg-person"></span><span id="lg-total"></span><div><button id="lg-identify">學生驗證碼綁定</button><button id="lg-history">有日期的累積成績</button><button id="lg-rebind">老師重發碼後重新綁定</button><button id="lg-retry">重試提交</button><a href="https://membership-app-e2147.web.app/english-grades/" target="_blank" rel="noopener">老師成績台</a></div><div id="lg-status" role="status"></div>';(APP==='core'?document.querySelector('main.main')||document.body:document.body).prepend(bar);let queued=false;new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;stamp()})}}).observe(document.body,{childList:true,subtree:true});bar.querySelector('#lg-identify').onclick=()=>profile?history():requireIdentity();bar.querySelector('#lg-history').onclick=history;bar.querySelector('#lg-retry').onclick=()=>profile?flush():load();window.addEventListener('online',()=>{lastAuto=0;retryOnReturn()});window.addEventListener('storage',e=>{if(e.key===key&&(!profile||!owned(profile)))void load();});window.addEventListener('pageshow',retryOnReturn);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')retryOnReturn()});bar.querySelector('#lg-rebind').onclick=()=>{if(pendingRows(profile).length)return status('請先完成待提交紀錄');if(confirm('已有老師重發的新驗證碼嗎？舊紀錄仍保留，請重新綁定。')){auth=null;profile=null;records=[];localStorage.removeItem(key);restoreState='missing';render();bindForm()}};render();load();window.addEventListener('beforeunload',e=>{if(pendingRows(profile).length){e.preventDefault();e.returnValue=''}})}
 function officialScores(){
 const first=new Map();for(const r of records.filter(r=>profile&&r.studentKey===profile.studentKey&&r.appId===APP&&!r.selfAssessed).sort((a,b)=>String(a.submittedAt).localeCompare(String(b.submittedAt))))if(!first.has(r.unit))first.set(r.unit,r);
 return [...first.values()].map(({unit,points,maxPoints})=>({unit,points,maxPoints}));
 }
 window.LifeOSGrades={require:requireIdentity,record,recordVerified,officialScores,newId:C.uuid,identity,stamp,getProfile:()=>profile,hasIdentity:()=>!!profile,isRestoringIdentity:()=>restoring};document.readyState==='loading'?document.addEventListener('DOMContentLoaded',boot):boot();})();

