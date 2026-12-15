// Крок 1: Моделювання даних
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

// DOM Елементи
const boardElement = document.getElementById('game-board');
const timerElement = document.getElementById('timer');
const flagsCounterElement = document.getElementById('flags-counter');
const startBtn = document.getElementById('start-btn');

// Крок 2: Генерація поля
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

// Крок 3: Підрахунок сусідів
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

// Крок 4: Таймер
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
  const remainingFlags = gameState.minesCount - flagsPlaced;
  flagsCounterElement.textContent = `🚩 ${remainingFlags}`;
}

// Крок 5: Рендеринг
function renderBoard() {
  boardElement.innerHTML = '';
  for (let r = 0; r < gameState.rows; r++) {
    for (let c = 0; c < gameState.cols; c++) {
      const cell = document.createElement('button');
      cell.classList.add('cell');
      cell.dataset.row = r;
      cell.dataset.col = c;
      
      // Встановлюємо початковий клас
      if (board[r][c].state === 'closed') cell.classList.add('cell-closed');
      
      boardElement.appendChild(cell);
    }
  }
}

function updateCellDisplay(r, c) {
  const cell = boardElement.querySelector(`[data-row="${r}"][data-col="${c}"]`);
  const cellData = board[r][c];
  
  cell.className = 'cell'; // скидаємо класи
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

// Крок 3 (продовження) та Крок 7: Відкриття клітинки (рекурсія)
function openCell(r, c) {
  if (gameState.status !== 'process') return;
  
  const cell = board[r][c];
  if (cell.state === 'opened' || cell.state === 'flagged') return;

  cell.state = 'opened';
  updateCellDisplay(r, c);

  if (cell.type === 'mine') {
    cell.classList.add('cell-mine-hit');
    gameOver(false);
    return;
  }

  // Рекурсія для порожніх клітинок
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

// Крок 4 (продовження): Прапорці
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

// Крок 8: Завершення гри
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

function gameOver(isWin) {
  gameState.status = isWin ? 'win' : 'lose';
  clearInterval(gameState.timerId);
  
  if (isWin) {
    setTimeout(() => alert('Вітаємо! Ви перемогли! 🎉'), 100);
  } else {
    setTimeout(() => alert('Бум! Ви натрапили на міну. Спробуйте ще раз! 💥'), 100);
    // Відкриваємо всі міни
    for (let r = 0; r < gameState.rows; r++) {
      for (let c = 0; c < gameState.cols; c++) {
        if (board[r][c].type === 'mine' && board[r][c].state !== 'flagged') {
          board[r][c].state = 'opened';
          updateCellDisplay(r, c);
        }
      }
    }
  }
}

// Ініціалізація та перезапуск
function initGame() {
  gameState.status = 'process';
  gameState.gameTime = 0;
  flagsPlaced = 0;
  updateFlagsDisplay();
  
  board = generateField(gameState.rows, gameState.cols, gameState.minesCount);
  countNeighbourMines();
  renderBoard();
  startTimer();
}

// Крок 7: Обробка подій
boardElement.addEventListener('click', (e) => {
  if (e.target.classList.contains('cell')) {
    const r = parseInt(e.target.dataset.row);
    const c = parseInt(e.target.dataset.col);
    openCell(r, c);
  }
});

// Блокування контекстного меню та встановлення прапорця
boardElement.addEventListener('contextmenu', (e) => {
  e.preventDefault(); // Блокуємо стандартне меню
  if (e.target.classList.contains('cell')) {
    const r = parseInt(e.target.dataset.row);
    const c = parseInt(e.target.dataset.col);
    toggleFlag(r, c);
  }
});

startBtn.addEventListener('click', initGame);

// Запуск гри при завантаженні сторінки
initGame();
