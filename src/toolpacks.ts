// Packs: what a lesson needs that Moonforge does not carry, such as the compiler of a graphics card's own language, fetched from its
// maker's copy at the person's press and never before (decision 0029). The server knows each pack from a file of its own and does
// the fetching; this is what the page says of one, and how it asks for it. Its words come from the pack's file, so this names none.

/** One pack, as the server says it. */
export interface ToolPack {
  id: string;
  title: string;
  /** What its button says. */
  offer: string;
  /** The languages whose lessons it is for, as the runners name them. */
  languages: string[];
  says: string;
  what: string;
  from: string;
  host: string;
  version: string;
  size: number;
  licence?: { name: string; url: string; says: string };
  state: 'offered' | 'installing' | 'installed' | 'unavailable';
  why?: string;
  stage?: 'fetching' | 'checking' | 'unpacking';
  got?: number;
  of?: number;
  room?: number;
  failed?: { code: number; says: string };
}

/** What is said of a pack where its lesson is open, and the one thing that can be done there. */
export interface Offered {
  says: string;
  licence: ToolPack['licence'] | null;
  press: { label: string; does: 'install' | 'remove' } | null;
  /** How far it has come, from 0 to 1, while it is being installed. */
  done: number | null;
}

export const megabytes = (bytes: number): string => `${(bytes / 1e6).toFixed(bytes < 1e8 ? 1 : 0)} MB`;

export function offerOf(pack: ToolPack): Offered {
  const nothing = { licence: null, press: null, done: null };
  if (pack.state === 'unavailable') return { ...nothing, says: pack.why ?? 'It cannot be installed on this computer.' };
  if (pack.state === 'installed')
    return { ...nothing, says: `${pack.title} is installed: version ${pack.version}, in Moonforge's own folder${pack.room ? ` (${megabytes(pack.room)})` : ''}. Its lessons are built and run on your graphics card.`, press: { label: 'Remove', does: 'remove' } };
  if (pack.state === 'installing') {
    if (pack.stage === 'checking') return { ...nothing, says: `Checking that each file is what ${pack.from} says it is…`, done: 1 };
    if (pack.stage === 'unpacking') return { ...nothing, says: "Unpacking it into Moonforge's own folder…", done: 1 };
    const [got, of] = [pack.got ?? 0, pack.of ?? pack.size];
    return { ...nothing, says: `Downloading from ${pack.from}: ${megabytes(got)} of ${megabytes(of)}…`, done: of ? got / of : 0 };
  }
  if (pack.failed) return { ...nothing, says: `${pack.failed.says} (error ${pack.failed.code})`, licence: pack.licence ?? null, press: { label: 'Try again', does: 'install' } };
  return {
    says: `${pack.says} It downloads ${megabytes(pack.size)} from ${pack.from}: ${pack.what}, version ${pack.version}, kept in Moonforge's own folder. Nothing is downloaded until you press.`,
    licence: pack.licence ?? null,
    press: { label: pack.offer, does: 'install' },
    done: null,
  };
}

/** What the person is asked before anything is downloaded: what, from whom, how large, and its maker's licence. */
export function askedOf(pack: ToolPack): { title: string; says: string; does: string } {
  const licence = pack.licence ? ` ${pack.licence.says} Its words are at ${pack.licence.url}.` : '';
  // Who it is from, by name: the address it is fetched from stays in the errors and the logs, where it helps.
  return { title: `${pack.offer}?`, says: `${pack.what}, version ${pack.version}: ${megabytes(pack.size)} from ${pack.from}.${licence}`, does: pack.licence ? 'Accept and install' : 'Install' };
}

type Call = <T>(method: string, path: string, body?: unknown) => Promise<T>;

/** The packs there are, as the server last said, and what asks it for one. */
export class ToolPacks {
  all: ToolPack[] = [];
  private heard = new Set<() => void>();
  private watching = false;
  private readonly call: Call;
  private readonly sure: (asked: { title: string; says: string; does: string }) => Promise<boolean>;
  /** Told when one is installed or removed: what can be run here is then not what it was. */
  changed: () => void = () => {};

  constructor(call: Call, sure: (asked: { title: string; says: string; does: string }) => Promise<boolean>) {
    this.call = call;
    this.sure = sure;
  }

  readonly listen = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return () => this.heard.delete(heard);
  };
  private tell(): void {
    for (const one of this.heard) one();
  }

  /** The pack a lesson in this language needs, where there is one. */
  forLanguage(language: string): ToolPack | null {
    return this.all.find((one) => one.languages.includes(language)) ?? null;
  }

  async load(): Promise<void> {
    const was = new Map(this.all.map((one) => [one.id, one.state]));
    this.all = (await this.call<{ packs: ToolPack[] }>('GET', '/packs')).packs;
    if (this.all.some((one) => was.has(one.id) && (was.get(one.id) === 'installed') !== (one.state === 'installed'))) this.changed();
    this.tell();
    if (this.all.some((one) => one.state === 'installing')) this.watch();
  }

  /** How one that is being installed stands, looked at a few times a second until it is done. */
  private watch(): void {
    if (this.watching) return;
    this.watching = true;
    const again = () =>
      setTimeout(() => {
        this.watching = false;
        void this.load().catch(() => again());
      }, 250);
    again();
  }

  /** Asks the person first, and installs it only where they accepted. False where they did not. */
  /** `asked` where the person has said yes already, in the dialog the offer opened. */
  async install(id: string, asked = false): Promise<boolean> {
    const pack = this.all.find((one) => one.id === id);
    if (!pack) return false;
    if (!asked && !(await this.sure(askedOf(pack)))) return false;
    const now = await this.call<ToolPack>('POST', '/packs/install', { id, accepted: true });
    this.all = this.all.map((one) => (one.id === id ? now : one));
    this.tell();
    this.watch();
    return true;
  }

  async remove(id: string): Promise<boolean> {
    const pack = this.all.find((one) => one.id === id);
    if (!pack) return false;
    if (!(await this.sure({ title: `Remove ${pack.title}?`, says: `Its lessons run on the processor again. ${megabytes(pack.room ?? pack.size)} is freed, and it can be installed again with one press.`, does: 'Remove' }))) return false;
    const now = await this.call<ToolPack>('POST', '/packs/remove', { id });
    this.all = this.all.map((one) => (one.id === id ? now : one));
    this.changed();
    this.tell();
    return true;
  }
}
