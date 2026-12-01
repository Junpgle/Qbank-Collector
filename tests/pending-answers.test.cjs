const {test}=require("node:test");
const assert=require("node:assert/strict");
const c=require("../src/core.js");

test("无标准答案简答题可在个人导入和导出中明确占位保留",()=>{
 const parsed=c.parse("题量：2\n一. 简答题（共 2 题）\n1. (简答题)请解释第一题。\n2. (简答题)请解释第二题。\n正确答案：第二题参考答案");
 assert.equal(parsed.questions.length,2);
 assert.equal(parsed.questions[0].answer,null);
 assert.equal(parsed.questions[1].answer,"第二题参考答案");
 const strict=c.convert(parsed.questions);
 assert.equal(strict.issues.length,1);
 assert.equal(strict.issues[0].reason,"缺少参考答案");
 const personal=c.convert(parsed.questions,{allowMissingAnswers:true});
 assert.equal(personal.issues.length,0);
 assert.equal(personal.questions.length,2);
 assert.equal(personal.questions[0].answer,"（原平台未提供标准答案）");
 assert.match(personal.questions[0].explanation,/原平台未提供标准答案/);
 assert.deepEqual(personal.missingAnswers,[{no:1,type:"big"}]);
 assert.equal(personal.questions[1].answer,"第二题参考答案");
});

test("逐题补充简答答案后恢复正常校验",()=>{
 const parsed=c.parse("1. (简答题)请解释题目。");
 const fixed=parsed.questions.map(q=>({...q,answer:"人工补充的参考答案"}));
 const result=c.convert(fixed);
 assert.equal(result.issues.length,0);
 assert.equal(result.missingAnswers.length,0);
 assert.equal(result.questions[0].answer,"人工补充的参考答案");
});

test("无答案占位标记不能绕过严格答案校验",()=>{
 const parsed=c.parse("1. (简答题)请解释题目。");
 const marked=parsed.questions.map(q=>({...q,answer:"（原平台未提供标准答案）"}));
 const result=c.convert(marked);
 assert.equal(result.questions.length,0);
 assert.equal(result.issues.length,1);
 assert.equal(c.hasReferenceAnswer("（原平台未提供标准答案）"),false);
 assert.equal(c.hasReferenceAnswer("一段真实的参考答案"),true);
});

test("缺少答案的填空题也可在个人导入中占位保留",()=>{
 const parsed=c.parse("1. (填空题)请填写答案。");
 assert.equal(parsed.questions.length,1);
 const result=c.convert(parsed.questions,{allowMissingAnswers:true});
 assert.equal(result.issues.length,0);
 assert.equal(result.questions[0].answer,"（原平台未提供标准答案）");
 assert.equal(result.missingAnswers.length,1);
});
