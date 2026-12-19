# 0004: A server of the app's own, with Mythwright beside it for the agent

## Status

accepted

## Date

2026-12-19

## Context

The app has a page, files a person makes, code to run and an agent to ask. Mythwright can serve a page, and the first version of
the agent was served by it.

## Decision

The app runs on a small server of its own, in Rust (`server/`). It serves the page and keeps what a person makes. Where an agent
is asked for, it starts a Mythwright of the app's own, holds that one's key, and passes on only what a chat needs.

## Reasons

- Mythwright is made for agents, automations and processes. An app wants a runtime cut to its own needs.
- The app is whole without an agent: nothing of Mythwright is started until somebody asks for one.
- The page never holds a sign-in to Mythwright, so nothing in the page can do more there than chat.

## Alternatives considered

- **Mythwright as the app's runtime.** It works, and ties every app to what suits agents.
- **Functions begun by an event.** They are for short work, and an app's server lives on connections that are held.
- **A web framework.** Dozens of packages for a page, a folder and a stream on one machine.

## Consequences

- Its HTTP is written here and kept small: one request a connection, on this machine alone. Anything read two ways is refused.
- What is general in it is to move into the stack once a second app wants it.

## Where it lives

`server/`, its tests in `server/tests/`, and `src/ask/` for the page's half.
