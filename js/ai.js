// Adversaire : negamax avec elagage alpha-beta.
import { COLS, ROWS, EMPTY, index, other, dropRow, winningCells } from './game.js';

export const LEVELS = {
  facile: { depth: 2, randomness: 0.35 },
  moyen: { depth: 4, randomness: 0 },
  difficile: { depth: 8, randomness: 0 },
};

const WIN = 1_000_000;
// Le centre d'abord : meilleur jeu et elagage plus efficace.
const ORDER = [3, 2, 4, 1, 5, 0, 6];

// Toutes les fenetres de 4 cases alignees.
const WINDOWS = [];
for (let row = 0; row < ROWS; row++) {
  for (let col = 0; col < COLS; col++) {
    for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const endCol = col + 3 * dc;
      const endRow = row + 3 * dr;
      if (endCol < COLS && endRow >= 0 && endRow < ROWS) {
        WINDOWS.push([0, 1, 2, 3].map((k) => index(col + k * dc, row + k * dr)));
      }
    }
  }
}

/** Estimation de la position, du point de vue de `player`. */
function evaluate(board, player) {
  let score = 0;
  for (let row = 0; row < ROWS; row++) {
    const cell = board[index(3, row)];
    if (cell !== EMPTY) score += cell === player ? 3 : -3;
  }
  for (const window of WINDOWS) {
    let mine = 0;
    let theirs = 0;
    for (const i of window) {
      if (board[i] === player) mine++;
      else if (board[i] !== EMPTY) theirs++;
    }
    if (theirs === 0) score += mine === 3 ? 5 : mine === 2 ? 2 : 0;
    else if (mine === 0) score -= theirs === 3 ? 5 : theirs === 2 ? 2 : 0;
  }
  return score;
}

function negamax(board, player, depth, alpha, beta) {
  let best = -Infinity;
  for (const col of ORDER) {
    const row = dropRow(board, col);
    if (row < 0) continue;
    const i = index(col, row);
    board[i] = player;
    let score;
    if (winningCells(board, col, row).length) score = WIN + depth; // gagner vite
    else if (depth <= 1) score = evaluate(board, player);
    else score = -negamax(board, other(player), depth - 1, -beta, -alpha);
    board[i] = EMPTY;
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best === -Infinity ? 0 : best; // grille pleine : nul
}

function wins(board, col, player) {
  const row = dropRow(board, col);
  const i = index(col, row);
  board[i] = player;
  const won = winningCells(board, col, row).length > 0;
  board[i] = EMPTY;
  return won;
}

/** Colonne choisie par l'ordinateur, ou -1 si la grille est pleine. */
export function chooseMove(board, player, level = 'moyen', random = Math.random) {
  const { depth, randomness } = LEVELS[level];
  const work = board.slice();
  const moves = ORDER.filter((col) => dropRow(work, col) >= 0);
  if (!moves.length) return -1;

  const winning = moves.find((col) => wins(work, col, player));
  if (winning !== undefined) return winning;
  if (random() < randomness) return moves[Math.floor(random() * moves.length)];

  let bestScore = -Infinity;
  let best = [];
  for (const col of moves) {
    const i = index(col, dropRow(work, col));
    work[i] = player;
    // Fenetre ouverte juste sous le meilleur score, pour reconnaitre les egalites.
    const score = -negamax(work, other(player), depth - 1, -Infinity, -bestScore + 1);
    work[i] = EMPTY;
    if (score > bestScore) {
      bestScore = score;
      best = [col];
    } else if (score === bestScore) {
      best.push(col);
    }
  }
  return best[Math.floor(random() * best.length)];
}
