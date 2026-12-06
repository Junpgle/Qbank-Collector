const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const code=fs.readFileSync(path.join(__dirname,"../src/background.js"),"utf8");
async function scenario(order){
 let granted=false,store={},opened=0,keys=[],routes=[],worlds=[],reloads=0,receive,onAdded;
 const origin="https://qbank.junpgle.me";
 const chrome={
  permissions:{contains:async()=>granted,onAdded:{addListener:f=>onAdded=f}},
  storage:{session:{get:async keys=>typeof keys==="string"?{[keys]:store[keys]}:Object.fromEntries(keys.map(k=>[k,store[k]])),set:async values=>Object.assign(store,values),remove:async k=>{delete store[k]}}},
  tabs:{create:async()=>{opened++;return{id:1}},get:async()=>({status:"complete",url:origin+"/"}),update:async(id,x)=>{if(x.url)routes.push(x.url)},reload:async()=>{reloads++},remove:async()=>{}},
  scripting:{executeScript:async({args,world,func})=>{keys.push(args[2]);worlds.push(world);assert.match(func.toString(),/localStorage\.setItem/);assert.match(func.toString(),/sessionStorage\.setItem/);return[{result:{persistent:true}}]}},
  runtime:{id:"test",getURL:p=>"chrome-extension://test/"+p,onMessage:{addListener:f=>receive=f}}
 };
 const worker=new Function("chrome",code+"\nreturn {serial};")(chrome);
 const id="12345678-1234-1234-1234-123456789abc",draft={version:1,name:"测试课程",source:"学习通自测",questions:[{type:"judgment",answer:false}]};
 const send=msg=>new Promise(resolve=>receive({...msg,id},{id:"test",url:"chrome-extension://test/popup.html"},resolve));
 const allow=()=>{granted=true;onAdded({origins:[origin+"/*"]});};
 const stage=mode=>send({type:"collector-stage",mode,draft});
 if(order==="before"){allow();await stage("custom");}
 if(order==="after"){await stage("custom");allow();}
 if(order==="existing"){granted=true;await stage("public");}
 if(order==="deny"){await stage("custom");await send({type:"collector-cancel"});allow();}
 await worker.serial(()=>{});
 // No popup callback in the first-grant scenarios; permission event alone must deliver.
 if(order==="existing")await send({type:"collector-resume"});
 return {opened,keys,routes,worlds,reloads,pending:!!store.collectorPendingHandoff};
}
for(const order of ["before","after"])test("首次授权事件与草稿先后顺序："+order,async()=>{const r=await scenario(order);assert.equal(r.opened,1);assert.deepEqual(r.keys,["qbank_extension_custom_v1"]);assert.deepEqual(r.routes,["https://qbank.junpgle.me/#/?import=extension"]);assert.deepEqual(r.worlds,["MAIN"]);assert.equal(r.reloads,0);assert.equal(r.pending,false);});
test("已有权限与重复恢复只打开一次公开投稿页",async()=>{const r=await scenario("existing");assert.equal(r.opened,1);assert.deepEqual(r.keys,["qbank_extension_contribution_v1"]);assert.deepEqual(r.routes,["https://qbank.junpgle.me/#/?view=bank-square&contribute=extension"]);assert.deepEqual(r.worlds,["MAIN"]);assert.equal(r.reloads,0);});
test("取消授权不交接草稿",async()=>{const r=await scenario("deny");assert.equal(r.opened,0);assert.equal(r.pending,false);});

test("大型题库交接允许 2000 道题与 5 MB，并拒绝超限草稿",async()=>{
 let receive,granted=false,store={};
 const origin="https://qbank.junpgle.me";
 const chrome={
  permissions:{contains:async()=>granted,onAdded:{addListener:()=>{}}},
  storage:{session:{get:async keys=>typeof keys==="string"?{[keys]:store[keys]}:Object.fromEntries(keys.map(k=>[k,store[k]])),set:async values=>Object.assign(store,values),remove:async key=>{delete store[key]}}},
  tabs:{create:async()=>({id:1}),get:async()=>({status:"complete",url:origin+"/"}),update:async()=>{},remove:async()=>{}},
  scripting:{executeScript:async()=>[{result:{persistent:true}}]},
  runtime:{id:"test",getURL:p=>"chrome-extension://test/"+p,onMessage:{addListener:f=>receive=f}}
 };
 new Function("chrome",code+"\nreturn {};")(chrome);
 const id="12345678-1234-1234-1234-123456789abc";
 const send=draft=>new Promise(resolve=>receive({type:"collector-stage",mode:"public",id,draft},{id:"test",url:"chrome-extension://test/popup.html"},resolve));
 const draft={version:1,name:"大题库",source:"学习通自测",questions:Array.from({length:2000},()=>({type:"judgment",answer:false}))};
 const accepted=await send(draft);
 assert.equal(accepted.ok,true);
 assert.equal(accepted.pending,true);
 const tooMany=await send({...draft,questions:[...draft.questions,{type:"judgment",answer:false}]});
 assert.deepEqual(tooMany,{ok:false,error:"无效草稿"});
 const tooLarge=await send({version:1,name:"大题库",source:"学习通自测",questions:[{question:"x".repeat(5_000_001)}]});
 assert.deepEqual(tooLarge,{ok:false,error:"无效草稿"});
});
