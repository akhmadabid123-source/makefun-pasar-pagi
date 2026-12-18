// cards.js — suits, card names, the deck, stalls and rivals of Pasar Pagi.
// Suits are told apart by shape AND colour, never by text alone:
// Padi gold diamond, Cabai red triangle, Kopi brown circle, Batik indigo square.

export const SUITS = {
  padi:  { id: "padi",  name: "Padi",  shape: "◆", color: "#e8a812", deep: "#9a6a00", soft: "#fdf0cd" },
  cabai: { id: "cabai", name: "Cabai", shape: "▲", color: "#d63a2a", deep: "#8f1f14", soft: "#fde3dd" },
  kopi:  { id: "kopi",  name: "Kopi",  shape: "●", color: "#7a4a21", deep: "#4c2c10", soft: "#f3e4d2" },
  batik: { id: "batik", name: "Batik", shape: "■", color: "#3b4fa0", deep: "#232f66", soft: "#dde3f7" },
};
export const SUIT_IDS = Object.keys(SUITS);

// One market good per suit and value 1–5, so every card face reads as a
// real thing on a stall, not an abstract pip.
export const CARD_NAMES = {
  padi:  ["Segenggam Beras", "Beras Pandan", "Ketupat Kecil", "Karung Beras", "Panen Raya"],
  cabai: ["Satu Cabai", "Cabai Rawit", "Sambal Ulek", "Seikat Cabai", "Ledakan Sambal"],
  kopi:  ["Biji Kopi", "Kopi Tubruk", "Kopi Susu", "Kendi Kopi", "Kopi Luwak"],
  batik: ["Sapu Tangan", "Kain Mega", "Selendang", "Kain Batik", "Batik Pusaka"],
};

export const STALLS = [
  { name: "Lapak Beras", keeper: "Mak Icih", awning: "#e8a812" },
  { name: "Lapak Cabai", keeper: "Bang Rojak", awning: "#d63a2a" },
  { name: "Lapak Kopi & Kain", keeper: "Yu Painem", awning: "#3b4fa0" },
];

export const RIVALS = [
  { name: "Bu Sari", title: "the Chili Auntie", skill: 1, headStart: 0,
    quote: "Nak, harga pas itu soal sabar.", face: "S", color: "#d63a2a" },
  { name: "Pak Darto", title: "the Rice Wholesaler", skill: 2, headStart: 4,
    quote: "Saya sudah dagang sebelum kamu lahir.", face: "D", color: "#9a6a00" },
  { name: "Nenek Lastri", title: "Queen of the Dawn Market", skill: 3, headStart: 8,
    quote: "Pasar ini bangun karena saya.", face: "L", color: "#3b4fa0" },
];

export const RULES = {
  rounds: 12,          // 05:00 to the noon bell
  coinGoal: 36,        // first to 36 coins wins at once
  handSize: 5,
  playsPerTurn: 2,
  hints: 3,
  spoilPenalty: 2,
  favouriteBonus: 2,   // most of the sold pile is the stall's favourite suit
  changeBonus: 3,      // a Kembalian card inside the sold pile
  serasiBonus: 1,      // second card this turn shares the first card's suit
  kembarBonus: 1,      // second card this turn shares the first card's value
};

// Deterministic RNG (mulberry32) so demo screenshots render the same
// market every time; a live game seeds it from the clock.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let nextCardId = 1;
export function makeCard(suit, value, special = null) {
  return {
    id: nextCardId++,
    suit,
    value,
    special, // null | "wild" (Uang Pas) | "change" (Kembalian)
    name: special === "wild" ? "Uang Pas"
      : special === "change" ? "Kembalian"
      : CARD_NAMES[suit][value - 1],
  };
}

// 40 suit cards (each suit 1–5 twice) + 4 Uang Pas wilds + 4 Kembalian.
export function buildDeck(rng) {
  const deck = [];
  for (const suit of SUIT_IDS)
    for (let copy = 0; copy < 2; copy++)
      for (let value = 1; value <= 5; value++) deck.push(makeCard(suit, value));
  for (let i = 0; i < 4; i++) deck.push(makeCard("padi", 2, "wild"));
  for (let i = 0; i < 4; i++) deck.push(makeCard("kopi", 1, "change"));
  return shuffle(deck, rng);
}

export function shuffle(cards, rng) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function cardMatchesSuit(card, suit) {
  return card.special === "wild" || card.suit === suit;
}

export function pileSum(pile) {
  return pile.reduce((sum, card) => sum + card.value, 0);
}
