// render.js — all DOM rendering for Pasar Pagi: title screen, the dawn
// market table (rival's face-up hand, three stalls with exact prices,
// your hand), and the win / loss screens. Pure view: game.js owns state
// and passes callbacks in.
import { SUITS, STALLS, RIVALS, RULES, pileSum } from "./cards.js";

const app = () => document.getElementById("app");

export function suitChip(suitId) {
  const s = SUITS[suitId];
  return `<span class="chip" style="--c:${s.color};--deep:${s.deep};--soft:${s.soft}">${s.shape} ${s.name}</span>`;
}

export function cardHtml(card, opts = {}) {
  const s = SUITS[card.suit];
  const special = card.special === "wild" ? "★ any suit" : card.special === "change" ? "★ +3 if sold" : s.name;
  return `<div class="card ${opts.cls || ""}" data-card="${card.id}"
      style="--c:${s.color};--deep:${s.deep};--soft:${s.soft}" ${opts.attrs || ""}>
    <div class="card-top"><span class="card-value">${card.value}</span><span class="card-shape">${s.shape}</span></div>
    <div class="card-art">${s.shape}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-suit">${special}</div>
    ${opts.key ? `<div class="card-key">${opts.key}</div>` : ""}
  </div>`;
}

function miniPile(pile, who) {
  if (!pile.length) return `<div class="pile empty">${who} pile —</div>`;
  const cards = pile.map((c) => {
    const s = SUITS[c.suit];
    return `<span class="mini" style="--c:${s.color};--soft:${s.soft}" title="${c.name}">${c.value}${s.shape}</span>`;
  }).join("");
  return `<div class="pile">${cards}<b>= ${pileSum(pile)}</b></div>`;
}

function stallHtml(state, stall, i) {
  const meta = STALLS[i];
  const fav = SUITS[stall.favourite];
  const need = stall.target - pileSum(stall.playerPile);
  const needText = need > 0 ? `you need <b>${need}</b> more` : "—";
  const stamp = state.stamp && state.stamp.stall === i
    ? `<div class="stamp ${state.stamp.kind}">${state.stamp.text}</div>` : "";
  return `<section class="stall ${state.hint && state.hint.stallIndex === i ? "hinted" : ""}"
      data-stall="${i}" style="--awning:${meta.awning}">
    <div class="awning"></div>
    <header><h3>${meta.name}</h3><span class="keeper">${meta.keeper}</span></header>
    <div class="price-row">
      <div class="price"><small>HARGA PAS · EXACT PRICE</small><strong>${stall.target}</strong></div>
      <div class="fav">loves ${suitChip(stall.favourite)}<small>+${RULES.favouriteBonus} if most of pile is ${fav.shape}</small></div>
    </div>
    <div class="piles">
      <div class="pile-row rival"><label>${state.rival.name}</label>${miniPile(stall.rivalPile, "rival")}</div>
      <div class="pile-row you"><label>You</label>${miniPile(stall.playerPile, "your")}</div>
    </div>
    <footer><span class="need">${needText}</span><span class="stall-key">press ${"QWE"[i]}</span></footer>
    ${stamp}
  </section>`;
}

function coinBar(label, coins, color) {
  const pct = Math.min(100, (coins / RULES.coinGoal) * 100);
  return `<div class="coinbar"><span>${label}</span>
    <div class="track"><div class="fill" style="width:${pct}%;background:${color}"></div></div>
    <b>${coins} / ${RULES.coinGoal} coins</b></div>`;
}

export function renderTable(state, cb) {
  const intent = state.intent;
  const intentCard = intent ? state.rivalHand[intent.cardIndex] : null;
  const intentText = intentCard
    ? `${state.rival.name} will play <b>${intentCard.value} ${SUITS[intentCard.suit].shape} ${intentCard.name}</b>
       on <b>${STALLS[intent.stallIndex].name}</b> — sell it first to sweep their pile away!`
    : `${state.rival.name} is watching your hands…`;
  const hour = 5 + Math.floor((state.round - 1) / 2);
  const clock = `${String(hour).padStart(2, "0")}:${state.round % 2 ? "00" : "30"}`;
  app().innerHTML = `
  <div class="table">
    <div class="topbar">
      <div class="logo">PASAR PAGI<small>exact price or spoiled</small></div>
      <div class="clock">☀ ${clock}<small>round ${state.round} / ${RULES.rounds} · noon bell ends it</small></div>
      <div class="scores">
        ${coinBar("You", state.coins, "#e8a812")}
        ${coinBar(state.rival.name, state.rivalCoins, state.rival.color)}
      </div>
      <div class="plays">plays ${"●".repeat(state.playsLeft)}${"○".repeat(RULES.playsPerTurn - state.playsLeft)}
        <small>up to ${RULES.playsPerTurn} cards</small></div>
      <div class="tools">
        <button id="btn-hint" ${state.hintsLeft ? "" : "disabled"}>Bisikan hint (${state.hintsLeft})</button>
        <button id="btn-discard" ${state.discarded ? "disabled" : ""}>Buang · discard</button>
        <button id="btn-end">End turn ⏎</button>
        <button id="btn-sound">${state.muted ? "🔇" : "🔊"}</button>
        <button id="btn-restart">↺</button>
      </div>
    </div>
    <div class="rival-row">
      <div class="avatar" style="background:${state.rival.color}">${state.rival.face}</div>
      <div class="rival-meta"><b>${state.rival.name}</b><small>${state.rival.title}</small></div>
      <div class="intent">👀 ${intentText}</div>
      <div class="rival-hand">${state.rivalHand.map((c, i) =>
        cardHtml(c, { cls: "small" + (intent && intent.cardIndex === i ? " intent-card" : "") })).join("")}</div>
    </div>
    <div class="stalls">${state.stalls.map((s, i) => stallHtml(state, s, i)).join("")}</div>
    <div class="hand-row">
      <div class="hand-label">Your hand<small>click a card, then a stall · keys 1–5 + Q/W/E</small></div>
      <div class="hand">${state.hand.map((c, i) => cardHtml(c, {
        key: String(i + 1),
        cls: (state.selected === i ? "selected" : "") +
             (state.hint && state.hint.cardIndex === i ? " hinted" : ""),
        attrs: `data-index="${i}"`,
      })).join("")}</div>
      <div class="combo-note">Combos: 2nd card same suit <b>Serasi +1</b> · same value <b>Kembar +1</b><br>
      Overshoot a price and the pile <b>spoils (−${RULES.spoilPenalty})</b>.</div>
    </div>
  </div>`;
  app().querySelectorAll(".hand .card").forEach((el) =>
    el.addEventListener("click", () => cb.onCard(Number(el.dataset.index))));
  app().querySelectorAll(".stall").forEach((el) =>
    el.addEventListener("click", () => cb.onStall(Number(el.dataset.stall))));
  document.getElementById("btn-end").addEventListener("click", cb.onEndTurn);
  document.getElementById("btn-hint").addEventListener("click", cb.onHint);
  document.getElementById("btn-discard").addEventListener("click", cb.onDiscard);
  document.getElementById("btn-sound").addEventListener("click", cb.onSound);
  document.getElementById("btn-restart").addEventListener("click", cb.onRestart);
}

export function renderTitle(state, cb) {
  app().innerHTML = `
  <div class="title-screen">
    <div class="sun"></div>
    <h1>PASAR PAGI</h1>
    <p class="tagline">Exact price or spoiled — haggle three dawn-market stalls
    to the exact rupiah before the noon bell.</p>
    <div class="how">
      <div><b>1 · Read the price</b><span>Each stall posts a HARGA PAS. Your pile must land
      <em>exactly</em> on it to sell. One over and the goods spoil.</span></div>
      <div><b>2 · Watch their hands</b><span>Your rival's next card and stall are shown in the open.
      Sell that stall first and their pile is swept away.</span></div>
      <div><b>3 · Stack the bonuses</b><span>Favourite-suit piles, Kembalian change-cards,
      Serasi and Kembar combos — first to ${RULES.coinGoal} coins, or richest at noon.</span></div>
    </div>
    <div class="suits-line">${Object.keys(SUITS).map(suitChip).join(" ")}
      <span class="wild-note">★ Uang Pas is wild · Kembalian pays +3 inside a sale</span></div>
    <h2>Choose your rival</h2>
    <div class="rivals">${RIVALS.map((r, i) => `
      <button class="rival-card ${state.rivalIndex === i ? "chosen" : ""}" data-rival="${i}">
        <span class="avatar" style="background:${r.color}">${r.face}</span>
        <b>${r.name}</b><small>${r.title}</small>
        <span class="rival-stats">${"★".repeat(r.skill)}${"☆".repeat(3 - r.skill)}
        ${r.headStart ? `· starts +${r.headStart} coins` : "· fair start"}</span>
        <em>“${r.quote}”</em>
      </button>`).join("")}
    </div>
    <button id="btn-start" class="start">Buka lapak — open the stall ☀</button>
    <p class="controls">Mouse or keyboard: 1–5 pick a card · Q/W/E choose a stall ·
    Enter end turn · D discard · H hint · M mute</p>
  </div>`;
  app().querySelectorAll(".rival-card").forEach((el) =>
    el.addEventListener("click", () => cb.onRival(Number(el.dataset.rival))));
  document.getElementById("btn-start").addEventListener("click", cb.onStart);
}

export function renderEnd(state, cb) {
  const won = state.won;
  app().innerHTML = `
  <div class="end-screen ${won ? "won" : "lost"}">
    <div class="sun ${won ? "" : "dusk"}"></div>
    <h1>${won ? "LARIS MANIS!" : "PASAR TUTUP"}</h1>
    <p class="tagline">${won
      ? `Sold out before noon — the whole market knows your name.`
      : `${state.rival.name} packs up richer. “${state.rival.quote}”`}</p>
    <div class="final-score">
      <div><small>YOU</small><strong>${state.coins}</strong><span>coins</span></div>
      <div class="vs">—</div>
      <div><small>${state.rival.name.toUpperCase()}</small><strong>${state.rivalCoins}</strong><span>coins</span></div>
    </div>
    <div class="end-stats">
      <span>🛒 ${state.sales} exact sales</span>
      <span>✨ best sale +${state.bestSale} coins</span>
      <span>🥬 ${state.spoils} spoiled piles</span>
      <span>☀ finished round ${state.round} / ${RULES.rounds}</span>
    </div>
    <div class="end-buttons">
      <button id="btn-again" class="start">${won ? "Tomorrow, a harder rival" : "Besok lagi — try again"}</button>
      <button id="btn-title" class="ghost">Change rival</button>
    </div>
  </div>`;
  document.getElementById("btn-again").addEventListener("click", cb.onAgain);
  document.getElementById("btn-title").addEventListener("click", cb.onTitle);
}

export function showToast(text, kind = "") {
  const toast = document.getElementById("toast");
  toast.textContent = text;
  toast.className = "show " + kind;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.className = ""; }, 2400);
}

export function coinBurst(x, y, count = 14) {
  const fx = document.getElementById("fx");
  for (let i = 0; i < count; i++) {
    const coin = document.createElement("div");
    coin.className = "coin";
    coin.textContent = "●";
    coin.style.left = x + "px";
    coin.style.top = y + "px";
    coin.style.setProperty("--dx", (Math.random() * 220 - 110) + "px");
    coin.style.setProperty("--dy", (-40 - Math.random() * 130) + "px");
    coin.style.animationDelay = (i * 0.03) + "s";
    fx.appendChild(coin);
    setTimeout(() => coin.remove(), 1300);
  }
}
