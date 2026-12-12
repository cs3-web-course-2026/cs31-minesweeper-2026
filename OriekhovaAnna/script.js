const DEFAULT_ROWS = 9;
const DEFAULT_COLS = 9;
const DEFAULT_MINES_COUNT = 10;
const TIMER_INTERVAL_MS = 1000;
const SECONDS_PER_MINUTE = 60;
const PAD_LENGTH = 2;
const ASCII_UPPERCASE_A = 65;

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

const DIRECTIONS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

const boardElement = document.getElementById('board');
const minesCounterElement = document.getElementById('mines-counter');
const timerElement = document.getElementById('timer');
const restartButtonElement = document.getElementById('restart-button');
const gameMessageElement = document.getElementById('game-message');

const gameState = {
  rows: DEFAULT_ROWS,
  cols: DEFAULT_COLS,
  minesCount: DEFAULT_MINES_COUNT,
  status: GAME_STATUS.PROCESS,
  gameTime: 0,
  timerId: null,
};

let board = [];


function isInBounds(grid, row, col) {
  return row >= 0 && row < grid.length && col >= 0 && col < grid[0].length;
}


function createEmptyCell() {
  return {
    type: CELL_TYPE.EMPTY,
    neighborMines: 0,
    state: CELL_STATE.CLOSED,
  };
}


function countNeighbourMines(board) {
  for (let row = 0; row < board.length; row++) {
    for (let col = 0; col < board[row].length; col++) {
      if (board[row][col].type === CELL_TYPE.MINE) {
        continue;
      }

      let mineCount = 0;

      for (const [deltaRow, deltaCol] of DIRECTIONS) {
        const neighbourRow = row + deltaRow;
        const neighbourCol = col + deltaCol;

        if (
          isInBounds(board, neighbourRow, neighbourCol) &&
          board[neighbourRow][neighbourCol].type === CELL_TYPE.MINE
        ) {
          mineCount++;
        }
      }

      board[row][col].neighborMines = mineCount;
    }
  }
}


function generateField(rows, cols, minesCount) {
  const board = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => createEmptyCell()),
  );

  const maxMines = Math.min(minesCount, rows * cols);
  let placedMines = 0;

  while (placedMines < maxMines) {
    const randomRow = Math.floor(Math.random() * rows);
    const randomCol = Math.floor(Math.random() * cols);

    if (board[randomRow][randomCol].type !== CELL_TYPE.MINE) {
      board[randomRow][randomCol].type = CELL_TYPE.MINE;
      placedMines++;
    }
  }

  countNeighbourMines(board);

  return board;
}


function countFlaggedCells(board) {
  let flaggedCount = 0;

  for (const row of board) {
    for (const cell of row) {
      if (cell.state === CELL_STATE.FLAGGED) {
        flaggedCount++;
      }
    }
  }

  return flaggedCount;
}


function areAllSafeCellsOpened(board) {
  for (const row of board) {
    for (const cell of row) {
      if (cell.type === CELL_TYPE.EMPTY && cell.state !== CELL_STATE.OPENED) {
        return false;
      }
    }
  }

  return true;
}


function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / SECONDS_PER_MINUTE)).padStart(
    PAD_LENGTH,
    '0',
  );
  const seconds = String(totalSeconds % SECONDS_PER_MINUTE).padStart(
    PAD_LENGTH,
    '0',
  );

  return `${minutes}:${seconds}`;
}


function stopTimer() {
  if (gameState.timerId !== null) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }
}


function startTimer() {
  if (gameState.timerId !== null) {
    return;
  }

  gameState.timerId = setInterval(() => {
    gameState.gameTime++;
    timerElement.textContent = formatTime(gameState.gameTime);
  }, TIMER_INTERVAL_MS);
}


function revealAllMines(board) {
  for (const row of board) {
    for (const cell of row) {
      if (cell.type === CELL_TYPE.MINE && cell.state !== CELL_STATE.FLAGGED) {
        cell.state = CELL_STATE.OPENED;
      }
    }
  }
}


function openCell(row, col) {
  if (
    gameState.status !== GAME_STATUS.PROCESS ||
    !isInBounds(board, row, col)
  ) {
    return;
  }

  const cell = board[row][col];

  if (cell.state === CELL_STATE.OPENED || cell.state === CELL_STATE.FLAGGED) {
    return;
  }

  startTimer();

  if (cell.type === CELL_TYPE.MINE) {
    cell.state = CELL_STATE.OPENED;
    gameState.status = GAME_STATUS.LOSE;
    stopTimer();
    revealAllMines(board);

    return;
  }

  cell.state = CELL_STATE.OPENED;

  if (cell.neighborMines === 0) {
    for (const [deltaRow, deltaCol] of DIRECTIONS) {
      openCell(row + deltaRow, col + deltaCol);
    }
  }

  if (areAllSafeCellsOpened(board)) {
    gameState.status = GAME_STATUS.WIN;
    stopTimer();
  }
}


function toggleFlag(row, col) {
  if (
    gameState.status !== GAME_STATUS.PROCESS ||
    !isInBounds(board, row, col)
  ) {
    return;
  }

  const cell = board[row][col];

  if (cell.state === CELL_STATE.OPENED) {
    return;
  }

  cell.state =
    cell.state === CELL_STATE.CLOSED ? CELL_STATE.FLAGGED : CELL_STATE.CLOSED;
}


function createPortraitImage(src, alt, extraClass) {
  const image = document.createElement('img');

  image.src = src;
  image.alt = alt;
  image.className = extraClass ? `cell-portrait ${extraClass}` : 'cell-portrait';

  return image;
}


function isTriggeredMine(row, col, triggeredCell) {
  return (
    triggeredCell !== null &&
    triggeredCell.row === row &&
    triggeredCell.col === col
  );
}


function buildCellAriaLabel(cell, row, col, triggeredCell) {
  const position = `Row ${row + 1}, column ${col + 1}`;

  if (cell.state === CELL_STATE.FLAGGED) {
    if (gameState.status === GAME_STATUS.LOSE && cell.type !== CELL_TYPE.MINE) {
      return `${position}, false alarm by Carl`;
    }

    return `${position}, marked walker spotted by Daryl`;
  }

  if (cell.state === CELL_STATE.CLOSED) {
    return `${position}, closed`;
  }

  if (cell.type === CELL_TYPE.MINE) {
    return isTriggeredMine(row, col, triggeredCell)
      ? `${position}, triggered walker bite`
      : `${position}, walker lurking`;
  }

  if (cell.neighborMines === 0) {
    return `${position}, cleared empty cell`;
  }

  return `${position}, cleared, ${cell.neighborMines} adjacent walkers`;
}


function applyCellAppearance(button, cell, row, col, triggeredCell) {
  button.className = 'cell';
  button.replaceChildren();
  button.setAttribute(
    'aria-label',
    buildCellAriaLabel(cell, row, col, triggeredCell),
  );

  if (cell.state === CELL_STATE.CLOSED) {
    button.classList.add('cell-closed');

    return;
  }

  if (cell.state === CELL_STATE.FLAGGED) {
    const isWrongFlag =
      gameState.status === GAME_STATUS.LOSE && cell.type !== CELL_TYPE.MINE;

    button.classList.add('cell-closed', 'cell-flagged');

    if (isWrongFlag) {
      const wrongMark = document.createElement('span');

      wrongMark.className = 'icon-wrong';
      wrongMark.setAttribute('aria-hidden', 'true');
      wrongMark.textContent = '×';

      button.classList.add('cell-flagged-wrong');
      button.append(
        createPortraitImage('./images/carl.jpg', 'Carl Grimes', ''),
        wrongMark,
      );

      return;
    }

    button.classList.add('cell-flagged-mine');
    button.append(
      createPortraitImage('./images/daryl.jpg', 'Daryl Dixon', ''),
    );

    return;
  }

  button.classList.add('cell-opened');

  if (cell.type === CELL_TYPE.MINE) {
    button.classList.add('cell-mine');

    if (isTriggeredMine(row, col, triggeredCell)) {
      button.classList.add('cell-mine-exploded');
      button.append(
        createPortraitImage(
          './images/walker.jpg',
          'Triggered walker bite',
          'cell-portrait-bitten',
        ),
      );

      return;
    }

    button.append(createPortraitImage('./images/walker.jpg', 'Walker', ''));

    return;
  }

  if (cell.neighborMines > 0) {
    button.classList.add(`cell-number-${cell.neighborMines}`);
    button.textContent = String(cell.neighborMines);
  }
}


function renderBoard(triggeredCell = null) {
  const focusedButton = document.activeElement?.closest?.('.cell');
  const focusedRow = focusedButton?.dataset.row;
  const focusedCol = focusedButton?.dataset.col;
  const fragment = document.createDocumentFragment();

  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      const button = document.createElement('button');

      button.type = 'button';
      button.dataset.row = String(row);
      button.dataset.col = String(col);
      applyCellAppearance(button, board[row][col], row, col, triggeredCell);
      fragment.appendChild(button);
    }
  }

  boardElement.replaceChildren(fragment);

  if (focusedRow !== undefined && focusedCol !== undefined) {
    boardElement
      .querySelector(`[data-row="${focusedRow}"][data-col="${focusedCol}"]`)
      ?.focus();
  }
}


function updateHud(triggeredCell = null) {
  const remainingFlares = gameState.minesCount - countFlaggedCells(board);

  minesCounterElement.textContent =
    remainingFlares < 0
      ? String(remainingFlares)
      : String(remainingFlares).padStart(PAD_LENGTH, '0');
  timerElement.textContent = formatTime(gameState.gameTime);

  gameMessageElement.classList.remove(
    'status-banner-process',
    'status-banner-win',
  );

  if (gameState.status === GAME_STATUS.WIN) {
    gameMessageElement.classList.add('status-banner-win');
    gameMessageElement.textContent =
      'Walkie-Talkie: "Alexandria is safe! Every safe sector cleared."';

    return;
  }

  if (gameState.status === GAME_STATUS.LOSE) {
    const sectorText = triggeredCell
      ? ` in Sector ${String.fromCharCode(ASCII_UPPERCASE_A + triggeredCell.col)}${triggeredCell.row + 1}`
      : '';

    gameMessageElement.textContent = `Walkie-Talkie: "We are the walking dead." — Walker triggered${sectorText}!`;

    return;
  }

  gameMessageElement.classList.add('status-banner-process');
  gameMessageElement.textContent =
    'Walkie-Talkie: "Alexandria perimeter clear. Watch your step, survivor."';
}


function handleBoardClick(event) {
  if (gameState.status !== GAME_STATUS.PROCESS) {
    return;
  }

  const cellButton = event.target.closest('.cell');

  if (!cellButton) {
    return;
  }

  const row = Number(cellButton.dataset.row);
  const col = Number(cellButton.dataset.col);

  openCell(row, col);

  const triggeredCell =
    gameState.status === GAME_STATUS.LOSE ? { row, col } : null;

  renderBoard(triggeredCell);
  updateHud(triggeredCell);
}


function handleBoardContextMenu(event) {
  event.preventDefault();

  if (gameState.status !== GAME_STATUS.PROCESS) {
    return;
  }

  const cellButton = event.target.closest('.cell');

  if (!cellButton) {
    return;
  }

  const row = Number(cellButton.dataset.row);
  const col = Number(cellButton.dataset.col);

  toggleFlag(row, col);
  renderBoard();
  updateHud();
}


function initGame() {
  stopTimer();
  gameState.status = GAME_STATUS.PROCESS;
  gameState.gameTime = 0;
  board = generateField(
    gameState.rows,
    gameState.cols,
    gameState.minesCount,
  );
  renderBoard();
  updateHud();
}


boardElement.addEventListener('click', handleBoardClick);
boardElement.addEventListener('contextmenu', handleBoardContextMenu);
restartButtonElement.addEventListener('click', initGame);

initGame();
