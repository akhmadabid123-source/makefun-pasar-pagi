// game.js — Pasar Pagi state machine and input. Turn flow: read the
// rival's open intent, play up to two cards onto three stalls, land a
// pile exactly on its HARGA PAS to sell, overshoot and it spoils; then
// the rival plays the card she showed you. Twelve rounds to the noon
// bell, or first to 36 coins.
import { SUIT_IDS, RIVALS, RULES, buildDeck, makeCard, makeRng, pileSum, cardMatchesSuit } from "./cards.js";
import { planRivalIntent, findHintPlay } from "./ai.js";
import { sounds, setMuted, isMuted } from "./audio.js";
import { renderTable, renderTitle, renderEnd, showToast, coinBurst } from "./render.js";

const params = new URLSearchParams(location.search);
const demo = params.get("demo"); // cover | title | win | loss — seeded renders for screenshots
let rng = makeRng(demo ? 20261218 : (Date.now() % 2147483647));

const state = {
  screen: "title",
  rivalIndex: 1,
  rival: RIVALS[1],
  deck: [], discardPile: [],
  hand: [], rivalHand: [],
  stalls: [],
  coins: 0, rivalCoins: 0,
  round: 1, playsLeft: RULES.playsPerTurn,
  selected: null, discarded: false, hintsLeft: RULES.hints,
  intent: null, hint: null, stamp: null,
  turnPlays: [], sales: 0, spoils: 0, bestSale: 0,
  won: false, busy: false, muted: false,
};

function draw(hand, who) {
  while (hand.length < RULES.handSize) {
    if (!state.deck.length) {
      state.deck = buildDeck(rng);
      showToast("A fresh basket arrives at the market");
    }
    hand.push(state.deck.pop());
  }
  if (who === "you") sounds.deal();
}

function newStallTarget() {
  return 7 + Math.floor(rng() * 6) + (state.round > 8 ? 1 : 0); // 7–12, pricier late
}

function resetStall(stall) {
  stall.target = newStallTarget();
  stall.favourite = SUIT_IDS[Math.floor(rng() * SUIT_IDS.length)];
  stall.playerPile = [];
  stall.rivalPile = [];
}

function startGame(rivalIndex) {
  state.rivalIndex = rivalIndex;
  state.rival = RIVALS[rivalIndex];
  state.deck = buildDeck(rng);
  state.hand = []; state.rivalHand = [];
  state.coins = 0;
  state.rivalCoins = state.rival.headStart;
  state.round = 1;
  state.sales = 0; state.spoils = 0; state.bestSale = 0;
  state.hintsLeft = RULES.hints;
  state.stalls = [0, 1, 2].map(() => ({}));
  state.stalls.forEach(resetStall);
  draw(state.hand, "you");
  draw(state.rivalHand, "rival");
  state.screen = "table";
  beginPlayerTurn();
  showToast(`☀ 05:00 — ${state.rival.name} is already haggling. First to ${RULES.coinGoal} coins!`);
}

function beginPlayerTurn() {
  state.playsLeft = RULES.playsPerTurn;
  state.selected = null;
  state.discarded = false;
  state.turnPlays = [];
  state.hint = null;
  state.intent = planRivalIntent(state, rng);
  render();
}

function render() {
  state.muted = isMuted();
  if (state.screen === "title") renderTitle(state, callbacks);
  else if (state.screen === "end") renderEnd(state, callbacks);
  else renderTable(state, callbacks);
}

// Resolve a pile that just reached or passed the price. Returns the
// coins gained (negative for a spoil).
function resolvePile(stall, pile, who) {
  const sum = pileSum(pile);
  if (sum < stall.target) return 0;
  if (sum > stall.target) {
    if (who === "you") state.spoils++;
    return -RULES.spoilPenalty;
  }
  let gain = stall.target;
  const favouriteCount = pile.filter((c) => cardMatchesSuit(c, stall.favourite)).length;
  if (favouriteCount * 2 > pile.length) gain += RULES.favouriteBonus;
  if (pile.some((c) => c.special === "change")) gain += RULES.changeBonus;
  return gain;
}

function playCard(cardIndex, stallIndex, who) {
  const hand = who === "you" ? state.hand : state.rivalHand;
  const stall = state.stalls[stallIndex];
  const [card] = hand.splice(cardIndex, 1);
  const pile = who === "you" ? stall.playerPile : stall.rivalPile;
  pile.push(card);
  const gain = resolvePile(stall, pile, who);
  if (gain > 0) {
    if (who === "you") {
      state.coins += gain; state.sales++;
      state.bestSale = Math.max(state.bestSale, gain);
      sounds.sale();
      coinBurst(300 + stallIndex * 340, 330, 16);
      showToast(`PAS! Exact price — sold for ${gain} coins 🎉`, "good");
    } else {
      state.rivalCoins += gain;
      sounds.rivalSale();
      showToast(`${state.rival.name} sells exact for ${gain} coins`, "bad");
    }
    state.stamp = { stall: stallIndex, kind: who === "you" ? "pas" : "rival-pas", text: "PAS!" };
    resetStall(stall); // both piles swept, new price chalked up
  } else if (gain < 0) {
    if (who === "you") {
      state.coins = Math.max(0, state.coins + gain);
      sounds.spoil();
      showToast(`Lebih! Over the price — pile spoiled (−${RULES.spoilPenalty})`, "bad");
    } else {
      state.rivalCoins = Math.max(0, state.rivalCoins + gain);
      showToast(`${state.rival.name} overshoots — their pile spoils`, "good");
    }
    state.stamp = { stall: stallIndex, kind: "spoiled", text: "BUSUK!" };
    if (who === "you") stall.playerPile = []; else stall.rivalPile = [];
  } else {
    sounds.place();
    state.stamp = null;
  }
  return gain;
}

function checkEnd() {
  if (state.coins >= RULES.coinGoal || state.rivalCoins >= RULES.coinGoal ||
      state.round > RULES.rounds) {
    state.won = state.coins > state.rivalCoins;
    state.screen = "end";
    if (state.won) { sounds.win(); coinBurst(640, 300, 40); } else sounds.lose();
    render();
    return true;
  }
  return false;
}

function endTurn() {
  if (state.busy || state.screen !== "table") return;
  state.busy = true;
  state.selected = null;
  state.hint = null;
  sounds.bell();
  render();
  // The rival plays the card she showed — unless you swept that stall,
  // in which case she replans against the new price.
  setTimeout(() => {
    let intent = state.intent;
    if (!intent || intent.cardIndex >= state.rivalHand.length) intent = planRivalIntent(state, rng);
    if (intent) playCard(intent.cardIndex, intent.stallIndex, "rival");
    draw(state.hand, "you");
    draw(state.rivalHand, "rival");
    state.round++;
    if (state.round === 4 || state.round === 7 || state.round === 10)
      showToast("📈 Harga naik! The market gets pricier as the sun climbs");
    state.busy = false;
    if (!checkEnd()) beginPlayerTurn();
  }, demo ? 0 : 650);
}

const callbacks = {
  onRival(i) { state.rivalIndex = i; state.rival = RIVALS[i]; sounds.pick(); render(); },
  onStart() { sounds.bell(); startGame(state.rivalIndex); },
  onCard(i) {
    if (state.busy) return;
    state.selected = state.selected === i ? null : i;
    sounds.pick();
    render();
  },
  onStall(stallIndex) {
    if (state.busy || state.selected === null || state.playsLeft <= 0) {
      if (state.selected === null) showToast("Pick a card from your hand first");
      return;
    }
    const card = state.hand[state.selected];
    let combo = 0;
    if (state.turnPlays.length === 1) {
      const first = state.turnPlays[0];
      if (card.suit === first.suit || card.special === "wild") combo += RULES.serasiBonus;
      if (card.value === first.value) combo += RULES.kembarBonus;
    }
    state.turnPlays.push(card);
    playCard(state.selected, stallIndex, "you");
    if (combo > 0) {
      state.coins += combo;
      showToast(`${combo === 2 ? "Serasi + Kembar" : "Combo"}! +${combo} coin${combo > 1 ? "s" : ""}`, "good");
    }
    state.selected = null;
    state.playsLeft--;
    state.hint = null;
    if (checkEnd()) return;
    render();
    if (state.playsLeft <= 0) setTimeout(endTurn, demo ? 0 : 700);
  },
  onEndTurn: endTurn,
  onDiscard() {
    if (state.busy || state.discarded || state.selected === null) {
      if (state.selected === null) showToast("Select a card to discard (Buang)");
      return;
    }
    state.hand.splice(state.selected, 1);
    state.selected = null;
    state.discarded = true;
    draw(state.hand, "you");
    showToast("Buang — traded for a fresh card");
    render();
  },
  onHint() {
    if (state.busy || state.hintsLeft <= 0) return;
    state.hintsLeft--;
    state.hint = findHintPlay(state);
    if (state.hint) {
      state.selected = state.hint.cardIndex;
      const card = state.hand[state.hint.cardIndex];
      showToast(`Bisikan: play ${card.value} ${card.name} on stall ${state.hint.stallIndex + 1}`);
    }
    sounds.pick();
    render();
  },
  onSound() { setMuted(!isMuted()); render(); },
  onRestart() { state.screen = "title"; render(); },
  onAgain() {
    const next = state.won ? Math.min(2, state.rivalIndex + 1) : state.rivalIndex;
    startGame(next);
  },
  onTitle() { state.screen = "title"; render(); },
};

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (state.screen === "title") {
    if (key === "enter" || key === " ") callbacks.onStart();
    if (["1", "2", "3"].includes(key)) callbacks.onRival(Number(key) - 1);
    return;
  }
  if (state.screen === "end") {
    if (key === "enter") callbacks.onAgain();
    return;
  }
  if (["1", "2", "3", "4", "5"].includes(key)) callbacks.onCard(Number(key) - 1);
  else if (key === "q") callbacks.onStall(0);
  else if (key === "w") callbacks.onStall(1);
  else if (key === "e") callbacks.onStall(2);
  else if (key === "enter") endTurn();
  else if (key === "d") callbacks.onDiscard();
  else if (key === "h") callbacks.onHint();
  else if (key === "m") callbacks.onSound();
});

// Fit the 1280×720 stage into any desktop window.
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById("stage").style.transform = `scale(${scale})`;
}
addEventListener("resize", fitStage);
fitStage();

// Seeded demo states: the game's own code rendering real, reachable
// states for the entry screenshots (title / mid-table / win / loss).
function loadDemo(name) {
  document.body.classList.add("demo");
  if (name === "title") { state.rivalIndex = 1; render(); return; }
  startGame(name === "loss" ? 2 : 1);
  if (name === "cover") {
    state.round = 7; state.coins = 24; state.rivalCoins = 19;
    state.sales = 4; state.bestSale = 13; state.hintsLeft = 2;
    state.stalls[0].target = 9; state.stalls[0].favourite = "padi";
    state.stalls[0].playerPile = [makeCard("padi", 4), makeCard("padi", 2)];
    state.stalls[0].rivalPile = [makeCard("cabai", 5)];
    state.stalls[1].target = 11; state.stalls[1].favourite = "cabai";
    state.stalls[1].playerPile = [makeCard("cabai", 3)];
    state.stalls[1].rivalPile = [makeCard("cabai", 4), makeCard("kopi", 2)];
    state.stalls[2].target = 8; state.stalls[2].favourite = "batik";
    state.stalls[2].playerPile = [];
    state.stalls[2].rivalPile = [makeCard("batik", 3)];
    state.hand = [makeCard("padi", 3), makeCard("cabai", 5), makeCard("kopi", 1, "change"),
                  makeCard("batik", 4), makeCard("padi", 2, "wild")];
    state.rivalHand = [makeCard("cabai", 5), makeCard("kopi", 3), makeCard("padi", 4),
                       makeCard("batik", 2), makeCard("cabai", 1)];
    state.selected = 0; // the 3◆ that lands stall 1 exactly on 9
    state.intent = { cardIndex: 0, stallIndex: 1 }; // she would sell stall 2 exact
    state.stamp = { stall: 2, kind: "pas", text: "PAS!" };
    render();
    showToast("PAS! Exact price — sold for 10 coins 🎉", "good");
    return;
  }
  // win / loss end screens with a finished market behind the numbers
  state.round = name === "win" ? 11 : 12;
  state.coins = name === "win" ? 37 : 21;
  state.rivalCoins = name === "win" ? 26 : 34;
  state.sales = name === "win" ? 6 : 3;
  state.bestSale = name === "win" ? 14 : 9;
  state.spoils = name === "win" ? 1 : 3;
  state.won = name === "win";
  state.screen = "end";
  render();
}

if (demo) loadDemo(demo);
else render();
