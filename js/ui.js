import { COLS, ROWS, createBoard, dropRow, index, isFull, other, winningCells } from './game.js';

const NAMES = { 1: 'Rouge', 2: 'Jaune' };
const AI = 2; // contre l'ordinateur, l'humain est rouge
const AI_DELAY = 500; // ms, pour laisser voir le coup precedent

const $ = (selector) => document.querySelector(selector);
const boardEl = $('#board');
const statusEl = $('#status');
const modeEl = $('#mode');
const levelEl = $('#level');

let board;
let current;
let over;
let starter = 1;
let scores = { 1: 0, 2: 0 };
let worker = null;
let timer = null;

const vsComputer = () => modeEl.value === 'ordinateur';
const aiTurn = () => vsComputer() && current === AI;
const label = (player) => {
  if (!vsComputer()) return NAMES[player];
  return player === AI ? 'Ordinateur' : 'Vous';
};

const columns = Array.from({ length: COLS }, (_, col) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'column';
  for (let row = ROWS - 1; row >= 0; row--) {
    const cell = document.createElement('span');
    cell.className = 'cell';
    cell.dataset.row = row;
    button.append(cell);
  }
  button.addEventListener('click', () => {
    if (over) newGame();
    else if (!aiTurn()) play(col);
  });
  boardEl.append(button);
  return button;
});

const cellAt = (col, row) => columns[col].querySelector(`[data-row="${row}"]`);

function describeColumn(col) {
  const tokens = [];
  for (let row = 0; row < ROWS; row++) {
    const player = board[index(col, row)];
    if (player) tokens.push(NAMES[player].toLowerCase());
  }
  const content = tokens.length ? `de bas en haut : ${tokens.join(', ')}` : 'vide';
  columns[col].setAttribute('aria-label', `Colonne ${col + 1}, ${content}`);
}

function showStatus(text) {
  statusEl.textContent = over ? `${text} Touchez la grille pour rejouer.` : text;
  boardEl.dataset.turn = over || aiTurn() ? '' : current;
  boardEl.classList.toggle('over', over);
}

function showScores() {
  for (const player of [1, 2]) {
    $(`#name-${player}`).textContent = label(player);
    $(`#score-${player}`).textContent = scores[player];
    $(`#card-${player}`).classList.toggle('active', !over && current === player);
  }
}

function showTurn() {
  if (aiTurn()) showStatus("L'ordinateur réfléchit...");
  else showStatus(vsComputer() ? 'À vous de jouer' : `Au tour de ${NAMES[current]}`);
  showScores();
}

function play(col) {
  const row = dropRow(board, col);
  if (row < 0) return;
  board[index(col, row)] = current;

  boardEl.querySelector('.last')?.classList.remove('last');
  const cell = cellAt(col, row);
  cell.style.setProperty('--fall', ROWS - row);
  cell.classList.add(`p${current}`, 'last');
  describeColumn(col);

  const line = winningCells(board, col, row);
  if (line.length) {
    over = true;
    scores[current]++;
    for (const i of line) cellAt(i % COLS, Math.floor(i / COLS)).classList.add('win');
    if (!vsComputer()) showStatus(`${NAMES[current]} gagne !`);
    else showStatus(current === AI ? "L'ordinateur gagne." : 'Vous avez gagné !');
    showScores();
  } else if (isFull(board)) {
    over = true;
    showStatus('Match nul.');
    showScores();
  } else {
    current = other(current);
    showTurn();
    if (aiTurn()) askComputer();
  }
}

function stopComputer() {
  clearTimeout(timer);
  worker?.terminate();
  worker = null;
}

function askComputer() {
  const start = performance.now();
  worker ??= new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data: col }) => {
    timer = setTimeout(() => play(col), Math.max(0, AI_DELAY - (performance.now() - start)));
  };
  worker.onerror = () => showStatus("L'ordinateur n'a pas pu démarrer : rechargez la page.");
  worker.postMessage({ board, player: AI, level: levelEl.value });
}

function newGame() {
  stopComputer();
  // Chacun son tour de commencer, sauf si la partie en cours est abandonnee.
  if (over) starter = other(starter);
  board = createBoard();
  current = starter;
  over = false;
  for (const cell of boardEl.querySelectorAll('.cell')) cell.className = 'cell';
  columns.forEach((_, col) => describeColumn(col));
  showTurn();
  if (aiTurn()) askComputer();
}

function resetMatch() {
  scores = { 1: 0, 2: 0 };
  starter = 1;
  over = false;
  levelEl.closest('label').hidden = !vsComputer();
  newGame();
}

$('#new-game').addEventListener('click', newGame);
modeEl.addEventListener('change', resetMatch);
levelEl.addEventListener('change', resetMatch);

document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest('select')) return;
  const col = Number(event.key) - 1;
  if (Number.isInteger(col) && col >= 0 && col < COLS) {
    columns[col].focus();
    columns[col].click();
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    const focused = columns.indexOf(document.activeElement);
    const step = event.key === 'ArrowLeft' ? -1 : 1;
    columns[focused < 0 ? 3 : (focused + step + COLS) % COLS].focus();
  }
});

resetMatch();
