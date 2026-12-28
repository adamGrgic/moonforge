// How far words go when they are drawn, for the tests that hold them to their place: scripts/figures.test.mjs for the courses' figures and
// scripts/simulations.test.mjs for the stages of their simulations. Words are drawn in the sans-serif of whoever looks, and one system's is
// far wider than another's. So they are measured for a wide one, DejaVu Sans, by the table below: what fits in it fits in the narrower ones.
// It is an estimate, and nothing is drawn.

// How far each letter goes, in thousandths of the letters' size: the letters of one width stand together.
const table = (rows) => new Map(Object.entries(rows).flatMap(([width, letters]) => [...letters].map((one) => [one, Number(width)])));
const PLAIN = table({
  275: "'", 278: 'ijl', 295: 'IJ', 318: ' .,·’‘', 337: ':;/\\|', 352: 'f', 361: '-', 390: '()[]', 392: 't', 401: '!²³', 411: 'r', 460: '"', 500: '*_–°',
  518: '“”', 521: 's', 525: 'z', 531: '?', 550: 'c', 557: 'L', 575: 'F', 579: 'k', 592: 'vxy', 603: 'P', 611: 'TY', 612: 'oθ', 613: 'a', 615: 'e', 632: 'E',
  634: 'hnuµ', 635: 'bdgpqS', 636: '0123456789${}€', 656: 'K', 684: 'AV', 685: 'XZ', 686: 'B', 695: 'R', 698: 'C', 732: 'U', 748: 'N', 752: 'H', 770: 'D',
  775: 'G', 780: '&', 787: 'OQ', 818: 'w', 838: '=+×÷−<>→←↑↓≈≤≥≠~^#', 863: 'M', 950: '%', 974: 'm', 989: 'W',
});
const BOLD = table({
  306: "'", 343: 'ijl', 348: ' ', 365: '/\\|', 372: 'IJ', 380: '.,·’‘', 400: ':;', 415: '-', 435: 'f', 456: '!', 457: '()[]', 478: 't', 493: 'r', 500: '_–°',
  521: '"', 523: '*', 580: '?', 582: 'z', 593: 'c', 595: 's', 637: 'L', 645: 'x', 652: 'vy', 665: 'k', 675: 'a', 678: 'e', 682: 'T', 683: 'EF', 687: 'o',
  696: '0123456789$€', 712: 'hnu', 716: 'bdgpq', 720: 'S', 724: 'Y', 725: 'Z', 733: 'P', 734: 'C', 762: 'B', 770: 'R', 771: 'X', 774: 'AV', 775: 'K',
  812: 'U', 821: 'G', 830: 'D', 837: 'HN', 838: '=+×÷−<>→←≈≤≥≠~^#', 850: 'OQ', 872: '&', 924: 'w', 995: 'M', 1002: '%', 1042: 'm', 1103: 'W',
});
const MONO = 602; // each letter of the fixed-width one
const UNKNOWN = 1000; // a letter in neither table is taken to be as wide as it is high, which few are

/** How far letters reach above the line they stand on, and below it, in shares of their size: "a" is lower than "b", and "g" goes deeper. */
export const high = (words) => (/^[acegmnopqrsuvwxyz .,:;·_+=~×÷→←≈<>−–-]*$/.test(words.normalize('NFD')) ? 0.56 : 0.76);
export const deep = (words) => (/[gjpqyQ,;()[\]{}|_$µ]/.test(words) ? 0.21 : 0.02);

/** The table is an estimate: a run of less than this is no fault. */
export const SLACK = 1;

/** How far words go, in the units of the drawing. An accent takes no room of its own. */
export function wide(words, size, { bold = false, mono = false } = {}) {
  const widths = bold ? BOLD : PLAIN;
  return [...words.normalize('NFD').replace(/\p{M}/gu, '')].reduce((sum, one) => sum + (mono ? MONO : (widths.get(one) ?? UNKNOWN)), 0) * size / 1000;
}
