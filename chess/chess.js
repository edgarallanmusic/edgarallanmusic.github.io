import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";
import { firebaseConfig, firebaseReady } from "./firebase-config.js";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const DAY_MS = 24 * 60 * 60 * 1000;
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

const query = new URLSearchParams(location.search);
const rawRoom = query.get("room");
const inRoom = rawRoom !== null;
const roomId = /^[a-z0-9]{8}$/.test(rawRoom || "") ? rawRoom : "";
const useEmulator = (location.hostname === "localhost" || location.hostname === "127.0.0.1") && query.get("emulator") === "1";

const turnEl = document.getElementById("turn");
const noticeEl = document.getElementById("notice");
const passedEl = document.getElementById("passed");
const lastEl = document.getElementById("last-move");
const movesEl = document.getElementById("moves");
const squaresEl = document.getElementById("squares");
const newBtn = document.getElementById("new-game");
const promoEl = document.getElementById("promo");
const quoteEl = document.getElementById("piece-quote");
const subEl = document.getElementById("gambit-sub");
const blurbEl = document.getElementById("blurb");
const footEl = document.getElementById("foot-note");
const roleEl = document.getElementById("room-role");
const timeEl = document.getElementById("room-time");
const seatsEl = document.getElementById("seats");
const claimRavenBtn = document.getElementById("claim-raven");
const claimMusicBtn = document.getElementById("claim-music");
const createBtn = document.getElementById("create-room");
const copyBtn = document.getElementById("copy-link");

const chess = new Chess();
let catalog = {};
let live = false;
let expired = false;
let selected = "";
let pendingPromo = null;
let currentFen = START_FEN;
let uid = "";
let clock = 0;
let copyTimer = 0;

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

function mySeat() {
  if (!uid || !view) return "";
  if (view.whiteUid === uid) return "w";
  if (view.blackUid === uid) return "b";
  return "";
}

function canPlay() {
  if (!live || chess.isGameOver() || expired) return false;
  if (!inRoom) return !blocked();
  const seat = mySeat();
  return !!seat && seat === chess.turn();
}

function stampMillis(value) {
  if (!value) return 0;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (typeof value.seconds === "number") return value.seconds * 1000 + Math.floor((value.nanoseconds || 0) / 1e6);
  return 0;
}

function expiredData(data) {
  if (!data || !data.expireAt) return true;
  return stampMillis(data.expireAt) <= Date.now();
}

function remainText(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) return "Closes in " + hours + "h " + minutes + "m";
  if (minutes > 0) return "Closes in " + minutes + "m " + seconds + "s";
  return "Closes in " + seconds + "s";
}

function paint(data) {
  if (expired) return;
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
  if (!inRoom) {
    newBtn.hidden = !data.gameOver;
    passedEl.textContent = "The quill is with the next visitor.";
    passedEl.hidden = !blocked() || !!data.gameOver;
    roleEl.hidden = true;
    timeEl.hidden = true;
    seatsEl.hidden = true;
    copyBtn.hidden = true;
  } else {
    paintRoom(data);
    if (expired) return;
  }
  paintBoard(last);
  paintPromo();
}

function paintRoom(data) {
  const seat = mySeat();
  const both = !!(data.whiteUid && data.blackUid);
  const over = !!data.gameOver;
  claimRavenBtn.hidden = !!data.blackUid || !!seat;
  claimMusicBtn.hidden = !!data.whiteUid || !!seat;
  seatsEl.hidden = claimRavenBtn.hidden && claimMusicBtn.hidden;
  copyBtn.hidden = false;
  if (seat === "b") {
    roleEl.hidden = false;
    roleEl.textContent = "You sit as The Raven.";
  } else if (seat === "w") {
    roleEl.hidden = false;
    roleEl.textContent = "You sit as The Music.";
  } else if (both) {
    roleEl.hidden = false;
    roleEl.textContent = "You are watching.";
  } else {
    roleEl.hidden = false;
    roleEl.textContent = "Choose a chair.";
  }
  if (over) {
    passedEl.hidden = true;
  } else if (seat && !both) {
    passedEl.hidden = false;
    passedEl.textContent = "Waiting for the other chair.";
  } else if (seat && seat !== chess.turn()) {
    passedEl.hidden = false;
    passedEl.textContent = "The quill is with " + sideName(chess.turn()) + ".";
  } else {
    passedEl.hidden = true;
  }
  newBtn.hidden = !over || !seat;
  paintTime();
}

function paintTime() {
  if (!inRoom || expired || !view || !view.expireAt) {
    timeEl.hidden = true;
    return;
  }
  const remain = stampMillis(view.expireAt) - Date.now();
  if (remain <= 0) {
    showExpired(true);
    return;
  }
  timeEl.hidden = false;
  timeEl.textContent = remainText(remain);
}

function startClock() {
  if (clock) return;
  clock = window.setInterval(paintTime, 1000);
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
        img.sizes = "(max-width: 899px) 12vw, 140px";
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
  if (!canPlay()) {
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

function outcomeOf(game) {
  if (game.isCheckmate()) return "checkmate";
  if (game.isStalemate()) return "stalemate";
  if (game.isDraw()) return "draw";
  return null;
}

function commitMove(from, to, promotion) {
  if (!canPlay()) return;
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
    gameOver: outcomeOf(trial)
  };
  const expected = currentFen;
  writeMove(expected, next).then(function () {
    if (!inRoom) rememberMove(next.fen);
    if (currentFen === next.fen) paint(view);
  }).catch(function () {
    noticeEl.hidden = false;
    noticeEl.textContent = "The quill moved. The board will catch up.";
  });
}

function resetGame() {
  if (!live || !view.gameOver || expired) return;
  if (inRoom && !mySeat()) return;
  writeMove(currentFen, initialRecord(), true).catch(function () {
    noticeEl.hidden = false;
    noticeEl.textContent = "The board could not be cleared.";
  });
}

let database = null;
let auth = null;
let gameRef = null;
let roomRef = null;
let openingFirebase = null;

async function openFirebase() {
  const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js");
  const { getFirestore, connectFirestoreEmulator } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
  const app = initializeApp(firebaseConfig);
  database = getFirestore(app);
  if (useEmulator) connectFirestoreEmulator(database, "127.0.0.1", 8181);
  return app;
}

function ensureFirebase() {
  if (!openingFirebase) openingFirebase = openFirebase();
  return openingFirebase;
}

let signingIn = null;

function signIn() {
  if (uid && auth) return Promise.resolve(uid);
  if (!signingIn) {
    signingIn = doSignIn().then(function (id) {
      return id;
    }, function (error) {
      signingIn = null;
      throw error;
    });
  }
  return signingIn;
}

async function doSignIn() {
  const app = await ensureFirebase();
  const { getAuth, connectAuthEmulator, signInAnonymously } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js");
  if (!auth) {
    auth = getAuth(app);
    if (useEmulator) connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  const cred = await signInAnonymously(auth);
  uid = cred.user.uid;
  return uid;
}

function discardExpiredRoom() {
  if (!roomRef) return;
  const ref = roomRef;
  import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js").then(function (mod) {
    return mod.deleteDoc(ref);
  }).catch(function () {});
}

function sweepExpiredRooms() {
  if (!firebaseReady()) return;
  signIn().then(function () {
    return import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js").then(function (mod) {
      const expired = mod.query(
        mod.collection(database, "rooms"),
        mod.where("expireAt", "<", mod.Timestamp.now()),
        mod.limit(20)
      );
      return mod.getDocs(expired).then(function (snap) {
        const jobs = [];
        snap.forEach(function (item) {
          jobs.push(mod.deleteDoc(item.ref).catch(function () {}));
        });
        return Promise.all(jobs);
      });
    });
  }).catch(function () {});
}

function randomId() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let id = "";
  for (let i = 0; i < bytes.length; i++) id += alphabet[bytes[i] % alphabet.length];
  return id;
}

async function createRoom() {
  if (!firebaseReady()) return;
  createBtn.disabled = true;
  try {
    await signIn();
    const { doc, runTransaction, Timestamp } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
    const createdAt = Timestamp.fromDate(new Date());
    const expireAt = Timestamp.fromMillis(createdAt.toMillis() + DAY_MS);
    const payload = {
      fen: START_FEN,
      pgn: "",
      moves: [],
      turn: "w",
      lastMoveAt: Date.now(),
      gameOver: null,
      createdAt: createdAt,
      expireAt: expireAt,
      whiteUid: null,
      blackUid: null
    };
    let id = "";
    for (let attempt = 0; attempt < 3 && !id; attempt++) {
      const candidate = randomId();
      try {
        await runTransaction(database, async function (tx) {
          const ref = doc(database, "rooms", candidate);
          const snap = await tx.get(ref);
          if (snap.exists()) throw new Error("collision");
          tx.set(ref, payload);
        });
        id = candidate;
      } catch (error) {
        if (error && error.message === "collision") continue;
        throw error;
      }
    }
    if (!id) throw new Error("id");
    const url = new URL(location.href);
    url.searchParams.set("room", id);
    url.hash = "";
    location.assign(url.pathname + "?" + url.searchParams.toString());
  } catch (error) {
    createBtn.disabled = false;
    noticeEl.hidden = false;
    noticeEl.textContent = "The private board could not open.";
  }
}

async function claim(color) {
  if (!inRoom || !roomId || !uid || expired) return;
  const field = color === "w" ? "whiteUid" : "blackUid";
  const other = color === "w" ? "blackUid" : "whiteUid";
  claimRavenBtn.disabled = true;
  claimMusicBtn.disabled = true;
  try {
    const { runTransaction } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
    await runTransaction(database, async function (tx) {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) throw new Error("missing");
      const data = snap.data();
      if (expiredData(data)) throw new Error("expired");
      if (data[field]) throw new Error("taken");
      if (data[other] === uid) throw new Error("seated");
      const patch = {};
      patch[field] = uid;
      tx.update(roomRef, patch);
    });
  } catch (error) {
    noticeEl.hidden = false;
    noticeEl.textContent = error && error.message === "taken" ? "That chair is taken." : "The chair could not be taken.";
  } finally {
    claimRavenBtn.disabled = false;
    claimMusicBtn.disabled = false;
  }
}

async function copyLink() {
  const url = new URL(location.href);
  url.hash = "";
  const text = url.toString();
  let copied = false;
  try {
    const write = navigator.clipboard.writeText(text);
    const timed = new Promise(function (_, reject) {
      window.setTimeout(function () { reject(new Error("slow")); }, 700);
    });
    await Promise.race([write, timed]);
    copied = true;
  } catch (error) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    try {
      copied = document.execCommand("copy");
    } catch (err) {
      copied = false;
    }
    area.remove();
  }
  copyBtn.textContent = copied ? "Link copied" : "Copy the address bar";
  copyBtn.classList.toggle("is-copied", copied);
  if (copyTimer) window.clearTimeout(copyTimer);
  copyTimer = window.setTimeout(function () {
    copyBtn.textContent = "Copy link";
    copyBtn.classList.remove("is-copied");
  }, 1600);
}

async function writeMove(expectedFen, next, reset) {
  if (inRoom) return writeRoom(expectedFen, next, reset);
  return writePublic(expectedFen, next, reset);
}

async function writePublic(expectedFen, next, reset) {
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

async function writeRoom(expectedFen, next, reset) {
  const { runTransaction } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
  await runTransaction(database, async function (tx) {
    const snap = await tx.get(roomRef);
    if (!snap.exists()) throw new Error("missing");
    const data = snap.data();
    if (expiredData(data)) throw new Error("expired");
    if (!reset && data.fen !== expectedFen) throw new Error("fen");
    if (!reset && data.gameOver) throw new Error("over");
    if (reset && !data.gameOver) throw new Error("live");
    const seat = data.turn === "w" ? data.whiteUid : data.blackUid;
    if (!reset && seat !== uid) throw new Error("seat");
    if (reset && data.whiteUid !== uid && data.blackUid !== uid) throw new Error("seat");
    const prior = Array.isArray(data.moves) ? data.moves : [];
    const added = next.moves[next.moves.length - 1];
    tx.set(roomRef, {
      fen: next.fen,
      pgn: next.pgn,
      moves: reset ? [] : prior.concat([added]),
      turn: next.turn,
      lastMoveAt: next.lastMoveAt,
      gameOver: next.gameOver,
      createdAt: data.createdAt,
      expireAt: data.expireAt,
      whiteUid: data.whiteUid,
      blackUid: data.blackUid
    });
  });
}

async function connect() {
  if (!firebaseReady()) return false;
  await ensureFirebase();
  const { doc, onSnapshot, runTransaction } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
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

function applyRoomCopy() {
  subEl.textContent = "A private board. The link is the invitation.";
  blurbEl.textContent = "Two chairs. The Raven and The Music. Everyone else watches.";
  footEl.textContent = "A private board · one day";
  squaresEl.setAttribute("aria-label", "The private board");
  copyBtn.hidden = false;
}

function showExpired(drop) {
  if (drop) discardExpiredRoom();
  if (expired) return;
  expired = true;
  live = false;
  if (clock) {
    window.clearInterval(clock);
    clock = 0;
  }
  view = initialRecord();
  try {
    chess.reset();
  } catch (error) {}
  currentFen = chess.fen();
  selected = "";
  pendingPromo = null;
  paintBoard(null);
  promoEl.hidden = true;
  turnEl.textContent = "Closed";
  turnEl.classList.add("is-result");
  noticeEl.hidden = false;
  noticeEl.textContent = "This room has expired";
  passedEl.hidden = true;
  newBtn.hidden = true;
  seatsEl.hidden = true;
  roleEl.hidden = true;
  timeEl.hidden = true;
  copyBtn.hidden = true;
  createBtn.hidden = false;
  subEl.textContent = "This room has expired.";
  blurbEl.textContent = "Private rooms close a day after they open.";
  movesEl.replaceChildren();
  lastEl.textContent = "—";
}

function showPrivateClosed() {
  live = false;
  noticeEl.hidden = false;
  noticeEl.textContent = "The private board could not open.";
  newBtn.hidden = true;
  seatsEl.hidden = true;
}

async function connectRoom() {
  if (!firebaseReady() || !roomId) return false;
  await signIn();
  const { doc, onSnapshot } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
  roomRef = doc(database, "rooms", roomId);
  applyRoomCopy();
  startClock();
  onSnapshot(roomRef, function (snap) {
    if (!snap.exists() || expiredData(snap.data())) {
      showExpired(snap.exists());
      return;
    }
    noticeEl.hidden = true;
    view = snap.data();
    if (!Array.isArray(view.moves)) view.moves = [];
    live = true;
    applyRecord(view);
  }, function () {
    live = false;
    showPrivateClosed();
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
  sweepExpiredRooms();
  const response = await fetch("pieces.json");
  catalog = (await response.json()).pieces || {};
  if (inRoom && !roomId) {
    showExpired();
    return;
  }
  if (inRoom) {
    applyRoomCopy();
    try {
      live = await connectRoom();
    } catch (error) {
      live = false;
    }
    if (!live) showPrivateClosed();
    return;
  }
  showOpening();
  try {
    live = await connect();
  } catch (error) {
    live = false;
  }
  if (!live) showOpening();
}

newBtn.addEventListener("click", resetGame);
createBtn.addEventListener("click", createRoom);
copyBtn.addEventListener("click", copyLink);
claimRavenBtn.addEventListener("click", function () { claim("b"); });
claimMusicBtn.addEventListener("click", function () { claim("w"); });
boot();
