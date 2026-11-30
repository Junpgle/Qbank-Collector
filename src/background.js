"use strict";
const origin="https://qbank.junpgle.me";
const permission={origins:[origin+"/*"]};
const routes={
 custom:{path:"/#/?import=extension",key:"qbank_extension_custom_v1"},
 public:{path:"/#/?view=bank-square&contribute=extension",key:"qbank_extension_contribution_v1"}
};
const pendingKey="collectorPendingHandoff", resultKey="collectorLastHandoff", ttl=120000;
let queue=Promise.resolve();
function serial(fn){const task=queue.then(fn,fn);queue=task.catch(()=>{});return task;}
const validId=id=>typeof id==="string"&&/^[a-f0-9-]{36}$/i.test(id);
function validate(draft,mode){
 if(!Object.hasOwn(routes,mode)||draft?.version!==1||typeof draft.name!=="string"||!draft.name.trim()||draft.name.length>100||typeof draft.source!=="string"||draft.source.length>500||!Array.isArray(draft.questions)||!draft.questions.length||draft.questions.length>1500||new TextEncoder().encode(JSON.stringify(draft)).length>750000)throw Error("无效草稿");
}
async function deliver(draft,mode){
 validate(draft,mode);
 if(!await chrome.permissions.contains(permission))throw Error("未授权 Qbank");
 const route=routes[mode],target=origin+route.path;
 // Open an ordinary home tab first, avoiding a route that tries to read a not-yet-written draft.
 const tab=await chrome.tabs.create({url:origin+"/",active:false});
 try{
  const until=Date.now()+20000;let ready=false;
  while(Date.now()<until){const t=await chrome.tabs.get(tab.id);if(t.status==="complete"&&t.url&&new URL(t.url).origin===origin){ready=true;break}await new Promise(r=>setTimeout(r,250));}
  if(!ready)throw Error("Qbank 加载超时");
  const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id},args:[draft,origin,route.key],func:(data,allowed,key)=>{
   if(location.origin!==allowed||window!==window.top)throw Error("站点不匹配");
   sessionStorage.setItem(key,JSON.stringify({...data,receivedAt:Date.now()}));return true;
  }});
  if(result?.result!==true)throw Error("草稿未写入");
  await chrome.tabs.update(tab.id,{url:target});await chrome.tabs.reload(tab.id);await chrome.tabs.update(tab.id,{active:true});return {ok:true};
 }catch(e){try{await chrome.tabs.remove(tab.id)}catch{}throw e;}
}
async function resume(id){
 const data=await chrome.storage.session.get([pendingKey,resultKey]),pending=data[pendingKey],last=data[resultKey];
 if(id&&last?.id===id)return last.result;
 if(!pending||(id&&pending.id!==id))return {ok:false,error:"没有待交接草稿"};
 if(Date.now()-pending.at>ttl){await chrome.storage.session.remove(pendingKey);return {ok:false,error:"授权等待超时，请重试"};}
 if(!await chrome.permissions.contains(permission))return {ok:true,pending:true};
 // Claim exactly once, before tab creation. Both onAdded and popup fallback share this serial queue.
 await chrome.storage.session.remove(pendingKey);
 let result;
 try{result=await deliver(pending.draft,pending.mode)}catch(e){result={ok:false,error:e.message||"无法打开 Qbank"}}
 await chrome.storage.session.set({[resultKey]:{id:pending.id,result,at:Date.now()}});
 return result;
}
async function stage(msg){
 if(!validId(msg.id))throw Error("无效交接编号");
 validate(msg.draft,msg.mode);
 await chrome.storage.session.set({[pendingKey]:{id:msg.id,mode:msg.mode,draft:msg.draft,at:Date.now()}});
 return resume(msg.id);
}
async function cancel(id){
 const data=await chrome.storage.session.get(pendingKey);
 if(data[pendingKey]?.id===id)await chrome.storage.session.remove(pendingKey);
 return {ok:true};
}
chrome.permissions.onAdded.addListener(p=>{
 if(p.origins?.includes(origin+"/*"))serial(()=>resume()).catch(()=>{});
});
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL("popup.html")||!validId(msg?.id))return false;
 const action=msg.type==="collector-stage"?()=>stage(msg):msg.type==="collector-resume"?()=>resume(msg.id):msg.type==="collector-cancel"?()=>cancel(msg.id):null;
 if(!action)return false;
 serial(action).then(reply,e=>reply({ok:false,error:e.message}));return true;
});
