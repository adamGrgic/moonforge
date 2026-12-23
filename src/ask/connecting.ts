// The words of the Connect view for an app over MCP: the address and secret the server's door answers at, ready to copy in the two
// shapes apps take them, and the manual way under a line of its own, folded until it is pressed.

/** What the server's MCP door answers at, as pressing "An app over MCP" gives it. */
export interface Door {
  /** http://127.0.0.1:PORT/mcp */
  url: string;
  secret: string;
  /** The name an app lists it under: the app's id. */
  name: string;
  /** The app's name, as people read it. */
  title: string;
  /** For each program with a runner that says one, the line that adds the door to it, as the server filled it in (`runners/`). */
  lines?: { title: string; line: string }[];
}

/** The line under the easy way that opens the manual one: the stdio command, the join line and the words to say. */
export const CUSTOM = 'Instructions for a custom MCP setup';

/** What goes in the settings of an app that takes an address. */
export const settings = (door: Door): string =>
  JSON.stringify({ mcpServers: { [door.name]: { type: 'http', url: door.url, headers: { Authorization: `Bearer ${door.secret}` } } } }, null, 2);

/** A block to copy: its title and its words. */
export interface Block {
  title: string;
  text: string;
}

/** The easy way, in the order it is shown: the address and secret, a line for each program whose runner gives one, and the
 * settings for any app. Which programs, and what each line says, is the runners' to say: this names none. */
export const easy = (door: Door): Block[] => [
  { title: 'Address', text: door.url },
  { title: 'Secret', text: door.secret },
  ...(door.lines ?? []).map((one) => ({ title: `Add it to ${one.title}`, text: one.line })),
  { title: (door.lines ?? []).length ? 'Or put this in an app’s MCP settings' : 'Put this in an app’s MCP settings', text: settings(door) },
];

/** What the easy way says as it waits, and what to say to the app once it is added. */
export const WAITING = 'Waiting for the app to connect. The address and secret work until you disconnect.';
export const THEN = (title: string): string => `Then ask it to help you in ${title}: the server tells it the rest.`;

/** The manual way, for an app that only takes a command, as the invitation gives it. */
export const custom = (app: { join: string; config: string; say: string }): Block[] => [
  { title: '1. Run this once in a terminal', text: app.join },
  { title: '2. Put this in the app’s MCP settings', text: app.config },
  { title: '3. Say this to it', text: app.say },
];

/** What the MCP part of the Connect view shows: the easy way, the line that opens the manual one, and the manual one only when it is open. */
export function shown(open: boolean): ('easy' | 'custom-line' | 'custom')[] {
  return open ? ['easy', 'custom-line', 'custom'] : ['easy', 'custom-line'];
}
