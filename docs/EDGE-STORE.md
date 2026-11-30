# Microsoft Edge Add-ons 上架材料

适用版本：1.2.0。以下是根据当前实现编写的填写草稿，提交者须核实实际行为、联系方式、市场与数据披露；不保证通过审核。

官方参考：[发布流程](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension) · [开发者政策](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies) · [Partner Center](https://partner.microsoft.com/dashboard)。

## 上传 ZIP

在仓库 Actions → Edge extension package → Run workflow，运行完成后下载名为 edge-extension-1.2.0 的 artifact，解压外层 artifact 得到真正的 Qbank-Collector-1.2.0.zip。上传内部 ZIP（manifest.json 必须位于 ZIP 根目录）。也可运行 `python3 scripts/package_edge.py`，在 dist 取得同名 ZIP。不要上传 GitHub 的整个源码仓库 ZIP。

## 商店资料（简体中文）

- 名称：Qbank Collector 题库采集助手
- 分类：优先选择教育；如后台未提供，选择最接近学习效率的分类。
- 语言：简体中文（zh-CN）。UI 目前只有中文，不声明英文界面。
- 网站：https://qbank.junpgle.me/
- 支持链接：https://github.com/Junpgle/Qbank-Collector/issues
- 隐私政策 URL：https://github.com/Junpgle/Qbank-Collector/blob/main/PRIVACY.md
- 使用条款 URL：https://github.com/Junpgle/Qbank-Collector/blob/main/TERMS.md
- 关键词：题库整理、个人自测、Qbank、学习复习、JSON 导出。
- 图标：[store/icon-300.png](../store/icon-300.png)（300×300，推荐商店尺寸）；扩展内部使用 icons/128.png 等。
- 截图：建议使用实际 Edge 界面与匿名示例，640×480 或 1280×800，最多 6 张；不上传真实课程或用户资料。可选宣传图 440×280 或 1400×560。

### 详细描述（可复制）

Qbank Collector 是一款专注于个人学习题库整理的浏览器扩展。它支持学习通、雨课堂，可从用户主动打开的、已完成的个人自测结果页面识别已展示的题目与答案，并在本地完成整理、去重和预览。

主要功能：
- 支持单选、多选、判断、填空和简答题的文本识别。
- 核对题量、重复题及缺失答案，支持编辑题目。
- 本地题库备份、恢复与 JSON 导出。
- 在用户确认及授权后直接交接至 Qbank 自定义题库预览，或另行打开公开投稿草稿。

本扩展不需要账号即可使用本地功能；不自动作答、不获取未开放答案、不绕过平台权限、不自动公开投稿。仅在主动点击提取时读取当前页面可见文本。本扩展非学习通、雨课堂、学校或 Microsoft 官方产品，仅用于有权访问的个人复习资料。用户可以自行修改识别结果、备份和清除本地数据，也可以随时撤回 Qbank 站点权限。图片及复杂公式可能无法完整识别，请核对原始结果。

## Privacy 表单

### Single Purpose Description

Organize authorized, completed personal self-test results into a local question bank for review, JSON export, or explicit user-initiated handoff to Qbank. No automated answering, exam assistance, hidden answer retrieval, or automatic publication.

### Permission justification（逐项）

| Permission | Justification |
| --- | --- |
| activeTab | Temporarily access the active page only when the user explicitly requests extraction of visible completed self-test results. No persistent access to all sites. |
| scripting | Execute packaged code to read visible page text on demand and to write an explicitly confirmed draft into an authorized Qbank tab. No remotely hosted code. |
| storage | Store local question banks, user preferences and short-lived pending handoff drafts. |
| https://qbank.junpgle.me/* | Optional site access for user-initiated handoff to the private import preview or separate public contribution draft. Local features remain available without granting it. |

Remote code: No — all executable extension code is included in the ZIP; normal external links and site navigation are not remote extension code execution.

### Data usage

不要仅因数据默认本地处理而申报「完全不访问用户数据」。按后台实际字段如实披露：扩展在用户点击时访问当前页面正文与当前 URL（网页内容及浏览活动相关数据），处理课程名称、学期、题目、答案和解析，并在用户主动确认时交接至 Qbank。网页正文及用户录入内容可能偶然包含个人信息，政策要求用户检查及移除。扩展无账号密码、支付、健康、精确位置、消息、历史列表等专门收集功能，不做广告追踪或数据交易。若表单询问 website content，按实际选择；若询问 browsing/web history 或 personal information，认真阅读其定义，明确说明仅当前页面和用户提供内容，不收集历史列表，不把本地处理误报为未访问。以实际数据实践及字段定义为准，确认后由发布者亲自勾选承诺。

Privacy policy: Yes; URL 使用上方公开隐私政策。提交前在未登录浏览器验证链接可打开。

## Notes for certification（英文，可复制）

Qbank Collector is an independent Chinese-language tool for organizing completed personal self-test results. It never auto-answers, requests hidden answers, or bypasses access controls.

No account is needed to test local functionality:
1. Open the extension popup. Expand 手动粘贴页面文本 (Paste page text).
2. Select 载入匿名示例 (Load synthetic sample), then 识别文本 (Parse text).
3. Verify five synthetic questions and zero missing answers. Select 加入题库 (Add to bank).
4. Select 导出 Qbank JSON (Export Qbank JSON) and check the resulting local JSON.
5. Select 导入自定义题库 (Import private bank), confirm and allow optional Qbank access. The extension should open a new Qbank tab with a prefilled preview. Confirming the import saves a personal bank, not a public submission.
6. The separate public contribution button opens a draft. Reviewers can inspect the draft without publishing it. Actual public submission requires a Qbank login and explicit rights/consent confirmation.
7. Under 备份与题库管理 (Backup and bank management), revoke site access and clear local data. Verify local parsing still works after revocation.

The real learning-platform results page requires a legitimate course account. No third-party student credentials can be supplied. The built-in synthetic sample exercises the same parser. For direct active-tab testing, open the public synthetic HTML fixture at the URL below if available (or serve the repository's fixture with a local HTTP server), then click Extract Current Page. No live course or exam is necessary for the fixture.

Fixture source: https://github.com/Junpgle/Qbank-Collector/blob/main/docs/fixtures/self-test.html

The private import requires the current Qbank frontend to be deployed. Do not submit real or test content to the public bank during certification. If Microsoft requires a logged-in test account for restricted features, provide a dedicated test account privately in Partner Center; never commit credentials.

## 发布前检查

- [ ] 在干净 Edge 配置中加载打包 ZIP，检查界面和图标。
- [ ] 真实的合法个人自测结果与匿名样例分别验证；首次允许、拒绝、撤回和重新授权。
- [ ] Qbank 正式站已部署直传功能，验证个人导入及公开草稿（不要实际公开测试内容）。
- [ ] 核对隐私政策、联系方式、数据披露、可用市场及账号测试说明；需要时填写实际可接收隐私请求的非公开联系方式。
- [ ] 截取真实匿名界面；检查商店图标尺寸。
- [ ] 运行自动化测试并生成仅包含必要文件的 ZIP。
- [ ] 在 Partner Center 核对信息后由发布者提交审核。
