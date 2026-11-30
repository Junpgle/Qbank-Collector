"use strict";
const origin="https://qbank.junpgle.me", target=origin+"/#/?view=bank-square&contribute=extension";
async function deliver(draft){
 if(draft?.version!==1||!Array.isArray(draft.questions)||!draft.questions.length||draft.questions.length>1500||new TextEncoder().encode(JSON.stringify(draft)).length>750000)throw Error("无效草稿");
 if(!await chrome.permissions.contains({origins:[origin+"/*"]}))throw Error("未授权 Qbank");
 const tab=await chrome.tabs.create({url:target,active:false});
 try{const until=Date.now()+20000;let ready=false;while(Date.now()<until){const t=await chrome.tabs.get(tab.id);if(t.status==="complete"&&t.url&&new URL(t.url).origin===origin){ready=true;break}await new Promise(r=>setTimeout(r,300));}if(!ready)throw Error("Qbank 加载超时");
 const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id},args:[draft,origin],func:(data,allowed)=>{if(location.origin!==allowed||window!==window.top)throw Error("站点不匹配");sessionStorage.setItem("qbank_extension_contribution_v1",JSON.stringify({...data,receivedAt:Date.now()}));return true}});
 if(result?.result!==true)throw Error("草稿未写入");await chrome.tabs.update(tab.id,{url:target});await chrome.tabs.reload(tab.id);await chrome.tabs.update(tab.id,{active:true});return {ok:true};
 }catch(e){try{await chrome.tabs.remove(tab.id)}catch{}throw e;}
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{if(sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL("popup.html")||msg?.type!=="collector-handoff")return false;deliver(msg.draft).then(reply,e=>reply({ok:false,error:e.message}));return true});