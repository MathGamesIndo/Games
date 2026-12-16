/**
 * Curated deck of 28 corny Math 2 puns & playful Pak Sladek dojo insults
 * delivered whenever Pak Sladek lands 2 or more hits in a row.
 */
export const PAK_SLADEK_TAUNTS: string[] = [
  "Did you forget to distribute the pain?",
  "Your slope just went straight into the negatives!",
  "That answer was imaginary—literally!",
  "I'm factoring you right out of this round!",
  "Looks like you dropped a negative sign again!",
  "Even a vertical line has more direction than that guess!",
  "You're dividing by zero in my dojo!",
  "Need a compass? Because you're way off the vertex!",
  "Your solution is extraneous—and so was that punch!",
  "Don't get irrational, simplify your radicals!",
  "Wait—did you expand (x + 3)^2 as x^2 + 9?!",
  "That's a horizontal asymptote: you'll never reach me!",
  "Time to reflect over the x-axis and rethink that one!",
  "Your combo just decayed exponentially!",
  "Careful—your discriminant is looking negative!",
  "Not even the Quadratic Formula can save that guess!",
  "Check your domain! That answer isn't even invited!",
  "I've seen parallel lines intersect sooner than you'll hit me!",
  "Oops! Did you forget to flip the sign?",
  "Your math power is stuck at x^0—just 1!",
  "Less guessing, more completing the square!",
  "Looks like your inverse function just backfired!",
  "Did you FOIL that, or just get foiled?",
  "Zero intercepts, zero hits, zero mercy!",
  "Should I get you a protractor? That angle was way off!",
  "Keep missing and we'll be graphing your downfall!",
  "Remember PEMDAS? Please Excuse My Devastating Attack Strike!",
  "That mistake wasn't linear—it was quadratic!",
];

export function createShuffledTauntDeck(rng: () => number = Math.random): string[] {
  const copy = [...PAK_SLADEK_TAUNTS];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function drawNextTaunt(
  deck: string[],
  index: number,
  rng: () => number = Math.random
): { taunt: string; nextDeck: string[]; nextIndex: number } {
  if (deck.length === 0 || index >= deck.length) {
    const reshuffled = createShuffledTauntDeck(rng);
    // Avoid immediate back-to-back repeat across reshuffle boundary
    if (deck.length > 1 && reshuffled[0] === deck[deck.length - 1]) {
      const swap = reshuffled[0];
      reshuffled[0] = reshuffled[1];
      reshuffled[1] = swap;
    }
    return {
      taunt: reshuffled[0],
      nextDeck: reshuffled,
      nextIndex: 1,
    };
  }
  return {
    taunt: deck[index],
    nextDeck: deck,
    nextIndex: index + 1,
  };
}
