// Measure again (docs/factory.md, part 4): the Check of each lesson whose step is to be measured again, one after the other, as its own
// button does it, and one new shift after the last. Whoever pressed it stays where they are: no lesson is opened for it. The hall runs
// none of the code itself: each check goes to the runner, which asks what it asks.

import type { Bench } from '../bench.ts';
import { answerOf } from '../program.ts';
import type { HallLesson, HallNow } from './stand.ts';
import { toMeasure } from './stand.ts';

export interface MeasureOn {
  now: () => HallNow | null;
  /** A step's name, as the factory has it. */
  named: (now: HallNow, step: string) => string;
  /** The bench a lesson's part is open on. */
  benchFor: (part: string) => Pick<Bench, 'tree' | 'codeOf' | 'runFile' | 'said' | 'programs'>;
  /** While it goes on no new shift begins. */
  hold: (on: boolean) => void;
}

export class Measuring {
  private readonly on: MeasureOn;
  private readonly heard = new Set<() => void>();
  /** What is being measured now, and which of how many; null while nothing is. */
  busy: { name: string; at: number; of: number } | null = null;
  /** What did not come right the last time, in sentences. */
  said: string[] = [];

  constructor(on: MeasureOn) {
    this.on = on;
  }
  listen = (heard: () => void): (() => void) => (this.heard.add(heard), () => void this.heard.delete(heard));
  private tell(): void {
    for (const one of this.heard) one();
  }

  async all(): Promise<void> {
    const { on } = this;
    const now = on.now();
    const lessons = now ? toMeasure(now) : [];
    if (this.busy || !now || !lessons.length) return;
    this.said = [];
    on.hold(true);
    try {
      for (const [k, lesson] of lessons.entries()) {
        const name = on.named(now, lesson.step);
        this.busy = { name, at: k + 1, of: lessons.length };
        this.tell();
        const wrong = await this.one(lesson).catch((error: Error) => ({ says: error.message, stops: true }));
        if (!wrong) continue;
        this.said.push(`${name} was not measured. ${wrong.says}`);
        // What was refused once would only be asked again for the next.
        if (wrong.stops) break;
      }
    } finally {
      this.busy = null;
      on.hold(false);
      this.tell();
    }
  }

  /** The check of one lesson; null where it was measured, else why it was not. */
  private async one({ part, file }: HallLesson): Promise<{ says: string; stops: boolean } | null> {
    const bench = this.on.benchFor(part);
    const cell = bench.tree.get(file);
    const lab = bench.tree.labOf(cell);
    if (!cell || lab?.kind !== 'program') return { says: 'Its code is not there any more.', stops: false };
    const text = bench.codeOf(file);
    const came = await bench.runFile({ id: file, name: cell.name }, true);
    if (!came) return { says: bench.programs.of(file).refused ?? 'It was not run.', stops: true };
    const answer = bench.said(answerOf(lab, came), { file, text });
    if (!answer.right) return { says: `${answer.says} Open its lesson, and check it there.`, stops: false };
    return answer.besides ? { says: answer.besides, stops: false } : null;
  }
}
