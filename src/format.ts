/** Formatting of tool output: expands JSON, drops ANSI. Pure: no dependency on `vscode`. */
import { isJsonContainer, splitLines } from './classify';
import { stripAnsi } from './ansi';

export interface FormatResult {
  text: string;
  /** `json` when the whole output was one JSON value, otherwise `claude-tool-output`. */
  kind: 'json' | 'mixed';
  /** Number of JSON values that were expanded. */
  expanded: number;
}

/** Upper bound for the formatted copy: indentation of deeply nested JSON grows quadratically. */
const MAX_FORMATTED_CHARS = 50_000_000;

/**
 * Invisible and text-reordering characters (C1 controls, bidirectional controls, zero-width characters, tags).
 * The joiners U+200C and U+200D are left out: scripts and emoji need them.
 */
const INVISIBLE = /[\u007f-\u009f\u00ad\u061c\u180e\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]|\udb40[\udc00-\udc7f]/g;

/** A JSON string literal with readable text, in which invisible characters are written as escapes. */
function readableString(literal: string): string {
  return JSON.stringify(JSON.parse(literal)).replace(INVISIBLE, (m) =>
    Array.from({ length: m.length }, (_, k) => '\\u' + m.charCodeAt(k).toString(16).padStart(4, '0')).join(''),
  );
}

/**
 * Indents valid JSON, prefixing every line with `indent`. Works on tokens instead of parsed values, so
 * repeated keys, key order and number literals are shown as they are in the output.
 * Returns undefined when the result would be longer than `limit`.
 */
export function prettyJson(s: string, indent = '', limit = MAX_FORMATTED_CHARS): string | undefined {
  let out = indent;
  let depth = 0;
  const newLine = (): string => '\n' + indent + '  '.repeat(depth);
  let i = 0;
  while (i < s.length) {
    const start = i;
    const c = s[i++]!;
    if (/\s/.test(c)) continue;
    if (c === '"') {
      while (s[i] !== '"') i += s[i] === '\\' ? 2 : 1;
      i++;
      out += readableString(s.slice(start, i));
    } else if (c === '{' || c === '[') {
      while (/\s/.test(s[i]!)) i++;
      if (s[i] === '}' || s[i] === ']') out += c + s[i++];
      else {
        depth++;
        out += c + newLine();
      }
    } else if (c === '}' || c === ']') {
      depth--;
      out += newLine() + c;
    } else if (c === ',') out += c + newLine();
    else if (c === ':') out += ': ';
    else {
      while (i < s.length && !/[\s,\]}]/.test(s[i]!)) i++;
      out += s.slice(start, i);
    }
    if (out.length > limit) return undefined;
  }
  return out;
}

/** Zero-based line numbers of lines that are, as a whole, a JSON object or array. */
export function findJsonLines(text: string, limit = 500): number[] {
  const out: number[] = [];
  const lines = splitLines(text);
  for (let i = 0; i < lines.length && out.length < limit; i++) {
    const t = lines[i]!.trim();
    if (t.length >= 2 && isJsonContainer(t)) out.push(i);
  }
  return out;
}

export function formatOutput(raw: string): FormatResult {
  const text = stripAnsi(raw);
  const trimmed = text.trim();
  const whole = isJsonContainer(trimmed) ? prettyJson(trimmed) : undefined;
  if (whole !== undefined) return { text: whole + '\n', kind: 'json', expanded: 1 };

  let expanded = 0;
  let budget = MAX_FORMATTED_CHARS;
  const out = splitLines(text).map((line) => {
    const t = line.trim();
    if (t.length < 2 || !isJsonContainer(t)) return line;
    const indent = line.slice(0, line.length - line.trimStart().length);
    const pretty = prettyJson(t, indent, budget);
    if (pretty === undefined) return line;
    budget -= pretty.length;
    expanded++;
    return pretty;
  });
  return { text: out.join('\n'), kind: 'mixed', expanded };
}

/** Formats a single line (used by the per-line CodeLens). */
export function formatLine(raw: string, line: number): string | undefined {
  const l = splitLines(stripAnsi(raw))[line]?.trim();
  const pretty = l && l.length >= 2 && isJsonContainer(l) ? prettyJson(l) : undefined;
  return pretty === undefined ? undefined : pretty + '\n';
}
