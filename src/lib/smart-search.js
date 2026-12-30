/**
 * Zero-dependency smart search & relevance ranking utility.
 * Handles:
 *  - Joined vs separated words ("patpat" <-> "pat pat", "roundneck" <-> "round neck", "nightwear" <-> "night wear")
 *  - Typos & adjacent transpositions via Damerau-Levenshtein ("pjyamas" -> "pyjamas", "patpt" -> "pat pat", "childern" -> "children")
 *  - Common fashion & local wholesale synonyms / spelling variants ("pajamas" <-> "pyjamas", "sleepwear" <-> "nightwear", "ladies" <-> "women"/"female", "jins" <-> "jeans")
 *  - Lightweight singular/plural stemming ("dresses" <-> "dress", "shirts" <-> "shirt", "ladies" <-> "lady")
 *  - Relevance scoring so exact/primary-field matches always rank first
 */

const SYNONYM_GROUPS = [
  ["patpat", "pat pat", "patpt", "papat", "patap", "patpatkids"],
  [
    "pyjamas",
    "pyjama",
    "pajamas",
    "pajama",
    "pj",
    "pjs",
    "nightwear",
    "nightwears",
    "night wear",
    "night wears",
    "nightdress",
    "night dress",
    "sleepwear",
    "sleep wear",
    "loungewear",
    "lounge wear",
  ],
  ["ladies", "lady", "ladys", "women", "womens", "woman", "female", "gal", "gals"],
  ["men", "mens", "man", "male", "guy", "guys"],
  [
    "kids",
    "kid",
    "child",
    "children",
    "childrens",
    "kidswear",
    "kids wear",
    "childrenwear",
    "children wear",
    "baby",
    "babies",
    "toddler",
    "toddlers",
    "boy",
    "boys",
    "girl",
    "girls",
  ],
  ["polo", "polos", "collared", "collar shirt", "collar top", "pique"],
  ["jeans", "jean", "denim", "trouser", "trousers", "pant", "pants", "jins"],
  ["dress", "dresses", "gown", "gowns", "midi", "frock", "frocks"],
  [
    "roundneck",
    "round neck",
    "tshirt",
    "t shirt",
    "tee",
    "tees",
    "crewneck",
    "crew neck",
  ],
  ["vintage", "retro", "button down", "buttondown"],
  ["bag", "bags", "handbag", "handbags", "tote", "totes", "crossbody", "purse"],
  [
    "shoe",
    "shoes",
    "footwear",
    "loafer",
    "loafers",
    "heel",
    "heels",
    "sneaker",
    "sneakers",
  ],
  ["bundle", "bundles", "pack", "packs", "bale", "bales", "bulk", "wholesale"],
  ["abaya", "abayas", "jalabiya", "kaftan", "kaftans"],
  ["jogger", "joggers", "sweatpant", "sweatpants", "trackpant", "trackpants"],
  ["underwear", "under wear", "panties", "briefs", "innerwear"],
  ["2piece", "2 piece", "twopiece", "two piece", "set", "sets"],
  ["unisex", "uni sex"],
];

// Build fast lookup: normalized compact form -> list of canonical compact variants
const SYNONYM_MAP = new Map();
for (const group of SYNONYM_GROUPS) {
  const normalizedGroup = Array.from(
    new Set(group.map((term) => compactText(term)).filter(Boolean))
  );
  for (const term of normalizedGroup) {
    const existing = SYNONYM_MAP.get(term);
    if (existing) {
      for (const item of normalizedGroup) existing.add(item);
    } else {
      SYNONYM_MAP.set(term, new Set(normalizedGroup));
    }
  }
}

export function normalizeSearchText(value = "") {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function compactText(value = "") {
  return normalizeSearchText(value).replace(/\s+/g, "");
}

function stemToken(token = "") {
  if (token.length <= 3) return token;
  if (token.endsWith("ies") && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith("ches") || token.endsWith("shes") || token.endsWith("sses") || token.endsWith("xes")) {
    return token.slice(0, -2);
  }
  if (token.endsWith("s") && !token.endsWith("ss")) return token.slice(0, -1);
  return token;
}

function maxEditsForLength(len) {
  if (len <= 2) return 0;
  if (len <= 5) return 1;
  return 2;
}

/**
 * Optimal string alignment (restricted Damerau-Levenshtein) with early cutoff.
 * Catches insertions, deletions, substitutions, and swapped adjacent letters.
 */
export function damerauLevenshtein(a, b, limit = 2) {
  if (a === b) return 0;
  const alen = a.length;
  const blen = b.length;
  if (Math.abs(alen - blen) > limit) return limit + 1;
  if (alen === 0) return blen;
  if (blen === 0) return alen;

  let prevPrev = new Array(blen + 1).fill(0);
  let prev = Array.from({ length: blen + 1 }, (_, i) => i);
  let curr = new Array(blen + 1).fill(0);

  for (let i = 1; i <= alen; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);

    for (let j = 1; j <= blen; j += 1) {
      const cb = b.charCodeAt(j - 1);
      const cost = ca === cb ? 0 : 1;

      let dist = Math.min(
        prev[j] + 1, // deletion
        curr[j - 1] + 1, // insertion
        prev[j - 1] + cost // substitution
      );

      if (
        i > 1 &&
        j > 1 &&
        ca === b.charCodeAt(j - 2) &&
        a.charCodeAt(i - 2) === cb
      ) {
        dist = Math.min(dist, prevPrev[j - 2] + 1); // transposition
      }

      curr[j] = dist;
      if (dist < rowMin) rowMin = dist;
    }

    if (rowMin > limit) return limit + 1;
    const swap = prevPrev;
    prevPrev = prev;
    prev = curr;
    curr = swap;
  }

  return prev[blen];
}

function getSynonyms(compactToken) {
  const result = new Set([compactToken]);
  const stemmed = stemToken(compactToken);
  if (stemmed && stemmed !== compactToken) result.add(stemmed);

  const direct = SYNONYM_MAP.get(compactToken);
  if (direct) {
    for (const v of direct) result.add(v);
  }
  const viaStem = SYNONYM_MAP.get(stemmed);
  if (viaStem) {
    for (const v of viaStem) result.add(v);
  }
  return result;
}

function buildHaystackCandidates(normalizedHay) {
  const tokens = normalizedHay ? normalizedHay.split(" ") : [];
  const compact = tokens.join("");
  const ngrams = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    ngrams.push(t);
    const st = stemToken(t);
    if (st !== t) ngrams.push(st);
    // Joined 2-word and 3-word pairs (so "pat pat" -> "patpat", "round neck" -> "roundneck", "night wear" -> "nightwear")
    if (i + 1 < tokens.length) {
      ngrams.push(t + tokens[i + 1]);
    }
    if (i + 2 < tokens.length) {
      ngrams.push(t + tokens[i + 1] + tokens[i + 2]);
    }
  }

  return { tokens, compact, ngrams };
}

function scoreSingleToken(rawToken, candidates) {
  const tok = compactText(rawToken);
  if (!tok) return 0;

  const { compact, ngrams } = candidates;
  const tokStem = stemToken(tok);

  // 1. Exact substring in normalized compact form (handles "patpat" vs "pat pat", SKU fragments, prefixes)
  if (compact.includes(tok)) return 36;
  if (tokStem.length >= 3 && compact.includes(tokStem)) return 32;

  // 2. Synonym / spelling-variant match (handles "pajamas" <-> "pyjamas", "nightwear" <-> "pyjamas")
  const synonyms = getSynonyms(tok);
  for (const syn of synonyms) {
    if (syn === tok || syn === tokStem) continue;
    if (syn.length >= 3 && compact.includes(syn)) return 26;
    if (syn.length <= 2 && ngrams.includes(syn)) return 24;
  }

  // 3. Fuzzy typo match against tokens & joined 2/3-word n-grams (handles "patpt" -> "patpat", "pjyamas" -> "pyjamas")
  const allowEdits = maxEditsForLength(tok.length);
  if (allowEdits === 0) return 0;

  let bestFuzzy = 0;
  for (const cand of ngrams) {
    if (cand.length < 3) continue;
    if (Math.abs(cand.length - tok.length) > allowEdits) continue;
    const dist = damerauLevenshtein(tok, cand, allowEdits);
    if (dist <= allowEdits) {
      const score = dist === 1 ? 20 : 14;
      if (score > bestFuzzy) bestFuzzy = score;
      if (dist === 1) break;
    }
    // Also check synonyms for slight typos (e.g., user typed "pajamz" -> close to "pajamas" synonym of "pyjamas")
    if (bestFuzzy === 0 && tokStem !== tok && Math.abs(cand.length - tokStem.length) <= allowEdits) {
      const sDist = damerauLevenshtein(tokStem, cand, allowEdits);
      if (sDist <= allowEdits) {
        bestFuzzy = sDist === 1 ? 18 : 12;
      }
    }
  }

  if (bestFuzzy > 0) return bestFuzzy;

  // 4. Reverse fuzzy check: did the user mistype a synonym of a word present in the product?
  // e.g. user types "nightware" (~"nightwear") on a product titled "Ladies pyjamas"
  if (tok.length >= 5) {
    for (const [synKey, group] of SYNONYM_MAP.entries()) {
      if (synKey.length < 4 || Math.abs(synKey.length - tok.length) > allowEdits) continue;
      const dist = damerauLevenshtein(tok, synKey, allowEdits);
      if (dist <= allowEdits) {
        for (const member of group) {
          if (member.length >= 3 && compact.includes(member)) {
            return dist === 1 ? 18 : 13;
          }
        }
      }
    }
  }

  return 0;
}

/**
 * Returns a relevance score (> 0 means match, 0 means no match).
 * Accepts either a plain string haystack or an array of fields (first field gets a primary boost).
 */
export function scoreSmartSearch(haystack, query) {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return 1;

  const fields = Array.isArray(haystack)
    ? haystack.map((v) => normalizeSearchText(v)).filter(Boolean)
    : [normalizeSearchText(haystack)].filter(Boolean);

  if (fields.length === 0) return 0;

  const fullNorm = fields.join(" ");
  const compactQuery = normQuery.replace(/\s+/g, "");
  const queryTokens = normQuery.split(" ").filter(Boolean);
  const fullCandidates = buildHaystackCandidates(fullNorm);
  const primaryNorm = fields[0];
  const primaryCompact = primaryNorm.replace(/\s+/g, "");

  // Fast-path exact phrase & space-insensitive exact matches
  let totalScore = 0;
  if (fullNorm.includes(normQuery)) {
    totalScore = 100 + (primaryNorm.includes(normQuery) ? 20 : 0);
    return totalScore;
  }
  if (compactQuery.length >= 3 && fullCandidates.compact.includes(compactQuery)) {
    totalScore = 90 + (primaryCompact.includes(compactQuery) ? 18 : 0);
    return totalScore;
  }

  // Whole-query synonym match (e.g. "night wear" -> "pyjamas", "two piece" -> "2 piece")
  const wholeSynonyms = getSynonyms(compactQuery);
  for (const syn of wholeSynonyms) {
    if (syn !== compactQuery && syn.length >= 3 && fullCandidates.compact.includes(syn)) {
      return 74 + (primaryCompact.includes(syn) ? 14 : 0);
    }
  }

  // Whole-query compact typo match (e.g. "patpt" -> "patpat" from "PAT PAT")
  if (compactQuery.length >= 4) {
    const wholeLimit = maxEditsForLength(compactQuery.length);
    for (const cand of fullCandidates.ngrams) {
      if (cand.length < 4 || Math.abs(cand.length - compactQuery.length) > wholeLimit) continue;
      const dist = damerauLevenshtein(compactQuery, cand, wholeLimit);
      if (dist <= wholeLimit) {
        const primaryHit = primaryCompact.includes(cand) ? 12 : 0;
        totalScore = Math.max(totalScore, (dist === 1 ? 66 : 52) + primaryHit);
        break;
      }
    }
  }

  // Token-by-token AND matching (every query word must match via exact/compact/synonym/fuzzy)
  if (queryTokens.length > 0) {
    let tokenSum = 0;
    let allMatched = true;
    for (const tok of queryTokens) {
      const s = scoreSingleToken(tok, fullCandidates);
      if (s === 0) {
        allMatched = false;
        break;
      }
      tokenSum += s;
    }
    if (allMatched) {
      const avg = tokenSum / queryTokens.length;
      const primaryCandidates = buildHaystackCandidates(primaryNorm);
      const primaryBonus = queryTokens.some((tok) => scoreSingleToken(tok, primaryCandidates) > 0)
        ? 10
        : 0;
      totalScore = Math.max(totalScore, Math.round(avg * 1.6) + primaryBonus);
    }
  }

  return totalScore;
}

export function matchesSmartSearch(haystack, query) {
  return scoreSmartSearch(haystack, query) > 0;
}

/**
 * Filters and ranks an array of items by relevance score (highest first).
 * Ties preserve the original order (or custom comparator if supplied).
 */
export function rankBySmartSearch(items, query, getFields) {
  const list = Array.isArray(items) ? items : [];
  const trimmed = String(query || "").trim();
  if (!trimmed) return list;

  const scored = [];
  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    const score = scoreSmartSearch(getFields(item), trimmed);
    if (score > 0) {
      scored.push({ item, score, index: i });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.index - b.index;
  });

  return scored.map((entry) => entry.item);
}
