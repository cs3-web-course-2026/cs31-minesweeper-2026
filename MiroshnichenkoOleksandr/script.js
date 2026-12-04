const ROWS = 10;
const COLS = 10;
const MINES_COUNT = 15;
const TIMER_INTERVAL_MS = 1000;
const COUNTER_MAX = 999;
const FLAG_KEY = 'f';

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
  process: '🙂',
  win: '😎',
  lose: '😵',
};

const STATUS_MESSAGES = {
  process: 'Click a cell to open it. Right-click or press F to place a flag.',
  win: 'You win! All safe cells are opened.',
  lose: 'Game over! You hit a mine.',
};

const gameState = {
  rows: ROWS,
  cols: COLS,
  minesCount: MINES_COUNT,
  status: 'process',
  gameTime: 0,
  timerId: null,
};

let board = [];

function createCell() {
  return {
    type: 'empty',
    neighborMines: 0,
    state: 'closed',
  };
}

function generateField(rows, cols, minesCount) {
  const newBoard = Array.from({ length: rows }, () => Array.from({ length: cols }, createCell));
  let placedMines = 0;

  while (placedMines < minesCount) {
    const row = Math.floor(Math.random() * rows);
    const col = Math.floor(Math.random() * cols);
    const cell = newBoard[row][col];

    if (cell.type !== 'mine') {
      cell.type = 'mine';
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
      if (cell.type === 'empty') {
        cell.neighborMines = getNeighbors(currentBoard, row, col).filter(
          ([neighborRow, neighborCol]) => currentBoard[neighborRow][neighborCol].type === 'mine',
        ).length;
      }
    });
  });
}

function getAllCells() {
  return board.flat();
}

function countFlags() {
  return getAllCells().filter((cell) => cell.state === 'flagged').length;
}

function getFlagsLeft() {
  return gameState.minesCount - countFlags();
}

function startTimer(onTick) {
  if (gameState.timerId !== null || gameState.status !== 'process') {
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

  if (gameState.status !== 'process' || cell.state !== 'closed') {
    return;
  }

  cell.state = 'opened';

  if (cell.type === 'mine') {
    finishGame('lose');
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

  if (gameState.status !== 'process' || cell.state === 'opened') {
    return;
  }

  if (cell.state === 'flagged') {
    cell.state = 'closed';
  } else if (getFlagsLeft() > 0) {
    cell.state = 'flagged';
  }
}

function isWin() {
  return getAllCells().every((cell) => cell.type === 'mine' || cell.state === 'opened');
}

function checkWin() {
  if (gameState.status !== 'process' || !isWin()) {
    return;
  }

  getAllCells()
    .filter((cell) => cell.type === 'mine')
    .forEach((cell) => {
      cell.state = 'flagged';
    });

  finishGame('win');
}

function resetGame() {
  stopTimer();
  gameState.status = 'process';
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
  const isLost = gameState.status === 'lose';

  if (cell.state === 'opened' && cell.type === 'mine') {
    return { classNames: ['cell-mine-exploded'], text: '💥', label: 'exploded mine' };
  }

  if (cell.state === 'flagged' && isLost && cell.type === 'empty') {
    return { classNames: ['cell-flagged-incorrect'], text: '🚩❌', label: 'incorrectly flagged safe cell' };
  }

  if (cell.state === 'flagged') {
    return { classNames: ['cell-flagged'], text: '🚩', label: 'flagged' };
  }

  if (cell.state === 'closed' && isLost && cell.type === 'mine') {
    return { classNames: ['cell-mine'], text: '💣', label: 'mine' };
  }

  if (cell.state === 'opened' && cell.neighborMines > 0) {
    return {
      classNames: ['cell-opened', `cell-number-${cell.neighborMines}`],
      text: String(cell.neighborMines),
      label: `opened, ${getMinesLabel(cell.neighborMines)}`,
    };
  }

  if (cell.state === 'opened') {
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
  flagsCounterElement.textContent = formatCounter(getFlagsLeft());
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

  if (!position || gameState.status !== 'process') {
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