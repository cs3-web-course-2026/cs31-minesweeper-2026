const ROWS = 10;
const COLS = 10;
const MINES_COUNT = 15;

const gameState = {
  rows: ROWS,
  cols: COLS,
  minesCount: MINES_COUNT,
  status: 'process',
  gameTime: 0,
  timerId: null,
  field: [],
  started: false,
  flagsCount: 0,
  hitCell: null
};

const board = document.getElementById('board');
const timerDisplay = document.getElementById('timer');
const minesCounter = document.getElementById('mines-counter');
const message = document.getElementById('message');
const restartButton = document.getElementById('restart-btn');

function generateField(rows, cols, minesCount) {
  const field = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      type: 'empty',
      state: 'closed',
      neighborMines: 0
    }))
  );

  let placedMines = 0;

  while (placedMines < minesCount) {
    const row = Math.floor(Math.random() * rows);
    const col = Math.floor(Math.random() * cols);

    if (field[row][col].type !== 'mine') {
      field[row][col].type = 'mine';
      placedMines++;
    }
  }

  return field;
}

function countNeighbourMines() {
  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      const cell = gameState.field[row][col];

      if (cell.type === 'mine') {
        continue;
      }

      let count = 0;

      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) {
            continue;
          }

          const neighborRow = row + dr;
          const neighborCol = col + dc;

          if (
            neighborRow >= 0 &&
            neighborRow < gameState.rows &&
            neighborCol >= 0 &&
            neighborCol < gameState.cols &&
            gameState.field[neighborRow][neighborCol].type === 'mine'
          ) {
            count++;
          }
        }
      }

      cell.neighborMines = count;
    }
  }
}

function startTimer() {
  if (gameState.timerId !== null || gameState.started) {
    return;
  }

  gameState.started = true;

  gameState.timerId = setInterval(() => {
    if (gameState.status !== 'process') {
      stopTimer();
      return;
    }

    gameState.gameTime++;
    timerDisplay.textContent = gameState.gameTime;
  }, 1000);
}

function stopTimer() {
  if (gameState.timerId !== null) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }
}

function updateMinesCounter() {
  minesCounter.textContent =
    gameState.minesCount - gameState.flagsCount;
}

function renderField() {
  board.innerHTML = '';

  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      const cell = gameState.field[row][col];
      const button = document.createElement('button');

      button.type = 'button';
      button.className = 'cell';
      button.dataset.row = row;
      button.dataset.col = col;
      button.setAttribute(
        'aria-label',
        `Клітинка ${row + 1}, ${col + 1}`
      );

      if (cell.state === 'closed') {
        button.classList.add('cell-closed');
      }

      if (cell.state === 'flagged') {
        button.classList.add('cell-flag');
        button.textContent = '🚩';
      }

      if (cell.state === 'opened') {
        button.classList.add('cell-open');

        if (cell.type === 'mine') {
          button.classList.add('cell-mine');

          if (
            gameState.hitCell &&
            gameState.hitCell.row === row &&
            gameState.hitCell.col === col
          ) {
            button.classList.add('cell-mine-hit');
          }

          button.textContent = '💣';
        } else if (cell.neighborMines > 0) {
          button.textContent = cell.neighborMines;
          button.dataset.value = cell.neighborMines;
        }
      }

      button.disabled =
        gameState.status !== 'process' ||
        cell.state === 'opened';

      board.appendChild(button);
    }
  }
}

function openCell(row, col) {
  if (gameState.status !== 'process') {
    return;
  }

  const cell = gameState.field[row][col];

  if (cell.state === 'opened' || cell.state === 'flagged') {
    return;
  }

  startTimer();

  if (cell.type === 'mine') {
    cell.state = 'opened';
    gameState.hitCell = { row, col };
    loseGame();
    return;
  }

  cell.state = 'opened';

  if (cell.neighborMines === 0) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) {
          continue;
        }

        const neighborRow = row + dr;
        const neighborCol = col + dc;

        if (
          neighborRow >= 0 &&
          neighborRow < gameState.rows &&
          neighborCol >= 0 &&
          neighborCol < gameState.cols
        ) {
          openCell(neighborRow, neighborCol);
        }
      }
    }
  }

  checkWin();
  renderField();
}

function toggleFlag(row, col) {
  if (gameState.status !== 'process') {
    return;
  }

  const cell = gameState.field[row][col];

  if (cell.state === 'opened') {
    return;
  }

  if (cell.state === 'flagged') {
    cell.state = 'closed';
    gameState.flagsCount--;
  } else {
    if (gameState.flagsCount >= gameState.minesCount) {
      return;
    }

    cell.state = 'flagged';
    gameState.flagsCount++;
  }

  updateMinesCounter();
  renderField();
}

function loseGame() {
  gameState.status = 'lose';
  stopTimer();

  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      const cell = gameState.field[row][col];

      if (cell.type === 'mine') {
        cell.state = 'opened';
      }
    }
  }

  message.textContent = '💥 Ви програли! Натисніть «Рестарт», щоб грати знову.';
  message.style.color = '#d63031';

  renderField();
}

function checkWin() {
  let openedCells = 0;
  const safeCells = gameState.rows * gameState.cols -
    gameState.minesCount;

  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      if (
        gameState.field[row][col].type === 'empty' &&
        gameState.field[row][col].state === 'opened'
      ) {
        openedCells++;
      }
    }
  }

  if (openedCells === safeCells) {
    gameState.status = 'win';
    stopTimer();
    message.textContent = '🎉 Вітаємо! Ви перемогли!';
    message.style.color = '#388e3c';
    renderField();
  }
}

function restartGame() {
  stopTimer();

  gameState.status = 'process';
  gameState.gameTime = 0;
  gameState.started = false;
  gameState.flagsCount = 0;
  gameState.hitCell = null;
  gameState.timerId = null;

  timerDisplay.textContent = '0';
  message.textContent = 'Натисніть клітинку, щоб почати гру.';
  message.style.color = '';

  gameState.field = generateField(
    gameState.rows,
    gameState.cols,
    gameState.minesCount
  );

  countNeighbourMines();
  updateMinesCounter();
  renderField();
}

board.addEventListener('click', (event) => {
  const cellButton = event.target.closest('.cell');

  if (!cellButton || gameState.status !== 'process') {
    return;
  }

  const row = Number(cellButton.dataset.row);
  const col = Number(cellButton.dataset.col);

  openCell(row, col);
});

board.addEventListener('contextmenu', (event) => {
  event.preventDefault();

  if (gameState.status !== 'process') {
    return;
  }

  const cellButton = event.target.closest('.cell');

  if (!cellButton) {
    return;
  }

  const row = Number(cellButton.dataset.row);
  const col = Number(cellButton.dataset.col);

  toggleFlag(row, col);
});

restartButton.addEventListener('click', restartGame);

restartGame();
