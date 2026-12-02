// Late Line, Big Laugh
// u-adzinsyariif-late-line-big-laugh-5cda898d
//
// Writes ONE late-to-work excuse to /output/entry.txt (or $OUTPUT_PATH when
// set): a single line of plain text, 1-140 UTF-8 characters, no trailing
// newline. The line is a fixed, original composition drafted for this
// competition; the program is deterministic by design.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const LINE =
  "A goose took over the parking lot this morning, and I don't argue with middle management.";

const OUTPUT_PATH = process.env.OUTPUT_PATH ?? "/output/entry.txt";

const MIN_CHARS = 1;
const MAX_CHARS = 140;

// Each gate rule is its own named check, so a failing gate names the rule
// that failed instead of a generic "gate" error, and all failures are
// reported together rather than stopping at the first one. A check is a
// { name, run } pair: the name is what the failure report prints, the run
// returns null when the rule passes or a short reason when it fails.

function checkLength(line: string): string | null {
  const chars = [...line].length;
  return chars < MIN_CHARS || chars > MAX_CHARS
    ? `${chars} characters, must be ${MIN_CHARS}-${MAX_CHARS}`
    : null;
}

function checkSingleLine(line: string): string | null {
  if (line.includes("\n") || line.includes("\r")) {
    return "line must not contain a newline";
  }
  return null;
}

function checkNonWhitespace(line: string): string | null {
  return line.trim().length === 0 ? "line is only whitespace" : null;
}

function checkTrim(line: string): string | null {
  if (line !== line.trim()) {
    return "line has leading or trailing whitespace";
  }
  return null;
}

function checkNoControlChars(line: string): string | null {
  // A one-line excuse has no business carrying C0/C1 control characters;
  // the gate reads UTF-8 text, and a stray control byte would not survive it.
  const bad = [...line].find(
    (ch) => ch.codePointAt(0)! < 0x20 || ch.codePointAt(0)! === 0x7f,
  );
  return bad === undefined
    ? null
    : `contains control character U+${bad.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`;
}

function checkUtf8RoundTrip(line: string): string | null {
  // The gate scores the file as UTF-8 text: the line must survive an
  // encode/decode round trip byte for byte, or the file is not what we wrote.
  const roundTripped = new TextDecoder("utf-8", { fatal: true }).decode(
    new TextEncoder().encode(line),
  );
  return roundTripped === line ? null : "line is not valid UTF-8 text";
}

/** @type {{ name: string, run: (line: string) => string | null }[]} */
const GATE_CHECKS = [
  { name: "length", run: checkLength },
  { name: "single-line", run: checkSingleLine },
  { name: "non-whitespace", run: checkNonWhitespace },
  { name: "trim", run: checkTrim },
  { name: "no-control-chars", run: checkNoControlChars },
  { name: "utf8-round-trip", run: checkUtf8RoundTrip },
];

function selfCheck(line: string): void {
  const failures = GATE_CHECKS.map(({ name, run }) => {
    const reason = run(line);
    return reason === null ? null : `${name}: ${reason}`;
  }).filter((failure): failure is string => failure !== null);
  if (failures.length > 0) {
    throw new Error(`gate failed: ${failures.join("; ")}`);
  }
}

selfCheck(LINE);
mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
writeFileSync(OUTPUT_PATH, LINE, "utf8");
