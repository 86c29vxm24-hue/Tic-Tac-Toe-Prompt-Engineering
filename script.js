/** @type {Array<('circle'|'cross'|null)>} */
let fields = [
  null, null, null,
  null, null, null,
  null, null, null
];

/** @type {'circle'|'cross'} */
let currentPlayer = 'circle'; // switches between 'circle' and 'cross'
/** @type {boolean} */
let gameOver = false;
/** @type {number[]|null} */
let winningCombo = null;


/** Initializes the game. */
function init() {
  render();
}

/** Renders the board into #content. */
function render() {
  let html = '<table>';

  for (let row = 0; row < 3; row++) {
    html += '<tr>';

    for (let col = 0; col < 3; col++) {
      const index = row * 3 + col;
      const value = fields[index];

      let cellContent = '';
      if (value === 'circle') {
        cellContent = generateCircleSVG();
      } else if (value === 'cross') {
        cellContent = generateCrossSVG();
      }

      // onclick attribute: call handleClick on click and pass this
      const clickAttr = (!gameOver && value === null) ? `onclick="handleClick(${index}, this)"` : '';
      html += `<td data-index="${index}" ${clickAttr}>${cellContent}</td>`;
    }

    html += '</tr>';
  }

  html += '</table>';
  document.getElementById('content').innerHTML = html;
}

/**
 * Handles a click on a cell.
 * @param {number} index
 * @param {HTMLTableCellElement} tdElement
 */
function handleClick(index, tdElement) {
  if (gameOver) return;
  if (fields[index] !== null) return;

  // Set the field
  fields[index] = currentPlayer;

  // Write the symbol directly into the clicked cell
  if (currentPlayer === 'circle') {
    tdElement.innerHTML = generateCircleSVG();
    currentPlayer = 'cross';
  } else {
    tdElement.innerHTML = generateCrossSVG();
    currentPlayer = 'circle';
  }

  // Remove click handler
  tdElement.removeAttribute('onclick');

  // After each click, check if the game is over
  checkGameOver();
}

/** Checks for win or draw and triggers the end. */
function checkGameOver() {
  const win = getWinningCombo();

  if (win) {
    gameOver = true;
    winningCombo = win;

    const winner = fields[win[0]]; // 'circle' oder 'cross'
    disableAllClicks();

    // First show cells -> animate line -> then WINNER overlay
    animateWinSequence(win, winner);
    return;
  }

  // DRAW: if no winner and all cells are filled
  const isDraw = fields.every(f => f !== null);
  if (isDraw) {
    gameOver = true;
    disableAllClicks();
    showResultOverlay('draw');
  }
}


  // Draw: all cells are filled
  const isDraw = fields.every(f => f !== null);
  if (isDraw) {
    gameOver = true;
    disableAllClicks();
  }

/**
 * Starts the win animations in sequence.
 * @param {number[]} combo
 * @param {'circle'|'cross'} winner
 */
function animateWinSequence(combo, winner) {
  highlightWinningCells(combo, () => {
    drawWinningLineAnimated(combo, () => {
      showResultOverlay('winner', winner);
    });
  });
}


/**
 * Highlights the winning cells in sequence.
 * @param {number[]} combo
 * @param {() => void} callback
 */
function highlightWinningCells(combo, callback) {
  const cells = document.querySelectorAll('td');

  // Alle bisherigen Markierungen entfernen
  cells.forEach(td => td.classList.remove('win-cell'));

  // nacheinander highlighten
  let step = 0;

  function next() {
    if (step > 0) {
      cells[combo[step - 1]].classList.remove('win-cell');
    }

    if (step < combo.length) {
      cells[combo[step]].classList.add('win-cell');
      step++;
      setTimeout(next, 300); // speed of the highlight
    } else {
      // at the end, briefly mark all three at once
      combo.forEach(i => cells[i].classList.add('win-cell'));
      setTimeout(() => callback(), 250);
    }
  }

  next();
}


/**
 * Determines the winning combination.
 * @returns {number[]|null}
 */
function getWinningCombo() {
  const combos = [
    [0,1,2], [3,4,5], [6,7,8], // Reihen
    [0,3,6], [1,4,7], [2,5,8], // Spalten
    [0,4,8], [2,4,6]           // Diagonalen
  ];

  for (const combo of combos) {
    const [a, b, c] = combo;
    if (fields[a] && fields[a] === fields[b] && fields[a] === fields[c]) {
      return combo;
    }
  }
  return null;
}

/** Disables all clickable cells. */
function disableAllClicks() {
  const tds = document.querySelectorAll('td[onclick]');
  tds.forEach(td => td.removeAttribute('onclick'));
}

/**
 * Draws the winning line as an animated SVG overlay.
 * @param {number[]} combo
 * @param {() => void} [callback]
 */
function drawWinningLineAnimated(combo, callback) {
  const content = document.getElementById('content');
  const table = content.querySelector('table');
  const cells = table.querySelectorAll('td');

  const startCell = cells[combo[0]];
  const endCell   = cells[combo[2]];

  const tableRect = table.getBoundingClientRect();
  const startRect = startCell.getBoundingClientRect();
  const endRect   = endCell.getBoundingClientRect();

  const x1 = (startRect.left - tableRect.left) + startRect.width / 2;
  const y1 = (startRect.top  - tableRect.top)  + startRect.height / 2;
  const x2 = (endRect.left   - tableRect.left) + endRect.width / 2;
  const y2 = (endRect.top    - tableRect.top)  + endRect.height / 2;

  // remove old line
  const old = document.getElementById('winLine');
  if (old) old.remove();

  // overlay SVG sized to the table
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('id', 'winLine');
  svg.setAttribute('class', 'win-line');
  svg.setAttribute('width', table.offsetWidth);
  svg.setAttribute('height', table.offsetHeight);
  svg.setAttribute('viewBox', `0 0 ${table.offsetWidth} ${table.offsetHeight}`);

  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', x1);
  line.setAttribute('y1', y1);
  line.setAttribute('x2', x2);
  line.setAttribute('y2', y2);
  line.setAttribute('stroke', 'white');
  line.setAttribute('stroke-width', '6');
  line.setAttribute('stroke-linecap', 'round');

  // Animation: line is "drawn"
  const length = Math.hypot(x2 - x1, y2 - y1);
  line.style.strokeDasharray = length;
  line.style.strokeDashoffset = length;

  // (optional) weicher Übergang
  line.style.transition = 'stroke-dashoffset 450ms ease';

  svg.appendChild(line);
  content.appendChild(svg);

  // Trigger the transition
  requestAnimationFrame(() => {
    line.style.strokeDashoffset = '0';
  });

  // callback after the animation ends
  setTimeout(() => {
    if (callback) callback();
  }, 480);
}


/**
 * Creates the SVG for the circle.
 * @returns {string}
 */
function generateCircleSVG() {
  return `
    <svg width="70" height="70" viewBox="0 0 70 70" xmlns="http://www.w3.org/2000/svg" aria-label="Circle">
      <circle
        cx="35"
        cy="35"
        r="28"
        fill="none"
        stroke="#00B0EF"
        stroke-width="6"
        stroke-linecap="round"
        stroke-dasharray="176"
        stroke-dashoffset="176"
      >
        <animate attributeName="stroke-dashoffset" from="176" to="0" dur="0.8s" fill="freeze" />
      </circle>
    </svg>
  `;
}

/**
 * Creates the SVG for the cross.
 * @returns {string}
 */
function generateCrossSVG() {
  return `
    <svg width="70" height="70" viewBox="0 0 70 70" xmlns="http://www.w3.org/2000/svg" aria-label="Cross">
      <line
        x1="16" y1="16"
        x2="54" y2="54"
        stroke="#FFC000"
        stroke-width="6"
        stroke-linecap="round"
        stroke-dasharray="60"
        stroke-dashoffset="60"
      >
        <animate attributeName="stroke-dashoffset" from="60" to="0" dur="0.05s" fill="freeze" />
      </line>

      <line
        x1="54" y1="16"
        x2="16" y2="54"
        stroke="#FFC000"
        stroke-width="6"
        stroke-linecap="round"
        stroke-dasharray="60"
        stroke-dashoffset="60"
      >
        <animate attributeName="stroke-dashoffset" from="60" to="0" dur="0.05s" begin="0.15s" fill="freeze" />
      </line>
    </svg>
  `;
}

/**
 * Shows the result overlay.
 * @param {'winner'|'draw'} result
 * @param {'circle'|'cross'|null} [winner]
 */
function showResultOverlay(result, winner = null) {
  // result: 'winner' | 'draw'
  // winner: 'circle' | 'cross' | null

  const old = document.getElementById('winnerOverlay');
  if (old) old.remove();

  const overlay = document.createElement('div');
  overlay.id = 'winnerOverlay';

  const box = document.createElement('div');
  box.classList.add('winner-box');

  const title = document.createElement('div');
  title.classList.add('winner-title');
  title.textContent = (result === 'draw') ? 'DRAW' : 'WINNER';

  const symbolWrap = document.createElement('div');
  symbolWrap.classList.add('winner-symbol');

  // No symbol on draw, animated symbol on winner
  if (result === 'winner' && winner) {
    symbolWrap.innerHTML = (winner === 'circle') ? generateCircleSVG() : generateCrossSVG();
  } else {
    symbolWrap.innerHTML = ''; // leave empty on DRAW
  }

  const btn = document.createElement('button');
  btn.classList.add('restart-btn');
  btn.textContent = 'Neu Start';
  btn.onclick = restartGame;

  box.appendChild(title);
  box.appendChild(symbolWrap);
  box.appendChild(btn);

  overlay.appendChild(box);
  document.body.appendChild(overlay);
}


/** Resets the game and re-renders. */
function restartGame() {
  // Reset state
  fields = [null, null, null, null, null, null, null, null, null];
  currentPlayer = 'circle';
  gameOver = false;
  winningCombo = null;

  // Remove winning line
  const winLine = document.getElementById('winLine');
  if (winLine) winLine.remove();

  // Remove overlay
  const overlay = document.getElementById('winnerOverlay');
  if (overlay) overlay.remove();

  // Re-render the board
  render();
}
