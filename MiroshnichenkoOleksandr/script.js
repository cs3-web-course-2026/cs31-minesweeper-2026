const ROWS = 10;
const COLS = 10;
const MINES_COUNT = 15;
const TIMER_INTERVAL_MS = 1000;
const COUNTER_MAX = 999;
const FLAG_KEY = 'f';

const CELL_TYPE = Object.freeze({
  EMPTY: 'empty',
  MINE: 'mine',
});

const CELL_STATE = Object.freeze({
  CLOSED: 'closed',
  OPENED: 'opened',
  FLAGGED: 'flagged',
});

const GAME_STATUS = Object.freeze({
  PROCESS: 'process',
  WIN: 'win',
  LOSE: 'lose',
});

const NEIGHBOR_OFFSETS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

const STATUS_FACES = {
  [GAME_STATUS.PROCESS]: '🙂',
  [GAME_STATUS.WIN]: '😎',
  [GAME_STATUS.LOSE]: '😵',
};

const STATUS_MESSAGES = {
  [GAME_STATUS.PROCESS]: 'Click a cell to open it. Right-click or press F to place a flag.',
  [GAME_STATUS.WIN]: 'You win! All safe cells are opened.',
  [GAME_STATUS.LOSE]: 'Game over! You hit a mine.',
};

const gameState = {
  rows: ROWS,
  cols: COLS,
  minesCount: MINES_COUNT,
  status: GAME_STATUS.PROCESS,
  gameTime: 0,
  timerId: null,
};

let board = [];

function createCell() {
  return {
    type: CELL_TYPE.EMPTY,
    neighborMines: 0,
    state: CELL_STATE.CLOSED,
  };
}

function generateField(rows, cols, minesCount) {
  const newBoard = Array.from({ length: rows }, () => Array.from({ length: cols }, createCell));
  let placedMines = 0;

  while (placedMines < minesCount) {
    const row = Math.floor(Math.random() * rows);
    const col = Math.floor(Math.random() * cols);
    const cell = newBoard[row][col];

    if (cell.type !== CELL_TYPE.MINE) {
      cell.type = CELL_TYPE.MINE;
      placedMines += 1;
    }
  }

  return newBoard;
}

function getNeighbors(currentBoard, row, col) {
  return NEIGHBOR_OFFSETS.map(([rowOffset, colOffset]) => [row + rowOffset, col + colOffset]).filter(
    ([neighborRow, neighborCol]) =>
      neighborRow >= 0 &&
      neighborRow < currentBoard.length &&
      neighborCol >= 0 &&
      neighborCol < currentBoard[neighborRow].length,
  );
}

function countNeighbourMines(currentBoard) {
  currentBoard.forEach((cells, row) => {
    cells.forEach((cell, col) => {
      if (cell.type === CELL_TYPE.EMPTY) {
        cell.neighborMines = getNeighbors(currentBoard, row, col).filter(
          ([neighborRow, neighborCol]) => currentBoard[neighborRow][neighborCol].type === CELL_TYPE.MINE,
        ).length;
      }
    });
  });
}

function getAllCells(currentBoard) {
  return currentBoard.flat();
}

function countFlags(currentBoard) {
  return getAllCells(currentBoard).filter((cell) => cell.state === CELL_STATE.FLAGGED).length;
}

function getFlagsLeft(currentBoard, minesCount) {
  return minesCount - countFlags(currentBoard);
}

function isWin(currentBoard) {
  return getAllCells(currentBoard).every(
    (cell) => cell.type === CELL_TYPE.MINE || cell.state === CELL_STATE.OPENED,
  );
}

function startTimer(onTick) {
  if (gameState.timerId !== null || gameState.status !== GAME_STATUS.PROCESS) {
    return;
  }

  gameState.timerId = setInterval(() => {
    gameState.gameTime += 1;
    onTick();
  }, TIMER_INTERVAL_MS);
}

function stopTimer() {
  clearInterval(gameState.timerId);
  gameState.timerId = null;
}

function finishGame(status) {
  gameState.status = status;
  stopTimer();
}

function openCell(row, col) {
  const cell = board[row][col];

  if (gameState.status !== GAME_STATUS.PROCESS || cell.state !== CELL_STATE.CLOSED) {
    return;
  }

  cell.state = CELL_STATE.OPENED;

  if (cell.type === CELL_TYPE.MINE) {
    finishGame(GAME_STATUS.LOSE);
    return;
  }

  if (cell.neighborMines === 0) {
    getNeighbors(board, row, col).forEach(([neighborRow, neighborCol]) => {
      openCell(neighborRow, neighborCol);
    });
  }
}

function toggleFlag(row, col) {
  const cell = board[row][col];

  if (gameState.status !== GAME_STATUS.PROCESS || cell.state === CELL_STATE.OPENED) {
    return;
  }

  if (cell.state === CELL_STATE.FLAGGED) {
    cell.state = CELL_STATE.CLOSED;
  } else if (getFlagsLeft(board, gameState.minesCount) > 0) {
    cell.state = CELL_STATE.FLAGGED;
  }
}

function checkWin() {
  if (gameState.status !== GAME_STATUS.PROCESS || !isWin(board)) {
    return;
  }

  getAllCells(board)
    .filter((cell) => cell.type === CELL_TYPE.MINE)
    .forEach((cell) => {
      cell.state = CELL_STATE.FLAGGED;
    });

  finishGame(GAME_STATUS.WIN);
}

function resetGame() {
  stopTimer();
  gameState.status = GAME_STATUS.PROCESS;
  gameState.gameTime = 0;
  board = generateField(gameState.rows, gameState.cols, gameState.minesCount);
  countNeighbourMines(board);
}

const boardElement = document.getElementById('board');
const flagsCounterElement = document.getElementById('mine-counter-value');
const timerElement = document.getElementById('timer-value');
const restartButton = document.querySelector('.restart-button');
const messageElement = document.getElementById('game-message');

function formatCounter(value) {
  const clampedValue = Math.min(Math.max(value, 0), COUNTER_MAX);
  return String(clampedValue).padStart(3, '0');
}

function getMinesLabel(count) {
  return count === 1 ? '1 adjacent mine' : `${count} adjacent mines`;
}

function getCellView(cell) {
  const isLost = gameState.status === GAME_STATUS.LOSE;
  const isMine = cell.type === CELL_TYPE.MINE;

  if (cell.state === CELL_STATE.OPENED && isMine) {
    return { classNames: ['cell-mine-exploded'], text: '💥', label: 'exploded mine' };
  }

  if (cell.state === CELL_STATE.FLAGGED && isLost && !isMine) {
    return { classNames: ['cell-flagged-incorrect'], text: '🚩❌', label: 'incorrectly flagged safe cell' };
  }

  if (cell.state === CELL_STATE.FLAGGED) {
    return { classNames: ['cell-flagged'], text: '🚩', label: 'flagged' };
  }

  if (cell.state === CELL_STATE.CLOSED && isLost && isMine) {
    return { classNames: ['cell-mine'], text: '💣', label: 'mine' };
  }

  if (cell.state === CELL_STATE.OPENED && cell.neighborMines > 0) {
    return {
      classNames: ['cell-opened', `cell-number-${cell.neighborMines}`],
      text: String(cell.neighborMines),
      label: `opened, ${getMinesLabel(cell.neighborMines)}`,
    };
  }

  if (cell.state === CELL_STATE.OPENED) {
    return { classNames: ['cell-opened'], text: '', label: 'opened, empty' };
  }

  return { classNames: ['cell-closed'], text: '', label: 'closed' };
}

function createBoardElement() {
  const fragment = document.createDocumentFragment();

  board.forEach((cells, row) => {
    cells.forEach((cell, col) => {
      const cellElement = document.createElement('button');
      cellElement.type = 'button';
      cellElement.dataset.row = String(row);
      cellElement.dataset.col = String(col);
      fragment.append(cellElement);
    });
  });

  boardElement.style.setProperty('--board-columns', String(gameState.cols));
  boardElement.replaceChildren(fragment);
}

function renderBoard() {
  board.forEach((cells, row) => {
    cells.forEach((cell, col) => {
      const cellElement = boardElement.children[row * gameState.cols + col];
      const { classNames, text, label } = getCellView(cell);

      cellElement.className = ['cell', ...classNames].join(' ');
      cellElement.textContent = text;
      cellElement.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}, ${label}`);
    });
  });
}

function renderTimer() {
  timerElement.textContent = formatCounter(gameState.gameTime);
}

function renderStatusBar() {
  flagsCounterElement.textContent = formatCounter(getFlagsLeft(board, gameState.minesCount));
  restartButton.textContent = STATUS_FACES[gameState.status];
  messageElement.textContent = STATUS_MESSAGES[gameState.status];
  renderTimer();
}

function render() {
  renderBoard();
  renderStatusBar();
}

function getCellPosition(target) {
  const cellElement = target.closest('.cell');

  if (!cellElement) {
    return null;
  }

  return {
    row: Number(cellElement.dataset.row),
    col: Number(cellElement.dataset.col),
  };
}

function handleCellAction(target, action) {
  const position = getCellPosition(target);

  if (!position || gameState.status !== GAME_STATUS.PROCESS) {
    return;
  }

  startTimer(renderTimer);
  action(position.row, position.col);
  checkWin();
  render();
}

function handleBoardClick(event) {
  handleCellAction(event.target, openCell);
}

function handleBoardContextMenu(event) {
  event.preventDefault();
  handleCellAction(event.target, toggleFlag);
}

function handleBoardKeydown(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }

  if (event.key.toLowerCase() === FLAG_KEY) {
    handleCellAction(event.target, toggleFlag);
  }
}

function startNewGame() {
  resetGame();
  createBoardElement();
  render();
}

boardElement.addEventListener('click', handleBoardClick);
boardElement.addEventListener('contextmenu', handleBoardContextMenu);
boardElement.addEventListener('keydown', handleBoardKeydown);
restartButton.addEventListener('click', startNewGame);

startNewGame();