'use strict';

// ==========================================
// КРОК 1. Моделювання даних (Data Layer)
// ==========================================
const gameState = {
  rows: 10,
  cols: 10,
  minesCount: 15,
  status: 'process', // 'process' | 'win' | 'lose'
  gameTime: 0,
  timerId: null,
  explodedCell: null, // Координати підірваної міни { row, col }
};

let boardData = [];

// ==========================================
// КРОК 2. Генерація поля та мін
// ==========================================
function generateField(rows, cols, minesCount) {
  const field = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      type: 'empty',
      neighborMines: 0,
      state: 'closed',
    }))
  );

  let placedMines = 0;
  const maxMines = Math.min(minesCount, rows * cols);

  while (placedMines < maxMines) {
    const randomRow = Math.floor(Math.random() * rows);
    const randomCol = Math.floor(Math.random() * cols);

    if (field[randomRow][randomCol].type !== 'mine') {
      field[randomRow][randomCol].type = 'mine';
      placedMines++;
    }
  }

  return field;
}

// ==========================================
// КРОК 3-4. Алгоритмічна частина та таймер
// ==========================================
function isValidCoord(row, col) {
  return row >= 0 && row < gameState.rows && col >= 0 && col < gameState.cols;
}

function getNeighbors(row, col) {
  const neighbors = [];
  for (let dRow = -1; dRow <= 1; dRow++) {
    for (let dCol = -1; dCol <= 1; dCol++) {
      if (dRow === 0 && dCol === 0) continue;
      const nRow = row + dRow;
      const nCol = col + dCol;
      if (isValidCoord(nRow, nCol)) {
        neighbors.push({ row: nRow, col: nCol });
      }
    }
  }
  return neighbors;
}

function countNeighbourMines(field) {
  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      if (field[row][col].type === 'mine') continue;

      const neighbors = getNeighbors(row, col);
      field[row][col].neighborMines = neighbors.reduce(
        (count, { row: nRow, col: nCol }) =>
          count + (field[nRow][nCol].type === 'mine' ? 1 : 0),
        0
      );
    }
  }
}

function startTimer() {
  if (gameState.timerId !== null) return;

  gameState.timerId = setInterval(() => {
    gameState.gameTime++;
    updateTimerUI();
  }, 1000);
}

function stopTimer() {
  if (gameState.timerId !== null) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }
}

function checkWinCondition() {
  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      const cell = boardData[row][col];
      if (cell.type === 'empty' && cell.state !== 'opened') {
        return false;
      }
    }
  }
  return true;
}

function revealAllMinesOnLose() {
  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      const cell = boardData[row][col];
      if (cell.type === 'mine' && cell.state !== 'flagged') {
        cell.state = 'opened';
      }
    }
  }
}

function openCell(row, col) {
  if (gameState.status !== 'process' || !isValidCoord(row, col)) return;

  const cell = boardData[row][col];
  if (cell.state === 'opened' || cell.state === 'flagged') return;

  if (gameState.timerId === null) {
    startTimer();
  }

  cell.state = 'opened';

  // Перевірка на підрив міни
  if (cell.type === 'mine') {
    gameState.status = 'lose';
    gameState.explodedCell = { row, col };
    stopTimer();
    revealAllMinesOnLose();
    return;
  }

  // Рекурсивне відкриття порожніх сусідів
  if (cell.neighborMines === 0) {
    const neighbors = getNeighbors(row, col);
    for (const { row: nRow, col: nCol } of neighbors) {
      openCell(nRow, nCol);
    }
  }

  // Перевірка перемоги
  if (checkWinCondition()) {
    gameState.status = 'win';
    stopTimer();
  }
}

function toggleFlag(row, col) {
  if (gameState.status !== 'process' || !isValidCoord(row, col)) return;

  const cell = boardData[row][col];
  if (cell.state === 'opened') return;

  if (gameState.timerId === null) {
    startTimer();
  }

  cell.state = cell.state === 'closed' ? 'flagged' : 'closed';
}

function getRemainingFlags() {
  let flaggedCount = 0;
  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      if (boardData[row][col].state === 'flagged') {
        flaggedCount++;
      }
    }
  }
  return gameState.minesCount - flaggedCount;
}

// ==========================================
// КРОК 5-8. DOM-рендеринг та події (UI Layer)
// ==========================================
const boardElement = document.getElementById('board');
const flagsCounterElement = document.getElementById('flags-counter');
const timerDisplayElement = document.getElementById('timer-display');
const resetBtnElement = document.getElementById('reset-btn');
const statusBannerElement = document.getElementById('status-banner');

function formatCounter(value) {
  if (value < 0) {
    return '-' + String(Math.abs(value)).padStart(2, '0');
  }
  return String(Math.min(value, 999)).padStart(3, '0');
}

function updateTimerUI() {
  timerDisplayElement.textContent = formatCounter(gameState.gameTime);
}

function updateHeaderAndStatusUI() {
  flagsCounterElement.textContent = formatCounter(getRemainingFlags());
  updateTimerUI();

  statusBannerElement.className = 'status-banner';
  statusBannerElement.textContent = '';

  if (gameState.status === 'win') {
    resetBtnElement.textContent = '😎';
    statusBannerElement.classList.add('win');
    statusBannerElement.textContent = `Перемога! Усі міни знайдено за ${gameState.gameTime} сек.`;
  } else if (gameState.status === 'lose') {
    resetBtnElement.textContent = '😵';
    statusBannerElement.classList.add('lose');
    statusBannerElement.textContent = 'Ви натрапили на міну! Спробуйте ще раз.';
  } else {
    resetBtnElement.textContent = '🙂';
  }
}

function renderBoard() {
  boardElement.style.setProperty('--rows', gameState.rows);
  boardElement.style.setProperty('--cols', gameState.cols);
  boardElement.innerHTML = '';

  const fragment = document.createDocumentFragment();

  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      const cellData = boardData[row][col];
      const cellEl = document.createElement('div');
      cellEl.classList.add('cell');
      cellEl.dataset.row = row;
      cellEl.dataset.col = col;

      if (cellData.state === 'closed') {
        cellEl.classList.add('closed');
      } else if (cellData.state === 'flagged') {
        if (gameState.status === 'lose' && cellData.type !== 'mine') {
          cellEl.classList.add('flag-wrong');
          cellEl.textContent = '🚩';
        } else {
          cellEl.classList.add('flag');
          cellEl.textContent = '🚩';
        }
      } else if (cellData.state === 'opened') {
        if (cellData.type === 'mine') {
          const isExploded =
            gameState.explodedCell &&
            gameState.explodedCell.row === row &&
            gameState.explodedCell.col === col;

          cellEl.classList.add(isExploded ? 'mine-exploded' : 'mine');
          cellEl.textContent = isExploded ? '💥' : '💣';
        } else {
          cellEl.classList.add('open');
          if (cellData.neighborMines > 0) {
            cellEl.classList.add(`val-${cellData.neighborMines}`);
            cellEl.textContent = cellData.neighborMines;
          }
        }
      }

      fragment.appendChild(cellEl);
    }
  }

  boardElement.appendChild(fragment);
  updateHeaderAndStatusUI();
}

function initGame() {
  stopTimer();
  gameState.status = 'process';
  gameState.gameTime = 0;
  gameState.explodedCell = null;

  boardData = generateField(gameState.rows, gameState.cols, gameState.minesCount);
  countNeighbourMines(boardData);
  renderBoard();
}

// Делегування подій на ігровому полі
boardElement.addEventListener('click', (event) => {
  const cellEl = event.target.closest('.cell');
  if (!cellEl) return;

  const row = Number(cellEl.dataset.row);
  const col = Number(cellEl.dataset.col);

  openCell(row, col);
  renderBoard();
});

boardElement.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  const cellEl = event.target.closest('.cell');
  if (!cellEl) return;

  const row = Number(cellEl.dataset.row);
  const col = Number(cellEl.dataset.col);

  toggleFlag(row, col);
  renderBoard();
});

resetBtnElement.addEventListener('click', initGame);

// Запуск гри при завантаженні сторінки
initGame();