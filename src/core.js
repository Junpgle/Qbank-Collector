"use strict";
const Collector=(function(){
 const labelPattern="单选题|单项选择题|选择题|多选题|多项选择题|不定项选择题|判断题|填空题|简答题|主观题|论述题|排序题|匹配题";
 const types={"单选题":"single","单项选择题":"single","选择题":"single","多选题":"multiple","多项选择题":"multiple","不定项选择题":"multiple","判断题":"judgment","填空题":"fill","简答题":"big","主观题":"big","论述题":"big"};
 const clean=v=>String(v??"").trim();
 const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(16).padStart(8,"0")};
 function sourceKey(url,text){
  try{
   const u=new URL(url),host=u.hostname.toLowerCase();
   if(host==="yuketang.cn"||host.endsWith(".yuketang.cn")){
    const ids=u.pathname.split("/").filter(x=>/^\d+$/.test(x));
    return hash(JSON.stringify(["yuketang.cn",ids.at(-1)||u.pathname]));
   }
   const ids=[...u.searchParams].filter(([k,v])=>/^(examanswerid|examid|relationid|id|courseid|classid|clazzid)$/i.test(k)&&/^\d+$/.test(v)).map(([k,v])=>[k.toLowerCase(),v]).sort();
   if(ids.some(([k])=>/^(examanswerid|examid|relationid|id)$/.test(k)))return hash(JSON.stringify([u.origin,u.pathname,ids]));
   const pathIds=u.pathname.split("/").filter(x=>/^\d+$/.test(x));
   if(pathIds.length)return hash(JSON.stringify([u.origin,u.pathname,pathIds]));
  }catch{}
  return hash(clean(text).replace(/\s+/g," "));
 }
 function detectPlatform(url,text){
  try{
   const host=new URL(url).hostname.toLowerCase();
   if(host==="yuketang.cn"||host.endsWith(".yuketang.cn"))return "雨课堂";
   if(/(^|\.)chaoxing\.com$|(^|\.)xueyinonline\.com$/i.test(host))return "学习通";
  }catch{}
  return /\d+\s*[.．、]\s*(?:单选题|单项选择题|多选题|多项选择题|不定项选择题|判断题|填空题)\s*[（(]\s*\d+(?:\.\d+)?\s*分/m.test(String(text))?"雨课堂":"学习通";
 }
 function parseHeader(line){
  const re=new RegExp("^(\\d+)\\s*[.．、]\\s*(?:[（(]\\s*("+labelPattern+")\\s*[）)]|("+labelPattern+"))\\s*(?:[（(]\\s*\\d+(?:\\.\\d+)?\\s*分\\s*[）)])?\\s*(.*)$");
  const m=line.match(re);
  return m?{no:Number(m[1]),label:m[2]||m[3],tail:clean(m[4])}:null;
 }
 function normalizeFill(raw){
  const text=clean(raw).replace(/\r/g,"");
  if(!text)return "";
  if(/填空\s*\d+\s*[:：]/.test(text))return text.replace(/\n+/g,"；").replace(/；{2,}/g,"；");
  const markers=[...text.matchAll(/[（(]\s*(\d+)\s*[）)]\s*[:：、.]?\s*/g)];
  if(!markers.length)return text;
  const parts=markers.map((m,i)=>{
   const start=m.index+m[0].length,end=i+1<markers.length?markers[i+1].index:text.length;
   const value=text.slice(start,end).trim().replace(/^[;；、\s]+|[;；、\s]+$/g,"");
   return value?"填空"+m[1]+"："+value:"";
  }).filter(Boolean);
  return parts.length?parts.join("；"):text;
 }
 const compact=s=>clean(s).toLowerCase().replace(/\s+/g,"").replace(/[，,。；;：:、.!！?？]/g,"");
 function slots(value){
  const text=String(value??""),re=/填空\s*(\d+)\s*[:：]\s*/g,matches=[...text.matchAll(re)];
  return matches.map((m,i)=>({no:m[1],value:text.slice(m.index+m[0].length,i+1<matches.length?matches[i+1].index:text.length).trim().replace(/^[;；、\s]+|[;；、\s]+$/g,"")}));
 }
 function oneBlankEquivalent(user,correct){
  const u=compact(user),c=compact(correct);
  if(!u||!c)return false;
  if(u===c)return true;
  return String(correct).split(/\s*(?:或者|或|\/|／)\s*/).some(part=>compact(part)===u);
 }
 function equivalentFill(user,correct){
  const u=normalizeFill(user),c=normalizeFill(correct),cs=slots(c),us=slots(u);
  if(cs.length){
   const parts=us.length?us.map(x=>x.value):u.split(/[;；\n]/).map(clean);
   if(parts.length===cs.length&&cs.every((slot,i)=>oneBlankEquivalent(parts[i],slot.value)))return true;
  }
  return oneBlankEquivalent(u,c);
 }
 function parse(text,url=""){
  const lines=String(text).replace(/\r/g,"").split("\n").map(clean).filter(Boolean);
  const questions=[],failed=[];let current=null,headers=0,sectionTotal=0;
  const source=sourceKey(url,text),platform=detectPlatform(url,text);
  const close=()=>{
   if(!current)return;
   const {no,label,stem,choices,answers,userAnswers,explain,tags,wrong}=current;current=null;
   const type=types[label],question=stem.join("\n").trim(),options=choices.map(x=>x.value.join("\n").trim());
   if(!type||!question||(["single","multiple"].includes(type)&&(!options.length||options.some(x=>!x)))){
    failed.push({no,reason:!type?"不支持题型："+label:!question?"题干为空":"选项不完整"});return;
   }
   const raw=answers.join("\n").trim(),userRaw=userAnswers.join("\n").trim();let answer=null;
   const find=v=>{
    const x=clean(v),i=choices.findIndex(c=>c.key===x.toUpperCase());
    if(/^[A-J]$/i.test(x)&&i>=0)return i;
    const hits=options.map((o,i)=>o===x?i:-1).filter(i=>i>=0);
    return hits.length===1?hits[0]:-1;
   };
   if(type==="single"||type==="multiple"){
    const letters=raw.replace(/[、，,;；\s]/g,"");let values=[];
    if(/^[A-J]+$/i.test(letters))values=[...letters].map(find);
    else if(raw)values=raw.split(/[、，,;；\n]/).map(x=>find(x.replace(/^[A-J][.．、)）:：]\s*/i,"")));
    if(values.length&&values.every(x=>x>=0)&&(type!=="single"||new Set(values).size===1))answer=[...new Set(values)].sort((a,b)=>a-b);
   }else if(type==="judgment"){
    const index=find(raw),value=clean(index>=0?options[index]:raw).toLowerCase();
    if(/^(正确|对|√|✓|true|是|right)$/.test(value))answer=true;
    if(/^(错误|错|×|✕|false|否|wrong)$/.test(value))answer=false;
   }else if(type==="fill"){if(raw)answer=normalizeFill(raw)}
   else if(raw)answer=raw;
   const record={no,source,platform,type,question,options:["single","multiple"].includes(type)?options:[],answer,explanation:explain.join("\n"),tags:[...new Set(tags)]};
   if(type==="fill"&&(wrong||(!!userRaw&&!!raw&&!equivalentFill(userRaw,raw))))record.reviewRequired=true;
   questions.push(record);
  };
  for(const line of lines){
   const header=parseHeader(line);
   if(header){close();headers++;current={no:header.no,label:header.label,stem:header.tail?[header.tail]:[],choices:[],answers:[],userAnswers:[],explain:[],tags:[],wrong:false,phase:"stem"};continue}
   const section=line.match(/^[一二三四五六七八九十]+[.．、]\s*.*?共\s*(\d+)\s*(?:道\s*)?题/);
   if(section){sectionTotal+=Number(section[1]);close();continue}
   if(/^[一二三四五六七八九十]+[.．、]\s*[^（(]*题(?:\s*[（(]|$)/.test(line)){close();continue}
   if(!current)continue;
   const userLabels="(?:我的答案|你的答案|您的答案|学生答案|作答|我的作答)";
   const correctLabels="(?:正确答案|参考答案|标准答案|本题答案|正确选项|答案)";
   const inlineUser=line.match(new RegExp("^(.*?)\\s*"+userLabels+"\\s*[:：]\\s*(.*?)(?:\\s*"+correctLabels+"\\s*[:：]\\s*(.*))?$"));
   if(inlineUser){
    if(inlineUser[1])current.stem.push(inlineUser[1]);
    let user=clean(inlineUser[2]);
    if(/(?:[（(]\s*(?:错误|不正确|答错)\s*[）)]|(?:错误|不正确|答错))$/.test(user)){current.wrong=true;user=user.replace(/\s*[（(]?\s*(?:错误|不正确|答错)\s*[）)]?\s*$/,"").trim()}
    if(user&&!/^(未作答|未填写|未答|暂无|[-—]+)$/i.test(user))current.userAnswers.push(user);
    if(inlineUser[3])current.answers.push(inlineUser[3]);
    current.phase=inlineUser[3]?"answers":"userAnswers";continue;
   }
   const inlineCorrect=line.match(new RegExp("^(.+?)\\s+"+correctLabels+"\\s*[:：]\\s*(.*)$"));
   if(inlineCorrect){current.stem.push(inlineCorrect[1]);if(inlineCorrect[2])current.answers.push(inlineCorrect[2]);current.phase="answers";continue}
   const answer=line.match(new RegExp("^"+correctLabels+"\\s*[:：]\\s*(.*)$"));
   if(answer){current.phase="answers";if(answer[1])current.answers.push(answer[1]);continue}
   const explanation=line.match(/^(?:解析|答案解析|试题解析)\s*[:：]\s*(.*)$/);
   if(explanation){current.phase="explain";if(explanation[1])current.explain.push(explanation[1]);continue}
   const tag=line.match(/^知识点\s*[:：]\s*(.*)$/);
   if(tag){current.phase="tags";if(tag[1])current.tags.push(tag[1]);continue}
   // 反馈标记不能把解析器永久切换到 ignore；否则后续选项会被整题跳过。
   // 选项中的“对 / 错 / 正确 / 错误 / √ / ×”必须按普通选项文本保留。
   const wrongFeedback=/^(?:回答错误|作答错误|答案错误|回答不正确|答题错误|答错|错误答案|错题)$/i;
   const rightFeedback=/^(?:回答正确|作答正确|答案正确)$/i;
   // 雨课堂会把“回答错误 / 回答正确”放在标准答案之后；
   // 这些是整行反馈，不属于答案正文，必须在 answers 阶段同样拦截。
   if(wrongFeedback.test(line)){current.wrong=true;continue}
   if(/^(?:错误|错|×|✕)$/.test(line)&&!["choices","answers"].includes(current.phase)){current.wrong=true;continue}
   if(rightFeedback.test(line))continue;
   if(/^(?:正确|对|√|✓)$/.test(line)&&!["choices","answers"].includes(current.phase))continue;
   if(/^(?:难易度|得分|分值|教师评语|本题得分|总分)\s*[:：]/.test(line)||/^(AI讲解|答题卡|下一题|上一题|返回|提交)$/.test(line)){current.phase="ignore";continue}
   if(/^(收藏|取消收藏|已收藏|查看解析)$/.test(line))continue;
   if(current.phase==="ignore")continue;
   if(["answers","userAnswers","explain","tags"].includes(current.phase)){current[current.phase].push(line);continue}
   // Only accept the next sequential option label. A line such as
   // "F.Scott Fitzgerald." is option text, not a new "F" choice.
   const choice=["single","multiple","judgment"].includes(types[current.label])&&line.match(/^([A-J])(?:[.．、)）:：](.*))?$/i);
   const expectedChoice=String.fromCharCode(65+current.choices.length);
   const choiceText=choice?.[2]??"";
   const validChoice=choice&&choice[1].toUpperCase()===expectedChoice&&(!choiceText||! /^[A-Za-z]/.test(choiceText));
   if(validChoice){current.phase="choices";current.choices.push({key:choice[1].toUpperCase(),value:choiceText.trim()?[choiceText.trim()]:[]});continue}
   if(current.phase==="choices")current.choices.at(-1).value.push(line);else current.stem.push(line);
  }
  close();
  const declared=Number(String(text).match(/题量\s*[:：]\s*(\d+)/)?.[1]||0);
  const totalMatch=Number(String(text).match(/(?:试题总数|总题数|共)\s*[:：]?\s*(\d+)\s*(?:道\s*)?题/)?.[1]||0);
  return {questions,failed,headers,declared,platform,expected:Math.max(declared,totalMatch,sectionTotal,headers)};
 }
 const signature=q=>JSON.stringify([q.type,clean(q.question).replace(/\s+/g," "),q.options,q.answer]);
 const identity=q=>JSON.stringify([q.source,q.no,q.type,clean(q.question).replace(/\s+/g," "),q.options]);
 function combine(existing,batch){
  const index=new Map(existing.map(q=>[identity(q),q]));
  for(const q of batch){
   const key=identity(q),old=index.get(key);
   if(old){
    const merged={...q,answer:q.answer??old.answer,explanation:q.explanation||old.explanation,tags:[...new Set([...(old.tags||[]),...(q.tags||[])])]};
    if(q.reviewRequired===undefined&&old.reviewRequired===true)merged.reviewRequired=true;
    if(typeof q.reviewRequired==="boolean")merged.reviewRequired=q.reviewRequired;
    index.set(key,merged);
   }else index.set(key,q);
  }
  return [...index.values()];
 }
 function select(records,dedup=true){
  if(!dedup)return {questions:records,duplicates:[]};
  const map=new Map(),duplicates=[];
  for(const q of records){
   const key=signature(q);
   if(map.has(key)){
    const first=map.get(key);duplicates.push({no:q.no,sameAs:first.no});
    first.tags=[...new Set([...(first.tags||[]),...(q.tags||[])])];
    if(!first.explanation&&q.explanation)first.explanation=q.explanation;
    if(q.reviewRequired===true)first.reviewRequired=true;
   }else map.set(key,{...q,tags:[...(q.tags||[])]});
  }
  return {questions:[...map.values()],duplicates};
 }
 const missingAnswerMarker="（原平台未提供标准答案）";
 function hasReferenceAnswer(answer){
  if(typeof answer!=="string")return false;
  const value=clean(answer).replace(/[（）()]/g,"");
  return !!value&&!/^(?:点击查看解析|暂无答案|暂无标准答案|原平台未提供标准答案)$/i.test(value);
 }
 function convert(records,{allowMissingAnswers=false}={}){
  const questions=[],issues=[],missingAnswers=[];
  for(const q of records){
   const {type,question,options,answer}=q;let ok=typeof question==="string"&&!!question.trim();
   let normalizedAnswer=answer,missingAnswer=false;
   if(q.reviewRequired===true){issues.push({no:q.no,reason:"填空题作答与标准答案不一致或页面标记答错，请人工核对"});continue}
   if(type==="single"||type==="multiple")ok&&=Array.isArray(options)&&options.length>1&&options.every(x=>typeof x==="string"&&x.trim())&&Array.isArray(answer)&&answer.length>0&&answer.every(x=>Number.isInteger(x)&&x>=0&&x<options.length)&&new Set(answer).size===answer.length&&(type!=="single"||answer.length===1);
   else if(type==="judgment")ok&&=typeof answer==="boolean";
   else if(type==="fill"||type==="big"){
    const hasAnswer=hasReferenceAnswer(answer);
    if(!hasAnswer&&allowMissingAnswers){
     normalizedAnswer=missingAnswerMarker;missingAnswer=true;missingAnswers.push({no:q.no,type});
    }else ok&&=hasAnswer;
   }else ok=false;
   if(!ok){
    const reason=(type==="fill"||type==="big")&&!hasReferenceAnswer(answer)?"缺少参考答案":"题干、选项或答案不完整";
    issues.push({no:q.no,reason});continue;
   }
   const explanation=missingAnswer?[clean(q.explanation),"原平台未提供标准答案，请自行补充后再用于背诵。"].filter(Boolean).join("\n"):clean(q.explanation);
   questions.push({type,question,options:["single","multiple"].includes(type)?options:[],answer:normalizedAnswer,explanation,category:clean(q.tags?.[0])||"全部题目"});
  }
  return {questions,issues,missingAnswers};
 }
 function validateBatch(items){
  if(!Array.isArray(items)||!items.length)throw Error("没有可加入的题目");
  return items.map((q,i)=>{
   if(!q||!Object.values(types).includes(q.type)||!clean(q.question)||!Array.isArray(q.options)||!Array.isArray(q.tags)||!Number.isInteger(q.no)||!q.source)throw Error("第 "+(i+1)+" 条预览记录格式无效");
   const item={no:q.no,source:clean(q.source),platform:q.platform==="雨课堂"?"雨课堂":"学习通",type:q.type,question:clean(q.question),options:q.options.map(clean),answer:q.answer??null,explanation:clean(q.explanation),tags:q.tags.map(clean).filter(Boolean)};
   if(typeof q.reviewRequired==="boolean")item.reviewRequired=q.reviewRequired;
   return item;
  });
 }
 return {parse,combine,select,convert,validateBatch,hasReferenceAnswer};
})();
if(typeof module!=="undefined")module.exports=Collector;
