// ai.js — the rival trader's brain. Her plan is computed before your
// turn and shown in the open (intent banner + highlighted card), so her
// choices can be read and countered: sell her target stall first and
// her pile there is swept away with yours.
import { pileSum } from "./cards.js";

// Score one candidate play (card onto a stall) from the rival's side.
// Exact sale is king; leaving a small gap she can close next turn is
// good; overshooting spoils her own pile and is avoided by skilled
// rivals, while Bu Sari (skill 1) sometimes grabs the wrong basket.
export function scoreRivalPlay(state, card, stallIndex) {
  const stall = state.stalls[stallIndex];
  const sum = pileSum(stall.rivalPile) + card.value;
  if (sum === stall.target) return 100 + stall.target;
  if (sum > stall.target) return -60;
  const gap = stall.target - sum;
  let score = 30 - gap * 4;
  if (card.suit === stall.favourite || card.special === "wild") score += 5;
  if (card.special === "change") score += 6;
  // Deny the player: building on a stall where the player is one card
  // from selling threatens to sweep the player's pile away.
  const playerGap = stall.target - pileSum(stall.playerPile);
  if (playerGap >= 1 && playerGap <= 5) score += 8;
  return score;
}

export function planRivalIntent(state, rng) {
  const rival = state.rival;
  const options = [];
  state.rivalHand.forEach((card, cardIndex) => {
    state.stalls.forEach((stall, stallIndex) => {
      options.push({ cardIndex, stallIndex, score: scoreRivalPlay(state, card, stallIndex) });
    });
  });
  options.sort((a, b) => b.score - a.score);
  if (!options.length) return null;
  if (rival.skill === 1 && rng() < 0.3) {
    // Bu Sari daydreams: a merely decent play instead of the best.
    const decent = options.filter((o) => o.score > -60);
    return decent[Math.floor(rng() * Math.min(6, decent.length))] || options[0];
  }
  if (rival.skill === 2 && rng() < 0.15 && options[1]) return options[1];
  return options[0];
}

// The player's hint ("Bisikan"): search every card × stall for an exact
// sale first, then the play that leaves the smallest closable gap
// without spoiling, counting Serasi/Kembar combo coins.
export function findHintPlay(state) {
  let best = null;
  state.hand.forEach((card, cardIndex) => {
    state.stalls.forEach((stall, stallIndex) => {
      const sum = pileSum(stall.playerPile) + card.value;
      let score;
      if (sum === stall.target) score = 100 + stall.target;
      else if (sum > stall.target) score = -60;
      else score = 30 - (stall.target - sum) * 4;
      if (state.turnPlays.length === 1) {
        const first = state.turnPlays[0];
        if (card.suit === first.suit || card.special === "wild") score += 4;
        if (card.value === first.value) score += 4;
      }
      if (!best || score > best.score) best = { cardIndex, stallIndex, score };
    });
  });
  return best;
}
