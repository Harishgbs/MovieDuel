export function stripBrackets(value: string): string {
  return value.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
}

export function maskAnswer(answer: string): string {
  if (!answer) return '';
  return answer
    .split(' ')
    .map((word) => {
      if (!word) return '';
      if (word.length === 1) return word;
      return word[0] + '_'.repeat(word.length - 1);
    })
    .join(' ');
}

export function revealOneLetter(answer: string, currentMasked: string): string {
  if (!answer) return currentMasked;
  const maskedChars = (currentMasked || maskAnswer(answer)).split('');
  const answerChars = answer.split('');

  const hiddenIndices: number[] = [];
  for (let i = 0; i < answerChars.length; i++) {
    if (answerChars[i] !== ' ' && maskedChars[i] === '_') {
      hiddenIndices.push(i);
    }
  }

  if (hiddenIndices.length === 0) return answer;

  const pick = hiddenIndices[Math.floor(Math.random() * hiddenIndices.length)];
  maskedChars[pick] = answerChars[pick];
  return maskedChars.join('');
}

export function normalizeGuess(value: string): string {
  return stripBrackets(value)
    .toLowerCase()
    .replace(/[.:'"`\-_,!?&]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'of',
  'in',
  'a',
  'an',
  'chapter',
  'part',
  'rise',
  'beginning',
  'conclusion',
]);

const ALIAS_GROUPS: string[][] = [
  ['trisha', 'trisha krishnan'],
  ['anushka', 'anushka shetty'],
  ['samantha', 'samantha ruth prabhu', 'samantha akkineni'],
  ['tamanna', 'tamannaah', 'tamannaah bhatia'],
  ['kajal', 'kajal aggarwal'],
  ['rashmika', 'rashmika mandanna'],
  ['sai pallavi', 'pallavi'],
  ['nayanthara', 'nayan'],
  ['keerthy', 'keerthy suresh'],
  ['ntr', 'jr ntr', 'n t rama rao jr', 'rama rao jr', 'tarak'],
  ['simbu', 'str', 'silambarasan', 'silambarasan tr'],
  ['vijay', 'joseph vijay', 'thalapathy vijay'],
  ['vijay sethupathi', 'sethupathi'],
  ['vijay deverakonda', 'deverakonda'],
  ['ajith', 'ajith kumar'],
  ['rajini', 'rajinikanth'],
  ['kamal', 'kamal haasan', 'kamal hassan'],
  ['dhanush'],
  ['suriya', 'surya'],
  ['vikram', 'chiyaan vikram'],
  ['dq', 'dulquer', 'dulquer salmaan'],
  ['fafa', 'fahadh', 'fahadh faasil'],
  ['srk', 'shah rukh khan', 'shahrukh khan'],
  ['salman', 'salman khan'],
  ['aamir', 'aamir khan'],
  ['ranbir', 'ranbir kapoor'],
  ['deepika', 'deepika padukone'],
  ['kareena', 'kareena kapoor', 'kareena kapoor khan'],
  ['alia', 'alia bhatt'],
  ['shraddha', 'shraddha kapoor'],
  ['rdj', 'robert downey jr', 'robert downey'],
  ['dicaprio', 'leonardo dicaprio', 'leo dicaprio'],
  ['baahubali', 'baahubali the beginning', 'bahubali', 'bahubali 1'],
  ['baahubali 2', 'baahubali 2 the conclusion', 'bahubali 2'],
  ['pushpa', 'pushpa the rise', 'pushpa 1'],
  ['kgf', 'kgf 1', 'k g f chapter 1', 'kgf chapter 1'],
  ['kgf 2', 'k g f chapter 2', 'kgf chapter 2'],
  ['ddlj', 'dilwale dulhania le jayenge'],
  ['yjhd', 'yeh jawaani hai deewani'],
  ['vv', 'vinnaithaandi varuvaayaa'],
  ['avpl', 'ala vaikunthapurramuloo'],
];

const ALIAS_MAP = new Map<string, Set<string>>();
for (const group of ALIAS_GROUPS) {
  const normalizedGroup = group.map(normalizeGuess);
  const groupSet = new Set(normalizedGroup);
  for (const item of normalizedGroup) {
    const existing = ALIAS_MAP.get(item);
    if (existing) {
      normalizedGroup.forEach((g) => existing.add(g));
    } else {
      ALIAS_MAP.set(item, new Set(groupSet));
    }
  }
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function isFuzzyEqual(a: string, b: string): boolean {
  if (a === b) return true;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen < 5) return false;
  const allowed = maxLen >= 10 ? 2 : 1;
  return levenshtein(a, b) <= allowed;
}

export function isGuessMatch(
  rawGuess: string,
  rawAnswer: string,
  category: 'hero' | 'heroine' | 'movie'
): boolean {
  const guess = normalizeGuess(rawGuess);
  const answer = normalizeGuess(rawAnswer);
  if (!guess || !answer) return false;

  if (isFuzzyEqual(guess, answer)) return true;

  const answerAliases = ALIAS_MAP.get(answer);
  if (answerAliases && answerAliases.has(guess)) return true;

  if (category === 'movie' && rawAnswer.includes(':')) {
    const mainTitle = normalizeGuess(rawAnswer.split(':')[0]);
    if (mainTitle && isFuzzyEqual(guess, mainTitle)) return true;
  }

  if (category === 'hero' || category === 'heroine') {
    const guessTokens = guess.split(' ').filter((t) => t.length >= 4 && !STOP_WORDS.has(t));
    const answerTokens = answer.split(' ').filter((t) => t.length >= 4 && !STOP_WORDS.has(t));

    const isAmbiguousFirstName =
      guess === 'vijay' && answerTokens.length > 1 && answer !== 'vijay';

    if (!isAmbiguousFirstName && guessTokens.length === 1) {
      if (answerTokens.some((at) => isFuzzyEqual(guessTokens[0], at))) {
        return true;
      }
    }

    if (guessTokens.length >= 2) {
      const allPresent = guessTokens.every((gt) =>
        answerTokens.some((at) => isFuzzyEqual(gt, at))
      );
      if (allPresent) return true;
    }
  }

  return false;
}

export function matchAnyUnsolvedCategory(
  rawGuess: string,
  answers: { hero: string; heroine: string; movie: string },
  solvedCategories: ('hero' | 'heroine' | 'movie')[]
): 'hero' | 'heroine' | 'movie' | null {
  const order: ('movie' | 'hero' | 'heroine')[] = ['movie', 'hero', 'heroine'];
  const unsolved = order.filter((c) => !solvedCategories.includes(c));
  const normGuess = normalizeGuess(rawGuess);
  if (!normGuess) return null;

  // Prefer exact normalized match first
  for (const cat of unsolved) {
    if (normGuess === normalizeGuess(answers[cat])) {
      return cat;
    }
  }

  // Fallback to smart/alias/fuzzy match
  for (const cat of unsolved) {
    if (isGuessMatch(rawGuess, answers[cat], cat)) {
      return cat;
    }
  }

  return null;
}
