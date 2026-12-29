// No 0/O, 1/I/L, so codes are easy to read aloud.
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 8;

/** Turns user input ("abcd-efgh") into a canonical code, or null if it can't be one. */
export function parseCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const code = input.toUpperCase().replace(/[\s-]/g, "");
  if (code.length !== CODE_LENGTH) return null;
  return [...code].every((c) => CODE_ALPHABET.includes(c)) ? code : null;
}

/** Like parseCode, but also accepts a pasted invite link. */
export function parseCodeOrLink(input: string): string | null {
  return parseCode(input.match(/\/party\/([^/?#\s]+)/i)?.[1] ?? input);
}

export function formatCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}
