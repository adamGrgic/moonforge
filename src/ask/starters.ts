// The few things offered to ask while nothing has been asked yet in a conversation, as data, keyed by the kind of piece in focus (or
// `blank` for a blank tab), `{line}` standing for the line in focus; a lesson may add its own under the same keys. Pure.

export type StarterKind = 'assembly' | 'shader' | 'recipe' | 'program' | 'words' | 'blank';

export const STARTERS: Readonly<Record<StarterKind, readonly string[]>> = {
  assembly: ['Explain this lesson step by step', 'What does line {line} do?', 'Give me a harder version of this exercise', 'Show me where this is used in real work'],
  shader: ['Explain this lesson step by step', 'What does line {line} do?', 'Give me a harder version of this exercise', 'Show me where this is used in real work'],
  recipe: ['Explain this lesson step by step', 'What does line {line} do?', 'Give me a harder version of this exercise'],
  program: ['Explain this lesson step by step', 'What does line {line} do?', 'Give me a harder version of this exercise', 'Show me where this is used in real work'],
  words: ['Explain this lesson step by step', 'Ask me a question to check I understood it', 'Show me where this is used in real work'],
  blank: ['What should I learn first?'],
};

/** What is offered for a kind of piece, with the line in focus put in (the first where none is); a lesson's own come after. */
export function startersFor(kind: StarterKind, line: number | null, own: readonly string[] = []): string[] {
  return [...STARTERS[kind], ...own].map((one) => one.replace('{line}', String(line ?? 1))).slice(0, 4);
}
