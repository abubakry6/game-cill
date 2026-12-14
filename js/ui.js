(function (global) {
  'use strict';

  var PAGE_LIMIT = 6;

  function initApp() {
    var storage = global.SlateGridStorage;
    var audio = global.SlateGridAudio;
    var engine = global.SlateGridGame.createEngine(storage, audio);
    var COL = storage.COL;

    // Referensi Elemen UI
    var tabButtons = document.querySelectorAll('.nav-tab');
    var brandHome = document.getElementById('brandHome');
    var arenaView = document.getElementById('arenaView');
    var historyView = document.getElementById('historyView');

    var moreMenuBtn = document.getElementById('moreMenuBtn');
    var moreDropdown = document.getElementById('moreDropdown');
    var menuHowToBtn = document.getElementById('menuHowToBtn');
    var menuSoundBtn = document.getElementById('menuSoundBtn');
    var menuThemeBtn = document.getElementById('menuThemeBtn');
    var menuResetHistoryBtn = document.getElementById('menuResetHistoryBtn');
    var soundStatusPill = document.getElementById('soundStatusPill');
    var themeStatusPill = document.getElementById('themeStatusPill');

    var dailyBanner = document.getElementById('dailyBanner');
    var dailyDateBadge = document.getElementById('dailyDateBadge');
    var dailyBannerText = document.getElementById('dailyBannerText');
    var dailyStatusChip = document.getElementById('dailyStatusChip');

    var metricScore = document.getElementById('metricScore');
    var metricBestLabel = document.getElementById('metricBestLabel');
    var metricBest = document.getElementById('metricBest');
    var metricThirdLabel = document.getElementById('metricThirdLabel');
    var metricThirdValue = document.getElementById('metricThirdValue');

    var comboCallout = document.getElementById('comboCallout');
    var gameBoardEl = document.getElementById('gameBoard');
    var blockTrayEl = document.getElementById('blockTray');
    var trayHintEl = document.getElementById('trayHint');

    var undoBtn = document.getElementById('undoBtn');
    var undoQuotaEl = document.getElementById('undoQuota');
    var rotateBtn = document.getElementById('rotateBtn');
    var rotateQuotaEl = document.getElementById('rotateQuota');
    var restartBtn = document.getElementById('restartBtn');

    var statTotalSessions = document.getElementById('statTotalSessions');
    var statAvgScore = document.getElementById('statAvgScore');
    var statTotalLines = document.getElementById('statTotalLines');
    var historySearch = document.getElementById('historySearch');
    var historyFilter = document.getElementById('historyFilter');
    var refreshHistoryBtn = document.getElementById('refreshHistoryBtn');
    var historyTableBody = document.getElementById('historyTableBody');
    var historyEmptyState = document.getElementById('historyEmptyState');
    var historyEmptyText = document.getElementById('historyEmptyText');
    var historyPagination = document.getElementById('historyPagination');
    var prevPageBtn = document.getElementById('prevPageBtn');
    var nextPageBtn = document.getElementById('nextPageBtn');
    var paginationInfo = document.getElementById('paginationInfo');

    var dragGhost = document.getElementById('dragGhost');
    var gameOverModal = document.getElementById('gameOverModal');
    var gameOverTitle = document.getElementById('gameOverTitle');
    var gameOverSubtitle = document.getElementById('gameOverSubtitle');
    var summaryScore = document.getElementById('summaryScore');
    var summaryLines = document.getElementById('summaryLines');
    var summaryCombo = document.getElementById('summaryCombo');
    var summarySessionId = document.getElementById('summarySessionId');
    var viewHistoryFromModalBtn = document.getElementById('viewHistoryFromModalBtn');
    var playAgainBtn = document.getElementById('playAgainBtn');

    var howToModal = document.getElementById('howToModal');
    var closeHowToBtn = document.getElementById('closeHowToBtn');
    var gotItBtn = document.getElementById('gotItBtn');

    var resetModal = document.getElementById('resetModal');
    var cancelResetBtn = document.getElementById('cancelResetBtn');
    var confirmResetBtn = document.getElementById('confirmResetBtn');

    var toastEl = document.getElementById('toast');

    // State Antarmuka & In-Memory Cache Riwayat
    var activeTab = 'classic';
    var selectedSlot = null;
    var boardCells = [];
    var renderedBoard = [];
    var justPlacedCells = [];
    var activePreviewCells = [];
    var lastPreviewKey = '';
    var toastTimer = null;
    var calloutTimer = null;

    var historyQuery = {
      search: '',
      mode: 'Semua',
      offset: 0
    };
    var historyCache = {};

    var dragState = {
      active: false,
      dragging: false,
      slotIndex: -1,
      pointerId: null,
      pointerType: 'mouse',
      startX: 0,
      startY: 0,
      pendingX: 0,
      pendingY: 0,
      rafId: 0,
      targetRow: -1,
      targetCol: -1,
      geom: null,
      piece: null
    };

    function showToast(message) {
      toastEl.textContent = message;
      toastEl.hidden = false;
      if (toastTimer) {
        clearTimeout(toastTimer);
      }
      toastTimer = setTimeout(function () {
        toastEl.hidden = true;
      }, 2400);
    }

    function showCallout(text) {
      comboCallout.textContent = text;
      comboCallout.hidden = false;
      comboCallout.style.animation = 'none';
      // Paksa reflow agar animasi dapat diputar ulang
      void comboCallout.offsetWidth;
      comboCallout.style.animation = '';
      if (calloutTimer) {
        clearTimeout(calloutTimer);
      }
      calloutTimer = setTimeout(function () {
        comboCallout.hidden = true;
      }, 950);
    }

    function applyTheme(theme) {
      if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        themeStatusPill.textContent = 'Aktif';
      } else {
        document.documentElement.removeAttribute('data-theme');
        themeStatusPill.textContent = 'Mati';
      }
    }

    function updateSoundPill(isOn) {
      soundStatusPill.textContent = isOn ? 'Aktif' : 'Mati';
    }

    function buildBoardGrid() {
      gameBoardEl.innerHTML = '';
      boardCells = [];
      renderedBoard = [];
      justPlacedCells = [];
      activePreviewCells = [];
      lastPreviewKey = '';
      for (var r = 0; r < engine.BOARD_SIZE; r++) {
        var rowArr = [];
        var valArr = [];
        for (var c = 0; c < engine.BOARD_SIZE; c++) {
          var cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'board-cell';
          cell.setAttribute('role', 'gridcell');
          cell.setAttribute('aria-label', 'Baris ' + (r + 1) + ' Kolom ' + (c + 1));
          cell.dataset.row = String(r);
          cell.dataset.col = String(c);
          rowArr.push(cell);
          valArr.push(-1);
          gameBoardEl.appendChild(cell);
        }
        boardCells.push(rowArr);
        renderedBoard.push(valArr);
      }
    }

    function clearBoardPreviews() {
      lastPreviewKey = '';
      if (activePreviewCells.length === 0) {
        return;
      }
      for (var i = 0; i < activePreviewCells.length; i++) {
        activePreviewCells[i].classList.remove('is-preview-valid', 'is-preview-invalid', 'is-line-hint');
      }
      activePreviewCells = [];
    }

    function previewPlacementAt(slotIndex, startRow, startCol) {
      if (slotIndex == null || slotIndex < 0) {
        clearBoardPreviews();
        return;
      }
      var nextKey = slotIndex + ':' + startRow + ':' + startCol;
      if (nextKey === lastPreviewKey) {
        return;
      }
      clearBoardPreviews();
      lastPreviewKey = nextKey;

      var snap = engine.getSnapshot();
      var piece = snap.tray[slotIndex];
      if (!piece) {
        return;
      }
      var analysis = engine.analyzePlacement(snap.board, piece, startRow, startCol, false);
      var previewClass = analysis.valid ? 'is-preview-valid' : 'is-preview-invalid';

      for (var r = 0; r < piece.shape.length; r++) {
        for (var c = 0; c < piece.shape[0].length; c++) {
          if (piece.shape[r][c] === 1) {
            var tr = startRow + r;
            var tc = startCol + c;
            if (tr >= 0 && tr < engine.BOARD_SIZE && tc >= 0 && tc < engine.BOARD_SIZE) {
              var targetCell = boardCells[tr][tc];
              targetCell.classList.add(previewClass);
              activePreviewCells.push(targetCell);
            }
          }
        }
      }

      if (analysis.valid) {
        for (var ri = 0; ri < analysis.rowsToClear.length; ri++) {
          var rowIdx = analysis.rowsToClear[ri];
          for (var col = 0; col < engine.BOARD_SIZE; col++) {
            var rCell = boardCells[rowIdx][col];
            rCell.classList.add('is-line-hint');
            activePreviewCells.push(rCell);
          }
        }
        for (var ci = 0; ci < analysis.colsToClear.length; ci++) {
          var colIdx = analysis.colsToClear[ci];
          for (var row = 0; row < engine.BOARD_SIZE; row++) {
            var cCell = boardCells[row][colIdx];
            cCell.classList.add('is-line-hint');
            activePreviewCells.push(cCell);
          }
        }
      }
    }

    function renderBoard(board, placedCoords) {
      for (var ji = 0; ji < justPlacedCells.length; ji++) {
        justPlacedCells[ji].classList.remove('is-just-placed');
      }
      justPlacedCells = [];

      var placedMap = {};
      if (placedCoords) {
        for (var i = 0; i < placedCoords.length; i++) {
          placedMap[placedCoords[i][0] + ':' + placedCoords[i][1]] = true;
        }
      }

      for (var r = 0; r < engine.BOARD_SIZE; r++) {
        for (var c = 0; c < engine.BOARD_SIZE; c++) {
          var val = board[r][c];
          var isPlaced = Boolean(placedMap[r + ':' + c]);
          var el = boardCells[r][c];

          if (renderedBoard[r][c] !== val) {
            renderedBoard[r][c] = val;
            el.className = val >= 0 ? 'board-cell is-filled block-color-' + val : 'board-cell';
          }
          if (isPlaced && val >= 0) {
            el.classList.add('is-just-placed');
            justPlacedCells.push(el);
          }
        }
      }
    }

    function renderMiniShape(piece) {
      var grid = document.createElement('div');
      grid.className = 'mini-shape';
      var cols = piece.shape[0].length;
      grid.style.gridTemplateColumns = 'repeat(' + cols + ', 15px)';

      for (var r = 0; r < piece.shape.length; r++) {
        for (var c = 0; c < cols; c++) {
          var cell = document.createElement('span');
          cell.className = 'mini-cell';
          if (piece.shape[r][c] === 1) {
            cell.classList.add('is-solid', 'block-color-' + piece.color);
          }
          grid.appendChild(cell);
        }
      }
      return grid;
    }

    function renderTray(snap) {
      blockTrayEl.innerHTML = '';
      for (var i = 0; i < 3; i++) {
        var piece = snap.tray[i];
        var slotBtn = document.createElement('div');
        slotBtn.className = 'tray-slot';
        slotBtn.setAttribute('role', 'button');
        slotBtn.setAttribute('tabindex', piece ? '0' : '-1');
        slotBtn.dataset.slot = String(i);

        if (!piece) {
          slotBtn.classList.add('is-empty');
          slotBtn.setAttribute('aria-label', 'Slot ' + (i + 1) + ' kosong');
        } else {
          slotBtn.setAttribute('aria-label', 'Balok slot ' + (i + 1));
          if (selectedSlot === i) {
            slotBtn.classList.add('is-selected');
          }
          slotBtn.appendChild(renderMiniShape(piece));
        }
        blockTrayEl.appendChild(slotBtn);
      }

      if (selectedSlot !== null && snap.tray[selectedSlot]) {
        trayHintEl.textContent = 'Balok dipilih — ketuk sel papan untuk menaruh, atau tekan Putar 90°.';
      } else {
        trayHintEl.textContent = 'Tarik balok ke papan, atau ketuk balok lalu ketuk sel tujuan.';
      }
    }

    function renderMetrics(snap) {
      metricScore.textContent = snap.score.toLocaleString('id-ID');
      metricBest.textContent = snap.bestScore.toLocaleString('id-ID');

      if (snap.mode === 'daily') {
        dailyBanner.hidden = false;
        dailyDateBadge.textContent = 'Tantangan ' + snap.dateStr;
        metricBestLabel.textContent = 'Rekor Harian';
        metricThirdLabel.textContent = 'Target Harian';
        metricThirdValue.textContent = Math.min(100, Math.round((snap.score / snap.dailyTarget) * 100)) + '%';

        if (snap.dailyGoalReached) {
          dailyStatusChip.textContent = 'Target Tercapai';
          dailyStatusChip.classList.add('is-done');
          dailyBannerText.textContent = 'Luar biasa! Target 1.000 poin hari ini sudah tercapai.';
        } else {
          dailyStatusChip.textContent = 'Belum Selesai';
          dailyStatusChip.classList.remove('is-done');
          dailyBannerText.textContent = 'Capai target 1.000 poin dari papan awal hari ini.';
        }
      } else {
        dailyBanner.hidden = true;
        metricBestLabel.textContent = 'Rekor Terbaik';
        metricThirdLabel.textContent = 'Streak Combo';
        metricThirdValue.textContent = snap.streak + '×';
      }

      undoQuotaEl.textContent = String(snap.undoQuota);
      rotateQuotaEl.textContent = String(snap.rotateQuota);
      undoBtn.disabled = !snap.undoAvailable;
      rotateBtn.disabled = !snap.rotateAvailable;
    }

    function renderArena(placedCoords) {
      var snap = engine.getSnapshot();
      applyTheme(snap.theme);
      updateSoundPill(snap.soundEnabled);
      if (selectedSlot !== null && !snap.tray[selectedSlot]) {
        selectedSlot = null;
      }
      renderMetrics(snap);
      renderBoard(snap.board, placedCoords);
      renderTray(snap);
    }

    function handlePlacementOutcome(result) {
      if (!result.ok) {
        return;
      }
      selectedSlot = null;
      clearBoardPreviews();
      renderArena(result.placedCells);

      if (result.clearedCount > 0) {
        var msg = '+' + result.pointsEarned + ' poin';
        if (result.clearedCount >= 2) {
          msg += ' · Multi ' + result.clearedCount + '×';
        }
        if (result.streak >= 2) {
          msg += ' · Streak ' + result.streak + '×';
        }
        showCallout(msg);
      }

      if (result.justAchievedDaily) {
        showToast('Target Tantangan Harian 1.000 poin tercapai!');
      } else if (result.needsRotateHint && !result.gameOver) {
        showToast('Posisi sempit! Coba gunakan Putar 90° pada balok.');
      }

      if (result.gameOver) {
        // Invalidasi cache riwayat karena sesi baru baru saja tercatat
        historyCache = {};
        openGameOverModal(result.snapshot, result.savedSession);
      }
    }

    function openGameOverModal(snap, savedSession) {
      var isDailyDone = snap.mode === 'daily' && snap.dailyGoalReached;
      gameOverTitle.textContent = isDailyDone ? 'Tantangan Harian Selesai' : 'Ronde Selesai';
      gameOverSubtitle.textContent =
        snap.score >= snap.bestScore && snap.score > 0
          ? 'Selamat! Anda mencetak rekor baru pada sesi ini.'
          : 'Tidak ada lagi balok yang muat di papan 8×8.';

      summaryScore.textContent = snap.score.toLocaleString('id-ID');
      summaryLines.textContent = String(snap.lines);
      summaryCombo.textContent = snap.bestCombo + '×';
      summarySessionId.textContent = savedSession
        ? 'ID Sesi Tercatat: ' + savedSession[COL.ID]
        : 'ID Sesi Tercatat';
      gameOverModal.hidden = false;
    }

    // Riwayat & Client-Side In-Memory Caching
    function getHistoryCacheKey() {
      return historyQuery.search + '|' + historyQuery.mode + '|' + historyQuery.offset;
    }

    function fetchHistoryData(forceRefresh) {
      var key = getHistoryCacheKey();
      if (!forceRefresh && historyCache[key]) {
        return historyCache[key];
      }
      var res = storage.querySessions({
        search: historyQuery.search,
        mode: historyQuery.mode,
        limit: PAGE_LIMIT,
        offset: historyQuery.offset
      });
      historyCache[key] = res;
      return res;
    }

    function renderHistoryView(forceRefresh) {
      var data = fetchHistoryData(forceRefresh);

      statTotalSessions.textContent = String(data.summary.totalSessions);
      statAvgScore.textContent = data.summary.avgScore.toLocaleString('id-ID');
      statTotalLines.textContent = String(data.summary.totalLines);

      historyTableBody.innerHTML = '';

      if (data.items.length === 0) {
        historyEmptyState.hidden = false;
        historyEmptyText.textContent =
          data.summary.totalSessions === 0
            ? 'Belum ada riwayat permainan. Selesaikan satu ronde untuk mencatat skor pertama Anda!'
            : 'Tidak ada riwayat yang cocok dengan pencarian atau filter saat ini.';
        historyPagination.hidden = true;
        return;
      }

      historyEmptyState.hidden = true;

      for (var i = 0; i < data.items.length; i++) {
        var row = data.items[i];
        var tr = document.createElement('tr');

        var tdId = document.createElement('td');
        var idSpan = document.createElement('span');
        idSpan.className = 'cell-id';
        idSpan.textContent = String(row[COL.ID]);
        var dateSpan = document.createElement('span');
        dateSpan.className = 'cell-date';
        dateSpan.textContent = String(row[COL.TANGGAL]);
        tdId.appendChild(idSpan);
        tdId.appendChild(dateSpan);

        var tdMode = document.createElement('td');
        tdMode.textContent = String(row[COL.MODE]);

        var tdScore = document.createElement('td');
        tdScore.textContent = Number(row[COL.SKOR]).toLocaleString('id-ID');

        var tdLines = document.createElement('td');
        tdLines.textContent = row[COL.GARIS] + ' grs / ' + row[COL.COMBO] + '×';

        var tdStatus = document.createElement('td');
        var badge = document.createElement('span');
        var statusStr = String(row[COL.STATUS]);
        badge.className = 'status-badge';
        if (statusStr === 'Target Tercapai') {
          badge.classList.add('is-success');
        }
        badge.textContent = statusStr;
        tdStatus.appendChild(badge);

        tr.appendChild(tdId);
        tr.appendChild(tdMode);
        tr.appendChild(tdScore);
        tr.appendChild(tdLines);
        tr.appendChild(tdStatus);
        historyTableBody.appendChild(tr);
      }

      var totalPages = Math.max(1, Math.ceil(data.totalFiltered / PAGE_LIMIT));
      var currentPage = Math.floor(historyQuery.offset / PAGE_LIMIT) + 1;

      historyPagination.hidden = totalPages <= 1;
      paginationInfo.textContent = 'Halaman ' + currentPage + ' dari ' + totalPages;
      prevPageBtn.disabled = currentPage <= 1;
      nextPageBtn.disabled = currentPage >= totalPages;
    }

    function switchTab(nextTab) {
      activeTab = nextTab;
      selectedSlot = null;
      clearBoardPreviews();

      for (var i = 0; i < tabButtons.length; i++) {
        var btn = tabButtons[i];
        btn.classList.toggle('is-active', btn.dataset.tab === nextTab);
      }

      if (nextTab === 'history') {
        arenaView.hidden = true;
        historyView.hidden = false;
        renderHistoryView(false);
      } else {
        historyView.hidden = true;
        arenaView.hidden = false;
        engine.loadOrStartMode(nextTab, false);
        renderArena();
      }
    }

    // Drag & Drop via Pointer Events (Responsif Sentuhan HP & Mouse PC)
    function measureBoardGeometry() {
      var firstCell = boardCells[0][0];
      var secondCell = boardCells[0][1];
      var rect1 = firstCell.getBoundingClientRect();
      var rect2 = secondCell.getBoundingClientRect();
      var cellSize = rect1.width;
      var gapSize = Math.max(2, rect2.left - rect1.right);
      return {
        boardRect: gameBoardEl.getBoundingClientRect(),
        cellSize: cellSize,
        gapSize: gapSize
      };
    }

    function buildGhostForPiece(piece, cellSize, gapSize) {
      dragGhost.innerHTML = '';
      var cols = piece.shape[0].length;
      dragGhost.style.gridTemplateColumns = 'repeat(' + cols + ', ' + cellSize + 'px)';
      dragGhost.style.gap = gapSize + 'px';

      for (var r = 0; r < piece.shape.length; r++) {
        for (var c = 0; c < cols; c++) {
          var cell = document.createElement('div');
          cell.className = 'ghost-cell';
          cell.style.width = cellSize + 'px';
          cell.style.height = cellSize + 'px';
          if (piece.shape[r][c] === 1) {
            cell.classList.add('is-solid', 'block-color-' + piece.color);
          }
          dragGhost.appendChild(cell);
        }
      }
    }

    function updateDragPosition(clientX, clientY) {
      var piece = dragState.piece;
      var geom = dragState.geom;
      if (!piece || !geom) {
        return;
      }

      var touchOffsetY = dragState.pointerType === 'touch' ? -56 : 0;
      var cols = piece.shape[0].length;
      var rows = piece.shape.length;
      var ghostWidth = cols * geom.cellSize + (cols - 1) * geom.gapSize;
      var ghostHeight = rows * geom.cellSize + (rows - 1) * geom.gapSize;

      var left = clientX - ghostWidth / 2;
      var top = clientY + touchOffsetY - ghostHeight / 2;

      dragGhost.style.transform = 'translate3d(' + left + 'px, ' + top + 'px, 0)';

      // Hitung posisi sel papan terdekat dari geometri yang sudah di-cache
      var step = geom.cellSize + geom.gapSize;
      var pad = 6;
      var firstCenterX = left + geom.cellSize / 2;
      var firstCenterY = top + geom.cellSize / 2;

      var col = Math.round((firstCenterX - geom.boardRect.left - pad - geom.cellSize / 2) / step);
      var row = Math.round((firstCenterY - geom.boardRect.top - pad - geom.cellSize / 2) / step);

      if (
        row >= -1 &&
        row < engine.BOARD_SIZE &&
        col >= -1 &&
        col < engine.BOARD_SIZE
      ) {
        dragState.targetRow = row;
        dragState.targetCol = col;
        previewPlacementAt(dragState.slotIndex, row, col);
      } else {
        dragState.targetRow = -1;
        dragState.targetCol = -1;
        clearBoardPreviews();
      }
    }

    function endDrag(cancelled) {
      if (!dragState.active) {
        return;
      }
      if (dragState.rafId) {
        cancelAnimationFrame(dragState.rafId);
        dragState.rafId = 0;
        if (dragState.dragging && !cancelled) {
          updateDragPosition(dragState.pendingX, dragState.pendingY);
        }
      }
      var wasDragging = dragState.dragging;
      var slotIndex = dragState.slotIndex;
      var targetRow = dragState.targetRow;
      var targetCol = dragState.targetCol;

      var slotEl = blockTrayEl.querySelector('[data-slot="' + slotIndex + '"]');
      if (slotEl) {
        slotEl.classList.remove('is-dragging');
      }

      dragGhost.hidden = true;
      dragState.active = false;
      dragState.dragging = false;
      dragState.pointerId = null;
      dragState.geom = null;
      dragState.piece = null;
      clearBoardPreviews();

      if (cancelled) {
        return;
      }

      if (wasDragging) {
        if (targetRow >= 0 && targetCol >= 0) {
          var res = engine.placePiece(slotIndex, targetRow, targetCol);
          handlePlacementOutcome(res);
        }
      } else {
        // Ketukan singkat: toggle pilih slot (Tap-to-Place)
        audio.playSelect();
        selectedSlot = selectedSlot === slotIndex ? null : slotIndex;
        renderTray(engine.getSnapshot());
      }
    }

    blockTrayEl.addEventListener('pointerdown', function (e) {
      audio.unlock();
      var slotEl = e.target.closest('.tray-slot');
      if (!slotEl || slotEl.classList.contains('is-empty')) {
        return;
      }
      var slotIndex = Number(slotEl.dataset.slot);
      var snap = engine.getSnapshot();
      var piece = snap.tray[slotIndex];
      if (!piece || snap.isGameOver) {
        return;
      }

      dragState.active = true;
      dragState.dragging = false;
      dragState.slotIndex = slotIndex;
      dragState.pointerId = e.pointerId;
      dragState.pointerType = e.pointerType || 'mouse';
      dragState.startX = e.clientX;
      dragState.startY = e.clientY;
      dragState.pendingX = e.clientX;
      dragState.pendingY = e.clientY;
      dragState.rafId = 0;
      dragState.targetRow = -1;
      dragState.targetCol = -1;
      dragState.geom = measureBoardGeometry();
      dragState.piece = piece;
    });

    global.addEventListener('pointermove', function (e) {
      if (!dragState.active || e.pointerId !== dragState.pointerId) {
        return;
      }
      dragState.pendingX = e.clientX;
      dragState.pendingY = e.clientY;

      if (!dragState.dragging) {
        var dx = e.clientX - dragState.startX;
        var dy = e.clientY - dragState.startY;
        if (Math.hypot(dx, dy) <= 8) {
          return;
        }
        dragState.dragging = true;
        var slotEl = blockTrayEl.querySelector('[data-slot="' + dragState.slotIndex + '"]');
        if (slotEl) {
          slotEl.classList.add('is-dragging');
        }
        buildGhostForPiece(dragState.piece, dragState.geom.cellSize, dragState.geom.gapSize);
        dragGhost.hidden = false;
        updateDragPosition(dragState.pendingX, dragState.pendingY);
        return;
      }

      if (!dragState.rafId) {
        dragState.rafId = requestAnimationFrame(function () {
          dragState.rafId = 0;
          if (dragState.dragging) {
            updateDragPosition(dragState.pendingX, dragState.pendingY);
          }
        });
      }
    });

    global.addEventListener('resize', function () {
      if (dragState.active) {
        dragState.geom = measureBoardGeometry();
      }
    }, { passive: true });

    global.addEventListener('scroll', function () {
      if (dragState.active) {
        dragState.geom = measureBoardGeometry();
      }
    }, { passive: true });

    global.addEventListener('pointerup', function (e) {
      if (dragState.active && e.pointerId === dragState.pointerId) {
        endDrag(false);
      }
    });

    global.addEventListener('pointercancel', function (e) {
      if (dragState.active && e.pointerId === dragState.pointerId) {
        endDrag(true);
      }
    });

    // Interaksi Klik / Tap-to-Place pada Papan 8x8
    gameBoardEl.addEventListener('mouseover', function (e) {
      if (dragState.dragging || selectedSlot === null) {
        return;
      }
      var cellEl = e.target.closest('.board-cell');
      if (!cellEl) {
        return;
      }
      previewPlacementAt(selectedSlot, Number(cellEl.dataset.row), Number(cellEl.dataset.col));
    });

    gameBoardEl.addEventListener('mouseleave', function () {
      if (!dragState.dragging) {
        clearBoardPreviews();
      }
    });

    gameBoardEl.addEventListener('click', function (e) {
      if (selectedSlot === null) {
        return;
      }
      var cellEl = e.target.closest('.board-cell');
      if (!cellEl) {
        return;
      }
      var res = engine.placePiece(
        selectedSlot,
        Number(cellEl.dataset.row),
        Number(cellEl.dataset.col)
      );
      handlePlacementOutcome(res);
    });

    // Tombol Taktis
    undoBtn.addEventListener('click', function () {
      var res = engine.useUndo();
      if (res.ok) {
        selectedSlot = null;
        clearBoardPreviews();
        renderArena();
        showToast('Langkah terakhir dibatalkan.');
      }
    });

    rotateBtn.addEventListener('click', function () {
      var snap = engine.getSnapshot();
      var targetSlot = selectedSlot;
      if (targetSlot === null || !snap.tray[targetSlot]) {
        for (var i = 0; i < 3; i++) {
          if (snap.tray[i]) {
            targetSlot = i;
            break;
          }
        }
      }
      if (targetSlot === null) {
        return;
      }
      var res = engine.useRotate(targetSlot);
      if (res.ok) {
        selectedSlot = targetSlot;
        renderArena();
        showToast('Balok diputar 90° searah jarum jam.');
      } else if (res.reason === 'symmetric') {
        showToast('Balok ini simetris, tidak perlu diputar!');
      }
    });

    restartBtn.addEventListener('click', function () {
      selectedSlot = null;
      clearBoardPreviews();
      engine.loadOrStartMode(activeTab === 'daily' ? 'daily' : 'classic', true);
      renderArena();
      showToast('Ronde baru dimulai.');
    });

    // Navigasi Tab & Menu Lainnya
    for (var ti = 0; ti < tabButtons.length; ti++) {
      tabButtons[ti].addEventListener('click', function () {
        switchTab(this.dataset.tab);
      });
    }

    brandHome.addEventListener('click', function (e) {
      e.preventDefault();
      switchTab('classic');
    });

    function closeMoreMenu() {
      moreDropdown.hidden = true;
      moreMenuBtn.setAttribute('aria-expanded', 'false');
    }

    moreMenuBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var nextHidden = !moreDropdown.hidden;
      moreDropdown.hidden = nextHidden;
      moreMenuBtn.setAttribute('aria-expanded', String(!nextHidden));
    });

    document.addEventListener('click', function (e) {
      if (!moreDropdown.hidden && !e.target.closest('.more-menu-wrap')) {
        closeMoreMenu();
      }
    });

    menuHowToBtn.addEventListener('click', function () {
      closeMoreMenu();
      howToModal.hidden = false;
    });

    menuSoundBtn.addEventListener('click', function () {
      var isOn = engine.toggleSound();
      updateSoundPill(isOn);
      if (isOn) {
        audio.playSelect();
      }
      showToast(isOn ? 'Suara efek diaktifkan.' : 'Suara efek dimatikan.');
    });

    menuThemeBtn.addEventListener('click', function () {
      var theme = engine.toggleTheme();
      applyTheme(theme);
    });

    menuResetHistoryBtn.addEventListener('click', function () {
      closeMoreMenu();
      resetModal.hidden = false;
    });

    // Kontrol Filter, Search & Pagination Riwayat
    historySearch.addEventListener('input', function () {
      historyQuery.search = this.value;
      historyQuery.offset = 0;
      renderHistoryView(false);
    });

    historyFilter.addEventListener('change', function () {
      historyQuery.mode = this.value;
      historyQuery.offset = 0;
      renderHistoryView(false);
    });

    refreshHistoryBtn.addEventListener('click', function () {
      historyCache = {};
      renderHistoryView(true);
      showToast('Data riwayat disegarkan.');
    });

    prevPageBtn.addEventListener('click', function () {
      if (historyQuery.offset >= PAGE_LIMIT) {
        historyQuery.offset -= PAGE_LIMIT;
        renderHistoryView(false);
      }
    });

    nextPageBtn.addEventListener('click', function () {
      historyQuery.offset += PAGE_LIMIT;
      renderHistoryView(false);
    });

    // Kontrol Modal
    playAgainBtn.addEventListener('click', function () {
      gameOverModal.hidden = true;
      engine.loadOrStartMode(activeTab === 'daily' ? 'daily' : 'classic', true);
      renderArena();
    });

    viewHistoryFromModalBtn.addEventListener('click', function () {
      gameOverModal.hidden = true;
      switchTab('history');
    });

    closeHowToBtn.addEventListener('click', function () {
      howToModal.hidden = true;
    });

    gotItBtn.addEventListener('click', function () {
      howToModal.hidden = true;
    });

    cancelResetBtn.addEventListener('click', function () {
      resetModal.hidden = true;
    });

    confirmResetBtn.addEventListener('click', function () {
      resetModal.hidden = true;
      historyCache = {};
      engine.resetRecordsAndHistory();
      if (activeTab === 'history') {
        historyQuery.offset = 0;
        renderHistoryView(true);
      } else {
        renderArena();
      }
      showToast('Riwayat dan rekor berhasil dikosongkan.');
    });

    // Pintasan Keyboard untuk Desktop
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeMoreMenu();
        howToModal.hidden = true;
        resetModal.hidden = true;
        gameOverModal.hidden = true;
        selectedSlot = null;
        clearBoardPreviews();
        renderTray(engine.getSnapshot());
        return;
      }
      if (activeTab === 'history' || !howToModal.hidden || !resetModal.hidden || !gameOverModal.hidden) {
        return;
      }
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        var idx = Number(e.key) - 1;
        var snap = engine.getSnapshot();
        if (snap.tray[idx]) {
          selectedSlot = selectedSlot === idx ? null : idx;
          audio.playSelect();
          renderTray(snap);
        }
      } else if (e.key === 'r' || e.key === 'R') {
        if (!rotateBtn.disabled) {
          rotateBtn.click();
        }
      } else if (e.key === 'u' || e.key === 'U') {
        if (!undoBtn.disabled) {
          undoBtn.click();
        }
      }
    });

    // Inisialisasi Awal
    buildBoardGrid();
    renderArena();
  }

  document.addEventListener('DOMContentLoaded', initApp);
})(window);
