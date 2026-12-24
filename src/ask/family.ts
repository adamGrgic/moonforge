// The name of an agent's family, as its picker says it: the first word of its program's title ("Stand-in" of "Stand-in Agent"). Pure.

export const familyOf = (title: string): string => title.trim().split(/\s+/)[0] || title;
