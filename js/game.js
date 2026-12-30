// Regles du jeu, sans affichage.
// La grille est un tableau de COLS * ROWS cases ; la ligne 0 est celle du bas.
export const COLS = 7;
export const ROWS = 6;
export const EMPTY = 0;

export const index = (col, row) => row * COLS + col;
export const other = (player) => 3 - player;
export const createBoard = () => new Array(COLS * ROWS).fill(EMPTY);

/** Ligne ou tomberait un jeton dans la colonne, ou -1 si elle est pleine. */
export function dropRow(board, col) {
  for (let row = 0; row < ROWS; row++) {
    if (board[index(col, row)] === EMPTY) return row;
  }
  return -1;
}

export const isFull = (board) => board.every((cell) => cell !== EMPTY);

/**
 * Cases alignees (4 ou plus) passant par (col, row), ou tableau vide.
 */
export function winningCells(board, col, row) {
  const player = board[index(col, row)];
  if (player === EMPTY) return [];
  const cells = new Set();
  for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const line = [index(col, row)];
    for (const sign of [1, -1]) {
      let c = col + sign * dc;
      let r = row + sign * dr;
      while (c >= 0 && c < COLS && r >= 0 && r < ROWS && board[index(c, r)] === player) {
        line.push(index(c, r));
        c += sign * dc;
        r += sign * dr;
      }
    }
    if (line.length >= 4) line.forEach((i) => cells.add(i));
  }
  return [...cells];
}
