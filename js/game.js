(function (global) {
  'use strict';

  var BOARD_SIZE = 8;
  var DAILY_TARGET = 1000;

  // Katalog bentuk balok seimbang (matriks 1 = isi, 0 = kosong)
  var PIECE_CATALOG = [
    { id: 'dot', color: 1, shape: [[1]] },
    { id: 'h2', color: 2, shape: [[1, 1]] },
    { id: 'v2', color: 2, shape: [[1], [1]] },
    { id: 'h3', color: 0, shape: [[1, 1, 1]] },
    { id: 'v3', color: 0, shape: [[1], [1], [1]] },
    { id: 'h4', color: 3, shape: [[1, 1, 1, 1]] },
    { id: 'v4', color: 3, shape: [[1], [1], [1], [1]] },
    { id: 'sq2', color: 4, shape: [[1, 1], [1, 1]] },
    { id: 'sq3', color: 5, shape: [[1, 1, 1], [1, 1, 1], [1, 1, 1]] },
    { id: 'c2a', color: 6, shape: [[1, 0], [1, 1]] },
    { id: 'c2b', color: 6, shape: [[0, 1], [1, 1]] },
    { id: 'l3a', color: 1, shape: [[1, 0], [1, 0], [1, 1]] },
    { id: 'l3b', color: 1, shape: [[0, 1], [0, 1], [1, 1]] },
    { id: 't3', color: 3, shape: [[1, 1, 1], [0, 1, 0]] },
    { id: 'z3', color: 4, shape: [[1, 1, 0], [0, 1, 1]] },
    { id: 's3', color: 2, shape: [[0, 1, 1], [1, 1, 0]] },
    { id: 'bigL', color: 0, shape: [[1, 0, 0], [1, 0, 0], [1, 1, 1]] }
  ];

  function createEmptyBoard() {
    var board = [];
    for (var r = 0; r < BOARD_SIZE; r++) {
      var row = [];
      for (var c = 0; c < BOARD_SIZE; c++) {
        row.push(-1);
      }
      board.push(row);
    }
    return board;
  }

  function cloneBoard(board) {
    var copy = [];
    for (var r = 0; r < BOARD_SIZE; r++) {
      copy.push(board[r].slice());
    }
    return copy;
  }

  function cloneShape(shape) {
    var out = [];
    for (var r = 0; r < shape.length; r++) {
      out.push(shape[r].slice());
    }
    return out;
  }

  function cloneTray(tray) {
    var out = [];
    for (var i = 0; i < tray.length; i++) {
      if (!tray[i]) {
        out.push(null);
      } else {
        out.push({
          color: tray[i].color,
          shape: cloneShape(tray[i].shape)
        });
      }
    }
    return out;
  }

  function rotateShapeCW(shape) {
    var rows = shape.length;
    var cols = shape[0].length;
    var rotated = [];
    for (var c = 0; c < cols; c++) {
      var newRow = [];
      for (var r = rows - 1; r >= 0; r--) {
        newRow.push(shape[r][c]);
      }
      rotated.push(newRow);
    }
    return rotated;
  }

  function shapesEqual(a, b) {
    if (a.length !== b.length || a[0].length !== b[0].length) {
      return false;
    }
    for (var r = 0; r < a.length; r++) {
      for (var c = 0; c < a[0].length; c++) {
        if (a[r][c] !== b[r][c]) {
          return false;
        }
      }
    }
    return true;
  }

  // PRNG deterministik untuk Mode Tantangan Harian
  function hashDateSeed(dateStr) {
    var hash = 2166136261;
    for (var i = 0; i < dateStr.length; i++) {
      hash ^= dateStr.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function nextSeededInt(seedState) {
    var t = (seedState + 0x6D2B79F5) >>> 0;
    var x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    var val = ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    return { nextSeed: t, value: val };
  }

  function pickTray(mode, seedCursor) {
    var tray = [];
    var cursor = seedCursor || 1;
    for (var i = 0; i < 3; i++) {
      var randVal;
      if (mode === 'daily') {
        var res = nextSeededInt(cursor);
        cursor = res.nextSeed;
        randVal = res.value;
      } else {
        randVal = Math.random();
      }
      var idx = Math.floor(randVal * PIECE_CATALOG.length);
      var template = PIECE_CATALOG[idx];
      tray.push({
        color: template.color,
        shape: cloneShape(template.shape)
      });
    }
    return { tray: tray, nextCursor: cursor };
  }

  function buildDailyStartingBoard(dateStr) {
    var board = createEmptyBoard();
    var cursor = hashDateSeed(dateStr);
    // Letakkan 9 sel awal deterministik yang tersebar rapi sebagai tantangan awal
    var placed = 0;
    var guard = 0;
    while (placed < 9 && guard < 80) {
      guard++;
      var rRes = nextSeededInt(cursor);
      cursor = rRes.nextSeed;
      var cRes = nextSeededInt(cursor);
      cursor = cRes.nextSeed;
      var row = Math.floor(rRes.value * BOARD_SIZE);
      var col = Math.floor(cRes.value * BOARD_SIZE);
      if (board[row][col] === -1) {
        board[row][col] = 5; // Slate blok awal
        placed++;
      }
    }
    return { board: board, seedCursor: cursor };
  }

  function countCells(shape) {
    var count = 0;
    for (var r = 0; r < shape.length; r++) {
      for (var c = 0; c < shape[r].length; c++) {
        if (shape[r][c] === 1) {
          count++;
        }
      }
    }
    return count;
  }

  function canPlace(board, shape, startRow, startCol) {
    if (!shape || startRow < 0 || startCol < 0) {
      return false;
    }
    var rows = shape.length;
    var cols = shape[0].length;
    if (startRow + rows > BOARD_SIZE || startCol + cols > BOARD_SIZE) {
      return false;
    }
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (shape[r][c] === 1 && board[startRow + r][startCol + c] !== -1) {
          return false;
        }
      }
    }
    return true;
  }

  function analyzePlacement(board, piece, startRow, startCol, includeBoardCopy) {
    if (!piece || !canPlace(board, piece.shape, startRow, startCol)) {
      return { valid: false, rowsToClear: [], colsToClear: [] };
    }

    var pRows = piece.shape.length;
    var pCols = piece.shape[0].length;
    var temp = includeBoardCopy ? cloneBoard(board) : null;

    if (temp) {
      for (var r = 0; r < pRows; r++) {
        for (var c = 0; c < pCols; c++) {
          if (piece.shape[r][c] === 1) {
            temp[startRow + r][startCol + c] = piece.color;
          }
        }
      }
    }

    function isFilledAfterMove(rr, cc) {
      if (board[rr][cc] !== -1) {
        return true;
      }
      var pr = rr - startRow;
      var pc = cc - startCol;
      if (pr >= 0 && pr < pRows && pc >= 0 && pc < pCols) {
        return piece.shape[pr][pc] === 1;
      }
      return false;
    }

    var rowsToClear = [];
    for (var rr = 0; rr < BOARD_SIZE; rr++) {
      var fullRow = true;
      for (var cc = 0; cc < BOARD_SIZE; cc++) {
        if (!isFilledAfterMove(rr, cc)) {
          fullRow = false;
          break;
        }
      }
      if (fullRow) {
        rowsToClear.push(rr);
      }
    }

    var colsToClear = [];
    for (var colIdx = 0; colIdx < BOARD_SIZE; colIdx++) {
      var fullCol = true;
      for (var rowIdx = 0; rowIdx < BOARD_SIZE; rowIdx++) {
        if (!isFilledAfterMove(rowIdx, colIdx)) {
          fullCol = false;
          break;
        }
      }
      if (fullCol) {
        colsToClear.push(colIdx);
      }
    }

    return {
      valid: true,
      boardWithPiece: temp,
      rowsToClear: rowsToClear,
      colsToClear: colsToClear
    };
  }

  function pieceFitsAnywhere(board, shape) {
    for (var r = 0; r <= BOARD_SIZE - shape.length; r++) {
      for (var c = 0; c <= BOARD_SIZE - shape[0].length; c++) {
        if (canPlace(board, shape, r, c)) {
          return true;
        }
      }
    }
    return false;
  }

  function hasAnyValidMove(board, tray, canStillRotate) {
    for (var i = 0; i < tray.length; i++) {
      var piece = tray[i];
      if (!piece) {
        continue;
      }
      if (pieceFitsAnywhere(board, piece.shape)) {
        return true;
      }
      if (canStillRotate) {
        var rotated = piece.shape;
        for (var rot = 0; rot < 3; rot++) {
          rotated = rotateShapeCW(rotated);
          if (pieceFitsAnywhere(board, rotated)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function createNewRun(mode, dateStr) {
    var initialBoard;
    var cursor = 1;
    if (mode === 'daily') {
      var dailyInit = buildDailyStartingBoard(dateStr);
      initialBoard = dailyInit.board;
      cursor = dailyInit.seedCursor;
    } else {
      initialBoard = createEmptyBoard();
    }

    var trayRes = pickTray(mode, cursor);
    return {
      mode: mode,
      dateStr: dateStr,
      board: initialBoard,
      tray: trayRes.tray,
      seedCursor: trayRes.nextCursor,
      score: 0,
      lines: 0,
      streak: 0,
      bestCombo: 0,
      undoUsed: false,
      rotateUsed: false,
      undoSnapshot: null,
      dailyGoalReached: false,
      isGameOver: false
    };
  }

  function isValidSavedRun(run, mode, todayStr) {
    if (!run || typeof run !== 'object') {
      return false;
    }
    if (run.mode !== mode || run.isGameOver) {
      return false;
    }
    if (mode === 'daily' && run.dateStr !== todayStr) {
      return false;
    }
    if (!Array.isArray(run.board) || run.board.length !== BOARD_SIZE) {
      return false;
    }
    if (!Array.isArray(run.tray) || run.tray.length !== 3) {
      return false;
    }
    return true;
  }

  function createEngine(storage, audio) {
    var persisted = storage.loadState();
    var currentMode = 'classic';
    var activeRun = null;
    var saveTimer = null;

    audio.setEnabled(persisted.soundEnabled);

    function flushStateNow() {
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      storage.saveState(persisted);
    }

    function persistCurrentRun(immediate) {
      if (currentMode === 'daily') {
        persisted.dailyRun = activeRun;
      } else {
        persisted.classicRun = activeRun;
      }
      if (immediate) {
        flushStateNow();
        return;
      }
      if (saveTimer) {
        clearTimeout(saveTimer);
      }
      saveTimer = setTimeout(function () {
        saveTimer = null;
        storage.saveState(persisted);
      }, 0);
    }

    global.addEventListener('beforeunload', flushStateNow);

    function loadOrStartMode(mode, forceFresh) {
      currentMode = mode === 'daily' ? 'daily' : 'classic';
      var today = storage.getTodayIsoDate();
      var savedRun = currentMode === 'daily' ? persisted.dailyRun : persisted.classicRun;

      if (!forceFresh && isValidSavedRun(savedRun, currentMode, today)) {
        activeRun = savedRun;
      } else {
        activeRun = createNewRun(currentMode, today);
      }
      persistCurrentRun();
      return getSnapshot();
    }

    function placePiece(slotIndex, startRow, startCol) {
      if (!activeRun || activeRun.isGameOver) {
        return { ok: false, reason: 'over' };
      }
      var piece = activeRun.tray[slotIndex];
      if (!piece) {
        return { ok: false, reason: 'empty-slot' };
      }

      var check = analyzePlacement(activeRun.board, piece, startRow, startCol, true);
      if (!check.valid) {
        audio.playInvalid();
        return { ok: false, reason: 'invalid' };
      }

      // Simpan snapshot untuk fitur 1x Undo per ronde
      var snapshot = {
        board: cloneBoard(activeRun.board),
        tray: cloneTray(activeRun.tray),
        seedCursor: activeRun.seedCursor,
        score: activeRun.score,
        lines: activeRun.lines,
        streak: activeRun.streak,
        bestCombo: activeRun.bestCombo
      };

      var nextBoard = check.boardWithPiece;
      var clearedCount = check.rowsToClear.length + check.colsToClear.length;
      var clearedCoords = [];

      if (clearedCount > 0) {
        var mark = {};
        for (var ri = 0; ri < check.rowsToClear.length; ri++) {
          var rowIdx = check.rowsToClear[ri];
          for (var c = 0; c < BOARD_SIZE; c++) {
            mark[rowIdx + ':' + c] = true;
            nextBoard[rowIdx][c] = -1;
          }
        }
        for (var ci = 0; ci < check.colsToClear.length; ci++) {
          var colIdx = check.colsToClear[ci];
          for (var r = 0; r < BOARD_SIZE; r++) {
            mark[r + ':' + colIdx] = true;
            nextBoard[r][colIdx] = -1;
          }
        }
        for (var key in mark) {
          if (Object.prototype.hasOwnProperty.call(mark, key)) {
            var parts = key.split(':');
            clearedCoords.push([Number(parts[0]), Number(parts[1])]);
          }
        }
      }

      var placedCells = [];
      for (var pr = 0; pr < piece.shape.length; pr++) {
        for (var pc = 0; pc < piece.shape[0].length; pc++) {
          if (piece.shape[pr][pc] === 1) {
            placedCells.push([startRow + pr, startCol + pc]);
          }
        }
      }

      var pointsEarned = placedCells.length * 10;
      var nextStreak = clearedCount > 0 ? activeRun.streak + 1 : 0;
      var comboBonus = 0;

      if (clearedCount > 0) {
        var linePoints = clearedCount * 100;
        var multiBonus = clearedCount >= 2 ? (clearedCount - 1) * 80 : 0;
        var streakBonus = nextStreak > 1 ? (nextStreak - 1) * 50 : 0;
        comboBonus = multiBonus + streakBonus;
        pointsEarned += linePoints + comboBonus;
      }

      activeRun.undoSnapshot = snapshot;
      activeRun.board = nextBoard;
      activeRun.tray[slotIndex] = null;
      activeRun.score += pointsEarned;
      activeRun.lines += clearedCount;
      activeRun.streak = nextStreak;

      var moveComboPower = Math.max(clearedCount, nextStreak);
      if (moveComboPower > activeRun.bestCombo) {
        activeRun.bestCombo = moveComboPower;
      }

      // Isi ulang tray jika ketiga slot sudah terpakai
      var trayEmpty = true;
      for (var ti = 0; ti < 3; ti++) {
        if (activeRun.tray[ti] !== null) {
          trayEmpty = false;
          break;
        }
      }
      if (trayEmpty) {
        var refilled = pickTray(currentMode, activeRun.seedCursor);
        activeRun.tray = refilled.tray;
        activeRun.seedCursor = refilled.nextCursor;
      }

      // Perbarui Rekor & Target Harian
      var justAchievedDaily = false;
      if (currentMode === 'classic' && activeRun.score > persisted.bestClassic) {
        persisted.bestClassic = activeRun.score;
      }
      if (currentMode === 'daily') {
        if (activeRun.score > persisted.bestDaily) {
          persisted.bestDaily = activeRun.score;
        }
        if (activeRun.score >= DAILY_TARGET && !activeRun.dailyGoalReached) {
          activeRun.dailyGoalReached = true;
          persisted.dailyCompletedDate = activeRun.dateStr;
          justAchievedDaily = true;
        }
      }

      if (justAchievedDaily) {
        audio.playVictory();
      } else if (clearedCount > 0) {
        audio.playClear(clearedCount, nextStreak);
      } else {
        audio.playPlace();
      }

      // Cek apakah masih ada langkah sah
      var canStillMove = hasAnyValidMove(
        activeRun.board,
        activeRun.tray,
        !activeRun.rotateUsed
      );
      var needsRotateHint = false;
      if (canStillMove && !hasAnyValidMove(activeRun.board, activeRun.tray, false)) {
        needsRotateHint = true;
      }

      var savedSession = null;
      if (!canStillMove) {
        activeRun.isGameOver = true;
        var statusText =
          currentMode === 'daily' && activeRun.dailyGoalReached
            ? 'Target Tercapai'
            : 'Selesai';
        savedSession = storage.addSession({
          mode: currentMode,
          score: activeRun.score,
          lines: activeRun.lines,
          bestCombo: activeRun.bestCombo,
          status: statusText
        });
        audio.playGameOver();
      }

      persistCurrentRun();

      return {
        ok: true,
        pointsEarned: pointsEarned,
        clearedCount: clearedCount,
        streak: nextStreak,
        comboBonus: comboBonus,
        placedCells: placedCells,
        clearedCoords: clearedCoords,
        justAchievedDaily: justAchievedDaily,
        needsRotateHint: needsRotateHint,
        gameOver: activeRun.isGameOver,
        savedSession: savedSession,
        snapshot: getSnapshot()
      };
    }

    function useUndo() {
      if (!activeRun || activeRun.isGameOver || activeRun.undoUsed || !activeRun.undoSnapshot) {
        return { ok: false };
      }
      var snap = activeRun.undoSnapshot;
      activeRun.board = cloneBoard(snap.board);
      activeRun.tray = cloneTray(snap.tray);
      activeRun.seedCursor = snap.seedCursor;
      activeRun.score = snap.score;
      activeRun.lines = snap.lines;
      activeRun.streak = snap.streak;
      activeRun.bestCombo = snap.bestCombo;
      activeRun.undoUsed = true;
      activeRun.undoSnapshot = null;
      persistCurrentRun();
      audio.playUndo();
      return { ok: true, snapshot: getSnapshot() };
    }

    function useRotate(slotIndex) {
      if (!activeRun || activeRun.isGameOver || activeRun.rotateUsed) {
        return { ok: false, reason: 'unavailable' };
      }
      var piece = activeRun.tray[slotIndex];
      if (!piece) {
        return { ok: false, reason: 'empty-slot' };
      }
      var nextShape = rotateShapeCW(piece.shape);
      if (shapesEqual(piece.shape, nextShape)) {
        return { ok: false, reason: 'symmetric' };
      }
      piece.shape = nextShape;
      activeRun.rotateUsed = true;
      persistCurrentRun();
      audio.playRotate();
      return { ok: true, snapshot: getSnapshot() };
    }

    function getSnapshot() {
      var today = storage.getTodayIsoDate();
      return {
        mode: currentMode,
        dateStr: activeRun.dateStr,
        board: activeRun.board,
        tray: activeRun.tray,
        score: activeRun.score,
        bestScore: currentMode === 'daily' ? persisted.bestDaily : persisted.bestClassic,
        lines: activeRun.lines,
        streak: activeRun.streak,
        bestCombo: activeRun.bestCombo,
        undoAvailable: !activeRun.undoUsed && Boolean(activeRun.undoSnapshot) && !activeRun.isGameOver,
        undoQuota: activeRun.undoUsed ? 0 : 1,
        rotateAvailable: !activeRun.rotateUsed && !activeRun.isGameOver,
        rotateQuota: activeRun.rotateUsed ? 0 : 1,
        dailyGoalReached: activeRun.dailyGoalReached || persisted.dailyCompletedDate === today,
        dailyTarget: DAILY_TARGET,
        soundEnabled: persisted.soundEnabled,
        theme: persisted.theme,
        isGameOver: activeRun.isGameOver
      };
    }

    function toggleSound() {
      persisted.soundEnabled = !persisted.soundEnabled;
      audio.setEnabled(persisted.soundEnabled);
      storage.saveState(persisted);
      return persisted.soundEnabled;
    }

    function toggleTheme() {
      persisted.theme = persisted.theme === 'dark' ? 'light' : 'dark';
      storage.saveState(persisted);
      return persisted.theme;
    }

    function resetRecordsAndHistory() {
      persisted = storage.clearHistoryAndRecords();
      return getSnapshot();
    }

    loadOrStartMode('classic', false);

    return {
      BOARD_SIZE: BOARD_SIZE,
      loadOrStartMode: loadOrStartMode,
      analyzePlacement: analyzePlacement,
      placePiece: placePiece,
      useUndo: useUndo,
      useRotate: useRotate,
      getSnapshot: getSnapshot,
      toggleSound: toggleSound,
      toggleTheme: toggleTheme,
      resetRecordsAndHistory: resetRecordsAndHistory
    };
  }

  global.SlateGridGame = {
    BOARD_SIZE: BOARD_SIZE,
    DAILY_TARGET: DAILY_TARGET,
    createEngine: createEngine
  };
})(window);
