/* Shared youji-bank-v1 schema validator, pre-calibrated palettes, custom WCAG theme derivation & IndexedDB store */
(function (root) {
  'use strict';

  var SCHEMA_ID = 'youji-bank-v1';
  var DB_NAME = 'youji-shared-banks';
  var DB_VERSION = 1;
  var STORE_NAME = 'banks';
  var VALID_TYPES = ['single', 'multi', 'judge', 'fill', 'essay'];
  var RESERVED_KEYS = ['home', 'maogai', 'english', 'studio', 'imported', 'admin', 'settings', 'api'];

  var PALETTES = {
    crimson: {
      name: '朱砂',
      light: { bg: '#f5f0e6', surface: '#fffcf6', surfaceMuted: '#ece6da', surfaceHover: '#e3dbcc', border: '#ddd4c5', borderStrong: '#c4b7a3', text: '#1f1b17', textSecondary: '#4f463d', textMuted: '#665c52', accent: '#9b2c2c', accentHover: '#7d2222', accentSoft: '#f5e6e5', accentInk: '#fffaf5', highlight: '#856028' },
      dark:  { bg: '#161311', surface: '#1f1b18', surfaceMuted: '#2a2521', surfaceHover: '#352e29', border: '#39312b', borderStrong: '#4e433b', text: '#f2ece3', textSecondary: '#c9beb1', textMuted: '#a69b8e', accent: '#e87b7c', accentHover: '#f09192', accentSoft: 'rgba(232,123,124,0.16)', accentInk: '#1a1111', highlight: '#d4aa6a' },
    },
    teal: {
      name: '松青',
      light: { bg: '#f1f4f3', surface: '#fbfdfc', surfaceMuted: '#e6eded', surfaceHover: '#dbe4e4', border: '#d2dddc', borderStrong: '#b6c6c4', text: '#14201f', textSecondary: '#3f504e', textMuted: '#546664', accent: '#0d6157', accentHover: '#094b43', accentSoft: '#dff0ed', accentInk: '#ffffff', highlight: '#1f5f7a' },
      dark:  { bg: '#0f1515', surface: '#172020', surfaceMuted: '#202c2b', surfaceHover: '#283736', border: '#2b3a39', borderStrong: '#3d4f4d', text: '#e9f2f1', textSecondary: '#b5c7c5', textMuted: '#8da3a0', accent: '#4cc0af', accentHover: '#67d0c0', accentSoft: 'rgba(76,192,175,0.16)', accentInk: '#0b1817', highlight: '#7bb9d8' },
    },
    indigo: {
      name: '靛蓝',
      light: { bg: '#f1f2f6', surface: '#fcfcfe', surfaceMuted: '#e6e8f0', surfaceHover: '#dadde8', border: '#cfd3e0', borderStrong: '#b2b9ce', text: '#161b26', textSecondary: '#414a5c', textMuted: '#596378', accent: '#2b437a', accentHover: '#1f315c', accentSoft: '#e4e9f5', accentInk: '#ffffff', highlight: '#6c4d85' },
      dark:  { bg: '#11141c', surface: '#191e29', surfaceMuted: '#232938', surfaceHover: '#2c3447', border: '#30384c', borderStrong: '#444e69', text: '#ebeef5', textSecondary: '#bcc3d4', textMuted: '#929cb3', accent: '#8ca8ec', accentHover: '#a6bdf2', accentSoft: 'rgba(140,168,236,0.16)', accentInk: '#101522', highlight: '#c0a2db' },
    },
    ochre: {
      name: '赭石',
      light: { bg: '#f6f2eb', surface: '#fffdf8', surfaceMuted: '#ece5d8', surfaceHover: '#e2d9c8', border: '#dcd2c0', borderStrong: '#c1b49d', text: '#211c14', textSecondary: '#524737', textMuted: '#695c48', accent: '#8f530f', accentHover: '#703f0a', accentSoft: '#f6ead7', accentInk: '#fffcf5', highlight: '#2f6556' },
      dark:  { bg: '#171410', surface: '#211d17', surfaceMuted: '#2b261e', surfaceHover: '#363026', border: '#3b3429', borderStrong: '#524839', text: '#f3eee5', textSecondary: '#cabfa9', textMuted: '#a69a82', accent: '#e6ae63', accentHover: '#efc07d', accentSoft: 'rgba(230,174,99,0.16)', accentInk: '#1a140c', highlight: '#69b8a3' },
    },
    plum: {
      name: '梅绛',
      light: { bg: '#f5f1f3', surface: '#fdfbfc', surfaceMuted: '#ebe4e8', surfaceHover: '#e1d7dd', border: '#dacfd6', borderStrong: '#bfaeb8', text: '#22171e', textSecondary: '#53414b', textMuted: '#6a5661', accent: '#7b3056', accentHover: '#5e2341', accentSoft: '#f2e3ea', accentInk: '#fff9fc', highlight: '#355f6b' },
      dark:  { bg: '#171215', surface: '#211a1e', surfaceMuted: '#2b2227', surfaceHover: '#362b31', border: '#3b2e35', borderStrong: '#52414b', text: '#f3ebf0', textSecondary: '#cbbcc5', textMuted: '#a6949f', accent: '#df8cb4', accentHover: '#e8a5c5', accentSoft: 'rgba(223,140,180,0.16)', accentInk: '#1c1116', highlight: '#7ab6c7' },
    },
    forest: {
      name: '松烟绿',
      light: { bg: '#f1f4f0', surface: '#fbfcfa', surfaceMuted: '#e5eae3', surfaceHover: '#dae1d7', border: '#d1d9ce', borderStrong: '#b4c0b0', text: '#172016', textSecondary: '#414f3f', textMuted: '#586755', accent: '#2f5d38', accentHover: '#22472a', accentSoft: '#e2ede3', accentInk: '#ffffff', highlight: '#7d5a29' },
      dark:  { bg: '#101510', surface: '#182018', surfaceMuted: '#212b21', surfaceHover: '#2a362a', border: '#2e3b2e', borderStrong: '#405240', text: '#ebf2ea', textSecondary: '#b8c7b6', textMuted: '#91a38f', accent: '#7cc488', accentHover: '#96d1a0', accentSoft: 'rgba(124,196,136,0.16)', accentInk: '#0e180f', highlight: '#d3ad72' },
    },
    slate: {
      name: '石黛',
      light: { bg: '#f2f3f3', surface: '#fcfcfc', surfaceMuted: '#e6e8e8', surfaceHover: '#dcdfdf', border: '#d2d6d6', borderStrong: '#b6bcbc', text: '#1a1d1e', textSecondary: '#444b4d', textMuted: '#5c6466', accent: '#3c4d57', accentHover: '#2b3840', accentSoft: '#e4eaee', accentInk: '#ffffff', highlight: '#7f5b34' },
      dark:  { bg: '#121415', surface: '#1a1e20', surfaceMuted: '#23282a', surfaceHover: '#2c3235', border: '#31383b', borderStrong: '#454e52', text: '#edf0f1', textSecondary: '#bcc4c7', textMuted: '#949ea2', accent: '#96b4c4', accentHover: '#afc8d4', accentSoft: 'rgba(150,180,196,0.16)', accentInk: '#101619', highlight: '#cfa87b' },
    },
    cobalt: {
      name: '群青',
      light: { bg: '#f0f3f6', surface: '#fbfdff', surfaceMuted: '#e3e9f0', surfaceHover: '#d7e0ea', border: '#ccd6e2', borderStrong: '#adbccb', text: '#131d26', textSecondary: '#3d4d5c', textMuted: '#546677', accent: '#1d567e', accentHover: '#143f5e', accentSoft: '#deecf6', accentInk: '#ffffff', highlight: '#7a5230' },
      dark:  { bg: '#0f1419', surface: '#171f27', surfaceMuted: '#202b35', surfaceHover: '#283643', border: '#2c3b49', borderStrong: '#3f5365', text: '#e9f0f6', textSecondary: '#b6c5d4', textMuted: '#8e9fb0', accent: '#6fb3e0', accentHover: '#8dc4e8', accentSoft: 'rgba(111,179,224,0.16)', accentInk: '#0c161e', highlight: '#d4a373' },
    },
  };

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function isHexColor(s) {
    return typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.trim());
  }

  function hexToRgb(hex) {
    var clean = String(hex || '').replace('#', '');
    if (clean.length !== 6) return { r: 128, g: 128, b: 128 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function rgbToHex(r, g, b) {
    function to2(n) {
      var h = Math.round(clamp(n, 0, 255)).toString(16);
      return h.length === 1 ? '0' + h : h;
    }
    return '#' + to2(r) + to2(g) + to2(b);
  }

  function mixHex(hexA, hexB, t) {
    var a = hexToRgb(hexA);
    var b = hexToRgb(hexB);
    return rgbToHex(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return { h: h, s: s, l: l };
  }

  function hslToHex(h, s, l) {
    function hue2rgb(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    var r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      var p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    return rgbToHex(r * 255, g * 255, b * 255);
  }

  function relativeLuminance(hex) {
    var c = hexToRgb(hex);
    function lin(v) {
      var s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  }

  function contrastRatio(hexA, hexB) {
    var l1 = relativeLuminance(hexA);
    var l2 = relativeLuminance(hexB);
    var hi = Math.max(l1, l2);
    var lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  function pickInk(bgHex, darkCandidate, lightCandidate) {
    var d = darkCandidate || '#1c1a17';
    var l = lightCandidate || '#f7f5f0';
    return contrastRatio(bgHex, d) >= contrastRatio(bgHex, l) ? d : l;
  }

  function deriveCustomTheme(cfg) {
    var bg = isHexColor(cfg && cfg.bg) ? cfg.bg.trim().toLowerCase() : '#f4f1ea';
    var surface = isHexColor(cfg && cfg.surface) ? cfg.surface.trim().toLowerCase() : '#fcfbf8';
    var accent = isHexColor(cfg && cfg.accent) ? cfg.accent.trim().toLowerCase() : '#2b437a';

    var bgIsDark = relativeLuminance(surface) < 0.22;
    var text = pickInk(surface, '#1c1a17', '#f2efe9');
    var textSecondary = mixHex(text, surface, 0.28);
    var textMuted = mixHex(text, surface, 0.42);
    var contrastTarget = contrastRatio(surface, textMuted);
    if (contrastTarget < 4.5) textMuted = mixHex(text, surface, 0.30);

    var light = {
      bg: bg,
      surface: surface,
      surfaceMuted: bgIsDark ? mixHex(surface, '#ffffff', 0.07) : mixHex(bg, text, 0.06),
      surfaceHover: bgIsDark ? mixHex(surface, '#ffffff', 0.12) : mixHex(bg, text, 0.11),
      border: bgIsDark ? mixHex(surface, '#ffffff', 0.14) : mixHex(surface, text, 0.15),
      borderStrong: bgIsDark ? mixHex(surface, '#ffffff', 0.24) : mixHex(surface, text, 0.28),
      text: text,
      textSecondary: textSecondary,
      textMuted: textMuted,
      accent: accent,
      accentHover: mixHex(accent, text, 0.18),
      accentSoft: mixHex(surface, accent, bgIsDark ? 0.22 : 0.12),
      accentInk: pickInk(accent, '#141210', '#ffffff'),
      highlight: mixHex(accent, '#856028', 0.45),
    };

    var bgRgb = hexToRgb(bg);
    var bgHsl = rgbToHsl(bgRgb.r, bgRgb.g, bgRgb.b);
    var accRgb = hexToRgb(accent);
    var accHsl = rgbToHsl(accRgb.r, accRgb.g, accRgb.b);

    var darkBg = hslToHex(bgHsl.h, clamp(bgHsl.s, 0, 0.22), 0.08);
    var darkSurface = hslToHex(bgHsl.h, clamp(bgHsl.s, 0, 0.20), 0.12);
    var darkAccent = hslToHex(accHsl.h, clamp(accHsl.s, 0.25, 0.62), 0.68);
    var darkText = '#f0ede7';
    var darkAccRgb = hexToRgb(darkAccent);

    var dark = {
      bg: darkBg,
      surface: darkSurface,
      surfaceMuted: hslToHex(bgHsl.h, clamp(bgHsl.s, 0, 0.20), 0.16),
      surfaceHover: hslToHex(bgHsl.h, clamp(bgHsl.s, 0, 0.20), 0.21),
      border: hslToHex(bgHsl.h, clamp(bgHsl.s, 0, 0.18), 0.22),
      borderStrong: hslToHex(bgHsl.h, clamp(bgHsl.s, 0, 0.18), 0.31),
      text: darkText,
      textSecondary: mixHex(darkText, darkSurface, 0.22),
      textMuted: mixHex(darkText, darkSurface, 0.38),
      accent: darkAccent,
      accentHover: hslToHex(accHsl.h, clamp(accHsl.s, 0.25, 0.65), 0.76),
      accentSoft: 'rgba(' + darkAccRgb.r + ',' + darkAccRgb.g + ',' + darkAccRgb.b + ',0.16)',
      accentInk: pickInk(darkAccent, '#111111', '#ffffff'),
      highlight: '#d4aa6a',
    };

    var accentOnSurface = contrastRatio(surface, accent);
    var inkOnAccent = contrastRatio(accent, light.accentInk);
    var textOnSurface = contrastRatio(surface, text);

    return {
      light: light,
      dark: dark,
      checks: {
        textOnSurface: Number(textOnSurface.toFixed(2)),
        accentOnSurface: Number(accentOnSurface.toFixed(2)),
        inkOnAccent: Number(inkOnAccent.toFixed(2)),
        passText: textOnSurface >= 4.5,
        passAccent: accentOnSurface >= 3.0,
        passAccentInk: inkOnAccent >= 4.5,
      },
    };
  }

  function resolveBankTheme(meta) {
    var m = meta || {};
    if (m.palette === 'custom' && m.customTheme && isHexColor(m.customTheme.bg) && isHexColor(m.customTheme.surface) && isHexColor(m.customTheme.accent)) {
      return deriveCustomTheme(m.customTheme);
    }
    var p = PALETTES[m.palette] || PALETTES.indigo;
    return { light: p.light, dark: p.dark, checks: { passText: true, passAccent: true, passAccentInk: true } };
  }

  function fnv1aHash(str) {
    var s = String(str || '');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function slugifyKey(raw) {
    var s = String(raw || '').toLowerCase().trim().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
    if (s.length < 2) s = 'course-' + fnv1aHash(raw || Date.now()).slice(0, 6);
    if (s.length > 40) s = s.slice(0, 40).replace(/[-_]+$/g, '');
    if (RESERVED_KEYS.indexOf(s) !== -1) s = 'custom-' + s;
    return s;
  }

  function normalizeLetters(ans) {
    var raw = Array.isArray(ans) ? ans.join('') : String(ans == null ? '' : ans);
    var matches = raw.toUpperCase().match(/[A-Z]/g);
    if (!matches) return '';
    var seen = Object.create(null);
    var out = [];
    for (var i = 0; i < matches.length; i++) {
      if (!seen[matches[i]]) { seen[matches[i]] = true; out.push(matches[i]); }
    }
    return out.sort().join('');
  }

  function makeTick(label, idx) {
    var s = String(label || '').trim();
    if (!s) return String(idx + 1);
    if (/导论/.test(s)) return '导';
    if (/综合/.test(s)) return '综';
    if (/简答/.test(s)) return '简答';
    var cn = s.match(/^第([一二三四五六七八九十百]+)[章节讲课]/);
    if (cn) return cn[1];
    var num = s.match(/第?\s*(\d+)\s*[章节组讲课]/);
    if (num) return num[1];
    return s.length <= 2 ? s : s.slice(0, 2);
  }

  function validateAndNormalizeBank(raw, opts) {
    var errors = [];
    var warnings = [];
    if (!raw || typeof raw !== 'object') {
      return { ok: false, errors: ['JSON 顶层必须是对象或题目数组'], warnings: [], bank: null };
    }

    var rawMeta = Array.isArray(raw) ? {} : (raw.meta && typeof raw.meta === 'object' ? raw.meta : {});
    var rawQuestions = Array.isArray(raw)
      ? raw
      : (Array.isArray(raw.questions) ? raw.questions : null);

    if (!rawQuestions || !rawQuestions.length) {
      return { ok: false, errors: ['缺少非空的 questions 数组'], warnings: [], bank: null };
    }

    var key = slugifyKey(rawMeta.key || (opts && opts.key) || raw.key || rawMeta.title || raw.title || 'custom');
    if (opts && opts.allowReservedKey) {
      key = String(rawMeta.key || raw.key || key);
    }
    var title = String(rawMeta.title || raw.title || '自定义题库').trim().slice(0, 48) || '自定义题库';
    var shortTitle = String(rawMeta.shortTitle || raw.shortTitle || title.slice(0, 4)).trim().slice(0, 8) || title.slice(0, 4);
    var palette = rawMeta.palette === 'custom' && rawMeta.customTheme ? 'custom' : (PALETTES[rawMeta.palette] ? rawMeta.palette : 'indigo');
    var customTheme = null;
    if (palette === 'custom') {
      var ct = rawMeta.customTheme;
      if (ct && isHexColor(ct.bg) && isHexColor(ct.surface) && isHexColor(ct.accent)) {
        customTheme = { bg: ct.bg.trim().toLowerCase(), surface: ct.surface.trim().toLowerCase(), accent: ct.accent.trim().toLowerCase() };
      } else {
        warnings.push('自定义色值格式无效，已回退至靛蓝预设');
        palette = 'indigo';
      }
    }
    var materialMode = rawMeta.materialMode === 'vocab' ? 'vocab' : 'concept';
    var quizSize = Math.max(5, Math.min(200, Math.floor(Number(rawMeta.quizSize) || 50)));
    var unitLabel = String(rawMeta.unitLabel || (materialMode === 'vocab' ? '分组' : '章节')).trim().slice(0, 6) || '单元';

    var rawUnits = Array.isArray(raw.units) ? raw.units : (Array.isArray(raw.chapters) ? raw.chapters : []);
    var unitMap = Object.create(null);
    var unitOrder = [];
    for (var u = 0; u < rawUnits.length; u++) {
      var ru = rawUnits[u];
      if (!ru || typeof ru !== 'object') continue;
      var uid = String(ru.id || ('u' + (u + 1))).trim();
      var ulabel = String(ru.label || uid).trim();
      var utick = String(ru.tick || makeTick(ulabel, u)).trim().slice(0, 4) || String(u + 1);
      if (!unitMap[uid]) {
        unitMap[uid] = { id: uid, label: ulabel, tick: utick, total: 0 };
        unitOrder.push(uid);
      }
    }

    var seenIds = Object.create(null);
    var seenStemKeys = Object.create(null);
    var normalized = [];
    var typeCounts = { single: 0, multi: 0, judge: 0, fill: 0, essay: 0 };
    var hasExplicitUnits = unitOrder.length > 0;
    var autoUnitSize = 50;

    for (var i = 0; i < rawQuestions.length; i++) {
      var rq = rawQuestions[i];
      var idxLabel = '第 ' + (i + 1) + ' 题';
      if (!rq || typeof rq !== 'object') {
        errors.push(idxLabel + '：不是有效对象');
        continue;
      }

      var type = String(rq.type || 'single').toLowerCase().trim();
      if (VALID_TYPES.indexOf(type) === -1) {
        errors.push(idxLabel + '：不支持的题型 "' + type + '"');
        continue;
      }

      var qTitle = String(rq.title || rq.question || rq.stem || '').trim();
      if (!qTitle) {
        errors.push(idxLabel + '：题干为空');
        continue;
      }

      var optsOut = {};
      var optKeys = [];
      if (rq.options && typeof rq.options === 'object') {
        if (Array.isArray(rq.options)) {
          for (var ai = 0; ai < rq.options.length; ai++) {
            var letter = String.fromCharCode(65 + ai);
            var val = String(rq.options[ai] == null ? '' : rq.options[ai]).trim();
            if (val) { optsOut[letter] = val; optKeys.push(letter); }
          }
        } else {
          var rawKeys = Object.keys(rq.options);
          for (var ki = 0; ki < rawKeys.length; ki++) {
            var lk = String(rawKeys[ki]).toUpperCase().trim();
            if (!/^[A-Z]$/.test(lk)) continue;
            var ov = String(rq.options[rawKeys[ki]] == null ? '' : rq.options[rawKeys[ki]]).trim();
            if (ov) { optsOut[lk] = ov; optKeys.push(lk); }
          }
          optKeys.sort();
        }
      }

      var answerRaw = rq.answer;
      var finalAnswer = '';
      if (type === 'judge') {
        if (!optKeys.length) {
          optsOut = { A: '正确', B: '错误' };
          optKeys = ['A', 'B'];
        }
        var judgeStr = String(answerRaw == null ? '' : answerRaw).trim();
        if (/^(对|正确|true|t|√|1|yes)$/i.test(judgeStr)) finalAnswer = optKeys[0];
        else if (/^(错|错误|false|f|×|0|no)$/i.test(judgeStr)) finalAnswer = optKeys[1] || 'B';
        else finalAnswer = normalizeLetters(judgeStr);
        if (!finalAnswer || optKeys.indexOf(finalAnswer) === -1) {
          errors.push(idxLabel + '：判断题答案无法匹配选项（"' + judgeStr + '"）');
          continue;
        }
      } else if (type === 'single' || type === 'multi') {
        if (optKeys.length < 2) {
          errors.push(idxLabel + '：选择/多选题至少需要 2 个选项');
          continue;
        }
        finalAnswer = normalizeLetters(answerRaw);
        if (!finalAnswer) {
          errors.push(idxLabel + '：缺少答案字母');
          continue;
        }
        if (type === 'single' && finalAnswer.length !== 1) {
          errors.push(idxLabel + '：单选题答案必须是单个字母（"' + finalAnswer + '"）');
          continue;
        }
        if (type === 'multi' && finalAnswer.length < 2) {
          warnings.push(idxLabel + '：多选题仅含 1 个答案字母 "' + finalAnswer + '"');
        }
        var badLetter = false;
        for (var al = 0; al < finalAnswer.length; al++) {
          if (optKeys.indexOf(finalAnswer[al]) === -1) {
            errors.push(idxLabel + '：答案字母 "' + finalAnswer[al] + '" 不在选项中');
            badLetter = true;
            break;
          }
        }
        if (badLetter) continue;
      } else {
        finalAnswer = String(answerRaw == null ? '' : answerRaw).trim();
        if (!finalAnswer) {
          errors.push(idxLabel + '：答案为空');
          continue;
        }
      }

      var rawUnitId = String(rq.unitId || rq.chapterId || rq.groupId || '').trim();
      var rawUnitLabel = String(rq.unit || rq.chapter || rq.group || '').trim();
      var finalUnitId, finalUnitLabel;
      if (rawUnitId || rawUnitLabel) {
        hasExplicitUnits = true;
        finalUnitId = rawUnitId || ('u-' + fnv1aHash(rawUnitLabel).slice(0, 6));
        finalUnitLabel = rawUnitLabel || (unitMap[finalUnitId] ? unitMap[finalUnitId].label : finalUnitId);
        if (!unitMap[finalUnitId]) {
          unitMap[finalUnitId] = { id: finalUnitId, label: finalUnitLabel, tick: makeTick(finalUnitLabel, unitOrder.length), total: 0 };
          unitOrder.push(finalUnitId);
        }
      } else if (!hasExplicitUnits) {
        var gIdx = Math.floor(i / autoUnitSize);
        finalUnitId = 'g' + (gIdx + 1 < 10 ? '0' : '') + (gIdx + 1);
        var startN = gIdx * autoUnitSize + 1;
        var endN = Math.min(rawQuestions.length, (gIdx + 1) * autoUnitSize);
        finalUnitLabel = '第 ' + (gIdx + 1) + ' 组（' + startN + '–' + endN + '）';
        if (!unitMap[finalUnitId]) {
          unitMap[finalUnitId] = { id: finalUnitId, label: finalUnitLabel, tick: String(gIdx + 1), total: 0 };
          unitOrder.push(finalUnitId);
        }
      } else {
        finalUnitId = 'misc';
        finalUnitLabel = '其他';
        if (!unitMap[finalUnitId]) {
          unitMap[finalUnitId] = { id: finalUnitId, label: finalUnitLabel, tick: '其', total: 0 };
          unitOrder.push(finalUnitId);
        }
      }

      var stemKey = type + '|' + qTitle.replace(/\s+/g, ' ').toLowerCase();
      if (seenStemKeys[stemKey]) {
        warnings.push(idxLabel + '：与第 ' + seenStemKeys[stemKey] + ' 题题干疑似重复');
      } else {
        seenStemKeys[stemKey] = i + 1;
      }

      var qid = String(rq.id || '').trim();
      if (!qid) {
        qid = key.slice(0, 8) + '-' + fnv1aHash(stemKey + '|' + finalAnswer);
      }
      if (seenIds[qid]) {
        var suffix = 2;
        while (seenIds[qid + '-' + suffix]) suffix += 1;
        qid = qid + '-' + suffix;
      }
      seenIds[qid] = true;

      var item = {
        id: qid,
        order: normalized.length + 1,
        type: type,
        unitId: finalUnitId,
        unit: unitMap[finalUnitId].label,
        title: qTitle,
        options: optsOut,
        optionCount: optKeys.length,
        answer: finalAnswer,
      };
      if (Array.isArray(rq.acceptedAnswers) && rq.acceptedAnswers.length) {
        item.acceptedAnswers = rq.acceptedAnswers.map(function (a) { return String(a).trim(); }).filter(Boolean);
      }
      if (rq.answerText) item.answerText = String(rq.answerText).trim();
      else if ((type === 'single') && optsOut[finalAnswer] && /_{2,}/.test(qTitle)) item.answerText = optsOut[finalAnswer];
      if (rq.term) item.term = String(rq.term).trim();
      if (rq.meaning) item.meaning = String(rq.meaning).trim();
      if (rq.explanation) item.explanation = String(rq.explanation).trim();

      unitMap[finalUnitId].total += 1;
      typeCounts[type] += 1;
      normalized.push(item);
    }

    if (errors.length) {
      return { ok: false, errors: errors, warnings: warnings, bank: null };
    }

    var finalUnits = unitOrder
      .map(function (id) { return unitMap[id]; })
      .filter(function (uItem) { return uItem.total > 0; });

    var bank = {
      schema: SCHEMA_ID,
      key: key,
      meta: {
        key: key,
        title: title,
        shortTitle: shortTitle,
        palette: palette,
        customTheme: customTheme,
        materialMode: materialMode,
        quizSize: quizSize,
        unitLabel: unitLabel,
        version: Math.max(1, Math.floor(Number(rawMeta.version) || 1)),
        updatedAt: rawMeta.updatedAt || new Date().toISOString(),
      },
      units: finalUnits,
      total: normalized.length,
      typeCounts: typeCounts,
      questions: normalized,
      savedAt: Date.now(),
    };

    return { ok: true, errors: [], warnings: warnings, bank: bank };
  }

  function openDb() {
    return new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined' || !indexedDB) {
        reject(new Error('INDEXEDDB_UNAVAILABLE'));
        return;
      }
      var req;
      try {
        req = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (err) {
        reject(err);
        return;
      }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('INDEXEDDB_OPEN_ERROR')); };
    });
  }

  function listCustomBanks() {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = function () {
          var arr = Array.isArray(req.result) ? req.result : [];
          arr.sort(function (a, b) { return (a.savedAt || 0) - (b.savedAt || 0); });
          resolve(arr);
        };
        req.onerror = function () { reject(req.error || new Error('INDEXEDDB_READ_ERROR')); };
      });
    }).catch(function () {
      return [];
    });
  }

  function getCustomBank(key) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var req = tx.objectStore(STORE_NAME).get(String(key));
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { reject(req.error || new Error('INDEXEDDB_READ_ERROR')); };
      });
    }).catch(function () {
      return null;
    });
  }

  function saveCustomBank(bank) {
    var check = validateAndNormalizeBank(bank);
    if (!check.ok) return Promise.reject(new Error(check.errors.join('；')));
    var record = check.bank;
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        var req = tx.objectStore(STORE_NAME).put(record);
        req.onsuccess = function () { resolve(record); };
        req.onerror = function () { reject(req.error || new Error('INDEXEDDB_WRITE_ERROR')); };
      });
    });
  }

  function deleteCustomBank(key) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        var req = tx.objectStore(STORE_NAME).delete(String(key));
        req.onsuccess = function () { resolve(true); };
        req.onerror = function () { reject(req.error || new Error('INDEXEDDB_DELETE_ERROR')); };
      });
    });
  }

  var api = {
    SCHEMA_ID: SCHEMA_ID,
    DB_NAME: DB_NAME,
    STORE_NAME: STORE_NAME,
    VALID_TYPES: VALID_TYPES,
    RESERVED_KEYS: RESERVED_KEYS,
    PALETTES: PALETTES,
    isHexColor: isHexColor,
    contrastRatio: contrastRatio,
    deriveCustomTheme: deriveCustomTheme,
    resolveBankTheme: resolveBankTheme,
    slugifyKey: slugifyKey,
    fnv1aHash: fnv1aHash,
    validateAndNormalizeBank: validateAndNormalizeBank,
    listCustomBanks: listCustomBanks,
    getCustomBank: getCustomBank,
    saveCustomBank: saveCustomBank,
    deleteCustomBank: deleteCustomBank,
  };

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.YoujiBankStore = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
