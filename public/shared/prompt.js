/* Built-in prompt template, question-boundary chunker, JSON extractor/repairer & BYOK OpenAI-compatible caller */
(function (root) {
  'use strict';

  var API_PRESETS = [
    { id: 'deepseek', label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    { id: 'openai', label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    { id: 'dashscope', label: '通义千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
    { id: 'ollama', label: '本地 Ollama', baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen2.5:7b' },
  ];

  var SYSTEM_PROMPT = [
    '你是严谨的题库结构化助手。你的唯一任务是把用户提供的原始题库文本转换成合法 JSON 数组，供「优绩主义」刷题站直接导入。',
    '输出规则（必须严格遵守）：',
    '1. 只输出纯 JSON 数组（以 [ 开头，以 ] 结尾），禁止任何解释文字或 Markdown 代码块包裹。',
    '2. 每道题的对象字段规范：',
    '   - type: "single" | "multi" | "judge" | "fill" | "essay"',
    '   - title: 题干原文（填空/词汇挖空保留 ______）',
    '   - options: 选择/多选/判断题为对象如 {"A":"...","B":"..."}；填空/简答为 {}',
    '   - answer: 单选为单个大写字母如 "A"；多选为排序大写字母串如 "ACD"；判断为 "A"/"B"（对应 options）；填空/简答为原文答案字符串',
    '   - unitId / unit: 可选，若原文有章节标题则填入（如 "ch1" / "第一章 ..."），否则省略',
    '   - term / meaning / explanation: 可选，词汇题或带解析题目可填入',
    '3. 忠实保留原文题意、选项顺序和正确答案；绝对不要编造缺失的题目或猜测不存在的选项。',
    '4. 若原文某题完全没有给出答案，请跳过并在心底保持其余题目准确。',
  ].join('\n');

  function buildUserPrompt(chunkText, meta) {
    var m = meta || {};
    var hint = '课程：' + (m.title || '未命名课程') + '；类型：' + (m.materialMode === 'vocab' ? '词汇/词条' : '概念/综合') + '。';
    return hint + '\n请将以下题库原文逐题转为符合规范的 JSON 数组：\n\n' + chunkText;
  }

  function estimateSourceCount(text) {
    var s = String(text || '');
    if (!s.trim()) return 0;
    var lines = s.split(/\r?\n/);
    var count = 0;
    var qStart = /^\s*(?:\d{1,4}[\.、．\)\）]|（\d{1,4}）|\(\d{1,4}\)|第\s*\d{1,4}\s*题|Q\s*\d{1,4}[:\.\s])/i;
    for (var i = 0; i < lines.length; i++) {
      if (qStart.test(lines[i])) count += 1;
    }
    if (count > 0) return count;
    var optA = s.match(/^\s*A[\.、．\)\）\s]/gm);
    return optA ? optA.length : 0;
  }

  function chunkQuestionsText(text, maxChars) {
    var limit = Math.max(1200, Number(maxChars) || 4200);
    var cleaned = String(text || '').replace(/\r\n/g, '\n').trim();
    if (!cleaned) return [];
    if (cleaned.length <= limit) return [cleaned];

    var lines = cleaned.split('\n');
    var blocks = [];
    var cur = [];
    var qStart = /^\s*(?:\d{1,4}[\.、．\)\）]|（\d{1,4}）|\(\d{1,4}\)|第\s*\d{1,4}\s*题|#{1,3}\s+)/i;

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (cur.length > 0 && qStart.test(line)) {
        blocks.push(cur.join('\n'));
        cur = [line];
      } else {
        cur.push(line);
      }
    }
    if (cur.length) blocks.push(cur.join('\n'));

    var chunks = [];
    var buf = '';
    for (var b = 0; b < blocks.length; b++) {
      var blk = blocks[b];
      if (blk.length > limit) {
        if (buf.trim()) { chunks.push(buf.trim()); buf = ''; }
        for (var p = 0; p < blk.length; p += limit) {
          chunks.push(blk.slice(p, p + limit).trim());
        }
        continue;
      }
      if (buf && (buf.length + 1 + blk.length) > limit) {
        chunks.push(buf.trim());
        buf = blk;
      } else {
        buf = buf ? (buf + '\n' + blk) : blk;
      }
    }
    if (buf.trim()) chunks.push(buf.trim());
    return chunks;
  }

  function repairJsonString(s) {
    return String(s || '')
      .replace(/^\uFEFF/, '')
      .replace(/```(?:json)?/gi, '')
      .replace(/```/g, '')
      .replace(/,\s*([}\]])/g, '$1')
      .trim();
  }

  function extractQuestionsArray(rawText) {
    var cleaned = repairJsonString(rawText);
    if (!cleaned) throw new Error('返回内容为空');

    var candidates = [cleaned];
    var arrStart = cleaned.indexOf('[');
    var arrEnd = cleaned.lastIndexOf(']');
    if (arrStart !== -1 && arrEnd > arrStart) {
      candidates.push(cleaned.slice(arrStart, arrEnd + 1));
    }
    var objStart = cleaned.indexOf('{');
    var objEnd = cleaned.lastIndexOf('}');
    if (objStart !== -1 && objEnd > objStart) {
      candidates.push(cleaned.slice(objStart, objEnd + 1));
    }

    var lastErr = null;
    for (var i = 0; i < candidates.length; i++) {
      try {
        var parsed = JSON.parse(repairJsonString(candidates[i]));
        if (Array.isArray(parsed)) return { kind: 'array', questions: parsed, meta: null, units: null };
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.questions)) {
          return { kind: 'bank', questions: parsed.questions, meta: parsed.meta || null, units: parsed.units || parsed.chapters || null };
        }
      } catch (err) {
        lastErr = err;
      }
    }
    throw new Error('JSON 解析失败：' + (lastErr && lastErr.message ? lastErr.message : '未找到有效题目数组'));
  }

  function callOpenAiCompatible(cfg) {
    var base = String(cfg.baseUrl || '').trim().replace(/\/+$/, '');
    if (!base) return Promise.reject(new Error('请填写 API Base URL'));
    var endpoint = /\/chat\/completions$/i.test(base) ? base : (base + '/chat/completions');
    var headers = { 'Content-Type': 'application/json' };
    if (cfg.apiKey && String(cfg.apiKey).trim()) {
      headers['Authorization'] = 'Bearer ' + String(cfg.apiKey).trim();
    }
    var body = {
      model: String(cfg.model || 'deepseek-chat').trim(),
      temperature: 0.1,
      messages: [
        { role: 'system', content: cfg.systemPrompt || SYSTEM_PROMPT },
        { role: 'user', content: cfg.userPrompt || '' },
      ],
    };
    return fetch(endpoint, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(body),
      signal: cfg.signal,
    }).then(function (resp) {
      if (!resp.ok) {
        return resp.text().then(function (t) {
          throw new Error('HTTP ' + resp.status + (t ? '：' + t.slice(0, 140) : ''));
        });
      }
      return resp.json();
    }).then(function (data) {
      var content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!content) throw new Error('API 返回中缺少 choices[0].message.content');
      return content;
    }).catch(function (err) {
      if (err && err.name === 'AbortError') throw err;
      var msg = err && err.message ? err.message : String(err);
      if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) {
        throw new Error('网络或浏览器 CORS 跨域拦截：该服务商可能不允许前端直连，可切换「免 API 手动模式」复制提示词使用');
      }
      throw err;
    });
  }

  var api = {
    API_PRESETS: API_PRESETS,
    SYSTEM_PROMPT: SYSTEM_PROMPT,
    buildUserPrompt: buildUserPrompt,
    estimateSourceCount: estimateSourceCount,
    chunkQuestionsText: chunkQuestionsText,
    extractQuestionsArray: extractQuestionsArray,
    callOpenAiCompatible: callOpenAiCompatible,
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  root.YoujiPrompt = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
