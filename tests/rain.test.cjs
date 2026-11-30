const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const c=require("../src/core.js");
function sample(){const html=fs.readFileSync(path.join(__dirname,"../docs/fixtures/rain-classroom.html"),"utf8");return html.match(/<pre>([\s\S]*?)<\/pre>/)[1];}
test("雨课堂匿名样例：题型、正确答案与错误填空复核",()=>{
 const r=c.parse(sample(),"https://changjiang-exam.yuketang.cn/result/2261068?isFrom=2");
 assert.equal(r.platform,"雨课堂");assert.equal(r.expected,5);assert.equal(r.questions.length,5);
 assert.deepEqual(r.questions.map(q=>q.type),["single","multiple","judgment","fill","big"]);
 assert.deepEqual(r.questions[0].answer,[0]);assert.deepEqual(r.questions[1].answer,[0,1]);assert.equal(r.questions[2].answer,true);
 assert.equal(r.questions[3].answer,"填空1：power；填空2：wealth / money");assert.equal(r.questions[3].reviewRequired,true);
 assert.equal(r.questions[4].answer,"Voting in an election.");assert.equal(c.convert(r.questions).issues.length,1);
 const fixed=c.validateBatch(r.questions.map(q=>q.no===4?{...q,reviewRequired:false}:q));assert.equal(c.convert(fixed).issues.length,0);
});
test("55题结果页完整识别，并将第14、31题标记待核对",()=>{
 const lines=["题量：55"];
 for(let i=1;i<=55;i++){
  if(i===14||i===31)lines.push(i+".填空题 (1分)","Complete blank "+i+".","我的答案：wrong","正确答案：right","回答错误");
  else if(i%3===0)lines.push(i+".判断题 (1分)","Statement "+i+".","正确答案：正确");
  else if(i%2===0)lines.push(i+".填空题 (1分)","Complete blank "+i+".","正确答案：answer"+i);
  else lines.push(i+".单选题 (1分)","Question "+i+"?","A. Option A","B. Option B","正确答案：A");
 }
 const r=c.parse(lines.join("\n"),"https://changjiang-exam.yuketang.cn/result/2261068?isFrom=2");
 assert.equal(r.expected,55);assert.equal(r.questions.length,55);assert.deepEqual(r.questions.filter(q=>q.reviewRequired).map(q=>q.no),[14,31]);assert.equal(c.convert(r.questions).issues.length,2);
});
test("多空填空支持序号、分行答案和等价答案",()=>{
 const r=c.parse("1.填空题 (2分)\nComplete [1] and [2].\n我的答案：填空1：power；填空2：money\n正确答案：（1）power\n（2）wealth / money","https://changjiang-exam.yuketang.cn/result/2261068");
 assert.equal(r.questions[0].answer,"填空1：power；填空2：wealth / money");assert.equal(r.questions[0].reviewRequired,undefined);
 const mismatch=c.parse("1.填空题 (2分)\nComplete [1] and [2].\n我的答案：wrong；money\n正确答案：（1）power；（2）wealth / money","https://changjiang-exam.yuketang.cn/result/2261068");
 assert.equal(mismatch.questions[0].reviewRequired,true);
});
test("单空等价答案不误标；缺失正确答案时不把用户作答当标准答案",()=>{
 const same=c.parse("1.填空题 (1分)\nFill the blank.\n我的答案：money\n正确答案：wealth / money","https://changjiang-exam.yuketang.cn/result/2261068");
 assert.equal(same.questions[0].answer,"wealth / money");assert.equal(same.questions[0].reviewRequired,undefined);
 const missing=c.parse("1.填空题 (1分)\nFill the blank.\n我的答案：student","https://changjiang-exam.yuketang.cn/result/2261068");
 assert.equal(missing.questions[0].answer,null);assert.equal(c.convert(missing.questions).issues.length,1);
});
test("雨课堂不同路由对同一试卷生成稳定来源标识",()=>{
 const text="1.单选题 (1分)\nQuestion?\nA. One\nB. Two\n正确答案：A";
 const a=c.parse(text,"https://changjiang-exam.yuketang.cn/result/2261068?isFrom=2"),b=c.parse(text,"https://changjiang.yuketang.cn/v2/web/exam/25289980/2261068?refresh=5");
 assert.equal(a.questions[0].source,b.questions[0].source);
});
test("学习通旧格式继续兼容，且用户答案与正确答案分离",()=>{
 const text="题量：2\n一. 单选题（共 1 题）\n1. (单选题)示例\nA.\n甲\nB.\n乙\n我的答案:A 正确答案:B\n二. 判断题（共 1 题）\n2. (判断题)判断\n正确答案：错";
 const r=c.parse(text,"https://example.com/review?examid=1");
 assert.equal(r.platform,"学习通");assert.equal(r.expected,2);assert.deepEqual(r.questions[0].answer,[1]);assert.equal(r.questions[1].answer,false);assert.equal(c.convert(r.questions).issues.length,0);
});
test("重新采集不静默清除人工核对标记，人工确认后允许清除",()=>{
 const first=c.parse("1. (填空题)同一题\n我的答案：wrong\n正确答案：right\n回答错误","https://example.com/r?examid=1").questions;
 const next=c.parse("1. (填空题)同一题\n正确答案：right","https://example.com/r?examid=1").questions;
 const merged=c.combine(first,next);assert.equal(merged.length,1);assert.equal(merged[0].reviewRequired,true);
 const reviewed=c.validateBatch([{...merged[0],reviewRequired:false}]);assert.equal(c.combine(merged,reviewed)[0].reviewRequired,false);
});

test("雨课堂第33题：F.Scott Fitzgerald 不应被误识别为 F 选项",()=>{
 const text=[
  "33.单选题 (1.5分)",
  "Three of the following authors are Nobel Prize winners. Which one is NOT?",
  "A","Ernest Hemingway.",
  "B","Eugene O'Neill.",
  "C","William Faulkner.",
  "D","F.Scott Fitzgerald.",
  "本题得分： 1.5 分",
  "正确答案： D"
 ].join("\n");
 const r=c.parse(text,"https://changjiang-exam.yuketang.cn/result/2261068?isFrom=2");
 assert.equal(r.failed.length,0);
 assert.equal(r.questions.length,1);
 assert.deepEqual(r.questions[0].options,[
  "Ernest Hemingway.",
  "Eugene O'Neill.",
  "William Faulkner.",
  "F.Scott Fitzgerald."
 ]);
 assert.deepEqual(r.questions[0].answer,[3]);
});
