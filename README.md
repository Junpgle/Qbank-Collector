# Qbank Collector · 题库采集助手

[![Microsoft Edge Add-ons](https://img.shields.io/badge/Microsoft_Edge-商店安装-0078D7?logo=microsoftedge&logoColor=white)](https://microsoftedge.microsoft.com/addons/detail/lpbandjcmlkapodkdlblpeihiglkihdi)

Qbank 的独立浏览器扩展，支持学习通和雨课堂已完成个人自测结果的题目整理及导入，不提供刷题、自动答题或考试辅助。

**本扩展是 [Qbank 题库系统](https://github.com/Junpgle/HFUT-QuestionBank) 的配套采集工具**，用于将学习平台中的练习题整理后导入 Qbank。

- **Qbank 主仓库：** [Junpgle/HFUT-QuestionBank](https://github.com/Junpgle/HFUT-QuestionBank)
- **Qbank 在线网站：** [https://qbank.junpgle.me/](https://qbank.junpgle.me/)
- **本项目：** Qbank Collector，负责题目采集、整理与导入；题库学习、管理及其他功能请前往 Qbank。

## 安装

### Microsoft Edge 扩展商店（推荐）

Qbank Collector 已正式上架 Microsoft Edge 扩展商店。

**[前往 Edge 扩展商店安装 Qbank Collector](https://microsoftedge.microsoft.com/addons/detail/lpbandjcmlkapodkdlblpeihiglkihdi)**

打开商店页面，点击「获取」并确认添加扩展，即可使用，无需开启开发者模式。建议将扩展固定到浏览器工具栏，商店版可通过 Edge 自动获取后续更新。

### 手动安装（Edge / Chrome）

如果使用 Chrome，或需要测试仓库中的开发版本，可按以下步骤手动安装：

1. 在本仓库点击 Code → Download ZIP，解压。
2. 打开 Edge 的 `edge://extensions/` 或 Chrome 的 `chrome://extensions/`。
3. 打开开发者模式，点击加载已解压的扩展，选择包含 manifest.json 的目录。
4. 将 Qbank Collector 固定到浏览器工具栏。

## 支持平台与采集步骤

### 学习通

1. 通过学校的正常入口登录学习通电脑网页版，进入课程，打开个人自测（不同课程入口名称可能不同）。
2. 创建自测，选择需要复习的章节、知识点和题型，尽量覆盖所需范围。若支持一次组卷 500 题，可按实际允许的题量组卷；不足时按章节分批。
3. 正常完成并提交自测；仅在平台允许时才可直接提交未作答的个人自测。不要在正式考试或计分作业中使用。
4. 打开交卷后的试卷回顾或答题详情，确认题干、选项和正确答案均已展示。展开解析、滚动到底部；分页时逐页采集。
5. 保持该页面为当前标签页，点击 Qbank Collector，填写课程名称，选择是否自动去重，点击「提取当前页面」。
6. 检查识别报告和题目预览。若识别数量少于原卷，检查是否有未加载的页面或不支持的题型。缺失答案的题目可在预览中修改，不会自动猜测。
7. 点击「加入题库」保存本批题目。分批重复步骤 4–7。
8. 点击「导入自定义题库」，首次允许 Qbank 站点访问后自动打开 [Qbank](https://qbank.junpgle.me/) 并载入课程名称及题目预览，确认导入即可保存为个人题库，无需下载 JSON。也可选择「公开投稿至 Qbank」进入题库广场审核草稿，或「导出 Qbank JSON」手动上传。

### 雨课堂

1. 通过学校正常入口登录雨课堂电脑网页版，进入已经完成并提交的个人练习或作业。
2. 打开答题结果、试卷回顾或结果详情页，确认页面已经展示题目及平台公开的正确答案。不要在正在进行的正式考试或计分作业中采集。
3. 保持结果页为当前标签页，点击 Qbank Collector，填写课程名称，点击「提取当前页面」。
4. 扩展识别雨课堂常见的「1.单选题 (1.5分)」标题格式，以及单选、多选、判断、填空和简答题；检查原卷题量、识别缺口和预览。
5. 对填空题，扩展会分开处理用户作答与正确答案，保留多空及页面明确展示的等价答案。若作答与标准答案不一致或页面标记错误，会设置 reviewRequired: true 并阻止导出/交接。请核对题干、空位和答案后，在题目 JSON 中将该标记改为 false，再加入题库。
6. 若页面没有显示正确答案，扩展不会把用户作答猜作标准答案；请在预览中补全或稍后重新采集结果回顾页。
7. 若下载到类似 2261068.json 的入口文件，它可能只是网页 HTML 外壳，不含题目数据；请打开已登录的结果回顾页后提取当前页面可见文本。

### 去重与完整性

默认按题型、题干、选项、正确答案去重。关闭去重可保留同一试卷不同原始题号的重复题，同一来源同一题号重复采集不会重复入库。导出前检查题量、题干、选项和答案；含图片或公式的题目需额外核对，当前仅采集可见文本。

## 隐私与权限

仅在用户点击提取时读取当前页面的可见文本，题库保存在扩展本地。不会读取密码、Cookie 或调用学习平台后台接口。仅在主动选择个人导入或公开投稿并授权后才向 Qbank 标签页交接题库草稿，不自动上传或公开。详见 [隐私政策](PRIVACY.md)、[使用条款](TERMS.md)及[安全反馈](SECURITY.md)。

请仅整理有权访问的个人学习资料，不得公开分享未经授权的题库或含个人信息的内容。本扩展非学习通、雨课堂官方产品。

## 开发

原生 Manifest V3 扩展，无需构建。运行 `node --test tests/*.test.cjs` 执行解析与导出测试。

提交信息使用中文。

## 当前版本说明

完整历史更新日志与各版本安装包见 [GitHub Releases](https://github.com/Junpgle/Qbank-Collector/releases)，版本说明维护在 [CHANGELOG.md](CHANGELOG.md)。

- 版本：1.2.2，适用 Edge / Chrome Manifest V3。
- 修复“对 / 错 / 正确 / 错误 / √ / ×”等选项文本与答题反馈的冲突，避免反馈标记中断后续选项采集。
- 增加单字选项、符号选项、答题反馈前后置及判断题对错符号的回归测试。
- 「检查 / 编辑题目 JSON」支持补全答案，选择题使用从 0 开始的选项索引数组（例如 B 为 [1]），判断题使用 true 或 false，填空和简答使用字符串。
- 「查看 / 编辑已保存题目」可修改本地记录，完成后点击「保存修改」。不同课程建议分别备份后再清空采集，避免混入同一题库。
- 「导出完整 JSON」与「恢复完整 JSON」用于备份本扩展本地题库和采集信息；Qbank 仅接受「导出 Qbank JSON」产生的兼容题库文件。
- 当前版本以学习通 / 雨课堂已提交结果回顾页和手动分页采集为主，不包含旧版逐题自动翻页、刷题、错题统计或 Word 导出。
- 提交商店前请使用有权访问的匿名自测样例验证不同页面布局、答案类型与 Qbank 交接流程。

### 首次授权与两种交接方式

- 「导入自定义题库」：仅打开个人题库导入预览，不公开、不创建投稿。
- 「公开投稿至 Qbank」：打开题库广场投稿草稿，仍需登录、核对授权并主动提交。
- 首次点击任一交接按钮后，在浏览器权限提示中选择允许即可。后台会继续交接，即使扩展弹窗已自动关闭；拒绝时可使用 JSON 手动导入。网站须部署对应版本。

扩展弹窗右上角的「打开 Qbank」可直接访问网站首页，无需采集题目或申请站点访问权限。

## 商店发布与开发者审核

Microsoft Edge 扩展商店：[Qbank Collector](https://microsoftedge.microsoft.com/addons/detail/lpbandjcmlkapodkdlblpeihiglkihdi)。

开发者发布流程见 [Edge 上架指南](docs/EDGE-STORE.md)。已支持 GitHub Actions 自动上传并提交商店审核，配置方法见[自动发布说明](docs/EDGE-STORE.md#自动上传并提交-edge-商店审核)。在弹窗「手动粘贴页面文本」中可分别载入学习通、雨课堂匿名合成题进行测试，无需学习通账号；在备份与题库管理中可清空本地数据及撤回 Qbank 权限。
