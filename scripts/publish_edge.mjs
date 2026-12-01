import { readFile } from 'node:fs/promises';

const [packagePath] = process.argv.slice(2);
const clientId = process.env.EDGE_ADDONS_CLIENT_ID?.trim();
const apiKey = process.env.EDGE_ADDONS_API_KEY?.trim();
const productId = process.env.EDGE_ADDONS_PRODUCT_ID?.trim();

for (const [name, value] of [
  ['EDGE_ADDONS_CLIENT_ID', clientId],
  ['EDGE_ADDONS_API_KEY', apiKey],
  ['EDGE_ADDONS_PRODUCT_ID', productId],
]) {
  if (!value) throw new Error(`缺少 GitHub Actions Secret：${name}`);
}

if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId)) {
  throw new Error('EDGE_ADDONS_PRODUCT_ID 应为 Partner Center 中的 Product ID GUID，不是商店展示链接或扩展 ID。');
}
if (!packagePath) throw new Error('未提供待上传的 ZIP 文件路径。');

const zip = await readFile(packagePath);
if (zip.length < 100) throw new Error('扩展 ZIP 文件为空或异常。');

const apiRoot = 'https://api.addons.microsoftedge.microsoft.com/v1';
const baseHeaders = {
  Authorization: `ApiKey ${apiKey}`,
  'X-ClientID': clientId,
};

async function responseJson(response, label) {
  const raw = await response.text();
  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = { raw: raw.slice(0, 2000) };
  }
  if (!response.ok) {
    throw new Error(`${label}失败（HTTP ${response.status}）：${JSON.stringify(data)}`);
  }
  return data;
}

function operationIdFrom(response, label) {
  const location = response.headers.get('location');
  if (!location) throw new Error(`${label}响应缺少 Location 操作编号。`);
  const parsed = new URL(location, `${apiRoot}/`);
  const operationId = parsed.pathname.split('/').filter(Boolean).at(-1);
  if (!operationId) throw new Error(`${label}响应中的操作编号无效。`);
  return operationId;
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitForOperation(path, label) {
  for (let attempt = 1; attempt <= 120; attempt++) {
    const response = await fetch(`${apiRoot}${path}`, { headers: baseHeaders });
    const data = await responseJson(response, `查询${label}状态`);
    const status = data.status;

    console.log(`[${label}] ${status || '未知状态'}（第 ${attempt} 次检查）`);
    if (status === 'Succeeded') {
      if (data.message) console.log(data.message);
      return data;
    }
    if (status === 'Failed') {
      if (data.errorCode === 'InProgressSubmission') {
        throw new Error(
          'Microsoft Partner Center 中已有审核中的提交。请进入该扩展的 Extension overview，点击 Cancel submission 取消旧审核；确认取消后，在 GitHub Actions → Edge Add-ons 自动发布 → Run workflow，选择 main 重新提交当前版本。' +
          ` Microsoft 返回：${data.message || 'InProgressSubmission'}`,
        );
      }
      throw new Error(`${label}失败：${data.message || 'Microsoft Edge Add-ons API 返回 Failed'}；错误码：${data.errorCode || '无'}；详情：${JSON.stringify(data.errors || [])}`);
    }
    if (status !== 'InProgress') {
      throw new Error(`${label}返回未识别状态：${JSON.stringify(data)}`);
    }
    await sleep(5000);
  }
  throw new Error(`${label}等待超时，请到 Partner Center 检查提交状态。`);
}

const manifest = JSON.parse(await readFile('manifest.json', 'utf8'));
console.log(`准备发布 Qbank Collector ${manifest.version}`);

// 第一步：上传现有商店产品的更新包。
const uploadResponse = await fetch(
  `${apiRoot}/products/${encodeURIComponent(productId)}/submissions/draft/package`,
  {
    method: 'POST',
    headers: { ...baseHeaders, 'Content-Type': 'application/zip' },
    body: zip,
  },
);
if (uploadResponse.status !== 202) {
  await responseJson(uploadResponse, '上传 Edge 扩展包');
  throw new Error(`上传接口返回非预期状态：HTTP ${uploadResponse.status}`);
}
const uploadOperationId = operationIdFrom(uploadResponse, '上传');
console.log('Edge 扩展包已提交上传处理。');
await waitForOperation(
  `/products/${encodeURIComponent(productId)}/submissions/draft/package/operations/${encodeURIComponent(uploadOperationId)}`,
  '扩展包上传',
);

// 第二步：提交当前草稿，启动 Microsoft 商店审核。
const notes = process.env.EDGE_ADDONS_PUBLISH_NOTES?.trim()
  || `Qbank Collector ${manifest.version} update. This submission updates the existing extension package. Please review the included changes.`;
const publishResponse = await fetch(
  `${apiRoot}/products/${encodeURIComponent(productId)}/submissions`,
  {
    method: 'POST',
    headers: { ...baseHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  },
);
if (publishResponse.status !== 202) {
  await responseJson(publishResponse, '提交 Edge 商店审核');
  throw new Error(`发布接口返回非预期状态：HTTP ${publishResponse.status}`);
}
const publishOperationId = operationIdFrom(publishResponse, '提交审核');
console.log('已向 Microsoft Edge Add-ons 提交审核请求。');
const result = await waitForOperation(
  `/products/${encodeURIComponent(productId)}/submissions/operations/${encodeURIComponent(publishOperationId)}`,
  '商店审核提交',
);

console.log(`版本 ${manifest.version} 已成功提交 Microsoft Edge Add-ons 审核。`);
console.log(result.message || 'Microsoft 已接收本次商店提交。');
console.log('注意：此状态表示已提交审核，不代表 Microsoft 已完成认证或已向用户上架。');
