import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const version = process.argv[2];
const outputPath = process.argv[3];
if (!version || !outputPath) {
  throw new Error('用法：node scripts/extract_release_notes.mjs <版本号> <输出文件>');
}

const changelog = await readFile('CHANGELOG.md', 'utf8');
const lines = changelog.replace(/^\uFEFF/, '').split(/\r?\n/);
const headingIndex = lines.findIndex(line => {
  const match = line.match(/^##\s+\[?([^\]\s]+)\]?(?:\s+-\s+.*)?\s*$/);
  return match?.[1] === version;
});

if (headingIndex < 0) {
  throw new Error('CHANGELOG.md 缺少版本 ' + version + ' 的独立标题（格式：## [' + version + '] - YYYY-MM-DD）。');
}

let endIndex = lines.findIndex((line, index) => index > headingIndex && /^##\s+/.test(line));
if (endIndex < 0) endIndex = lines.length;

const notes = lines.slice(headingIndex + 1, endIndex).join('\n').trim();
if (!notes || !notes.split('\n').some(line => /^\s*[-*]\s+/.test(line))) {
  throw new Error('CHANGELOG.md 中版本 ' + version + ' 的 Release Notes 为空，至少需要一条列表更新说明。');
}

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, '# Qbank Collector ' + version + '\n\n' + notes + '\n', 'utf8');
console.log('已提取版本 ' + version + ' 的 Release Notes：' + outputPath);
