"use strict";
const Collector = (function core(){
 const types={"单选题":"single","多选题":"multiple","判断题":"judgment","填空题":"fill","简答题":"big","主观题":"big","论述题":"big"};
 const clean=v=>String(v??"").trim();
 const hash=s=>{let h=2166136261;for(const c of s){h=Math.imul(h^c.charCodeAt(0),16777619)}return (h>>>0).toString(16).padStart(8,"0")};
 function sourceKey(url,txt){
  try{const u=new URL(url);const ids=[...u.searchParams].filter(([k,v])=>/^(examanswerid|examid|relationid|id|courseid|classid|clazzid)$/i.test(k)&&/^\d+$/.test(v)).map(([k,v])=>[k.toLowerCase(),v]).sort();if(ids.some(([k])=>/^(examanswerid|examid|relationid|id)$/.test(k)))return hash(JSON.stringify([u.origin,u.pathname,ids]));}catch{}
  return hash(clean(txt).replace(/\s+/g," "));
 }
 function parse(txt,url=""){
  const lines=String(txt).replace(/\r/g,"").split("\n").map(clean).filter(Boolean);
  const questions=[],failed=[];let cur=null,headers=0,section=false;
  const source=sourceKey(url,txt);
  const close=()=>{
   if(!cur)return;
   const {no,label,stem,choices,answers,explain,tags}=cur;cur=null;
   const type=types[label],question=stem.join("\n").trim();
   const options=choices.map(x=>x.value.join("\n").trim());
   if(!type||!question||(["single","multiple"].includes(type)&&(!options.length||options.some(x=>!x)))){failed.push({no,reason:!type?"不支持题型："+label:!question?"题干为空":"选项不完整"});return}
   const raw=answers.join("\n").trim();let answer=null;
   const find=v=>{const x=clean(v),i=choices.findIndex(c=>c.key===x.toUpperCase());if(/^[A-Z]$/i.test(x)&&i>=0)return i;const hits=options.map((o,i)=>o===x?i:-1).filter(i=>i>=0);return hits.length===1?hits[0]:-1};
   if(type==="single"||type==="multiple"){
    let vals=[];const letters=raw.replace(/[、，,;；\s]/g,"");
    if(/^[A-H]+$/i.test(letters))vals=[...letters].map(find);
    else {const idx=find(raw);if(idx>=0)vals=[idx];else if(raw)vals=raw.split(/[、，,;；\n]/).map(x=>find(x.replace(/^[A-H][.、．]\s*/i,"")));}
    if(vals.length&&vals.every(x=>x>=0)&&(type!=="single"||new Set(vals).size===1))answer=[...new Set(vals)].sort((a,b)=>a-b);
   }else if(type==="judgment"){
    const idx=find(raw),v=clean(idx>=0?options[idx]:raw).toLowerCase();
    if(/^(正确|对|√|✓|true|是)$/.test(v))answer=true;
    if(/^(错误|错|×|✕|false|否)$/.test(v))answer=false;
   }else if(raw){
    answer=type==="fill"?raw.replace(/(^|\n)[（(]\s*(\d+)\s*[）)]\s*/g,(_,p,n)=>(p?"；":"")+"填空"+n+"：").replace(/^填空1：([^；\n]+)$/,"$1"):raw;
   }
   questions.push({no,source,type,question,options:["single","multiple"].includes(type)?options:[],answer,explanation:explain.join("\n"),tags:[...new Set(tags)]});
  };
  for(let line of lines){
   const start=line.match(/^(\d+)[.．、]\s*[（(]([^）)]+题)[）)]\s*(.*)$/);
   if(start){close();headers++;cur={no:Number(start[1]),label:start[2],stem:start[3]?[start[3]]:[],choices:[],answers:[],explain:[],tags:[],phase:"stem"};continue}
   if(/^[一二三四五六七八九十]+[.．、]\s*[^（(]*题(?:\s*[（(]|$)/.test(line)){section=true;close();continue}
   if(!cur)continue;
   const combined=line.match(/^我的答案\s*[:：].*?(?:正确答案|参考答案|标准答案|本题答案|正确选项)\s*[:：]\s*(.*)$/);
   const answer=line.match(/^(?:正确答案|参考答案|标准答案|本题答案|正确选项|答案)\s*[:：]\s*(.*)$/);
   const explanation=line.match(/^(?:解析|答案解析|试题解析)\s*[:：]\s*(.*)$/);
   const tag=line.match(/^知识点\s*[:：]\s*(.*)$/);
   if(combined||answer){cur.phase="answers";const v=(combined||answer)[1];if(v)cur.answers.push(v);continue}
   if(explanation){cur.phase="explain";if(explanation[1])cur.explain.push(explanation[1]);continue}
   if(tag){cur.phase="tags";if(tag[1])cur.tags.push(tag[1]);continue}
   if(/^(?:我的答案|难易度|得分|分值|教师评语)\s*[:：]/.test(line)||/^(AI讲解|答题卡|下一题|上一题|返回|提交)$/.test(line)){cur.phase="ignore";continue}
   if(/^(收藏|取消收藏|已收藏|查看解析|正确|错误)$/.test(line)&&!["answers","explain"].includes(cur.phase))continue;
   if(cur.phase==="ignore")continue;
   if(["answers","explain","tags"].includes(cur.phase)){cur[cur.phase].push(line);continue}
   const choice=["single","multiple","judgment"].includes(types[cur.label])&&line.match(/^([A-H])(?:[.．、)）]\s*(.*)|\s*)$/i);
   if(choice){cur.phase="choices";cur.choices.push({key:choice[1].toUpperCase(),value:choice[2]?[choice[2]]:[]});continue}
   if(cur.phase==="choices")cur.choices.at(-1).value.push(line);else cur.stem.push(line);
  }
  close();
  const declared=Number(String(txt).match(/题量\s*[:：]\s*(\d+)/)?.[1]||0);
  return {questions,failed,headers,declared,expected:section||headers>1?Math.max(declared,headers):headers||declared};
 }
 const signature=q=>JSON.stringify([q.type,clean(q.question).replace(/\s+/g," "),q.options,q.answer]);
 const identity=q=>JSON.stringify([q.source,q.no,q.type,clean(q.question).replace(/\s+/g," "),q.options]);
 function combine(existing,batch){const index=new Map(existing.map(q=>[identity(q),q]));for(const q of batch){const k=identity(q),old=index.get(k);index.set(k,old?{...q,answer:q.answer??old.answer,explanation:q.explanation||old.explanation,tags:[...new Set([...old.tags,...q.tags])]}:q);}return [...index.values()]}
 function select(records,dedup=true){
  if(!dedup)return {questions:records,duplicates:[]};
  const m=new Map(),duplicates=[];
  for(const q of records){const k=signature(q);if(m.has(k)){const first=m.get(k);duplicates.push({no:q.no,sameAs:first.no});first.tags=[...new Set([...first.tags,...q.tags])];if(!first.explanation&&q.explanation)first.explanation=q.explanation;}else m.set(k,{...q,tags:[...q.tags]});}
  return {questions:[...m.values()],duplicates};
 }
 function convert(records){
  const questions=[],issues=[];
  for(const q of records){
   const {type,question,options,answer}=q;let ok=typeof question==="string"&&!!question.trim();
   if(type==="single"||type==="multiple")ok&&=Array.isArray(options)&&options.length>1&&options.every(x=>typeof x==="string"&&x.trim())&&Array.isArray(answer)&&answer.length>0&&answer.every(x=>Number.isInteger(x)&&x>=0&&x<options.length)&&new Set(answer).size===answer.length&&(type!=="single"||answer.length===1);
   else if(type==="judgment")ok&&=typeof answer==="boolean";
   else if(type==="fill"||type==="big")ok&&=typeof answer==="string"&&!!answer.trim();
   else ok=false;
   if(!ok){issues.push({no:q.no,reason:"题干、选项或答案不完整"});continue}
   questions.push({type,question,options:["single","multiple"].includes(type)?options:[],answer,explanation:clean(q.explanation),category:clean(q.tags?.[0])||"全部题目"});
  }return {questions,issues};
 }
 function validateBatch(items){
  if(!Array.isArray(items)||!items.length)throw Error("没有可加入的题目");
  return items.map((q,i)=>{if(!q||!Object.values(types).includes(q.type)||!clean(q.question)||!Array.isArray(q.options)||!Array.isArray(q.tags)||!Number.isInteger(q.no)||!q.source)throw Error("第 "+(i+1)+" 条预览记录格式无效");return {no:q.no,source:clean(q.source),type:q.type,question:clean(q.question),options:q.options.map(clean),answer:q.answer??null,explanation:clean(q.explanation),tags:q.tags.map(clean).filter(Boolean)}});
 }
 return {parse,combine,select,convert,validateBatch};
})();
if (typeof module !== 'undefined') module.exports = Collector;
