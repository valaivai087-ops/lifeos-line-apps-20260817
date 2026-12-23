/* LifeOS English visible-text audio, 20261224-voice-v1. No grade or answer-bank access. */
(()=>{'use strict';
if(window.LifeOSVisibleEnglishSpeech)return;
const VERSION='20261224-voice-v1';
const installed=new WeakMap(), roots=new WeakMap();
let active=null, serial=0, queued=false;
const BTN='lifeos-english-audio';
const styleText='button.'+BTN+'{display:inline-flex!important;align-items:center;justify-content:center;gap:.25em;box-sizing:border-box;min-height:40px;margin:4px 5px 8px 0;padding:6px 11px!important;border:1px solid #34745f!important;border-radius:8px!important;background:#e9f6ef!important;color:#134d3a!important;font:600 15px/1.3 system-ui,sans-serif!important;white-space:normal;cursor:pointer;text-align:center;flex:0 0 auto}button.'+BTN+'[hidden]{display:none!important}button.'+BTN+':focus-visible{outline:3px solid #eead34!important;outline-offset:2px}button.'+BTN+'[aria-pressed=true]{background:#185d4b!important;color:white!important}';
const LABEL='🔊 英文朗讀';
const parent=e=>e.parentElement||e.getRootNode?.().host||null;
function visible(el){
 if(!el?.isConnected)return false;
 let child=el;
 for(let a=el;a;a=parent(a)){
   if(a.hidden||a.hasAttribute('inert')||a.getAttribute('aria-hidden')==='true')return false;
   if(a.tagName==='DETAILS'&&!a.open&&child.tagName!=='SUMMARY')return false;
   const css=getComputedStyle(a);if(css.display==='none'||css.visibility==='hidden'||css.visibility==='collapse')return false;
   child=a;
 }
 const modal=document.querySelector('dialog.lifeos-exam-lock[open]');
 if(modal){let inside=false;for(let a=el;a;a=parent(a))if(a===modal){inside=true;break;}if(!inside)return false;}
 return true;
}
function extract(text){
 return (String(text).replace(/[_＿]{2,}/g,' ... ').match(/[A-Za-z][A-Za-z0-9\s.,!?;:'"“”‘’()\-–—/…]*/g)||[])
   .map(x=>x.replace(/^\s*[A-J][.．]\s+(?=[A-Za-z])/,'').trim()).filter(s=>/[A-Za-z]/.test(s)).join(' ').trim();
}
function spoken(el){
 if(!visible(el))return '';
 // innerText is only the rendered text, not answer data, input values, attributes, or hidden markup.
 return extract(el.innerText||'');
}
function reset(b){if(!b)return;b.textContent=LABEL;b.setAttribute('aria-pressed','false');b.setAttribute('aria-label','朗讀這段英文（再按一次停止）');}
function stop(){
 serial++;const old=active;active=null;
 if(old){reset(old.button);try{window.speechSynthesis?.cancel()}catch{}}
}
function notify(b,msg){b.textContent=msg;b.setAttribute('aria-label',msg);b.setAttribute('aria-pressed','false');}
function play(el,b){
 // Explicit touch/click; never start speech automatically or invoke the answer handler.
 if(active?.button===b){stop();return}
 stop();
 const phrase=spoken(el);if(!phrase)return;
 const synth=window.speechSynthesis;if(!synth||typeof window.SpeechSynthesisUtterance!=='function'){
   notify(b,'請用 Chrome／Safari 或 Edge 朗讀');return;
 }
 const ticket=++serial;
 try{synth.cancel();synth.resume?.()}catch{}
 const rateElement=document.getElementById('bilingual-rate')||document.getElementById('speech-rate')||document.getElementById('rate');
 const rate=Math.min(1.3,Math.max(.55,Number(rateElement?.value)||.85));
 // Short chunks avoid mobile engines truncating long paragraphs; first utterance runs synchronously on click.
 const chunks=phrase.match(/.{1,220}(?:[.!?;]|[\s]|$)|.{1,220}/g)||[phrase];
 const voices=synth.getVoices?.()||[];
 const voice=voices.find(v=>/^en[-_]US$/i.test(v.lang))||voices.find(v=>/^en(?:[-_]|$)/i.test(v.lang));
 let index=0;
 active={target:el,button:b,utterance:null};
 b.textContent='⏹ 停止朗讀';b.setAttribute('aria-pressed','true');
 const finish=(msg)=>{if(ticket!==serial)return;active=null;reset(b);if(msg)notify(b,msg)};
 function next(){
  if(ticket!==serial)return;
  if(!visible(el)||!b.isConnected)return stop();
  if(index>=chunks.length)return finish();
  try{
   const utterance=new SpeechSynthesisUtterance(chunks[index++].trim());utterance.lang='en-US';utterance.rate=rate;
   if(voice)utterance.voice=voice;
   active.utterance=utterance;
   utterance.onend=next;utterance.onerror=e=>finish(['canceled','interrupted'].includes(e.error)?'':'朗讀未播放，請再按或改用 Chrome／Safari');
   synth.speak(utterance);
  }catch{finish('朗讀未播放，請再按或改用 Chrome／Safari')}
 }
 next();
}
function decorate(el){
 if(!el||el.classList.contains(BTN)||el.closest('button.'+BTN))return;
 const old=installed.get(el);
 const phrase=spoken(el);
 if(old?.isConnected){
  if(old.hidden!==!phrase)old.hidden=!phrase;
  if(old.disabled)old.disabled=false; // grade logic disables the answer inputs/buttons; listening is independent.
  return;
 }
 if(!phrase)return;
 if(el.closest('label')&&el.tagName!=='LABEL')return;
 const b=document.createElement('button');b.type='button';b.className=BTN;reset(b);
 b.onclick=e=>{e.preventDefault();e.stopPropagation();play(el,b);};
 installed.set(el,b);el.after(b);
}
const light=[
 '#teacher-pages .original-line','#teacher-pages .answer-value','#teacher-pages .zh',
 '#content .answer-value','#content details.source pre','#content .zh',
 '#reader .question-options','#reader .explanation-line','#reader .chinese-line',
 '#bilingual-content .question-choices > span','#bilingual-content .explanation','#bilingual-content .exercise-instruction',
 '#bilingual-content .original-options p','#bilingual-content .zh'
].join(',');
const shadowSelectors={
 'lifeos-extra-quiz':'article[data-question] > p,article[data-question] .options > button:not(.'+BTN+'),article[data-question] .feedback > p,article[data-question] .feedback > b,article[data-question] .feedback > strong',
 'workbook-lesson-quiz':'fieldset > p,fieldset > label',
 'lifeos-expanded-quiz':'article > p,article .options > button:not(.'+BTN+'),article #feedback > p,article #feedback > b,article #feedback > strong'
};
function relevant(m){return !m.target.closest?.('.'+BTN)&&!(m.type==='childList'&&m.addedNodes.length&&[...m.addedNodes].every(n=>n.nodeType===1&&n.classList.contains(BTN)));}
function observe(root,selector){
 if(roots.has(root))return;
 const style=document.createElement('style');style.textContent=styleText;(root===document?document.head:root).append(style);
 const observer=new MutationObserver(ms=>{if(ms.some(relevant))schedule()});
 observer.observe(root===document?document.body:root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','disabled','aria-hidden','class','style','open']});
 roots.set(root,{selector,observer});
}
function scanRoot(root,selector){root.querySelectorAll(selector).forEach(decorate)}
function scan(){
 queued=false;
 if(!document.body)return;
 observe(document,light);
 scanRoot(document,light);
 for(const [id,selector] of Object.entries(shadowSelectors)){
  const host=document.getElementById(id),root=host?.shadowRoot;
  if(root){observe(root,selector);scanRoot(root,selector);}
 }
 if(active&&(!visible(active.target)||!active.button.isConnected))stop();
}
function schedule(){if(!queued){queued=true;queueMicrotask(scan)}}
window.LifeOSVisibleEnglishSpeech={version:VERSION,refresh:schedule};
document.addEventListener('DOMContentLoaded',schedule,{once:true});
document.addEventListener('toggle',schedule,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
if(document.body)schedule();
})();
