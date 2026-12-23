(()=>{'use strict';
const DURATION=30*60*1000;
const prefix='lifeos-quiz-timer-v2:';
const keyFor=(app,profile,unit)=>{if(!profile?.uid||!profile?.studentKey)throw Error('not bound');return prefix+[app,profile.uid,profile.studentKey,unit].map(encodeURIComponent).join(':');};
const read=key=>{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):null;};
const store=(key,s)=>{localStorage.setItem(key,JSON.stringify(s));return s;};
function open(app,profile,unit,createId,practice=false){
 if(!profile?.studentKey)throw Error('not bound');
 const key=keyFor(app,profile,unit);let state=read(key);
 const owner=createId();
 if(!state||state.closed||(practice&&state.finished&&state.sent)){
  const now=Date.now();state={id:createId(),deadline:now+DURATION,lastNow:now,index:0,points:0,draft:[],finished:false,sent:false,closed:false};
 }
 if(!Number.isFinite(state.deadline)||!Number.isInteger(state.index)||!Number.isInteger(state.points))throw Error('invalid stored test');
 state.owner=owner;store(key,state);
 let nowAtOpen=Math.max(Date.now(),state.lastNow||0),monoStart=performance.now(),interval=0,callback,indicator;
 const current=()=>{const s=read(key);return s&&s.id===state.id&&s.owner===owner?s:null;};
 const remaining=()=>Math.max(0,state.deadline-Math.max(Date.now(),nowAtOpen+Math.max(0,performance.now()-monoStart)));
 function save(patch){const s=current();if(!s)return false;state=store(key,{...s,...patch,lastNow:Math.max(s.lastNow||0,Date.now(),nowAtOpen+Math.max(0,performance.now()-monoStart))});return true;}
 const stop=()=>{if(interval){clearInterval(interval);interval=0;}document.removeEventListener('visibilitychange',tick);window.removeEventListener('pageshow',tick);window.removeEventListener('storage',onStorage);};
 function tick(){
  const s=current();if(!s){stop();callback?.('replaced');return;}
  const left=s.finished?0:remaining(),seconds=Math.ceil(left/1000);
  if(indicator){indicator.textContent=s.finished?'已交卷': '剩餘 '+String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');indicator.style.color=left<=60000&&!s.finished?'#a31313':'#17463b';}
  if(!s.finished&&left<=0){stop();callback?.('expired');}
 }
 function onStorage(e){if(e.key===key)tick();}
 return {
  get state(){return state;},remaining,current,
  draft(values){if(remaining()<=0||state.finished)return false;return save({draft:values});},
  score(index,points){if(remaining()<=0||state.finished)return false;return save({index,points,draft:[]});},
  finish(points,index=state.index){if(state.finished)return !!current();const ok=save({points,index,draft:[],finished:true});stop();if(ok&&indicator)indicator.textContent='已鎖定交卷';return ok;},
  sent(){return save({sent:true,closed:true});},
  watch(el,fn){indicator=el;callback=fn;interval=setInterval(tick,1000);document.addEventListener('visibilitychange',tick);window.addEventListener('pageshow',tick);window.addEventListener('storage',onStorage);tick();},
  stop
 };
}
function exists(app,profile,unit){try{const s=read(keyFor(app,profile,unit));return !!s&&!s.closed;}catch{return false;}}
function indicator(){const el=document.createElement('strong');el.className='lifeos-exam-countdown';el.setAttribute('aria-label','測驗剩餘時間');el.style.cssText='display:inline-block;padding:6px 12px;font-size:1.3rem;border-radius:8px;background:#e9f5eb;margin-inline:8px;position:sticky;top:0;z-index:5;';return el;}
window.LifeOSExamTimer={open,exists,indicator,DURATION};
})();
