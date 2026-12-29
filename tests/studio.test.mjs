import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

function loadClassic(rel) {
  const code = fs.readFileSync(path.join(publicDir, rel), 'utf8');
  const ctx = {
    console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Error, Promise,
    TextDecoder, DataView, Uint8Array, ArrayBuffer, Blob, Response,
    DecompressionStream: globalThis.DecompressionStream,
    fetch: globalThis.fetch,
  };
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: rel });
  return ctx;
}

function buildMinimalZip(name, contentBytes, method = 8) {
  const nameBuf = Buffer.from(name, 'utf8');
  const compBuf = method === 8 ? zlib.deflateRawSync(contentBytes) : Buffer.from(contentBytes);

  const localHeader = Buffer.alloc(30);
  localHeader.writeUInt32LE(0x04034b50, 0);
  localHeader.writeUInt16LE(20, 4);
  localHeader.writeUInt16LE(method, 8);
  localHeader.writeUInt32LE(compBuf.length, 18);
  localHeader.writeUInt32LE(contentBytes.length, 22);
  localHeader.writeUInt16LE(nameBuf.length, 26);

  const cdHeader = Buffer.alloc(46);
  cdHeader.writeUInt32LE(0x02014b50, 0);
  cdHeader.writeUInt16LE(20, 4);
  cdHeader.writeUInt16LE(20, 6);
  cdHeader.writeUInt16LE(method, 10);
  cdHeader.writeUInt32LE(compBuf.length, 20);
  cdHeader.writeUInt32LE(contentBytes.length, 24);
  cdHeader.writeUInt16LE(nameBuf.length, 28);
  cdHeader.writeUInt32LE(0, 42);

  const cdOffset = localHeader.length + nameBuf.length + compBuf.length;
  const cdSize = cdHeader.length + nameBuf.length;
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cdSize, 12);
  eocd.writeUInt32LE(cdOffset, 16);

  return Buffer.concat([localHeader, nameBuf, compBuf, cdHeader, nameBuf, eocd]);
}

test('all studio JS scripts parse, assets are relative, ?v= matches package.json, and zero hardcoded API keys', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
  assert.ok(!/https?:\/\/(fonts\.googleapis|cdn\.|unpkg\.|cdnjs\.)/i.test(html));

  for (const rel of ['style.css', 'favicon.svg', 'shared/schema.js', 'shared/parser.js', 'shared/prompt.js', 'app.js']) {
    assert.ok(html.includes(`./${rel}?v=${pkg.version}`), `Missing ?v=${pkg.version} for ${rel}`);
    assert.ok(fs.existsSync(path.join(publicDir, rel)), `Missing file ${rel}`);
  }
  for (const js of ['shared/schema.js', 'shared/parser.js', 'shared/prompt.js', 'app.js']) {
    const code = fs.readFileSync(path.join(publicDir, js), 'utf8');
    assert.doesNotThrow(() => new vm.Script(code, { filename: js }));
    assert.ok(!/sk-[a-zA-Z0-9]{12,}/.test(code), `Potential hardcoded API key in ${js}`);
  }
});

test('schema.js shares exact IndexedDB contract with 优绩主义', () => {
  const ctx = loadClassic('shared/schema.js');
  const Schema = ctx.YoujiBankStore;
  assert.equal(Schema.SCHEMA_ID, 'youji-bank-v1');
  assert.equal(Schema.DB_NAME, 'youji-shared-banks');
  assert.equal(Schema.STORE_NAME, 'banks');
  assert.equal(Object.keys(Schema.PALETTES).length, 8);
});

test('parser.js extracts DOCX word/document.xml cleanly for both stored and deflated ZIPs', async () => {
  const ctx = loadClassic('shared/parser.js');
  const Parser = ctx.YoujiParser;
  const xml = '<w:document><w:body><w:p><w:r><w:t>1. 测试题干 &amp; A/B</w:t></w:r></w:p><w:p><w:r><w:t>A. 选项甲</w:t></w:r></w:p></w:body></w:document>';
  const buf = Buffer.from(xml, 'utf8');

  const storedZip = buildMinimalZip('word/document.xml', buf, 0);
  const t0 = await Parser.parseDocxArrayBuffer(storedZip.buffer.slice(storedZip.byteOffset, storedZip.byteOffset + storedZip.byteLength));
  assert.equal(t0, '1. 测试题干 & A/B\nA. 选项甲');

  const deflatedZip = buildMinimalZip('word/document.xml', buf, 8);
  const t8 = await Parser.parseDocxArrayBuffer(deflatedZip.buffer.slice(deflatedZip.byteOffset, deflatedZip.byteOffset + deflatedZip.byteLength));
  assert.equal(t8, '1. 测试题干 & A/B\nA. 选项甲');
});

test('prompt.js chunks on question boundaries, estimates counts, and repairs wrapped LLM JSON', () => {
  const ctx = loadClassic('shared/prompt.js');
  const Prompt = ctx.YoujiPrompt;
  const text = Array.from({ length: 30 }, (_, i) => `${i + 1}. 题干内容 ${'字'.repeat(180)}\nA. 一\nB. 二\n答案：A`).join('\n');
  assert.equal(Prompt.estimateSourceCount(text), 30);
  const chunks = Prompt.chunkQuestionsText(text, 1500);
  assert.ok(chunks.length >= 3);
  for (const ch of chunks.slice(1)) {
    assert.ok(/^\d+\./.test(ch), `Chunk did not start at question boundary: ${ch.slice(0, 30)}`);
  }

  const dirty = '好的，转换结果如下：\n```json\n[{"type":"single","title":"Q1","options":{"A":"1","B":"2"},"answer":"A",},]\n```\n希望对你有帮助！';
  const ext = Prompt.extractQuestionsArray(dirty);
  assert.equal(ext.kind, 'array');
  assert.equal(ext.questions.length, 1);
  assert.equal(ext.questions[0].answer, 'A');
});

test('studio CSS obeys zero shadows, zero backdrop-filter, zero gradients, and zero 999px pills', () => {
  const css = fs.readFileSync(path.join(publicDir, 'style.css'), 'utf8');
  assert.ok(!/box-shadow:(?!\s*none\b)/i.test(css));
  assert.ok(!/backdrop-filter\s*:/i.test(css));
  assert.ok(!/(?:linear|radial|conic)-gradient/i.test(css));
  assert.ok(!/border-radius\s*:\s*999px/i.test(css));
  assert.ok(css.includes('[hidden]') && css.includes('display: none !important'), '[hidden] guard required');
  assert.ok(css.includes('grid-template-columns: 1fr auto 1fr;'), '3-col header must match 优绩主义');
  assert.ok(css.includes('height: 60px;'), 'Desktop header height must match 优绩主义 (60px)');
  assert.ok(css.includes('width: 7px;') && css.includes('height: 27px;'), 'Logo bar size must match 优绩主义');
  assert.ok(css.includes('font-size: 23px;'), 'Logo font-size must match 优绩主义 (23px)');
  assert.ok(css.includes('left: 50%;') && css.includes('height: 18px;'), 'Smaller indigo bar must sit centered between red and green');

  const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
  assert.ok(html.includes('id="backToHubLink"') && html.includes('class="icon-btn" href="https://rogent-z.github.io/exam-quiz-hub/"'), 'Back button must be an icon-btn next to fullscreen');
  assert.ok(html.includes('id="fullscreenToggle"') && html.includes('id="themeToggle"'), 'Header must match both icon buttons');
  const appJs = fs.readFileSync(path.join(publicDir, 'app.js'), 'utf8');
  assert.ok(appJs.includes("'exam-quiz:theme:v1'"), 'Studio must share theme key with 优绩主义');
});
