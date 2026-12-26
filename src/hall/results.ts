// The two forms of a result (docs/factory.md, part 4): the few whole numbers a right Check hands over. They are the learner's own.

/** How many bad ones got by, and how many good ones were stopped. `roles.json` says what is bad and what is good for each step. */
export interface Sorting {
  readonly bad: number;
  /** Of the bad ones, those that got by. */
  readonly missed: number;
  readonly good: number;
  /** Of the good ones, those that were stopped. */
  readonly stopped: number;
}

/** What a reader made of so many orders. */
export interface Readings {
  readonly orders: number;
  /** Read as another option than was ordered. */
  readonly wrong: number;
  /** Read as a word that is no option. */
  readonly unlisted: number;
  /** All the reader was given for these orders, in the pieces of text a model reads. */
  readonly tokens: number;
  /** How it read order 1: the word it read for each field, by the field's name. */
  readonly first: Readonly<Record<string, string>>;
}

export type Result = Sorting | Readings;
