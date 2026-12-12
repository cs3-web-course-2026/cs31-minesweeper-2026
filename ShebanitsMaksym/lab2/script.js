const CELL_TYPE = {
  EMPTY: 'empty',
  MINE: 'mine',
};

const CELL_STATE = {
  CLOSED: 'closed',
  OPENED: 'opened',
  FLAGGED: 'flagged',
};

const GAME_STATUS = {
  PROCESS: 'process',
  WIN: 'win',
  LOSE: 'lose',
};

const BOARD_ROWS = 9;
const BOARD_COLS = 9;
const MINE_COUNT = 10;
const TIMER_INTERVAL_MS = 1000;
const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],            [0, 1],
  [1, -1],  [1, 0],   [1, 1],
];

const boardElement = document.getElementById('board');
const flagsCountElement = document.getElementById('flags-count');
const gameTimeElement = document.getElementById('game-time');
const gameStateElement = document.getElementById('game-state');
const gameMessageElement = document.getElementById('game-message');
const boardSizeElement = document.getElementById('board-size');
const newGameButton = document.getElementById('new-game');
const flagModeButton = document.getElementById('flag-mode');

const gameState = {
  rows: BOARD_ROWS,
  cols: BOARD_COLS,
  minesCount: MINE_COUNT,
  status: GAME_STATUS.PROCESS,
  gameTime: 0,
  timerId: null,
};

let board = [];

function isWithinBounds(field, row, col) {

  return row >= 0 && row < field.length && col >= 0 && col < field[0].length;
}

function getNeighbourCoordinates(field, row, col) {
  const neighbours = [];

  for (const [directionalRow, directionalCol] of DIRECTIONS) {
    const neighbourRow = row + directionalRow;
    const neighbourCol = col + directionalCol;

    if (isWithinBounds(field, neighbourRow, neighbourCol)) {
      neighbours.push([neighbourRow, neighbourCol]);
    }
  }

  return neighbours;
}

function countPlacedFlags(field) {
  let flagCount = 0;

  for (const row of field) {
    for (const cell of row) {
      if (cell.state === CELL_STATE.FLAGGED) {
        flagCount++;
      }
    }
  }

  return flagCount;
}

function checkWinCondition(field) {

  return field.every((row) =>
    row.every((cell) => cell.type === CELL_TYPE.MINE || cell.state === CELL_STATE.OPENED)
  );
}

function countNeighbourMines(field) {
  for (let row = 0; row < field.length; row++) {
    for (let col = 0; col < field[row].length; col++) {
      const cell = field[row][col];

      if (cell.type === CELL_TYPE.MINE) {
        continue;
      }

      cell.neighborMines = getNeighbourCoordinates(field, row, col).reduce(
        (mineCount, [neighbourRow, neighbourCol]) =>
          mineCount + Number(field[neighbourRow][neighbourCol].type === CELL_TYPE.MINE),
        0
      );
    }
  }

  return field;
}

function generateField(rows, cols, minesCount) {
  if (!Number.isInteger(rows) || !Number.isInteger(cols) ||
      !Number.isInteger(minesCount) || rows < 1 || cols < 1 ||
      minesCount < 1 || minesCount >= rows * cols) {
    throw new RangeError('Неприпустимі розміри поля або кількість мін.');
  }

  const field = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      type: CELL_TYPE.EMPTY,
      neighborMines: 0,
      state: CELL_STATE.CLOSED,
    }))
  );

  let placedMines = 0;

  while (placedMines < minesCount) {
    const row = Math.floor(Math.random() * rows);
    const col = Math.floor(Math.random() * cols);

    if (field[row][col].type === CELL_TYPE.MINE) {
      continue;
    }

    field[row][col].type = CELL_TYPE.MINE;
    placedMines++;
  }

  return countNeighbourMines(field);
}

function revealConnectedCells(field, row, col) {
  const cell = field[row][col];

  if (cell.state !== CELL_STATE.CLOSED || cell.type === CELL_TYPE.MINE) {
    return;
  }

  cell.state = CELL_STATE.OPENED;

  if (cell.neighborMines !== 0) {
    return;
  }

  for (const [neighbourRow, neighbourCol] of getNeighbourCoordinates(field, row, col)) {
    revealConnectedCells(field, neighbourRow, neighbourCol);
  }
}

function stopTimer() {
  if (gameState.timerId !== null) {
    window.clearInterval(gameState.timerId);
    gameState.timerId = null;
  }
}

function startTimer() {
  if (gameState.timerId !== null) {
    return;
  }

  gameState.timerId = window.setInterval(() => {
    gameState.gameTime++;
    renderStats();
  }, TIMER_INTERVAL_MS);
}

function finishGame(status) {
  gameState.status = status;
  stopTimer();
}

function openCell(row, col) {
  if (gameState.status !== GAME_STATUS.PROCESS || !isWithinBounds(board, row, col)) {
    return false;
  }

  const cell = board[row][col];

  if (cell.state !== CELL_STATE.CLOSED) {
    return false;
  }

  startTimer();

  if (cell.type === CELL_TYPE.MINE) {
    cell.state = CELL_STATE.OPENED;
    finishGame(GAME_STATUS.LOSE);

    return true;
  }

  revealConnectedCells(board, row, col);

  if (checkWinCondition(board)) {
    finishGame(GAME_STATUS.WIN);
  }

  return true;
}

function toggleFlag(row, col) {
  if (gameState.status !== GAME_STATUS.PROCESS || !isWithinBounds(board, row, col)) {
    return false;
  }

  const cell = board[row][col];

  if (cell.state === CELL_STATE.OPENED ||
      (cell.state === CELL_STATE.CLOSED && countPlacedFlags(board) >= gameState.minesCount)) {
    return false;
  }

  startTimer();
  cell.state = cell.state === CELL_STATE.FLAGGED ? CELL_STATE.CLOSED : CELL_STATE.FLAGGED;

  return true;
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return String(minutes).padStart(2, '0') + ':' +
    String(remainingSeconds).padStart(2, '0');
}

function renderStats() {
  flagsCountElement.textContent = String(
    gameState.minesCount - countPlacedFlags(board)
  ).padStart(3, '0');
  gameTimeElement.textContent = formatTime(gameState.gameTime);
  gameTimeElement.dateTime = 'PT' + gameState.gameTime + 'S';
}

function renderCell(button, cell, row, col) {
  const position = 'Рядок ' + (row + 1) + ', стовпець ' + (col + 1) + ': ';
  const showMine = gameState.status === GAME_STATUS.LOSE &&
    cell.type === CELL_TYPE.MINE;

  button.className = 'cell';
  button.textContent = '';
  button.disabled = gameState.status !== GAME_STATUS.PROCESS ||
    cell.state === CELL_STATE.OPENED;

  if (cell.state === CELL_STATE.FLAGGED) {
    button.classList.add(
      gameState.status === GAME_STATUS.LOSE && cell.type === CELL_TYPE.EMPTY
        ? 'cell-flag-wrong'
        : 'cell-flagged'
    );
    button.textContent = '⚑';
    button.setAttribute('aria-label', position + 'прапорець');

    return;
  }

  if (showMine) {
    button.classList.add(cell.state === CELL_STATE.OPENED ? 'cell-mine-hit' : 'cell-mine');
    button.textContent = '✹';
    button.setAttribute(
      'aria-label',
      position + (cell.state === CELL_STATE.OPENED ? 'міна, на яку натиснули' : 'міна')
    );

    return;
  }

  if (cell.state === CELL_STATE.CLOSED) {
    button.classList.add('cell-closed');
    button.setAttribute('aria-label', position + 'закрита клітинка');

    return;
  }

  button.classList.add('cell-open');

  if (cell.neighborMines > 0) {
    button.classList.add('cell-number-' + cell.neighborMines);
    button.textContent = String(cell.neighborMines);
    button.setAttribute(
      'aria-label',
      position + 'відкрита клітинка, мін поруч: ' + cell.neighborMines
    );
  } else {
    button.setAttribute('aria-label', position + 'відкрита порожня клітинка');
  }
}

function renderBoard() {
  const cellsFragment = document.createDocumentFragment();

  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      const item = document.createElement('li');
      const button = document.createElement('button');

      item.className = 'board-item';
      button.type = 'button';
      button.dataset.row = String(row);
      button.dataset.col = String(col);
      renderCell(button, board[row][col], row, col);
      item.append(button);
      cellsFragment.append(item);
    }
  }

  boardElement.replaceChildren(cellsFragment);
  boardElement.style.setProperty('--board-columns', gameState.cols);
  boardElement.setAttribute(
    'aria-label',
    'Ігрове поле ' + gameState.rows + ' на ' + gameState.cols + ' клітинок'
  );
  boardSizeElement.textContent = 'Поле ' + gameState.rows + ' × ' +
    gameState.cols + ' · ' + gameState.minesCount + ' мін';
}

function updateBoard() {
  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      const cellIndex = row * gameState.cols + col;
      const button = boardElement.children[cellIndex].firstElementChild;

      renderCell(button, board[row][col], row, col);
    }
  }
}

function updateGameMessage() {
  gameStateElement.className = 'board-label';

  if (gameState.status === GAME_STATUS.WIN) {
    gameStateElement.classList.add('board-label-win');
    gameStateElement.textContent = 'Перемога';
    gameMessageElement.textContent = 'Вітаємо! Усі безпечні клітинки відкрито.';

    return;
  }

  if (gameState.status === GAME_STATUS.LOSE) {
    gameStateElement.classList.add('board-label-lose');
    gameStateElement.textContent = 'Поразка';
    gameMessageElement.textContent = 'Ви натрапили на міну. Натисніть «Нова гра», щоб спробувати ще раз.';

    return;
  }

  gameStateElement.textContent = 'Гра триває';
  gameMessageElement.textContent = gameState.timerId === null
    ? 'Відкрийте клітинку, щоб почати гру.'
    : 'Відкрийте всі безпечні клітинки, щоб перемогти.';
}

function updateDisplay() {
  updateBoard();
  renderStats();
  updateGameMessage();
}

function resetGame() {
  stopTimer();
  gameState.status = GAME_STATUS.PROCESS;
  gameState.gameTime = 0;
  board = generateField(gameState.rows, gameState.cols, gameState.minesCount);
  flagModeButton.setAttribute('aria-pressed', 'false');
  renderBoard();
  renderStats();
  updateGameMessage();
}

function getCellButton(event) {
  if (!(event.target instanceof Element)) {
    return null;
  }

  const button = event.target.closest('button.cell');

  return button && boardElement.contains(button) ? button : null;
}

boardElement.addEventListener('click', (event) => {
  const button = getCellButton(event);

  if (!button) {
    return;
  }

  const row = Number(button.dataset.row);
  const col = Number(button.dataset.col);
  const flagMode = flagModeButton.getAttribute('aria-pressed') === 'true';
  const changed = event.shiftKey || flagMode
    ? toggleFlag(row, col)
    : openCell(row, col);

  if (changed) {
    updateDisplay();
  }
});

boardElement.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  const button = getCellButton(event);

  if (button && toggleFlag(Number(button.dataset.row), Number(button.dataset.col))) {
    updateDisplay();
  }
});

flagModeButton.addEventListener('click', () => {
  const isPressed = flagModeButton.getAttribute('aria-pressed') === 'true';

  flagModeButton.setAttribute('aria-pressed', String(!isPressed));
});

newGameButton.addEventListener('click', resetGame);

resetGame();