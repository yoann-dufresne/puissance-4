// Le calcul de l'ordinateur tourne a part, pour ne pas figer la page.
import { chooseMove } from './ai.js';

self.onmessage = ({ data: { board, player, level } }) => {
  self.postMessage(chooseMove(board, player, level));
};
