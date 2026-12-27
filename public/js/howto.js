// Tutorial pages: scripted moves on a small real board (generate/floodReveal) using the board CSS.
import { generate, floodReveal, neighbors } from './minesweeper.js';
import { caption, chips, el, keycap, pointer, steps } from './tutorial.js';
import { t } from './i18n.js';

const W = 9;
const H = 6;
let cached = null;

// Find a small board where the opening shows a forced flag and a chord.
function script() {
  if (cached) return cached;
  for (let s = 0; s < 2000; s++) {
    const b = generate(`tutorial-${s}`, { w: W, h: H, mines: 8 });
    const nb = neighbors(W, H);
    const open = new Uint8Array(W * H);
    const first = floodReveal(b, open, b.start);
    const sc = b.start % W;
    if (first.length < 20 || first.length > 34 || sc < 3 || sc > 5) continue;
    const hidden = i => nb[i].filter(j => !open[j]);
    let flag = -1;
    for (const i of first) {
      const h = hidden(i);
      if (b.counts[i] === 1 && h.length === 1) { flag = h[0]; break; }
    }
    if (flag < 0) continue;
    let chord = -1;
    for (const i of first) {
      const h = hidden(i);
      if (b.counts[i] === 1 && h.includes(flag) && h.length >= 2 && h.length <= 4) { chord = i; break; }
    }
    if (chord < 0) continue;
    const afterChord = open.slice();
    const chordOpened = hidden(chord).filter(j => j !== flag).flatMap(j => floodReveal(b, afterChord, j));
    const boom = [...Array(W * H).keys()].find(i => b.isMine[i] && i !== flag && !hidden(chord).includes(i));
    cached = { b, first, flag, chord, chordOpened, boom };
    return cached;
  }
  throw new Error('no tutorial board');
}

function miniBoard(stage, b, size = 29) {
  const board = el('div', 'board playing', stage);
  board.style.setProperty('--cols', W);
  board.style.setProperty('--cell-size', `${size}px`);
  const cells = Array.from({ length: W * H }, () => el('div', 'cell', board));
  return {
    board,
    cells,
    // open: Set of open cells, flags: Set, pop: Set of cells that animate in
    set({ open = new Set(), flags = new Set(), pop = new Set(), start = false, boom = -1 } = {}) {
      cells.forEach((c, i) => {
        let cls = 'cell';
        let txt = '';
        if (boom >= 0 && b.isMine[i] && !flags.has(i)) cls += ' mine open';
        else if (open.has(i)) {
          cls += ' open';
          const n = b.counts[i];
          if (n) { cls += ` n n${n}`; txt = n; }
        } else if (flags.has(i)) cls += ' flag';
        else if (start && i === b.start) cls += ' start';
        if (i === boom) cls += ' boom';
        if (pop.has(i)) cls += ' pop';
        if (c.className !== cls) c.className = cls;
        if (c.textContent !== String(txt)) c.textContent = txt;
      });
      board.classList.toggle('playing', boom < 0);
    },
  };
}

export const pages = [
  {
    title: t('Open the field'),
    text: t('Clear every square that hides <b>no mine</b>. Tap a square to open it; empty areas open up by themselves. Each number tells how many mines touch that square – including diagonally.'),
    scene(stage) {
      const { b, first } = script();
      const v = miniBoard(stage, b);
      const ptr = pointer(stage);
      const cap = caption(stage);
      return steps([1, 2.8], k => {
        v.set(k ? { open: new Set(first), pop: new Set(first) } : {});
        cap.set(k ? t('The numbers count touching mines') : t('Tap to open'));
      }, { ptr, tap: k => (k ? v.cells[b.start] : null) });
    },
  },
  {
    title: t('Flag the mines'),
    text: t('A <b>1</b> with only one closed square next to it? That square is a mine. <b>Right-click</b> or <b>long-press</b> to plant a flag – or switch the slider under the board to flag mode (<kbd>Space</kbd>).'),
    scene(stage) {
      const { b, first, flag } = script();
      const v = miniBoard(stage, b);
      const ptr = pointer(stage);
      const cap = caption(stage);
      const open = new Set(first);
      return steps([1.2, 2.4], k => {
        v.set({ open, flags: k ? new Set([flag]) : new Set(), pop: k ? new Set([flag]) : new Set() });
        cap.set(k ? t('Flagged!') : t('Long-press to flag'));
      }, { ptr, tap: k => (k ? [v.cells[flag], { long: true }] : null), lead: 0.9 });
    },
  },
  {
    title: t('Chord'),
    text: t('When a number already has as many flags around it as it says, <b>click the number</b> to open all its other neighbours in one go. Careful: a wrong flag means a mine goes off.'),
    scene(stage) {
      const { b, first, flag, chord, chordOpened } = script();
      const v = miniBoard(stage, b);
      const ptr = pointer(stage);
      const cap = caption(stage);
      return steps([1.2, 2.4], k => {
        const open = new Set(first);
        if (k) chordOpened.forEach(i => open.add(i));
        v.set({ open, flags: new Set([flag]), pop: k ? new Set(chordOpened) : new Set() });
        cap.set(k ? (chordOpened.length === 1 ? t('Opened 1 square') : t('Opened {n} squares', { n: chordOpened.length })) : t('Click the number'));
      }, { ptr, tap: k => (k ? v.cells[chord] : null) });
    },
  },
  {
    title: t('Don\'t guess wrong'),
    text: t('Open a mine and the game is over – every mine is shown. Open all safe squares to win against the clock. The counter shows mines left (mines minus flags).'),
    scene(stage) {
      const { b, first, flag, boom } = script();
      const v = miniBoard(stage, b);
      const ptr = pointer(stage);
      const cap = caption(stage);
      return steps([1.2, 2.4], k => {
        v.set({ open: new Set(first), flags: new Set([flag]), boom: k ? boom : -1 });
        cap.set(k ? t('Boom!') : '');
      }, { ptr, tap: k => (k ? v.cells[boom] : null) });
    },
  },
  {
    title: t('No-guess mode & seeds'),
    text: t('Turn on <b>No-guess mode</b> in the ⚙ menu: start on the marked square and every board can be cleared by <b>pure logic</b>. Every board has a <b>seed</b> – type one in to replay it; <b>Retry</b> restarts the same board, <b>New</b> deals another.'),
    scene(stage) {
      const { b } = script();
      stage.style.flexDirection = 'column';
      stage.style.gap = '0.6rem';
      const c = chips(stage, [t('Classic'), t('No-guess')]);
      const v = miniBoard(stage, b, 23);
      return steps([1.5, 2.5], k => {
        c.set(k);
        v.set({ start: k === 1 });
      });
    },
  },
];
