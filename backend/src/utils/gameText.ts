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

// Generic surnames or shared first names that must NOT match on their own
// when the full name has multiple words (e.g. "Khan", "Kapoor", "Vijay" != "Vijay Sethupathi")
const AMBIGUOUS_SINGLE_TOKENS = new Set([
  'khan',
  'kapoor',
  'kumar',
  'shetty',
  'sharma',
  'singh',
  'reddy',
  'bhatt',
  'raju',
  'babu',
  'prabhu',
  'verma',
  'varma',
  'patel',
  'nair',
  'menon',
  'iyer',
  'thomas',
  'george',
  'suresh',
  'ramesh',
  'krishna',
  'krishnan',
  'prakash',
  'anand',
  'roshan',
  'bachchan',
  'chopra',
  'pandey',
  'joshi',
  'desai',
  'vijay',
  'arjun',
  'vikram',
  'surya',
  'suriya',
  'karthik',
  'karthi',
  'shiva',
  'siva',
  'ravi',
  'raja',
  'ram',
  'sri',
  'sai',
  'mohan',
  'chris',
  'ryan',
  'john',
  'robert',
  'james',
  'emma',
  'jennifer',
  'anne',
  'kate',
  'rachel',
  'sandra',
  'julia',
]);

// Canonical first entry is used for display/deduplication; all entries in a group match each other
export const ALIAS_GROUPS: string[][] = [
  ['Trisha Krishnan', 'Trisha'],
  ['Anushka Shetty', 'Anushka'],
  ['Anushka Sharma', 'Anushka'],
  ['Samantha Ruth Prabhu', 'Samantha', 'Samantha Akkineni'],
  ['Tamannaah Bhatia', 'Tamannaah', 'Tamanna'],
  ['Kajal Aggarwal', 'Kajal'],
  ['Rashmika Mandanna', 'Rashmika'],
  ['Sai Pallavi', 'Pallavi'],
  ['Nayanthara', 'Nayan', 'Diana Mariam Kurian'],
  ['Keerthy Suresh', 'Keerthy'],
  ['N. T. Rama Rao Jr.', 'Jr. NTR', 'Jr NTR', 'NTR', 'NTR Jr', 'Rama Rao Jr', 'Tarak'],
  ['Silambarasan', 'Silambarasan TR', 'T. R. Silambarasan', 'Simbu', 'STR'],
  ['Vijay', 'Joseph Vijay', 'C. Joseph Vijay', 'C. M. Joseph Vijay', 'CM Joseph Vijay', 'Joseph Vijay Chandrasekhar', 'Thalapathy Vijay', 'Ilayathalapathy Vijay'],
  ['Vijay Sethupathi', 'Sethupathi', 'Makkal Selvan'],
  ['Vijay Deverakonda', 'Deverakonda'],
  ['Ajith Kumar', 'Ajith', 'Thala Ajith'],
  ['Rajinikanth', 'Rajini', 'Shivaji Rao Gaekwad'],
  ['Kamal Haasan', 'Kamal Hasan', 'Kamal'],
  ['Dhanush', 'Venkatesh Prabhu'],
  ['Suriya', 'Surya', 'Saravanan Sivakumar'],
  ['Vikram', 'Chiyaan Vikram', 'Kennedy John Victor'],
  ['Dulquer Salmaan', 'Dulquer', 'DQ'],
  ['Fahadh Faasil', 'Fahadh', 'FaFa'],
  ['Mohanlal', 'Lalettan'],
  ['Mammootty', 'Muhammad Kutty'],
  ['Prabhas', 'Uppalapati Venkata Suryanarayana Prabhas Raju'],
  ['Mahesh Babu', 'Ghattamaneni Mahesh Babu'],
  ['Allu Arjun', 'Bunny'],
  ['Ram Charan', 'Konidela Ram Charan'],
  ['Pawan Kalyan', 'Konidela Kalyan Babu'],
  ['Chiranjeevi', 'Konidela Siva Sankara Vara Prasad'],
  ['Yash', 'Naveen Kumar Gowda'],
  ['Sudeep', 'Kichcha Sudeep', 'Sudeepa'],
  ['Puneeth Rajkumar', 'Appu'],
  ['Darshan', 'Darshan Thoogudeepa'],
  ['Shah Rukh Khan', 'Shahrukh Khan', 'SRK'],
  ['Salman Khan', 'Sallu'],
  ['Aamir Khan'],
  ['Akshay Kumar', 'Rajiv Hari Om Bhatia'],
  ['Ranbir Kapoor'],
  ['Ranveer Singh', 'Ranveer Singh Bhavnani'],
  ['Deepika Padukone', 'Deepika'],
  ['Kareena Kapoor', 'Kareena Kapoor Khan', 'Kareena', 'Bebo'],
  ['Alia Bhatt', 'Alia'],
  ['Shraddha Kapoor', 'Shraddha'],
  ['Robert Downey Jr.', 'Robert Downey', 'RDJ'],
  ['Leonardo DiCaprio', 'Leo DiCaprio', 'DiCaprio'],
  ['Baahubali: The Beginning', 'Baahubali', 'Bahubali', 'Bahubali 1'],
  ['Baahubali 2: The Conclusion', 'Baahubali 2', 'Bahubali 2'],
  ['Pushpa: The Rise', 'Pushpa', 'Pushpa 1'],
  ['K.G.F: Chapter 1', 'KGF', 'KGF 1', 'KGF Chapter 1'],
  ['K.G.F: Chapter 2', 'KGF 2', 'KGF Chapter 2'],
  ['Dilwale Dulhania Le Jayenge', 'DDLJ'],
  ['Yeh Jawaani Hai Deewani', 'YJHD'],
  ['Vinnaithaandi Varuvaayaa', 'VV', 'VTV'],
  ['Ala Vaikunthapurramuloo', 'AVPL'],
];

const ALIAS_MAP = new Map<string, Set<string>>();
const CANONICAL_BY_ALIAS = new Map<string, string>();

for (const group of ALIAS_GROUPS) {
  const canonical = group[0];
  const normalizedGroup = group.map(normalizeGuess);
  const groupSet = new Set(normalizedGroup);
  for (const item of normalizedGroup) {
    if (!CANONICAL_BY_ALIAS.has(item)) {
      CANONICAL_BY_ALIAS.set(item, canonical);
    }
    const existing = ALIAS_MAP.get(item);
    if (existing) {
      normalizedGroup.forEach((g) => existing.add(g));
    } else {
      ALIAS_MAP.set(item, new Set(groupSet));
    }
  }
}

export function getCanonicalName(rawName: string): string {
  const cleaned = stripBrackets(rawName);
  const norm = normalizeGuess(cleaned);
  return CANONICAL_BY_ALIAS.get(norm) || cleaned;
}

export function areSameActor(nameA: string, nameB: string): boolean {
  const a = normalizeGuess(nameA);
  const b = normalizeGuess(nameB);
  if (!a || !b) return false;
  if (a === b) return true;
  const aliases = ALIAS_MAP.get(a);
  return Boolean(aliases && aliases.has(b));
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

    // Only allow a single-token match against the person's first/primary name
    // when that token is not an ambiguous surname or shared first name
    if (guessTokens.length === 1 && answerTokens.length >= 1) {
      const single = guessTokens[0];
      if (!AMBIGUOUS_SINGLE_TOKENS.has(single) && isFuzzyEqual(single, answerTokens[0])) {
        return true;
      }
    }

    // Multi-word partial match (e.g. "Robert Downey" -> "Robert Downey Jr.")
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

  for (const cat of unsolved) {
    if (normGuess === normalizeGuess(answers[cat])) {
      return cat;
    }
  }

  for (const cat of unsolved) {
    if (isGuessMatch(rawGuess, answers[cat], cat)) {
      return cat;
    }
  }

  return null;
}
