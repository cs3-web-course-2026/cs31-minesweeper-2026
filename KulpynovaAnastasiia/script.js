* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background: #e9eef3;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh; /* Центруємо гру по висоті */
}

.game {
  background: #fff;
  border-radius: 12px;
  padding: 1rem;
  box-shadow: 0 4px 16px rgb(0 0 0 / 10%);
  max-width: 100%;
}

.game-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.game-indicator {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  font-size: 1.2rem;
}

.game-start {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 8px;
  background: #2c7be5;
  color: #fff;
  cursor: pointer;
  font-weight: 600;
  transition: background 0.2s;
}

.game-start:hover {
  background: #1a5fb4;
}

/* ОСЬ ГОЛОВНЕ ВИПРАВЛЕННЯ ДЛЯ СІТКИ */
.game-board {
  display: grid;
  /* Фіксуємо розмір клітинки в 30px, щоб вона не розтягувалась */
  grid-template-columns: repeat(10, 30px); 
  gap: 4px;
  background: #dfe6ec; /* Легкий фон для всієї сітки */
  padding: 4px;
  border-radius: 8px;
}

.cell {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 4px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  user-select: none;
  padding: 0;
  transition: background 0.1s;
}

/* Стани клітинок (ваш дизайн) */
.cell-closed {
  background: #b7c4d0;
}

.cell-closed:hover {
  background: #a3b3c2;
}

.cell-open {
  background: #fff; /* Відкрита клітинка біла */
  cursor: default;
  box-shadow: inset 0 0 0 1px #dfe6ec; /* Легка рамка */
}

/* Прапорці та міни */
.cell-flag {
  background: #ffd66b;
}

.cell-flag-mine {
  background: #ff9f43;
}

.cell-mine {
  background: #ff6b6b;
  cursor: default;
}

.cell-mine-hit {
  background: #d63031;
  color: #fff;
}

/* Кольори для цифр */
.cell-open[data-value="1"] { color: #1976d2; }
.cell-open[data-value="2"] { color: #388e3c; }
.cell-open[data-value="3"] { color: #d32f2f; }
.cell-open[data-value="4"] { color: #7b1fa2; }
.cell-open[data-value="5"] { color: #ff8f00; }
.cell-open[data-value="6"] { color: #0097a7; }
.cell-open[data-value="7"] { color: #212121; }
.cell-open[data-value="8"] { color: #757575; }

/* Адаптивність для телефонів */
@media (width <= 480px) {
  .game-board {
    grid-template-columns: repeat(10, 24px);
  }
  .cell {
    width: 24px;
    height: 24px;
    font-size: 0.8rem;
  }
}
