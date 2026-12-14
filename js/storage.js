(function (global) {
  'use strict';

  var SESSIONS_KEY = 'SlateGridSessions';
  var STATE_KEY = 'SlateGridState';

  // Pemetaan indeks kolom baku agar pembacaan baris stabil dan anti-bug
  var COL = Object.freeze({
    ID: 0,
    TANGGAL: 1,
    MODE: 2,
    SKOR: 3,
    GARIS: 4,
    COMBO: 5,
    STATUS: 6
  });

  function sanitizeText(value, maxLen) {
    var limit = typeof maxLen === 'number' ? maxLen : 64;
    var text = String(value == null ? '' : value);
    return text.replace(/[<>]/g, '').trim().slice(0, limit);
  }

  function padNumber(num, size) {
    var str = String(Math.max(0, Math.floor(num)));
    while (str.length < size) {
      str = '0' + str;
    }
    return str;
  }

  function getTodayIsoDate() {
    var now = new Date();
    return (
      now.getFullYear() +
      '-' +
      padNumber(now.getMonth() + 1, 2) +
      '-' +
      padNumber(now.getDate(), 2)
    );
  }

  function getTodayCompactDate() {
    var now = new Date();
    return (
      String(now.getFullYear()) +
      padNumber(now.getMonth() + 1, 2) +
      padNumber(now.getDate(), 2)
    );
  }

  function getFormattedTimestamp() {
    var now = new Date();
    return (
      getTodayIsoDate() +
      ' ' +
      padNumber(now.getHours(), 2) +
      ':' +
      padNumber(now.getMinutes(), 2)
    );
  }

  function safeParse(raw, fallback) {
    if (!raw || typeof raw !== 'string') {
      return fallback;
    }
    try {
      var parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (err) {
      return fallback;
    }
  }

  function isValidSessionRow(row) {
    return (
      Array.isArray(row) &&
      row.length >= 7 &&
      typeof row[COL.ID] === 'string' &&
      typeof row[COL.TANGGAL] === 'string' &&
      typeof row[COL.MODE] === 'string' &&
      typeof row[COL.SKOR] === 'number'
    );
  }

  function readAllSessions() {
    var raw = null;
    try {
      raw = global.localStorage.getItem(SESSIONS_KEY);
    } catch (err) {
      return [];
    }
    var list = safeParse(raw, []);
    if (!Array.isArray(list)) {
      return [];
    }
    var clean = [];
    for (var i = 0; i < list.length; i++) {
      if (isValidSessionRow(list[i])) {
        clean.push(list[i]);
      }
    }
    return clean;
  }

  function writeAllSessions(rows) {
    try {
      global.localStorage.setItem(SESSIONS_KEY, JSON.stringify(rows));
    } catch (err) {
      // Abaikan jika kuota storage penuh
    }
  }

  // Generator Kode Unik Sekuensial Anti-Tabrakan: SG-YYYYMMDD-XXX berbasis MAX + 1
  function generateNextSessionId(existingRows) {
    var prefix = 'SG-' + getTodayCompactDate() + '-';
    var maxSeq = 0;
    for (var i = 0; i < existingRows.length; i++) {
      var id = String(existingRows[i][COL.ID] || '');
      if (id.indexOf(prefix) === 0) {
        var suffix = id.slice(prefix.length);
        var num = parseInt(suffix, 10);
        if (!isNaN(num) && num > maxSeq) {
          maxSeq = num;
        }
      }
    }
    return prefix + padNumber(maxSeq + 1, 3);
  }

  function addSession(payload) {
    var rows = readAllSessions();
    var nextId = generateNextSessionId(rows);
    var modeLabel = payload && payload.mode === 'daily' ? 'Harian' : 'Klasik';
    var scoreVal = Math.max(0, Math.floor(Number(payload && payload.score) || 0));
    var linesVal = Math.max(0, Math.floor(Number(payload && payload.lines) || 0));
    var comboVal = Math.max(0, Math.floor(Number(payload && payload.bestCombo) || 0));
    var statusLabel = sanitizeText(
      (payload && payload.status) || 'Selesai',
      28
    );

    var newRow = [
      nextId,
      getFormattedTimestamp(),
      modeLabel,
      scoreVal,
      linesVal,
      comboVal,
      statusLabel
    ];

    // Simpan terbaru di awal agar urutan kronologis cepat diakses
    rows.unshift(newRow);
    // Batasi maksimal 250 sesi agar localStorage tetap ringan
    if (rows.length > 250) {
      rows = rows.slice(0, 250);
    }
    writeAllSessions(rows);
    return newRow;
  }

  // Search, Filter, & Pagination (Limit & Offset) di layer data
  function querySessions(options) {
    var opts = options || {};
    var search = sanitizeText(opts.search || '', 40).toLowerCase();
    var modeFilter = sanitizeText(opts.mode || 'Semua', 20);
    var limit = Math.max(1, Math.min(50, Math.floor(Number(opts.limit) || 6)));
    var offset = Math.max(0, Math.floor(Number(opts.offset) || 0));

    var all = readAllSessions();
    var totalScoreSum = 0;
    var totalLinesSum = 0;
    for (var k = 0; k < all.length; k++) {
      totalScoreSum += Number(all[k][COL.SKOR]) || 0;
      totalLinesSum += Number(all[k][COL.GARIS]) || 0;
    }

    var filtered = [];
    for (var i = 0; i < all.length; i++) {
      var row = all[i];
      var rowMode = String(row[COL.MODE]);
      if (modeFilter !== 'Semua' && rowMode !== modeFilter) {
        continue;
      }
      if (search) {
        var haystack = (
          String(row[COL.ID]) +
          ' ' +
          String(row[COL.TANGGAL]) +
          ' ' +
          String(row[COL.STATUS])
        ).toLowerCase();
        if (haystack.indexOf(search) === -1) {
          continue;
        }
      }
      filtered.push(row);
    }

    var pageItems = filtered.slice(offset, offset + limit);

    return {
      items: pageItems,
      totalFiltered: filtered.length,
      summary: {
        totalSessions: all.length,
        avgScore: all.length > 0 ? Math.round(totalScoreSum / all.length) : 0,
        totalLines: totalLinesSum
      }
    };
  }

  function defaultState() {
    return {
      bestClassic: 0,
      bestDaily: 0,
      dailyCompletedDate: '',
      soundEnabled: true,
      theme: 'light',
      classicRun: null,
      dailyRun: null
    };
  }

  function loadState() {
    var raw = null;
    try {
      raw = global.localStorage.getItem(STATE_KEY);
    } catch (err) {
      return defaultState();
    }
    var parsed = safeParse(raw, null);
    if (!parsed || typeof parsed !== 'object') {
      return defaultState();
    }
    var base = defaultState();
    base.bestClassic = Math.max(0, Math.floor(Number(parsed.bestClassic) || 0));
    base.bestDaily = Math.max(0, Math.floor(Number(parsed.bestDaily) || 0));
    base.dailyCompletedDate = sanitizeText(parsed.dailyCompletedDate || '', 16);
    base.soundEnabled = parsed.soundEnabled !== false;
    base.theme = parsed.theme === 'dark' ? 'dark' : 'light';
    base.classicRun = parsed.classicRun && typeof parsed.classicRun === 'object' ? parsed.classicRun : null;
    base.dailyRun = parsed.dailyRun && typeof parsed.dailyRun === 'object' ? parsed.dailyRun : null;
    return base;
  }

  function saveState(nextState) {
    try {
      global.localStorage.setItem(STATE_KEY, JSON.stringify(nextState));
    } catch (err) {
      // Abaikan jika penyimpanan diblokir
    }
  }

  function clearHistoryAndRecords() {
    writeAllSessions([]);
    var state = loadState();
    state.bestClassic = 0;
    state.bestDaily = 0;
    state.dailyCompletedDate = '';
    saveState(state);
    return state;
  }

  global.SlateGridStorage = {
    COL: COL,
    getTodayIsoDate: getTodayIsoDate,
    addSession: addSession,
    querySessions: querySessions,
    loadState: loadState,
    saveState: saveState,
    clearHistoryAndRecords: clearHistoryAndRecords
  };
})(window);
