import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";
import { firebaseConfig, firebaseReady } from "./firebase-config.js";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const MOVED_KEY = "eam-chess-fen";
const PIECE_KEY = {
  wk: "ivory-king",
  wq: "ivory-queen",
  wr: "ivory-rook",
  wb: "ivory-bishop",
  wn: "ivory-knight",
  wp: "ivory-pawn",
  bk: "dark-king",
  bq: "dark-queen",
  br: "dark-rook",
  bb: "dark-bishop",
  bn: "dark-knight",
  bp: "dark-pawn"
};

const turnEl = document.getElementById("turn");
const noticeEl = document.getElementById("notice");
const passedEl = document.getElementById("passed");
const lastEl = document.getElementById("last-move");
const movesEl = document.getElementById("moves");
const squaresEl = document.getElementById("squares");
const newBtn = document.getElementById("new-game");
const promoEl = document.getElementById("promo");
const quoteEl = document.getElementById("piece-quote");

const chess = new Chess();
let catalog = {};
let live = false;
let selected = "";
let pendingPromo = null;
let currentFen = START_FEN;

function initialRecord() {
  return {
    fen: START_FEN,
    pgn: "",
    moves: [],
    turn: "w",
    lastMoveAt: Date.now(),
    gameOver: null
  };
}

function quoteText(entry) {
  if (!entry || entry.quote == null) return "";
  const quote = entry.quote;
  if (typeof quote === "string") {
    return /orwell/i.test(quote) ? "" : quote;
  }
  const flagged = quote.copyrightReview || quote.copyright === true || quote.review === "copyright";
  const credit = [quote.author, quote.source, quote.work, quote.credit].join(" ");
  if (flagged || /orwell/i.test(credit) || /orwell/i.test(quote.text || "")) return "";
  return quote.text || "";
}

function pieceEntry(piece) {
  if (!piece) return null;
  return catalog[PIECE_KEY[piece.color + piece.type]] || null;
}

function fileFor(entry, size) {
  const files = entry && entry.files && entry.files[String(size)];
  return files && files.webp ? files.webp : "";
}

function applyRecord(data) {
  const fen = data && data.fen ? data.fen : START_FEN;
  try {
    chess.load(fen);
  } catch (error) {
    chess.reset();
  }
  currentFen = chess.fen();
  selected = "";
  pendingPromo = null;
  paint(data || initialRecord());
}

function sideName(turn) {
  return turn === "b" ? "The Raven" : "The Music";
}

function resultLine(data) {
  if (!data || !data.gameOver) return "";
  if (data.gameOver === "checkmate") {
    const last = data.moves && data.moves[data.moves.length - 1];
    if (last && last.color === "b") return "Nevermore.";
    if (last && last.color === "w") return "Amor fati.";
  }
  if (data.gameOver === "stalemate") return "Stalemate.";
  if (data.gameOver === "draw") return "Drawn.";
  return "";
}

function ownLastPosition() {
  try {
    return localStorage.getItem(MOVED_KEY) || "";
  } catch (error) {
    return "";
  }
}

function rememberMove(fen) {
  try {
    localStorage.setItem(MOVED_KEY, fen);
  } catch (error) {}
}

function blocked() {
  return live && ownLastPosition() === currentFen;
}

function paint(data) {
  const over = resultLine(data);
  turnEl.textContent = over || (sideName(chess.turn()) + " to move");
  turnEl.classList.toggle("is-result", !!over);
  const history = Array.isArray(data.moves) ? data.moves : [];
  const last = history[history.length - 1];
  lastEl.textContent = last ? moveLabel(history.length, last) : "—";
  movesEl.replaceChildren();
  for (let i = 0; i < history.length; i += 2) {
    const row = document.createElement("li");
    const num = document.createElement("span");
    num.className = "num";
    num.textContent = String(i / 2 + 1);
    const white = document.createElement("span");
    white.textContent = history[i].san;
    const black = document.createElement("span");
    black.textContent = history[i + 1] ? history[i + 1].san : "";
    row.append(num, white, black);
    movesEl.appendChild(row);
  }
  newBtn.hidden = !data.gameOver;
  passedEl.hidden = !blocked() || !!data.gameOver;
  paintBoard(last);
  paintPromo();
}

function moveLabel(index, move) {
  const n = Math.ceil(index / 2);
  if (move.color === "b") return n + "... " + move.san;
  return n + ". " + move.san;
}

function paintBoard(last) {
  const grid = chess.board();
  const legal = selected ? chess.moves({ square: selected, verbose: true }) : [];
  const targets = {};
  legal.forEach(function (move) {
    targets[move.to] = move;
  });
  squaresEl.replaceChildren();
  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const name = "abcdefgh"[file] + (8 - rank);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "square";
      button.dataset.square = name;
      const piece = grid[rank][file];
      const entry = pieceEntry(piece);
      if (entry) {
        const img = document.createElement("img");
        const src = fileFor(entry, 256);
        img.src = src;
        img.alt = entry.name + ", " + entry.role;
        img.width = 256;
        img.height = 256;
        const set = [128, 256, 512].map(function (size) {
          const path = fileFor(entry, size);
          return path ? path + " " + size + "w" : "";
        }).filter(Boolean).join(", ");
        if (set) img.srcset = set;
        img.sizes = "(max-width: 899px) 11vw, 70px";
        button.appendChild(img);
        const line = quoteText(entry);
        if (line) button.dataset.quote = line;
      }
      button.setAttribute("aria-label", name + (entry ? ", " + entry.name : ", empty"));
      if (name === selected) button.classList.add("is-selected");
      if (last && (name === last.from || name === last.to)) button.classList.add("is-last");
      if (targets[name]) {
        button.classList.add("is-target");
        if (targets[name].captured) button.classList.add("is-capture");
      }
      button.addEventListener("click", function () { onSquare(name); });
      button.addEventListener("mouseenter", function () { showQuote(button); });
      button.addEventListener("mouseleave", hideQuote);
      button.addEventListener("focus", function () { showQuote(button); });
      button.addEventListener("blur", hideQuote);
      squaresEl.appendChild(button);
    }
  }
}

function showQuote(button) {
  const line = button.dataset.quote;
  if (!line) {
    hideQuote();
    return;
  }
  quoteEl.hidden = false;
  quoteEl.textContent = line;
  const frame = squaresEl.parentElement.getBoundingClientRect();
  const box = button.getBoundingClientRect();
  quoteEl.style.left = (box.left - frame.left + box.width / 2) + "px";
  quoteEl.style.top = (box.top - frame.top) + "px";
}

function hideQuote() {
  quoteEl.hidden = true;
  quoteEl.textContent = "";
}

function paintPromo() {
  promoEl.replaceChildren();
  promoEl.hidden = !pendingPromo;
  if (!pendingPromo) return;
  const side = chess.turn() === "w" ? "ivory" : "dark";
  ["q", "r", "b", "n"].forEach(function (kind) {
    const key = side + "-" + { q: "queen", r: "rook", b: "bishop", n: "knight" }[kind];
    const entry = catalog[key];
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Promote to " + (entry ? entry.role : kind));
    if (entry) {
      const img = document.createElement("img");
      img.src = fileFor(entry, 128);
      img.alt = "";
      button.appendChild(img);
    }
    button.addEventListener("click", function () {
      commitMove(pendingPromo.from, pendingPromo.to, kind);
    });
    promoEl.appendChild(button);
  });
}

function onSquare(name) {
  hideQuote();
  if (!live || chess.isGameOver() || blocked()) {
    const button = squaresEl.querySelector('[data-square="' + name + '"]');
    if (button && button.dataset.quote) showQuote(button);
    return;
  }
  const piece = chess.get(name);
  if (selected && selected !== name) {
    const options = chess.moves({ square: selected, verbose: true }).filter(function (move) {
      return move.to === name;
    });
    if (options.length) {
      if (options.some(function (move) { return move.promotion; })) {
        pendingPromo = { from: selected, to: name };
        paintPromo();
        return;
      }
      commitMove(selected, name, undefined);
      return;
    }
  }
  if (piece && piece.color === chess.turn()) {
    selected = selected === name ? "" : name;
    pendingPromo = null;
    paint(viewRecord());
    const button = squaresEl.querySelector('[data-square="' + name + '"]');
    if (button && button.dataset.quote) showQuote(button);
    return;
  }
  selected = "";
  pendingPromo = null;
  paint(viewRecord());
}

let view = initialRecord();

function viewRecord() {
  return view;
}

function outcomeOf(game, move) {
  if (game.isCheckmate()) return "checkmate";
  if (game.isStalemate()) return "stalemate";
  if (game.isDraw()) return "draw";
  return null;
}

function commitMove(from, to, promotion) {
  if (!live || blocked()) return;
  const trial = new Chess(currentFen);
  let played;
  try {
    played = trial.move({ from: from, to: to, promotion: promotion });
  } catch (error) {
    played = null;
  }
  if (!played) return;
  const record = {
    san: played.san,
    from: played.from,
    to: played.to,
    color: played.color,
    fen: trial.fen()
  };
  if (played.promotion) record.promotion = played.promotion;
  const next = {
    fen: trial.fen(),
    pgn: trial.pgn(),
    moves: view.moves.concat([record]),
    turn: trial.turn(),
    lastMoveAt: Date.now(),
    gameOver: outcomeOf(trial, played)
  };
  const expected = currentFen;
  writeMove(expected, next).then(function () {
    rememberMove(next.fen);
    if (currentFen === next.fen) paint(view);
  }).catch(function () {
    noticeEl.hidden = false;
    noticeEl.textContent = "The quill moved. The board will catch up.";
  });
}

function resetGame() {
  if (!live || !view.gameOver) return;
  writeMove(currentFen, initialRecord(), true).catch(function () {
    noticeEl.hidden = false;
    noticeEl.textContent = "The board could not be cleared.";
  });
}

let database = null;
let gameRef = null;

async function writeMove(expectedFen, next, reset) {
  const { runTransaction } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
  await runTransaction(database, async function (tx) {
    const snap = await tx.get(gameRef);
    if (!snap.exists()) {
      if (reset || expectedFen !== START_FEN) throw new Error("missing");
      tx.set(gameRef, next);
      return;
    }
    const data = snap.data();
    if (!reset && data.fen !== expectedFen) throw new Error("fen");
    if (!reset && data.gameOver) throw new Error("over");
    if (reset && !data.gameOver) throw new Error("live");
    tx.set(gameRef, next);
  });
}

async function connect() {
  if (!firebaseReady()) return false;
  const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js");
  const { getFirestore, doc, onSnapshot, runTransaction } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
  const app = initializeApp(firebaseConfig);
  database = getFirestore(app);
  gameRef = doc(database, "games", "current");
  onSnapshot(gameRef, function (snap) {
    noticeEl.hidden = true;
    if (!snap.exists()) {
      view = initialRecord();
      applyRecord(view);
      runTransaction(database, async function (tx) {
        const fresh = await tx.get(gameRef);
        if (!fresh.exists()) tx.set(gameRef, initialRecord());
      }).catch(function () {});
      return;
    }
    view = snap.data();
    if (!Array.isArray(view.moves)) view.moves = [];
    applyRecord(view);
  }, function () {
    live = false;
    showOpening();
  });
  return true;
}

function showOpening() {
  live = false;
  view = initialRecord();
  applyRecord(view);
  noticeEl.hidden = false;
  noticeEl.textContent = "The board is opening soon.";
  newBtn.hidden = true;
}

async function boot() {
  const response = await fetch("pieces.json");
  catalog = (await response.json()).pieces || {};
  showOpening();
  try {
    live = await connect();
  } catch (error) {
    live = false;
  }
  if (!live) showOpening();
}

newBtn.addEventListener("click", resetGame);
boot();
