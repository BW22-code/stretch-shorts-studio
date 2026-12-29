export interface EmphasisSpan {
  text: string;
  highlight: boolean;
}

/**
 * Strips all `**` (including nested/unclosed runs of 2+ asterisks) so TTS engines
 * never pronounce literal markup and character width calculations stay exact.
 */
export function stripEmphasis(text: string): string {
  return text.replace(/\*{2,}/g, "");
}

/**
 * Parses `**keyword**` spans into renderable segments.
 * Handles nested/repeated asterisks (e.g. `****word****`) and unclosed `**`
 * gracefully without ever emitting raw `*` characters.
 */
export function parseEmphasisSpans(text: string): EmphasisSpan[] {
  const normalized = text.replace(/\*{3,}/g, "**");
  const parts = normalized.split("**");

  // Unclosed `**` (even number of split parts means odd number of `**` markers)
  if (parts.length % 2 === 0) {
    const clean = stripEmphasis(normalized);
    return clean ? [{ text: clean, highlight: false }] : [];
  }

  const spans: EmphasisSpan[] = [];
  for (let i = 0; i < parts.length; i++) {
    const chunk = parts[i];
    if (!chunk) continue;
    spans.push({
      text: chunk,
      highlight: i % 2 === 1,
    });
  }
  return spans;
}

interface CharToken {
  ch: string;
  highlight: boolean;
}

function serializeTokens(tokens: CharToken[]): string {
  let out = "";
  let inHighlight = false;
  for (const t of tokens) {
    if (t.highlight && !inHighlight) {
      out += "**";
      inHighlight = true;
    } else if (!t.highlight && inHighlight) {
      out += "**";
      inHighlight = false;
    }
    out += t.ch;
  }
  if (inHighlight) {
    out += "**";
  }
  return out;
}

function trimTokens(tokens: CharToken[]): CharToken[] {
  let start = 0;
  let end = tokens.length;
  while (start < end && /\s/.test(tokens[start].ch)) start++;
  while (end > start && /\s/.test(tokens[end - 1].ch)) end--;
  return tokens.slice(start, end);
}

/**
 * Splits Korean narration into 1-2 line subtitle beats where every visible line
 * has at most `maxCharsPerLine` characters while preserving `**highlight**` spans.
 */
export function splitKoreanBeats(
  text: string,
  maxCharsPerLine = 16,
  maxLines = 2
): string[] {
  const cleanSingleLine = stripEmphasis(text).trim();
  if (!cleanSingleLine) return [];
  if (cleanSingleLine.length <= maxCharsPerLine && !text.includes("\n")) {
    return [serializeTokens(
      parseEmphasisSpans(text).flatMap((s) =>
        Array.from(s.text).map((ch) => ({ ch, highlight: s.highlight }))
      )
    )];
  }

  const spans = parseEmphasisSpans(text.replace(/\s*\n\s*/g, " "));
  const allTokens: CharToken[] = spans.flatMap((span) =>
    Array.from(span.text).map((ch) => ({ ch, highlight: span.highlight }))
  );

  // Split into words keeping highlight metadata on every character
  const words: CharToken[][] = [];
  let currentWord: CharToken[] = [];
  for (const tok of allTokens) {
    if (/\s/.test(tok.ch)) {
      if (currentWord.length > 0) {
        words.push(currentWord);
        currentWord = [];
      }
    } else {
      currentWord.push(tok);
    }
  }
  if (currentWord.length > 0) {
    words.push(currentWord);
  }

  // Pack words into lines of <= maxCharsPerLine
  const lines: CharToken[][] = [];
  let currentLine: CharToken[] = [];

  for (const word of words) {
    // Handle single unbroken word longer than maxCharsPerLine
    if (word.length > maxCharsPerLine) {
      if (currentLine.length > 0) {
        lines.push(currentLine);
        currentLine = [];
      }
      for (let offset = 0; offset < word.length; offset += maxCharsPerLine) {
        lines.push(word.slice(offset, offset + maxCharsPerLine));
      }
      continue;
    }

    const needed = currentLine.length === 0 ? word.length : currentLine.length + 1 + word.length;
    if (needed <= maxCharsPerLine) {
      if (currentLine.length > 0) {
        currentLine.push({ ch: " ", highlight: false });
      }
      currentLine.push(...word);
    } else {
      if (currentLine.length > 0) {
        lines.push(currentLine);
      }
      currentLine = [...word];
    }
  }
  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  // Group lines into beats of at most `maxLines`
  const beats: string[] = [];
  for (let i = 0; i < lines.length; i += maxLines) {
    const chunk = lines
      .slice(i, i + maxLines)
      .map((line) => serializeTokens(trimTokens(line)))
      .filter(Boolean);
    if (chunk.length > 0) {
      beats.push(chunk.join("\n"));
    }
  }

  return beats;
}
