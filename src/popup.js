"use strict";
const $=id=>document.getElementById(id), key="collectorBankV1", origin="https://qbank.junpgle.me", permission={origins:[origin+"/*"]};
let records=[],batch=null,busy=false,statusArea="bank";
const say=(s,area=statusArea)=>{
  const status=$("status");
  const anchor=area==="preview"&&!$("preview").hidden?$("add"):area==="capture"?$("capture"):$("contribute").parentElement;
  if(anchor.nextElementSibling!==status)anchor.after(status);
  status.textContent=s;
};
const controls=()=>Collector.select(records,$("dedup").checked);
async function persist(){await chrome.storage.local.set({[key]:{records,course:$("course").value.trim(),semester:$("semester").value.trim(),dedup:$("dedup").checked}})}
function render(){const {questions,duplicates}=controls();$("total").textContent=questions.length;$("duplicates").textContent=duplicates.length;$("missing").textContent=Collector.convert(questions).issues.length;$("bankEdit").value=JSON.stringify(records,null,2);for(const id of ["importCustom","export","contribute","backup","saveBank"])$(id).disabled=!records.length;}
async function run(fn,area="bank"){if(busy)return;busy=true;statusArea=area;try{await fn()}catch(e){say(e.message||String(e))}finally{busy=false}}
function preview(text,url){
 batch=Collector.parse(text,url);const selected=Collector.select(batch.questions,$("dedup").checked),review=batch.questions.filter(q=>q.reviewRequired),missing=Math.max(0,batch.expected-batch.questions.length);
 $("preview").hidden=false;
 $("report").textContent=["来源平台："+batch.platform,"原卷标注："+(batch.declared||"未显示")+" 题 · 当前预期："+batch.expected,"识别："+batch.questions.length+" · 重复："+selected.duplicates.length+" · 识别缺口："+missing,"待处理："+Collector.convert(batch.questions).issues.length,"待人工核对："+review.length,...batch.failed.map(x=>"第 "+x.no+" 题："+x.reason),...review.map(q=>"第 "+q.no+" 题：作答与标准答案不一致，请核对填空位置和等价答案"),...selected.duplicates.slice(0,20).map(x=>"重复：第 "+x.no+" 题 ↔ 第 "+x.sameAs+" 题")].join("\n");
 $("edit").value=JSON.stringify(batch.questions,null,2);
 $("sample").textContent=batch.questions.slice(0,3).map(q=>q.no+". "+q.question+"\n答案："+JSON.stringify(q.answer)+(q.reviewRequired?"\n⚠ 待人工核对":"")).join("\n\n");
 $("add").disabled=!batch.questions.length;say(batch.questions.length?batch.platform+"识别完成，检查预览后加入题库。":"没有识别到题目，请打开已提交的学习通/雨课堂结果回顾页或粘贴文本。","preview");$("preview").scrollIntoView({block:"nearest"});
}
$("capture").onclick=()=>run(async()=>{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.id||!/^https?:/.test(tab.url||""))throw Error("请先打开学习通或雨课堂已提交的结果回顾页");const [r]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>document.body?.innerText||""});preview(r?.result||"",tab.url);},"capture");
$("parse").onclick=()=>run(()=>preview($("paste").value,""),"capture");
$("sampleText").onclick=()=>{$("paste").value="题量：5\n一. 单选题（共 1 题）\n1. (单选题) 2+2 等于多少？\nA. 3\nB. 4\n正确答案：B\n解析：2 加 2 等于 4。\n二. 多选题（共 1 题）\n2. (多选题) 下列哪些是偶数？\nA. 2\nB. 3\nC. 4\n正确答案：AC\n三. 判断题（共 1 题）\n3. (判断题) 5 是偶数。\n正确答案：错\n四. 填空题（共 1 题）\n4. (填空题) 1+1=____。\n正确答案：2\n五. 简答题（共 1 题）\n5. (简答题) 请写出一条学习建议。\n正确答案：定期复习。";if(!$("course").value.trim())$("course").value="匿名测试题库";say("已载入 5 道合成示例，点击识别文本开始。","capture")};
$("sampleRainText").onclick=()=>{$("paste").value=["题量：5","1.单选题 (1.5分)","Which statement best describes a constitution?","A. A set of fundamental rules","B. A daily newspaper","C. A private letter","正确答案：A","我的答案：B","2.多选题 (2分)","Which are examples of public institutions?","A. Parliament","B. Courts","C. A private diary","正确答案：AB","3.判断题 (1分)","A constitution may define the powers of government.","正确答案：正确","4.填空题 (2分)","Complete: [填空1] and [填空2].","我的答案：wrong; money","正确答案：（1）power；（2）wealth / money","5.简答题 (2分)","Give one example of a civic responsibility.","正确答案：Voting in an election."].join("\n");if(!$("course").value.trim())$("course").value="雨课堂匿名测试题库";say("已载入 5 道雨课堂合成示例，点击识别文本开始；第 4 题会演示人工核对标记。","capture")};
$("add").onclick=()=>run(async()=>{if(!$("course").value.trim())throw Error("请填写课程名称");const qs=Collector.validateBatch(JSON.parse($("edit").value));records=Collector.combine(records,qs);await persist();render();$("preview").hidden=true;say("已保存本次 "+qs.length+" 条识别记录。","bank")}, "preview");
$("saveBank").onclick=()=>run(async()=>{records=Collector.validateBatch(JSON.parse($("bankEdit").value));await persist();render();say("已保存修改。")});
for(const id of ["course","semester","dedup"])$(id).onchange=()=>run(async()=>{await persist();if(id==="dedup")render()});
function checked(){const {questions,issues}=Collector.convert(controls().questions);if(!questions.length&&!issues.length)throw Error("题库为空");if(issues.length)throw Error("请先处理 "+issues.length+" 道题：\n"+issues.slice(0,15).map(q=>"第 "+q.no+" 题："+q.reason).join("\n"));return questions}
function download(data,name){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$("export").onclick=()=>run(()=>{const qs=checked();download(qs,"Qbank_"+($("course").value.trim()||"题库")+".json");say("已导出 "+qs.length+" 道题。")});
$("backup").onclick=()=>run(()=>download({version:1,course:$("course").value,semester:$("semester").value,dedup:$("dedup").checked,records},"Qbank-Collector-backup.json"));
$("restore").onclick=()=>$("file").click();
$("file").onchange=()=>run(async()=>{try{const f=$("file").files[0];if(!f)return;const data=JSON.parse(await f.text());if(data.version!==1)throw Error("不支持此备份格式");const qs=Collector.validateBatch(data.records);if(records.length&&!confirm("恢复备份将替换当前题库，是否继续？"))return;records=qs;$("course").value=data.course||"";$("semester").value=data.semester||"";$("dedup").checked=data.dedup!==false;await persist();render();say("备份已恢复。")}finally{$("file").value=""}});
$("clear").onclick=()=>run(async()=>{if(!confirm("确定清空本地题库及课程设置？建议先导出完整 JSON。"))return;records=[];batch=null;$("course").value="";$("semester").value="";$("dedup").checked=true;$("paste").value="";$("edit").value="";$("sample").textContent="";$("report").textContent="";$("preview").hidden=true;await chrome.storage.local.remove(key);await chrome.storage.session.remove(["collectorPendingHandoff","collectorLastHandoff"]);render();say("已清空本地题库及设置。")});
$("revoke").onclick=()=>run(async()=>{
 if(!confirm("撤回 Qbank 站点权限？已交接或在网站保存的题库不会被删除。"))return;
 await chrome.storage.session.remove(["collectorPendingHandoff","collectorLastHandoff"]);
 await chrome.permissions.remove(permission);
 if(await chrome.permissions.contains(permission))throw Error("仍有站点访问权限，请在 Edge 扩展管理页面核对");
 say("已撤回 Qbank 访问权限。仍可本地采集、导出 JSON。");
});
// Stage the draft independently of the action popup: the permission prompt can dismiss it.
async function handoff(mode){
 const questions=checked(),name=$("course").value.trim();
 if(!name)throw Error("请填写课程名称");
 if(questions.length>1500)throw Error("单次交接最多 1500 题，请拆分");
 const platforms=[...new Set(controls().questions.map(q=>q.platform||"学习通"))];const platformSource=platforms.length===1?platforms[0]+"自测":platforms.join("、")+"题库";const draft={version:1,name,source:[platformSource,name,$("semester").value.trim()].filter(Boolean).join(" · "),questions};
 if(new TextEncoder().encode(JSON.stringify(draft)).length>750000)throw Error("草稿超过 750 KB，请拆分");
 const message=mode==="custom"?"将 "+questions.length+" 道题交接至 Qbank 个人自定义题库？在网站确认后保存，不会公开投稿。":"将 "+questions.length+" 道题交接至 Qbank 公开投稿草稿？仅限有权分享的资料，不会自动公开。";
 if(!confirm(message))return;
 const id=crypto.randomUUID();
 say("正在交接题库，首次授权后将自动打开 Qbank…");
 // Start both calls in the same user-gesture turn. Never await storage or messaging before requesting permission.
 const staged=chrome.runtime.sendMessage({type:"collector-stage",id,mode,draft}).then(r=>r||{ok:false,error:"后台未响应"},e=>({ok:false,error:e.message}));
 let granted;
 try{granted=await chrome.permissions.request(permission)}catch(e){await chrome.runtime.sendMessage({type:"collector-cancel",id}).catch(()=>{});throw e}
 if(!granted){await chrome.runtime.sendMessage({type:"collector-cancel",id}).catch(()=>{});throw Error("未授权，可改用 JSON 手动导入")}
 const result=await staged;
 if(!result.ok)throw Error(result.error||"暂无法交接");
 // The service worker also observes permission changes, so this message is only a fallback.
 const done=await chrome.runtime.sendMessage({type:"collector-resume",id});
 if(!done?.ok)throw Error(done?.error||"交接失败，可改用 JSON 导入");
 say("授权成功，Qbank 将自动打开。");
}
$("importCustom").onclick=()=>run(()=>handoff("custom"));
$("contribute").onclick=()=>run(()=>handoff("public"));
(async()=>{try{const saved=(await chrome.storage.local.get(key))[key];if(saved){records=Array.isArray(saved.records)?saved.records:[];$("course").value=saved.course||"";$("semester").value=saved.semester||"";$("dedup").checked=saved.dedup!==false;}render()}catch(e){say("读取本地数据失败："+e.message,"capture")}})();