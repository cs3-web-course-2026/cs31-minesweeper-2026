const gameState = {
  rows: 10,
  cols: 10,
  minesCount: 15,
  status: 'process', // 'process', 'win', 'lose'
  gameTime: 0,
  timerId: null,
};

let board = [];
let flagsPlaced = 0;

const boardElement = document.getElementById('game-board');
const timerElement = document.getElementById('timer');
const flagsCounterElement = document.getElementById('flags-counter');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const overlay = document.getElementById('game-overlay');
const overlayText = document.getElementById('overlay-text');

// Генерація поля
function generateField(rows, cols, minesCount) {
  const newBoard = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      row.push({ type: 'empty', state: 'closed', neighborMines: 0 });
    }
    newBoard.push(row);
  }

  let placedMines = 0;
  while (placedMines < minesCount) {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);
    if (newBoard[r][c].type !== 'mine') {
      newBoard[r][c].type = 'mine';
      placedMines++;
    }
  }
  return newBoard;
}

// Підрахунок сусідів
function countNeighbourMines() {
  for (let r = 0; r < gameState.rows; r++) {
    for (let c = 0; c < gameState.cols; c++) {
      if (board[r][c].type === 'mine') continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < gameState.rows && nc >= 0 && nc < gameState.cols) {
            if (board[nr][nc].type === 'mine') count++;
          }
        }
      }
      board[r][c].neighborMines = count;
    }
  }
}

// Таймер
function stopTimer() {
  if (gameState.timerId !== null) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }
}

function startTimer() {
  stopTimer();
  gameState.gameTime = 0;
  updateTimerDisplay();
  gameState.timerId = setInterval(() => {
    if (gameState.status !== 'process') {
      stopTimer();
      return;
    }
    gameState.gameTime++;
    updateTimerDisplay();
  }, 1000);
}

function updateTimerDisplay() {
  timerElement.textContent = `⏱ ${String(gameState.gameTime).padStart(3, '0')}`;
}

function updateFlagsDisplay() {
  flagsCounterElement.textContent = `🚩 ${gameState.minesCount - flagsPlaced}`;
}

function setBoardLocked(locked) {
  boardElement.classList.toggle('is-locked', locked);
  const cells = boardElement.querySelectorAll('.cell');
  cells.forEach((cell) => {
    cell.disabled = locked;
  });
}

// Рендеринг
function renderBoard() {
  boardElement.innerHTML = '';
  for (let r = 0; r < gameState.rows; r++) {
    for (let c = 0; c < gameState.cols; c++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.classList.add('cell', 'cell-closed');
      cell.dataset.row = r;
      cell.dataset.col = c;
      boardElement.appendChild(cell);
    }
  }
}

function updateCellDisplay(r, c, isHitMine = false) {
  const cell = boardElement.querySelector(`[data-row="${r}"][data-col="${c}"]`);
  const cellData = board[r][c];
  cell.className = 'cell';
  cell.textContent = '';
  delete cell.dataset.value;

  if (cellData.state === 'opened') {
    cell.classList.add('cell-open');
    if (cellData.type === 'mine') {
      cell.classList.add('cell-mine');
      if (isHitMine) {
        cell.classList.add('cell-mine-hit');
      }
      cell.textContent = '💣';
    } else if (cellData.neighborMines > 0) {
      cell.textContent = cellData.neighborMines;
      cell.dataset.value = cellData.neighborMines;
    }
  } else if (cellData.state === 'flagged') {
    cell.classList.add('cell-flag');
    cell.textContent = '🚩';
  } else {
    cell.classList.add('cell-closed');
  }
}

// Відкриття клітинки
function openCell(r, c) {
  if (gameState.status !== 'process') return;

  const cell = board[r][c];
  if (cell.state === 'opened' || cell.state === 'flagged') return;

  cell.state = 'opened';

  // Якщо натрапили на міну — одразу зупиняємо гру
  if (cell.type === 'mine') {
    updateCellDisplay(r, c, true);
    gameOver(false);
    return;
  }

  updateCellDisplay(r, c);

  // Рекурсія для порожніх клітинок
  if (cell.neighborMines === 0) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < gameState.rows && nc >= 0 && nc < gameState.cols) {
          openCell(nr, nc);
        }
      }
    }
  }

  if (gameState.status === 'process') {
    checkWin();
  }
}

// Прапорці
function toggleFlag(r, c) {
  if (gameState.status !== 'process') return;

  const cell = board[r][c];
  if (cell.state === 'opened') return;

  if (cell.state === 'closed') {
    if (flagsPlaced < gameState.minesCount) {
      cell.state = 'flagged';
      flagsPlaced++;
    }
  } else if (cell.state === 'flagged') {
    cell.state = 'closed';
    flagsPlaced--;
  }
  updateCellDisplay(r, c);
  updateFlagsDisplay();
}

// Перевірка перемоги
function checkWin() {
  for (let r = 0; r < gameState.rows; r++) {
    for (let c = 0; c < gameState.cols; c++) {
      if (board[r][c].state !== 'opened' && board[r][c].type !== 'mine') {
        return;
      }
    }
  }
  gameOver(true);
}

// Кінець гри
function gameOver(isWin) {
  gameState.status = isWin ? 'win' : 'lose';
  stopTimer();
  setBoardLocked(true);

  if (!isWin) {
    for (let r = 0; r < gameState.rows; r++) {
      for (let c = 0; c < gameState.cols; c++) {
        const isHit = board[r][c].classList?.contains?.('cell-mine-hit');
        const existingEl = boardElement.querySelector(`[data-row="${r}"][data-col="${c}"]`);
        const alreadyHit = existingEl ? existingEl.classList.contains('cell-mine-hit') : Boolean(isHit);

        if (board[r][c].type === 'mine' && board[r][c].state !== 'flagged') {
          board[r][c].state = 'opened';
          updateCellDisplay(r, c, alreadyHit);
        }
      }
    }

    overlayText.textContent = 'Ви програли! Ви натрапили на міну 💥';
    overlay.classList.add('show');
  } else {
    overlayText.textContent = 'Вітаємо! Ви перемогли! 🎉';
    overlay.classList.add('show');
  }
}

// Нова гра
function startNewGame() {
  stopTimer();
  overlay.classList.remove('show');
  gameState.status = 'process';
  gameState.gameTime = 0;
  flagsPlaced = 0;
  updateFlagsDisplay();

  board = generateField(gameState.rows, gameState.cols, gameState.minesCount);
  countNeighbourMines();
  renderBoard();
  setBoardLocked(false);
  startTimer();
}

// Обробка подій
boardElement.addEventListener('click', (e) => {
  if (gameState.status !== 'process') return;
  const cell = e.target.closest('.cell');
  if (!cell || cell.disabled) return;
  openCell(parseInt(cell.dataset.row, 10), parseInt(cell.dataset.col, 10));
});

boardElement.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (gameState.status !== 'process') return;
  const cell = e.target.closest('.cell');
  if (!cell || cell.disabled) return;
  toggleFlag(parseInt(cell.dataset.row, 10), parseInt(cell.dataset.col, 10));
});

startBtn.addEventListener('click', startNewGame);
restartBtn.addEventListener('click', startNewGame);

// Запуск при завантаженні
startNewGame();
