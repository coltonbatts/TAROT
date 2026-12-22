/** Dataset keywords vary in case and punctuation; show them all the same way. */
export function tidyKeywords(keywords: string[], max = 3): string[] {
  return keywords
    .map((k) => k.trim().replace(/\.$/, ""))
    .filter(Boolean)
    .slice(0, max)
    .map((k) => k.charAt(0).toUpperCase() + k.slice(1));
}

/** Up to three keywords, or none when the sentence beside them already says them all. */
export function keywordsBeside(keywords: string[], sentence: string, max = 3): string[] {
  const words = tidyKeywords(keywords, max);
  const text = sentence.toLowerCase();
  return words.every((w) => text.includes(w.toLowerCase())) ? [] : words;
}

/** Split a long meaning on blank lines into paragraphs for reading. */
export function meaningParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim().replace(/\n/g, " "))
    .filter(Boolean);
}
