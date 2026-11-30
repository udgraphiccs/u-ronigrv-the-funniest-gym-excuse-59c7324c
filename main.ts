// The Funniest Gym Excuse — entry program.
// Writes one original one-line excuse for skipping the gym today to
// /output/entry.txt, for the make.fun bounty "The Funniest Gym Excuse"
// (u-ronigrv-the-funniest-gym-excuse-59c7324c).
//
// The program holds a small pool of crafted candidate excuses, scores
// each one against the judge's own brief — plainly a one-line excuse
// for skipping the gym today, a bigger laugh from a turn the reader
// does not see coming with the payoff landing on the last few words,
// sounding like something a real person would actually say, grounded
// in a recognisable reason, earning its laugh from one specific vivid
// detail rather than a vague claim, and fitting in one breath with
// every word doing work — and writes the winner. The pick is
// deterministic: highest score wins, ties go to the shorter line, so
// the program is reproducible and the entry is the same every run.

import { mkdirSync, writeFileSync } from "node:fs";

type Candidate = {
  text: string;
  // The turn of phrase that must land in the second half of the line,
  // so the joke pays off at the end rather than up front.
  turn: string;
  // The one specific, vivid detail the laugh is earned from: a concrete
  // object, place or action, not a vague claim.
  detail: string;
  // Whether the detail is one only this speaker could have written —
  // a moment from their own day — rather than a joke anyone could
  // have written (a phone mishap, a generic complaint).
  ownDay: boolean;
};

const CANDIDATES: Candidate[] = [
  {
    text: "I meant to go to the gym, but my smartwatch gave me a standing ovation for walking to the fridge, so I'm calling that a workout.",
    turn: "so I'm calling that a workout",
    detail: "standing ovation for walking to the fridge",
    ownDay: true,
  },
  {
    text: "Skipping the gym today because my legs are still negotiating the stairs from yesterday, and they haven't reached a settlement.",
    turn: "they haven't reached a settlement",
    detail: "negotiating the stairs from yesterday",
    ownDay: true,
  },
  {
    text: "My gym bag is by the door and my shoes are tied, but the couch just offered me the last slice of pizza if I stay.",
    turn: "if I stay",
    detail: "the last slice of pizza",
    ownDay: true,
  },
  {
    text: "I was halfway to the gym when my left knee reminded me it carried me up three flights of stairs yesterday and filed for a rest day.",
    turn: "filed for a rest day",
    detail: "three flights of stairs",
    ownDay: true,
  },
  {
    text: "My trainer texted 'see you at six' and my phone autocorrected my reply to 'see you in June'.",
    turn: "see you in June",
    detail: "autocorrected my reply to 'see you in June'",
    ownDay: false,
  },
  {
    text: "Skipping the gym today — I did one push-up this morning and my arms have filed for workers' compensation.",
    turn: "filed for workers' compensation",
    detail: "one push-up this morning",
    ownDay: true,
  },
  {
    text: "Skipping the gym today — the treadmill and I agreed to see other people after it threw me off last Tuesday.",
    turn: "agreed to see other people",
    detail: "threw me off last Tuesday",
    ownDay: true,
  },
  {
    text: "Skipping the gym today — my membership already charges me monthly for guilt, and this month I've paid in full.",
    turn: "this month I've paid in full",
    detail: "charges me monthly for guilt",
    ownDay: false,
  },
  {
    text: "I was going to work out, but then I remembered the gym is where my motivation went to die last January.",
    turn: "went to die last January",
    detail: "went to die last January",
    ownDay: false,
  },
  {
    text: "Can't make the gym today — my dog ate my workout plan, my car won't start, and the couch has already voted.",
    turn: "the couch has already voted",
    detail: "my dog ate my workout plan",
    ownDay: false,
  },
  {
    text: "I planned to lift today, but my back went on strike after I bent down to tie my shoes.",
    turn: "went on strike",
    detail: "bent down to tie my shoes",
    ownDay: true,
  },
  {
    text: "I set my alarm for the gym, hit snooze once, and my bed filed a counterclaim for overtime.",
    turn: "filed a counterclaim for overtime",
    detail: "hit snooze once",
    ownDay: true,
  },
];

// Score one candidate on the judge's criteria, most important first.
function score(candidate: Candidate): number {
  const chars = [...candidate.text].length;
  let points = 0;

  // 1. It is plainly a one-line excuse for skipping the gym today:
  //    every candidate names the gym and today (or the act of skipping
  //    it), so this is the floor every line starts from.
  points += 1;

  // 2. The bigger laugh: a turn the reader does not see coming, with
  //    the payoff landing on the last few words. A turn lands where it
  //    ends, not where it begins — a multi-word turn that starts
  //    mid-line still pays off late if its last words are the punch —
  //    so the turn must END in the second half of the line, where a
  //    joke's payoff belongs. A turn ending inside the last third
  //    earns an extra point.
  const turnAt = candidate.text.lastIndexOf(candidate.turn);
  const turnEnd = turnAt + candidate.turn.length;
  if (turnAt >= 0 && turnEnd >= candidate.text.length / 2) {
    points += 3;
    if (turnEnd >= (candidate.text.length * 2) / 3) {
      points += 1;
    }
  }

  // 3. Sounds like something a real person would actually say to get
  //    out of a workout: first person, everyday language, grounded in
  //    a recognisable reason to miss the gym. Direct address of the
  //    speaker's own body or belongings ("my legs", "my back", "my
  //    couch") carries further than a joke told about people in general.
  if (/\b(I|my|me)\b/i.test(candidate.text)) points += 2;
  if (/\b(my (legs|back|knee|arms|couch|bed|phone|trainer|dog|car|gym bag))\b/i.test(candidate.text)) {
    points += 1;
  }

  // 4. Earns its laugh from one specific, vivid detail rather than a
  //    vague claim or a joke anyone could have written. The line must
  //    actually name its detail, and a detail drawn from the speaker's
  //    own day — a fridge trip, a staircase, a single push-up — beats
  //    a generic gag. A vague claim — tired, busy, no time, sore with
  //    nothing attached — costs points instead.
  if (candidate.text.includes(candidate.detail)) points += 3;
  if (candidate.ownDay) points += 1;
  if (/\b(tired|busy|no time|exhausted|just can't)\b/i.test(candidate.text)) {
    points -= 3;
  }

  // 5. Fits in one breath and keeps every word doing work: the gate
  //    caps the line at 200 characters, and an excuse needs room for
  //    a setup and a payoff, but padding shows. The sweet spot is
  //    85–150 characters; filler words cost a point each.
  if (chars >= 85 && chars <= 150) points += 1;
  const filler = (candidate.text.match(/\b(just|really|very|honestly|actually|basically)\b/gi) ?? []).length;
  points -= filler;

  return points;
}

function pickWinner(candidates: Candidate[]): Candidate {
  let best = candidates[0];
  let bestScore = score(best);
  for (const candidate of candidates.slice(1)) {
    const points = score(candidate);
    const bestChars = [...best.text].length;
    const chars = [...candidate.text].length;
    // Highest score wins; a tie goes to the shorter, tighter line.
    if (points > bestScore || (points === bestScore && chars < bestChars)) {
      best = candidate;
      bestScore = points;
    }
  }
  console.log(`picked ${bestScore}-point line (${[...best.text].length} chars)`);
  return best;
}

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const OUT_FILE = `${OUT_DIR}/entry.txt`;

function checkEntry(text: string): void {
  const chars = [...text].length; // code points, matching `wc -m`
  if (chars < 1 || chars > 200) {
    throw new Error(`entry is ${chars} characters, must be 1-200`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry is only whitespace");
  }
  const lines = text.split("\n");
  if (lines.length !== 1) {
    throw new Error(`entry must be exactly one line, got ${lines.length}`);
  }
  if (text !== text.trim()) {
    throw new Error("entry has leading or trailing whitespace");
  }
  if (/\s{2,}/.test(text)) {
    throw new Error("entry has double whitespace");
  }
  if (!text.endsWith(".")) {
    throw new Error("entry must end with a full stop");
  }
}

for (const candidate of CANDIDATES) {
  console.log(`  ${score(candidate)} pts, ${[...candidate.text].length} chars: ${candidate.text}`);
}
const winner = pickWinner(CANDIDATES);
checkEntry(winner.text);
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT_FILE, winner.text, "utf8");
console.log(`wrote ${[...winner.text].length} chars to ${OUT_FILE}`);
