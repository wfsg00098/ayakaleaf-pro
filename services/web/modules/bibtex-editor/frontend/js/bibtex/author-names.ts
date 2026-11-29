/**
 * BibTeX author/editor name parsing.
 *
 * Handles the `A and B and C` list format and the three name forms:
 *   "Last, First"            -> {first:"First", last:"Last"}
 *   "von Last, First"        -> {von:"von", last:"Last", first:"First"}
 *   "Last, Jr, First"        -> {last:"Last", jr:"Jr", first:"First"}
 *   "First von Last"         -> heuristic split on lowercase "von" part
 *
 * Pure, dependency-free.
 */

export interface Author {
  first: string
  von: string
  last: string
  jr: string
}

/** Strip a single outer layer of braces and collapse whitespace. */
function clean(s: string): string {
  return s.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim()
}

/** Split on top-level (brace-depth 0) " and " separators, case-insensitive. */
export function splitAuthorList(raw: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  const s = raw
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '{') depth++
    else if (c === '}') depth = Math.max(0, depth - 1)
    else if (
      depth === 0 &&
      (c === 'a' || c === 'A') &&
      /\sand\s/i.test(s.slice(i - 1, i + 4)) &&
      // ensure we matched the " and " starting at i-1 (a whitespace before)
      /\s/.test(s[i - 1] ?? '')
    ) {
      // matched " and " with 'a' at position i
      out.push(s.slice(start, i - 1))
      i += 3 // skip "and"
      start = i + 1
    }
  }
  out.push(s.slice(start))
  return out.map(x => x.trim()).filter(Boolean)
}

/** Parse a single name string into its components. */
export function parseAuthor(name: string): Author {
  const author: Author = { first: '', von: '', last: '', jr: '' }
  const commaParts = splitTopLevel(name, ',').map(p => p.trim())

  if (commaParts.length === 1) {
    // "First von Last" form
    const words = clean(commaParts[0]).split(' ').filter(Boolean)
    if (words.length === 0) return author
    if (words.length === 1) {
      author.last = words[0]
      return author
    }
    // von = maximal run of lowercase-initial words that isn't the last word
    let lastStart = words.length - 1
    const vonWords: string[] = []
    let i = 0
    while (i < words.length - 1 && /^[a-z]/.test(words[i])) {
      vonWords.push(words[i])
      i++
    }
    author.first = words.slice(vonWords.length, lastStart).join(' ')
    author.von = vonWords.join(' ')
    author.last = words.slice(lastStart).join(' ')
    if (!author.first && vonWords.length) {
      // all-but-last were lowercase; treat first word as first name
      author.first = vonWords.shift() ?? ''
      author.von = vonWords.join(' ')
    }
    return author
  }

  // "Last, First" or "Last, Jr, First"
  const lastVon = clean(commaParts[0]).split(' ').filter(Boolean)
  const vonWords: string[] = []
  let i = 0
  while (i < lastVon.length - 1 && /^[a-z]/.test(lastVon[i])) {
    vonWords.push(lastVon[i])
    i++
  }
  author.von = vonWords.join(' ')
  author.last = lastVon.slice(vonWords.length).join(' ')
  if (commaParts.length >= 3) {
    author.jr = commaParts[1]
    author.first = commaParts.slice(2).join(', ')
  } else {
    author.first = commaParts[1] ?? ''
  }
  return author
}

/** Split `s` on top-level occurrences of a single-char separator. */
function splitTopLevel(s: string, sep: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '{') depth++
    else if (c === '}') depth = Math.max(0, depth - 1)
    else if (c === sep && depth === 0) {
      out.push(s.slice(start, i))
      start = i + 1
    }
  }
  out.push(s.slice(start))
  return out
}

/** "First von Last, Jr" display form for one author. */
export function formatAuthor(a: Author): string {
  return [a.first, a.von, a.last, a.jr].filter(Boolean).join(' ').trim()
}

/**
 * List of display names, e.g. ["Jane Doe", "John Smith"].
 * Used by the "Author" table column: getAuthors().join(", ").
 */
export function authorDisplayList(raw: string): string[] {
  return splitAuthorList(raw).map(n => formatAuthor(parseAuthor(n)))
}

/**
 * Compact summary for narrow UI, matching production behaviour:
 *   0 names        -> ""
 *   >2 or "others" -> "First et al."
 *   exactly 2      -> "A & B"
 *   1              -> "A"
 * (uses last names for brevity)
 */
export function summarizeAuthors(raw: string): string {
  const names = splitAuthorList(raw)
  const hasOthers = names.some(n => /^\s*others\s*$/i.test(clean(n)))
  const real = names.filter(n => !/^\s*others\s*$/i.test(clean(n)))
  if (real.length === 0) return ''
  const lastNames = real.map(n => {
    const a = parseAuthor(n)
    return [a.von, a.last].filter(Boolean).join(' ')
  })
  if (hasOthers || lastNames.length > 2) return `${lastNames[0]} et al.`
  return lastNames.join(' & ')
}
