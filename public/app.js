/* 优绩主义 · 题库工坊主逻辑（BYOK OpenAI 兼容 API + 免 API 手动提示词双模式 + 同源 IndexedDB 直传） */
(function () {
  'use strict';

  var Schema = window.YoujiBankStore;
  var Parser = window.YoujiParser;
  var Prompt = window.YoujiPrompt;

  var HUB_URL = 'https://rogent-z.github.io/exam-quiz-hub/';
  var THEME_KEY = 'exam-quiz:theme:v1';
  var LEGACY_THEME_KEY = 'youji-studio:theme:v1';
  var API_KEY_STORAGE = 'youji-studio:api-cfg:v1';

  var ICON_PATHS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    minimize: '<path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/>',
  };

  function iconSvg(name, size) {
    var sz = size || 17;
    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || '') + '</svg>';
  }

  var state = {
    theme: 'light',
    previewDark: false,
    mode: 'api',
    palette: 'indigo',
    customTheme: { bg: '#f4f1ea', surface: '#fcfbf8', accent: '#2b437a' },
    chunks: [],
    chunkIdx: 0,
    failedChunks: [],
    running: false,
    abortCtrl: null,
    rawQuestions: [],
    units: [],
    validated: null,
  };

  var $ = function (id) { return document.getElementById(id); };
  var toastTimer = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 2400);
  }

  function getFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function renderThemeIcon() {
    var btn = $('themeToggle');
    if (btn) btn.innerHTML = iconSvg(state.theme === 'dark' ? 'sun' : 'moon', 17);
  }

  function renderFullscreenIcon() {
    var btn = $('fullscreenToggle');
    if (!btn) return;
    var isFs = Boolean(getFullscreenElement());
    btn.innerHTML = iconSvg(isFs ? 'minimize' : 'maximize', 17);
    btn.setAttribute('aria-pressed', isFs ? 'true' : 'false');
    btn.setAttribute('aria-label', isFs ? '退出全屏' : '进入全屏');
  }

  function toggleFullscreen() {
    var root = document.documentElement;
    if (getFullscreenElement()) {
      var exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      if (typeof exitFn !== 'function') { showToast('无法退出全屏'); return; }
      try {
        var ep = exitFn.call(document);
        if (ep && typeof ep.catch === 'function') ep.catch(function () { showToast('无法退出全屏'); });
      } catch (_) { showToast('无法退出全屏'); }
      return;
    }
    var reqFn = root && (root.requestFullscreen || root.webkitRequestFullscreen);
    var fsEnabled = document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false;
    if (typeof reqFn !== 'function' || !fsEnabled) {
      showToast('当前浏览器不支持全屏，可添加到主屏幕');
      return;
    }
    try {
      var rp = reqFn.call(root);
      if (rp && typeof rp.catch === 'function') rp.catch(function () { showToast('无法进入全屏'); });
    } catch (_) { showToast('无法进入全屏'); }
  }

  function applyTheme(t) {
    state.theme = t === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    $('themeColorMeta').setAttribute('content', state.theme === 'dark' ? '#121210' : '#f4f1ea');
    renderThemeIcon();
    try { localStorage.setItem(THEME_KEY, state.theme); } catch (_) {}
  }

  function getMetaFromForm() {
    var title = $('metaTitle').value.trim() || '自定义课程';
    var shortTitle = $('metaShort').value.trim() || title.slice(0, 4);
    var key = $('metaKey').value.trim() ? Schema.slugifyKey($('metaKey').value.trim()) : Schema.slugifyKey(title);
    var unitLabel = $('metaUnitLabel').value.trim() || '章节';
    var materialMode = $('metaMode').value === 'vocab' ? 'vocab' : 'concept';
    var quizSize = Math.max(5, Math.min(200, Math.floor(Number($('metaQuizSize').value) || 50)));
    return {
      key: key,
      title: title,
      shortTitle: shortTitle,
      palette: state.palette,
      customTheme: state.palette === 'custom' ? Object.assign({}, state.customTheme) : null,
      materialMode: materialMode,
      unitLabel: unitLabel,
      quizSize: quizSize,
      version: 1,
    };
  }

  function renderPaletteSwatches() {
    var keys = Object.keys(Schema.PALETTES);
    var html = keys.map(function (k) {
      var p = Schema.PALETTES[k];
      var active = state.palette === k;
      return '<button type="button" class="swatch-btn' + (active ? ' is-active' : '') + '" data-palette="' + k + '"><i style="background:' + p.light.accent + '"></i>' + esc(p.name) + '</button>';
    }).join('');
    html += '<button type="button" class="swatch-btn' + (state.palette === 'custom' ? ' is-active' : '') + '" data-palette="custom"><i style="background:' + esc(state.customTheme.accent) + '"></i>自定义</button>';
    $('paletteSwatches').innerHTML = html;
    $('customColorRow').hidden = state.palette !== 'custom';
  }

  function renderPreviewCard() {
    var meta = getMetaFromForm();
    var resolved = Schema.resolveBankTheme(meta);
    var t = state.previewDark ? resolved.dark : resolved.light;

    var statusEl = $('contrastStatus');
    if (state.palette === 'custom') {
      var c = resolved.checks;
      var ok = c.passText && c.passAccentInk;
      statusEl.className = 'contrast-status mono ' + (ok ? 'is-ok' : 'is-bad');
      statusEl.textContent = '正文对比 ' + c.textOnSurface + ':1 · 按钮对比 ' + c.inkOnAccent + ':1' + (ok ? ' ✓' : '（建议 ≥4.5:1）');
    } else {
      statusEl.textContent = '';
    }

    $('previewStage').style.background = t.bg;
    $('previewStage').style.borderColor = t.border;
    var count = state.validated && state.validated.ok ? state.validated.bank.total : 0;
    var bars = [
      [100, 0, 0], [35, 15, 50], [60, 10, 30], [20, 20, 60], [80, 5, 15],
      [45, 5, 50], [70, 15, 15], [100, 0, 0], [50, 10, 40], [90, 0, 10],
    ].map(function (seg) {
      return '<div class="mock-bar" style="background:' + t.surfaceMuted + '">' +
        (seg[0] ? '<span style="flex:' + seg[0] + ' 1 0;background:' + t.surfaceMuted + '"></span>' : '') +
        (seg[1] ? '<span style="flex:' + seg[1] + ' 1 0;background:#a9261b"></span>' : '') +
        (seg[2] ? '<span style="flex:' + seg[2] + ' 1 0;background:#1b6948"></span>' : '') +
      '</div>';
    }).join('');

    $('previewStage').innerHTML =
      '<div class="mock-card" style="background:' + t.surface + ';border:1px solid ' + t.border + ';border-top:2px solid ' + t.accent + ';color:' + t.text + '">' +
        '<div class="mock-head">' +
          '<h3 class="mock-title">' + esc(meta.title) + '</h3>' +
          '<span class="mono" style="font-size:12px;color:' + t.textMuted + '">' + count + ' 题</span>' +
        '</div>' +
        '<div class="mock-score-row" style="border-top:1px solid ' + t.border + ';border-bottom:1px solid ' + t.border + '">' +
          '<div class="mock-gauge-col">' +
            '<div class="mock-arc-wrap">' +
              '<svg class="mock-arc-svg" viewBox="0 0 160 92" aria-hidden="true">' +
                '<path d="M 18 80 A 62 62 0 0 1 142 80" fill="none" stroke="' + t.borderStrong + '" stroke-width="5" stroke-dasharray="3 5" stroke-linecap="butt" />' +
              '</svg>' +
              '<div class="mock-arc-readout">' +
                '<span class="mock-arc-val" style="color:' + t.accent + '">—</span>' +
                '<span class="mock-arc-meta" style="color:' + t.textMuted + '">/ 100</span>' +
              '</div>' +
            '</div>' +
            '<span style="font-size:11.5px;color:' + t.textMuted + '">暂无估分</span>' +
          '</div>' +
          '<div class="mock-stats">' +
            '<div><span class="mock-stat-label" style="color:' + t.textMuted + '">覆盖率</span><span class="mock-stat-val mono">0.0%</span></div>' +
            '<div><span class="mock-stat-label" style="color:' + t.textMuted + '">正确率</span><span class="mock-stat-val mono">—</span></div>' +
            '<div><span class="mock-stat-label" style="color:' + t.textMuted + '">错题本</span><span class="mock-stat-val mono">0</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="mock-bars">' + bars + '</div>' +
        '<div class="mock-btn" style="background:' + t.accent + ';color:' + t.accentInk + '">开始 ' + meta.quizSize + ' 题 →</div>' +
      '</div>';
  }

  function updateSourceStats() {
    var text = $('sourceText').value;
    var est = Prompt.estimateSourceCount(text);
    state.chunks = Prompt.chunkQuestionsText(text, 4200);
    if (state.chunkIdx >= state.chunks.length) state.chunkIdx = Math.max(0, state.chunks.length - 1);
    $('sourceStats').textContent = text.length.toLocaleString('en-US') + ' 字符 · 粗估 ' + est + ' 题 · ' + state.chunks.length + ' 批';
    $('chunkIndicator').textContent = state.chunks.length ? ('第 ' + (state.chunkIdx + 1) + ' / ' + state.chunks.length + ' 批') : '第 0 / 0 批';
    $('prevChunkBtn').disabled = state.chunkIdx <= 0;
    $('nextChunkBtn').disabled = state.chunkIdx >= state.chunks.length - 1;
    $('copyPromptBtn').disabled = !state.chunks.length;
  }

  function revalidateAndRender() {
    var meta = getMetaFromForm();
    var hasQ = state.rawQuestions.length > 0;
    $('clearDraftBtn').hidden = !hasQ;

    if (!hasQ) {
      state.validated = null;
      $('valSummary').textContent = '尚未生成题目';
      $('valIssues').innerHTML = '';
      $('questionPreviewList').innerHTML = '';
      $('sendToHubBtn').disabled = true;
      $('downloadJsonBtn').disabled = true;
      $('copyJsonBtn').disabled = true;
      renderPreviewCard();
      return;
    }

    var res = Schema.validateAndNormalizeBank({ schema: Schema.SCHEMA_ID, meta: meta, units: state.units, questions: state.rawQuestions });
    state.validated = res;

    var est = Prompt.estimateSourceCount($('sourceText').value);
    var issues = [];
    res.errors.forEach(function (msg) { issues.push({ cls: '', text: '错误：' + msg }); });
    res.warnings.slice(0, 12).forEach(function (msg) { issues.push({ cls: 'is-warn', text: '提示：' + msg }); });
    if (res.ok && est >= 5 && Math.abs(res.bank.total - est) / est > 0.2) {
      issues.unshift({ cls: 'is-warn', text: '提示：生成 ' + res.bank.total + ' 题，与原文粗估 ' + est + ' 题差异超过 20%，建议抽查' });
    }
    $('valIssues').innerHTML = issues.map(function (it) {
      return '<div class="issue-item ' + it.cls + '">' + esc(it.text) + '</div>';
    }).join('');

    if (res.ok) {
      var b = res.bank;
      var tc = b.typeCounts;
      $('valSummary').textContent = '共 ' + b.total + ' 题 · 单选 ' + tc.single + ' / 多选 ' + tc.multi + ' / 判断 ' + tc.judge + ' / 填空 ' + tc.fill + ' / 简答 ' + tc.essay + ' · ' + b.units.length + ' 个' + meta.unitLabel;
      $('sendToHubBtn').disabled = false;
      $('downloadJsonBtn').disabled = false;
      $('copyJsonBtn').disabled = false;
    } else {
      $('valSummary').textContent = '校验未通过（' + res.errors.length + ' 项错误）';
      $('sendToHubBtn').disabled = true;
      $('downloadJsonBtn').disabled = true;
      $('copyJsonBtn').disabled = true;
    }

    var showSlice = state.rawQuestions.slice(0, 30);
    var typeText = { single: '单选', multi: '多选', judge: '判断', fill: '填空', essay: '简答' };
    $('questionPreviewList').innerHTML = showSlice.map(function (q, idx) {
      return '<div class="q-row">' +
        '<div class="q-row-head">' +
          '<span class="q-row-tags"><span class="q-type">' + esc(typeText[q.type] || q.type || '?') + '</span><span>#' + (idx + 1) + '</span>' + (q.unit ? '<span>' + esc(q.unit) + '</span>' : '') + '</span>' +
          '<button type="button" class="mini-btn" data-del-q="' + idx + '">删除</button>' +
        '</div>' +
        '<div class="q-stem">' + esc(q.title || '') + '</div>' +
        '<div class="q-ans mono">答案：' + esc(q.answer || '') + '</div>' +
      '</div>';
    }).join('') + (state.rawQuestions.length > 30 ? '<div class="q-row mono" style="color:var(--text-muted);font-size:12px">… 其余 ' + (state.rawQuestions.length - 30) + ' 题已省略预览</div>' : '');

    renderPreviewCard();
  }

  function mergeQuestions(newItems) {
    var seen = Object.create(null);
    state.rawQuestions.forEach(function (q) {
      seen[(q.type || 'single') + '|' + String(q.title || '').replace(/\s+/g, ' ').trim().toLowerCase()] = true;
    });
    var added = 0;
    (newItems || []).forEach(function (q) {
      if (!q || typeof q !== 'object') return;
      var k = (q.type || 'single') + '|' + String(q.title || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (seen[k]) return;
      seen[k] = true;
      state.rawQuestions.push(q);
      added += 1;
    });
    revalidateAndRender();
    return added;
  }

  function tryImportRawJson(text, fillMeta) {
    var extracted = Prompt.extractQuestionsArray(text);
    if (fillMeta && extracted.meta) {
      if (extracted.meta.title) $('metaTitle').value = extracted.meta.title;
      if (extracted.meta.shortTitle) $('metaShort').value = extracted.meta.shortTitle;
      if (extracted.meta.key) $('metaKey').value = extracted.meta.key;
      if (extracted.meta.unitLabel) $('metaUnitLabel').value = extracted.meta.unitLabel;
      if (extracted.meta.materialMode) $('metaMode').value = extracted.meta.materialMode;
      if (extracted.meta.quizSize) $('metaQuizSize').value = String(extracted.meta.quizSize);
      if (extracted.meta.palette === 'custom' && extracted.meta.customTheme) {
        state.palette = 'custom';
        state.customTheme = Object.assign({}, extracted.meta.customTheme);
        $('colorBg').value = state.customTheme.bg;
        $('colorSurface').value = state.customTheme.surface;
        $('colorAccent').value = state.customTheme.accent;
      } else if (extracted.meta.palette && Schema.PALETTES[extracted.meta.palette]) {
        state.palette = extracted.meta.palette;
      }
      renderPaletteSwatches();
    }
    if (Array.isArray(extracted.units) && extracted.units.length) {
      state.units = extracted.units;
    }
    var added = mergeQuestions(extracted.questions);
    showToast('已解析并合并 ' + added + ' 题');
  }

  function handleFile(file) {
    if (!file) return;
    Parser.readUploadedFile(file).then(function (res) {
      $('fileMeta').textContent = res.name + '（已读取）';
      if (!$('metaTitle').value.trim()) {
        $('metaTitle').value = res.name.replace(/\.[^.]+$/, '');
      }
      if (res.kind === 'json') {
        $('sourceText').value = res.text;
        updateSourceStats();
        tryImportRawJson(res.text, true);
      } else {
        $('sourceText').value = res.text;
        updateSourceStats();
        showToast('已提取正文：' + res.text.length + ' 字符');
      }
    }).catch(function (err) {
      showToast(err && err.message ? err.message : '读取文件失败');
    });
  }

  function saveApiCfgIfAllowed() {
    if ($('rememberKey').checked) {
      try {
        localStorage.setItem(API_KEY_STORAGE, JSON.stringify({
          baseUrl: $('apiBaseUrl').value.trim(),
          model: $('apiModel').value.trim(),
          apiKey: $('apiKey').value,
        }));
      } catch (_) {}
    } else {
      try { localStorage.removeItem(API_KEY_STORAGE); } catch (_) {}
    }
  }

  function runApiBatches(indices) {
    var baseUrl = $('apiBaseUrl').value.trim();
    var model = $('apiModel').value.trim();
    var apiKey = $('apiKey').value.trim();
    if (!baseUrl || !model) { showToast('请填写 Base URL 和 Model'); return; }
    if (!apiKey && !/127\.0\.0\.1|localhost/i.test(baseUrl)) { showToast('请粘贴你自己的 API Key'); return; }
    if (!state.chunks.length) {
      updateSourceStats();
      if (!state.chunks.length) { showToast('请先导入或粘贴题库原文'); return; }
    }
    saveApiCfgIfAllowed();

    var targets = indices || state.chunks.map(function (_, i) { return i; });
    state.failedChunks = [];
    state.running = true;
    state.abortCtrl = typeof AbortController === 'function' ? new AbortController() : null;
    $('runApiBtn').disabled = true;
    $('retryFailedBtn').hidden = true;
    $('stopApiBtn').hidden = false;
    $('apiProgressWrap').hidden = false;

    var done = 0;
    var meta = getMetaFromForm();
    var chain = Promise.resolve();

    targets.forEach(function (idx) {
      chain = chain.then(function () {
        if (!state.running) return;
        $('apiProgressStatus').textContent = '正在处理第 ' + (idx + 1) + ' 批（已完成 ' + done + ' / ' + targets.length + '）…';
        $('apiProgressFill').style.width = Math.round((done / targets.length) * 100) + '%';
        return Prompt.callOpenAiCompatible({
          baseUrl: baseUrl,
          apiKey: apiKey,
          model: model,
          userPrompt: Prompt.buildUserPrompt(state.chunks[idx], meta),
          signal: state.abortCtrl ? state.abortCtrl.signal : undefined,
        }).then(function (reply) {
          var ext = Prompt.extractQuestionsArray(reply);
          mergeQuestions(ext.questions);
        }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          state.failedChunks.push(idx);
          $('apiProgressStatus').textContent = '第 ' + (idx + 1) + ' 批失败：' + (err && err.message ? err.message : '错误');
          showToast(err && err.message ? err.message : '批次调用失败');
        }).then(function () {
          done += 1;
          $('apiProgressFill').style.width = Math.round((done / targets.length) * 100) + '%';
        });
      });
    });

    chain.then(function () {
      state.running = false;
      state.abortCtrl = null;
      $('runApiBtn').disabled = false;
      $('stopApiBtn').hidden = true;
      $('retryFailedBtn').hidden = !state.failedChunks.length;
      $('apiProgressStatus').textContent = state.failedChunks.length
        ? ('完成 ' + (targets.length - state.failedChunks.length) + ' / ' + targets.length + ' 批，失败 ' + state.failedChunks.length + ' 批（可点击重试或切免 API 模式）')
        : ('全部 ' + targets.length + ' 批处理完成，共 ' + state.rawQuestions.length + ' 题');
    });
  }

  function buildFinalJsonString() {
    if (!state.validated || !state.validated.ok) return '';
    var b = state.validated.bank;
    return JSON.stringify({ schema: Schema.SCHEMA_ID, meta: b.meta, units: b.units, questions: b.questions }, null, 2);
  }

  function init() {
    try {
      var savedTheme = localStorage.getItem(THEME_KEY) || localStorage.getItem(LEGACY_THEME_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') applyTheme(savedTheme);
      else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) applyTheme('dark');
      else applyTheme('light');
    } catch (_) { applyTheme('light'); }
    renderFullscreenIcon();

    try {
      var savedApi = JSON.parse(localStorage.getItem(API_KEY_STORAGE) || 'null');
      if (savedApi) {
        $('apiBaseUrl').value = savedApi.baseUrl || '';
        $('apiModel').value = savedApi.model || '';
        $('apiKey').value = savedApi.apiKey || '';
        $('rememberKey').checked = Boolean(savedApi.apiKey);
      } else {
        $('apiBaseUrl').value = Prompt.API_PRESETS[0].baseUrl;
        $('apiModel').value = Prompt.API_PRESETS[0].model;
      }
    } catch (_) {
      $('apiBaseUrl').value = Prompt.API_PRESETS[0].baseUrl;
      $('apiModel').value = Prompt.API_PRESETS[0].model;
    }

    $('apiPresets').innerHTML = Prompt.API_PRESETS.map(function (p) {
      return '<button type="button" class="mini-btn" data-preset="' + p.id + '">' + esc(p.label) + '</button>';
    }).join('');

    $('themeToggle').addEventListener('click', function () {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });
    if ($('fullscreenToggle')) {
      $('fullscreenToggle').addEventListener('click', toggleFullscreen);
    }
    document.addEventListener('fullscreenchange', renderFullscreenIcon);
    document.addEventListener('webkitfullscreenchange', renderFullscreenIcon);
    $('previewThemeToggle').addEventListener('click', function () {
      state.previewDark = !state.previewDark;
      renderPreviewCard();
    });

    ['metaTitle', 'metaShort', 'metaKey', 'metaUnitLabel', 'metaMode', 'metaQuizSize'].forEach(function (id) {
      $(id).addEventListener('input', function () { revalidateAndRender(); });
      $(id).addEventListener('change', function () { revalidateAndRender(); });
    });

    $('paletteSwatches').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-palette]');
      if (!btn) return;
      state.palette = btn.getAttribute('data-palette');
      renderPaletteSwatches();
      revalidateAndRender();
    });

    [['colorBg', 'bg'], ['colorSurface', 'surface'], ['colorAccent', 'accent']].forEach(function (pair) {
      $(pair[0]).addEventListener('input', function (e) {
        state.customTheme[pair[1]] = e.target.value;
        renderPaletteSwatches();
        revalidateAndRender();
      });
    });

    document.querySelector('.mode-tabs').addEventListener('click', function (e) {
      var tab = e.target.closest('[data-mode]');
      if (!tab) return;
      state.mode = tab.getAttribute('data-mode');
      Array.prototype.slice.call(document.querySelectorAll('.mode-tab')).forEach(function (el) {
        el.classList.toggle('is-active', el.getAttribute('data-mode') === state.mode);
      });
      $('apiModePanel').hidden = state.mode !== 'api';
      $('manualModePanel').hidden = state.mode !== 'manual';
    });

    $('apiPresets').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-preset]');
      if (!btn) return;
      var pid = btn.getAttribute('data-preset');
      var preset = Prompt.API_PRESETS.find(function (p) { return p.id === pid; });
      if (!preset) return;
      $('apiBaseUrl').value = preset.baseUrl;
      $('apiModel').value = preset.model;
      showToast('已填入 ' + preset.label + ' 地址与模型（Key 需自备）');
    });

    $('pickFileBtn').addEventListener('click', function () { $('fileInput').value = ''; $('fileInput').click(); });
    $('fileInput').addEventListener('change', function (e) { handleFile(e.target.files && e.target.files[0]); });

    var dz = $('dropzone');
    dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('is-over'); });
    dz.addEventListener('dragleave', function () { dz.classList.remove('is-over'); });
    dz.addEventListener('drop', function (e) { e.preventDefault(); dz.classList.remove('is-over'); handleFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); });

    $('sourceText').addEventListener('input', function () {
      updateSourceStats();
      var v = $('sourceText').value.trim();
      if (/^[\[{]/.test(v) && v.length > 20) {
        try {
          var ext = Prompt.extractQuestionsArray(v);
          if (ext.questions.length && !state.rawQuestions.length) {
            tryImportRawJson(v, true);
          }
        } catch (_) {}
      }
    });

    $('runApiBtn').addEventListener('click', function () { runApiBatches(null); });
    $('retryFailedBtn').addEventListener('click', function () { if (state.failedChunks.length) runApiBatches(state.failedChunks.slice()); });
    $('stopApiBtn').addEventListener('click', function () { state.running = false; if (state.abortCtrl) state.abortCtrl.abort(); });

    $('prevChunkBtn').addEventListener('click', function () { if (state.chunkIdx > 0) { state.chunkIdx -= 1; updateSourceStats(); } });
    $('nextChunkBtn').addEventListener('click', function () { if (state.chunkIdx < state.chunks.length - 1) { state.chunkIdx += 1; updateSourceStats(); } });
    $('copyPromptBtn').addEventListener('click', function () {
      if (!state.chunks.length) return;
      var payload = Prompt.SYSTEM_PROMPT + '\n\n---\n\n' + Prompt.buildUserPrompt(state.chunks[state.chunkIdx], getMetaFromForm());
      navigator.clipboard.writeText(payload).then(function () {
        showToast('已复制第 ' + (state.chunkIdx + 1) + ' 批提示词与原文');
      }).catch(function () { showToast('复制失败，请检查浏览器剪贴板权限'); });
    });

    $('parseManualBtn').addEventListener('click', function () {
      try { tryImportRawJson($('manualReply').value, false); $('manualReply').value = ''; }
      catch (err) { showToast(err && err.message ? err.message : '解析失败'); }
    });

    $('questionPreviewList').addEventListener('click', function (e) {
      var del = e.target.closest('[data-del-q]');
      if (!del) return;
      var idx = Number(del.getAttribute('data-del-q'));
      if (idx >= 0 && idx < state.rawQuestions.length) {
        state.rawQuestions.splice(idx, 1);
        revalidateAndRender();
      }
    });

    $('clearDraftBtn').addEventListener('click', function () {
      if (!window.confirm('确定清空当前已生成的题目草稿？')) return;
      state.rawQuestions = [];
      state.units = [];
      revalidateAndRender();
    });

    $('downloadJsonBtn').addEventListener('click', function () {
      var json = buildFinalJsonString();
      if (!json) return;
      var key = state.validated.bank.key;
      var blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = key + '.youji-bank.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('已下载 ' + key + '.youji-bank.json');
    });

    $('copyJsonBtn').addEventListener('click', function () {
      var json = buildFinalJsonString();
      if (!json) return;
      navigator.clipboard.writeText(json).then(function () { showToast('已复制完整 JSON'); }).catch(function () { showToast('复制失败'); });
    });

    $('sendToHubBtn').addEventListener('click', function () {
      if (!state.validated || !state.validated.ok) return;
      Schema.saveCustomBank(state.validated.bank).then(function (saved) {
        var target = HUB_URL + '#imported/' + encodeURIComponent(saved.key);
        if (window.location.origin === 'https://rogent-z.github.io') {
          window.location.href = target;
        } else {
          showToast('已写入本机 IndexedDB；非同源环境下请顺便下载 JSON 导入主站');
          window.open(target, '_blank', 'noopener,noreferrer');
        }
      }).catch(function () {
        showToast('写入共享存储失败，请使用「下载 JSON」手动导入');
      });
    });

    renderPaletteSwatches();
    updateSourceStats();
    revalidateAndRender();
  }

  init();
})();
