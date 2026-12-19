# 0007: any panel has a window of its own, and all windows are one

- Status: accepted
- Date: 2026-12-19

## Context

A picture or a simulation is to be seen large, beside the code and not among the panels: on the desktop and in a browser.

## Decision

The same page, asked for with `?see=picture`, is that one panel and nothing else. It goes wherever the app goes: the project, the file,
the step and the sliders. What is changed in it, a stroke drawn on a picture, is changed in the app.

This comes of what is kept being shared. The app's server tells every page what another wrote, and the page says which one it is, so
that none hears its own. With no server, the browser's own store tells its tabs.

The desktop's window opens no other and follows no link, on purpose. There the page asks the app's server, which starts another window,
or the browser, by the program it was started with. It takes the name of a panel and nothing else.

## What else was thought of

- **A page of its own for pictures.** It would draw everything a second time, and be behind the first from the day after.
- **Letting the desktop's window open others.** Then any page in it could, also a simulation somebody else wrote.

## What follows

- A whole window hears what was written elsewhere, and stays with the file it has open. Only a window of one panel follows.
- It opens on the machine the app runs on. Seen from another device is another matter, and needs who may see it settled first.
