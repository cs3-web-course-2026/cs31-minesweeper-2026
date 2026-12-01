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
const overlay = document.getElementById('game-overlay');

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
function startTimer() {
  clearInterval(gameState.timerId);
  gameState.gameTime = 0;
  updateTimerDisplay();
  gameState.timerId = setInterval(() => {
    if (gameState.status === 'process') {
      gameState.gameTime++;
      updateTimerDisplay();
    }
  }, 1000);
}

function updateTimerDisplay() {
  timerElement.textContent = `⏱ ${String(gameState.gameTime).padStart(3, '0')}`;
}

function updateFlagsDisplay() {
  flagsCounterElement.textContent = `🚩 ${gameState.minesCount - flagsPlaced}`;
}

// Рендеринг
function renderBoard() {
  boardElement.innerHTML = '';
  for (let r = 0; r < gameState.rows; r++) {
    for (let c = 0; c < gameState.cols; c++) {
      const cell = document.createElement('button');
      cell.classList.add('cell');
      cell.dataset.row = r;
      cell.dataset.col = c;
      if (board[r][c].state === 'closed') cell.classList.add('cell-closed');
      boardElement.appendChild(cell);
    }
  }
}

function updateCellDisplay(r, c) {
  const cell = boardElement.querySelector(`[data-row="${r}"][data-col="${c}"]`);
  const cellData = board[r][c];
  cell.className = 'cell';
  cell.textContent = '';

  if (cellData.state === 'opened') {
    cell.classList.add('cell-open');
    if (cellData.type === 'mine') {
      cell.classList.add('cell-mine');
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
  updateCellDisplay(r, c);

  // Якщо натрапили на міну
  if (cell.type === 'mine') {
    updateCellDisplay(r, c);
    cell.classList.add('cell-mine-hit');
    gameOver(false);
    return; // Зупиняємо подальше виконання
  }

  // Рекурсія
  if (cell.neighborMines === 0) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < gameState.rows && nc >= 0 && nc < gameState.cols) {
          openCell(nr, nc);
        }
      }
    }
  }
  checkWin();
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
  let closedCells = 0;
  for (let r = 0; r < gameState.rows; r++) {
    for (let c = 0; c < gameState.cols; c++) {
      if (board[r][c].state !== 'opened' && board[r][c].type !== 'mine') {
        closedCells++;
      }
    }
  }
  if (closedCells === 0) {
    gameOver(true);
  }
}

// Кінець гри
function gameOver(isWin) {
  gameState.status = isWin ? 'win' : 'lose';
  clearInterval(gameState.timerId); // Зупиняємо таймер

  if (!isWin) {
    // Показуємо всі міни
    for (let r = 0; r < gameState.rows; r++) {
      for (let c = 0; c < gameState.cols; c++) {
        if (board[r][c].type === 'mine' && board[r][c].state !== 'flagged') {
          board[r][c].state = 'opened';
          updateCellDisplay(r, c);
        }
      }
    }
    // Показуємо вікно програшу
    overlay.classList.add('show');
  } else {
    alert('Вітаємо! Ви перемогли! 🎉');
  }
}

// Нова гра
function startNewGame() {
  overlay.classList.remove('show');
  gameState.status = 'process';
  gameState.gameTime = 0;
  flagsPlaced = 0;
  updateFlagsDisplay();

  board = generateField(gameState.rows, gameState.cols, gameState.minesCount);
  countNeighbourMines();
  renderBoard();
  startTimer();
}

// Обробка подій
boardElement.addEventListener('click', (e) => {
  if (e.target.classList.contains('cell')) {
    openCell(parseInt(e.target.dataset.row), parseInt(e.target.dataset.col));
  }
});

boardElement.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (e.target.classList.contains('cell')) {
    toggleFlag(parseInt(e.target.dataset.row), parseInt(e.target.dataset.col));
  }
});

startBtn.addEventListener('click', startNewGame);

// Запуск при завантаженні
startNewGame();
