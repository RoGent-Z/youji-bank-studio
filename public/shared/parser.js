/* Pure-frontend file parser: .txt / .md / .csv / .json / .docx (native ZIP + DecompressionStream, zero external deps) */
(function (root) {
  'use strict';

  function decodeXmlEntities(str) {
    return String(str || '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); })
      .replace(/&#x([0-9a-fA-F]+);/g, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
      .replace(/&amp;/g, '&');
  }

  function extractDocxXmlText(xml) {
    var s = String(xml || '')
      .replace(/<w:tab[^>]*\/>/g, '\t')
      .replace(/<w:br[^>]*\/>/g, '\n')
      .replace(/<\/w:p>/g, '\n')
      .replace(/<\/w:tr>/g, '\n')
      .replace(/<\/w:tc>/g, ' ');
    var text = '';
    var re = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|\n|\t/g;
    var m;
    while ((m = re.exec(s)) !== null) {
      if (m[0] === '\n') text += '\n';
      else if (m[0] === '\t') text += '\t';
      else text += decodeXmlEntities(m[1]);
    }
    return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function findZipEntry(bytes, targetName) {
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var eocdOffset = -1;
    var minOffset = Math.max(0, bytes.length - 65558);
    for (var i = bytes.length - 22; i >= minOffset; i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocdOffset = i; break; }
    }
    if (eocdOffset === -1) throw new Error('无效的 DOCX/ZIP 文件');
    var cdOffset = view.getUint32(eocdOffset + 16, true);
    var totalEntries = view.getUint16(eocdOffset + 10, true);
    var decoder = new TextDecoder('utf-8');
    var pos = cdOffset;
    for (var e = 0; e < totalEntries && pos + 46 <= bytes.length; e++) {
      if (view.getUint32(pos, true) !== 0x02014b50) break;
      var method = view.getUint16(pos + 10, true);
      var compSize = view.getUint32(pos + 20, true);
      var nameLen = view.getUint16(pos + 28, true);
      var extraLen = view.getUint16(pos + 30, true);
      var commentLen = view.getUint16(pos + 32, true);
      var localOffset = view.getUint32(pos + 42, true);
      var name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      if (name === targetName) {
        if (view.getUint32(localOffset, true) !== 0x04034b50) throw new Error('ZIP 本地头损坏');
        var lNameLen = view.getUint16(localOffset + 26, true);
        var lExtraLen = view.getUint16(localOffset + 28, true);
        var dataStart = localOffset + 30 + lNameLen + lExtraLen;
        return { method: method, data: bytes.subarray(dataStart, dataStart + compSize) };
      }
      pos += 46 + nameLen + extraLen + commentLen;
    }
    return null;
  }

  function inflateRaw(data) {
    if (typeof DecompressionStream !== 'function') {
      return Promise.reject(new Error('当前浏览器不支持原生解压 DOCX，请先转为 TXT/MD 或复制正文粘贴'));
    }
    var ds = new DecompressionStream('deflate-raw');
    var stream = new Blob([data]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer().then(function (buf) { return new Uint8Array(buf); });
  }

  function parseDocxArrayBuffer(arrayBuffer) {
    var bytes = new Uint8Array(arrayBuffer);
    var entry = findZipEntry(bytes, 'word/document.xml');
    if (!entry) return Promise.reject(new Error('DOCX 内未找到 word/document.xml'));
    var rawPromise = entry.method === 0
      ? Promise.resolve(entry.data)
      : (entry.method === 8 ? inflateRaw(entry.data) : Promise.reject(new Error('不支持的 ZIP 压缩方式: ' + entry.method)));
    return rawPromise.then(function (xmlBytes) {
      var xml = new TextDecoder('utf-8').decode(xmlBytes);
      return extractDocxXmlText(xml);
    });
  }

  function readUploadedFile(file) {
    if (!file) return Promise.reject(new Error('未选择文件'));
    var name = String(file.name || '').toLowerCase();
    if (name.endsWith('.pdf')) {
      return Promise.reject(new Error('暂未内置 PDF 解析器，请先复制 PDF 文字粘贴（扫描版需先 OCR）或另存为 .docx / .txt'));
    }
    if (name.endsWith('.doc')) {
      return Promise.reject(new Error('暂不支持旧版 .doc，请用 Word/WPS 另存为 .docx 或 .txt'));
    }
    if (name.endsWith('.docx')) {
      return file.arrayBuffer().then(parseDocxArrayBuffer).then(function (text) {
        return { kind: 'text', name: file.name, text: text };
      });
    }
    return file.text().then(function (text) {
      var isJson = name.endsWith('.json') || /^\s*[\[{]/.test(text);
      return { kind: isJson ? 'json' : 'text', name: file.name, text: text };
    });
  }

  var api = {
    extractDocxXmlText: extractDocxXmlText,
    findZipEntry: findZipEntry,
    parseDocxArrayBuffer: parseDocxArrayBuffer,
    readUploadedFile: readUploadedFile,
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  root.YoujiParser = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
