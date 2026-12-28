# What a person can do in Moonforge, and the agent's act for it

Written by `WRITE_ACTS=1 node --test src/level.test.ts` from the commands the app adds, `src/level.ts` and the acts. Its test fails
where a command has no act and says no reason, so the agent beside the person can do whatever they can.

What the agent does is done at once, and the person can undo it. Where they turned off *The agent changes things without asking* in
Settings, a change it writes is shown to them and goes in when they press, and deleting, renaming, moving and putting a file back as
it came are asked of them first. An act is done in the part whose screen the agent was last shown; one that shows something is done
only in the part before them. `./moonforge do` does the same acts from the command line (docs/decisions/0021).

## Commands

| Command | What it says | Keys | The agent's act |
|---|---|---|---|
| `layout.tab` | New tab | `alt+l` | none: How the panels lie is the person’s own; the agent opens what it shows (act=open). |
| `code.says` | What is this word? | `alt+q` | `point` (line=N says="what it means") |
| `lab.next` | Next lesson | `alt+n` | `go` (to=next) |
| `lab.back` | Lesson before | `alt+b` | `go` (to=back) |
| `lab.check` | Check my answer | `mod+shift+enter` | `check` |
| `lab.hint` | Show a hint | `alt+h` | `hint` |
| `cell.run` | Run this cell | `mod+enter` | `run` |
| `pack.install` | Install what this lesson runs on |  | none: Only the person’s own press downloads a pack, accepting its maker’s licence; and only theirs removes what they installed. |
| `pack.remove` | Remove what this lesson runs on |  | none: Only the person’s own press downloads a pack, accepting its maker’s licence; and only theirs removes what they installed. |
| `program.run` | Run the program | `alt+r` | `run` |
| `program.stop` | Stop the program | `alt+x` | `stop` |
| `lab.fresh` | Put this file back as it came | `alt+shift+r` | `fresh` |
| `ask.open` | Ask an agent | `alt+a` | none: The agent is in that conversation already. |
| `ask.shown` | What the agent is shown |  | none: It reads what it is shown already: this lays it out for the person. |
| `ask.switch` | Switch agent… |  | none: Which agent answers is the person’s own choice; an agent does not hand itself over. |
| `ask.disconnect` | Disconnect the agent |  | none: Which agent answers is the person’s own choice; an agent does not disconnect itself. |
| `transport.start` | Back to the start | `alt+home` | `step` (to=0) |
| `see.full` | Full screen | `alt+enter` | none: Only the person’s own press may put something on the whole screen or open a window of its own. |
| `see.window` | Open the picture in its own window | `alt+o` | none: Only the person’s own press may put something on the whole screen or open a window of its own. |
| `see.browser` | Open the picture in the browser | `alt+shift+o` | none: Only the person’s own press may put something on the whole screen or open a window of its own. |
| `layout.page` | Lesson as one page | `alt+shift+q` | none: How the panels lie is the person’s own; the agent opens what it shows (act=open). |
| `tabs.new` | Open a widget |  | `open` |
| `sky.*` |  |  | none: How Moonforge looks is the person’s own choice. |
| `sky.next` | Next background | `alt+k` | none: How Moonforge looks is the person’s own choice. |
| `motion.turn` | Turn animations on or off | `alt+shift+a` | none: How Moonforge looks is the person’s own choice. |
| `names.tidy` | Tidy names… |  | `tidy` |
| `deleted.list` | Deleted… |  | `deleted` |
| `part.new` | New part… | `alt+shift+t` | `part` |
| `part.rename` | Rename this part… |  | `rename` (part=ID) |
| `part.remove` | Delete this part |  | `remove` (part=ID) |
| `project.new` | New project… | `alt+shift+n` | `project`, `rename` (name=…, then project=ID name=…) |
| `projects.search` | Search projects | `alt+shift+k` | none: Searching narrows only what the person sees of the tree, and keeps nothing; the agent is told every project, part and folder by its id. |
| `project.rename` | Rename this project… | `alt+shift+m` | `rename` (project=ID) |
| `project.remove` | Delete this project… | `alt+shift+delete` | `remove` (project=ID) |
| `project.move` | Move this project to another workspace… |  | `move` (project=ID workspace=ID) |
| `workspace.new` | New workspace… | `alt+shift+s` | `workspace` |
| `workspace.remove` | Delete this workspace… |  | `remove` (workspace=ID) |
| `workspace.rename` | Rename this workspace… | `alt+shift+e` | `rename` (workspace=ID) |
| `places.open` | Workspaces | `alt+w` | none: Which workspace and part is open is the person’s: another takes them away from this conversation. The agent works in any part by its id. |
| `new.assembly` | New assembly file… | `alt+shift+1` | `file` (kind=assembly) |
| `new.shader` | New shader… | `alt+shift+2` | `file` (kind=shader) |
| `new.recipe` | New recipe… | `alt+shift+4` | `file` (kind=recipe) |
| `new.program` | New program… | `alt+shift+x` | `file` (kind=program) |
| `new.lesson` | New lesson… | `alt+shift+9` | `lesson` |
| `new.notebook` | New notebook… | `alt+shift+0` | `lesson` (book=true) |
| `notebook.open` | See this as a notebook | `alt+m` | `open` (panel=notebook) |
| `new.folder` | New folder… | `alt+shift+3` | `folder` |
| `component.rename` | Rename what is open… |  | `rename` (id=ID) |
| `component.copy` | Copy what is open | `alt+shift+d` | `copy` |
| `component.remove` | Delete what is open |  | `remove` (id=ID) |
| `component.move` | Move what is open… |  | `move` (id=ID into=ID, into=top, to=ID, to=project) |
| `line.rename` | Rename the line the keyboard is on, under Projects… | `f2` | `rename` (id=ID, part=ID, project=ID) |
| `line.remove` | Delete the line the keyboard is on, under Projects | `delete` | `remove` (id=ID, part=ID, project=ID) |
| `line.copy` | Copy the line the keyboard is on, under Projects | `alt+shift+d` | `copy` |
| `line.notebook` | See the line the keyboard is on, under Projects, as a notebook | `alt+m` | `open` (panel=notebook) |
| `line.project.rename` | Rename the project the keyboard is on, under Projects… | `alt+shift+m` | `rename` (project=ID) |
| `line.project.remove` | Delete the project the keyboard is on, under Projects… | `alt+shift+delete` | `remove` (project=ID) |
| `layout.index` | Fold or unfold the index | `mod+\\` | none: How the panels lie is the person’s own; the agent opens what it shows (act=open). |
| `transport.play` | Play or pause | `alt+p` | `play` |
| `transport.step` | Step forward | `alt+.` | `step` (to=N) |
| `transport.back` | Step back | `alt+,` | `step` (to=N) |
| `transport.faster` | Faster | `alt+=` | `speed` (to=faster) |
| `transport.slower` | Slower | `alt+-` | `speed` (to=slower) |
| `sim.play` | Play or pause the simulation | `alt+shift+p` | `sim` (do=play, do=pause) |
| `sim.step` | Simulation: one step on | `alt+shift+j` | `sim` (do=step) |
| `sim.back` | Simulation: one step back | `alt+shift+z` | `sim` (do=back) |
| `sim.again` | Simulation: start again | `alt+shift+b` | `sim` (do=again) |
| `sim.faster` | Simulation: faster | `alt+shift+f` | `sim` (do=faster) |
| `sim.slower` | Simulation: slower | `alt+shift+g` | `sim` (do=slower) |
| `sim.page` | Simulation: all of the room, or as its page was made | `alt+shift+v` | `sim` (do=page) |
| `sim.controls` | Show or hide its controls | `alt+shift+c` | `sim` (do=controls) |
| `panel.lesson` | Show or hide Lesson |  | `open` |
| `panel.assembly` | Show or hide Assembly |  | `open` |
| `panel.shader` | Show or hide Shader |  | `open` |
| `panel.registers` | Show or hide Registers and memory |  | `open` |
| `panel.picture` | Show or hide Picture |  | `open` |
| `panel.time` | Show or hide Over time |  | `open` |
| `panel.made` | Show or hide Made for you |  | `open` |
| `panel.ask` | Show or hide Ask |  | none: The agent is in that conversation already. |
| `panel.projects` | Show or hide Projects | `alt+j` | `open` |
| `panel.recipe` | Show or hide Recipe | `alt+shift+5` | `open` |
| `panel.steps` | Show or hide Steps | `alt+shift+7` | `open` |
| `panel.canvas` | Show or hide rocketfactory | `alt+shift+6` | `open` |
| `panel.tune` | Show or hide This step | `alt+shift+8` | `open` |
| `panel.notebook` | Show or hide Notebook | `alt+shift+h` | `open` |
| `panel.artifacts` | Show or hide Artifacts | `alt+shift+i` | `open` |
| `panel.program` | Show or hide Program | `alt+shift+y` | `open` |
| `panel.output` | Show or hide Output | `alt+shift+u` | `open` |
| `panel.graphics` | Show or hide Graphics |  | `open` |
| `panel.markdown` | Show or hide Lesson file |  | `open` |
| `view.open.lesson` | Open view: Lesson |  | `open` |
| `view.open.assembly` | Open view: Assembly |  | `open` |
| `view.open.shader` | Open view: Shader |  | `open` |
| `view.open.registers` | Open view: Registers and memory |  | `open` |
| `view.open.picture` | Open view: Picture |  | `open` |
| `view.open.time` | Open view: Over time |  | `open` |
| `view.open.made` | Open view: Made for you |  | `open` |
| `view.open.ask` | Open view: Ask |  | none: The agent is in that conversation already. |
| `view.open.projects` | Open view: Projects |  | `open` |
| `view.open.recipe` | Open view: Recipe |  | `open` |
| `view.open.steps` | Open view: Steps |  | `open` |
| `view.open.canvas` | Open view: rocketfactory |  | `open` |
| `view.open.tune` | Open view: This step |  | `open` |
| `view.open.notebook` | Open view: Notebook |  | `open` |
| `view.open.artifacts` | Open view: Artifacts |  | `open` |
| `view.open.program` | Open view: Program |  | `open` |
| `view.open.output` | Open view: Output |  | `open` |
| `view.open.graphics` | Open view: Graphics |  | `open` |
| `view.open.markdown` | Open view: Lesson file |  | `open` |
| `layout.reset` | Reset the layout | `alt+0` | none: How the panels lie is the person’s own; the agent opens what it shows (act=open). |
| `look.tier` | Next look tier (full, reduced, flat) | `alt+t` | none: How Moonforge looks is the person’s own choice. |
| `palette.open` | Show all commands | `mod+k` | none: A list of the person’s commands and keys: the agent is told its acts instead. |
| `help.shortcuts` | Show keyboard shortcuts |  | none: A list of the person’s commands and keys: the agent is told its acts instead. |
| `nav.zoom-in` | Zoom in |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.zoom-out` | Zoom out |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.fit` | Zoom to fit |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.actual` | Zoom to 100% |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.frame` | Frame the selection |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.left` | Nudge the selection or pan left |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.left.far` | Nudge the selection or pan left, ten times |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.pan.left` | Pan left |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.right` | Nudge the selection or pan right |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.right.far` | Nudge the selection or pan right, ten times |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.pan.right` | Pan right |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.up` | Nudge the selection or pan up |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.up.far` | Nudge the selection or pan up, ten times |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.pan.up` | Pan up |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.down` | Nudge the selection or pan down |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.down.far` | Nudge the selection or pan down, ten times |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `nav.pan.down` | Pan down |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `board.enter` | Choose the page nearest the centre or enter the chosen page |  | none: Moonforge shows no board, and these do nothing in it. |
| `board.back` | Return to the board from the page |  | none: Moonforge shows no board, and these do nothing in it. |
| `board.clear` | Clear the chosen pages |  | none: Moonforge shows no board, and these do nothing in it. |
| `board.next` | Choose the next page |  | none: Moonforge shows no board, and these do nothing in it. |
| `board.previous` | Choose the previous page |  | none: Moonforge shows no board, and these do nothing in it. |
| `board.leave` | Leave the board in one press |  | none: Moonforge shows no board, and these do nothing in it. |
| `tabs.next` | Next tab |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `tabs.previous` | Previous tab |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `tabs.close` | Close the tab showing |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `panel.fold` | Fold or unfold the panel |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `panes.next` | Go to the next pane |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `panes.previous` | Go to the pane before |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `place.back` | Go back |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `place.forward` | Go forward |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `place.up` | Go up the breadcrumb |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `workspace.next` | Go to the next workspace |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `peek.close` | Close the side peek |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `peek.back` | Side peek: go back |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `peek.forward` | Side peek: go forward |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `peek.tab` | Open the side peek as a tab |  | none: The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows. |
| `dialog.settings` |  |  | none: How Moonforge looks is the person’s own choice. |

## Menus

| Menu | Line | The agent's act |
|---|---|---|
| places | w-ID | none: Which workspace and part is open is the person’s: another takes them away from this conversation. The agent works in any part by its id. |
| places | new-workspace | `workspace` |
| places | rename-workspace | `rename` (workspace=ID) |
| places | remove-workspace | `remove` (workspace=ID) |
| project | take-name | `update` (project=ID take=true) |
| project | keep-name | `update` (project=ID take=false) |
| project | rename | `rename` (project=ID) |
| project | add | `part`, `lesson`, `file`, `folder`, `project` |
| project | move | `move` (project=ID workspace=ID) |
| project | remove | `remove` (project=ID) |
| part | take-name | `update` (part=ID take=true) |
| part | keep-name | `update` (part=ID take=false) |
| part | rename | `rename` (part=ID) |
| part | new-lessons | `offer` (part=ID take=true, take=false) |
| part | add | `lesson`, `file`, `folder`, `part` |
| part | remove | `remove` (part=ID) |
| component | notebook | `open` (panel=notebook) |
| component | add | `file`, `folder` (in=ID) |
| component | open | `go` |
| component | rename | `rename` (id=ID) |
| component | copy | `copy` |
| component | move | `move` (id=ID into=ID, into=top, to=ID, to=project) |
| component | remove | `remove` (id=ID) |
| commands | COMMAND | `write` (the recipe with the line in it) |
| apart | PANEL-full, PANEL-window, PANEL-browser | none: Only the person’s own press may put something on the whole screen or open a window of its own. |
| panels | PANEL | `open` |
| gear | gear-MENU | none: A way to the commands, each of which has its own line above. |

## In the panels

| What the person does | The agent's act |
|---|---|
| Typing in a file or a lesson, or in a notebook’s piece | `write` |
| Edit, Done and Escape, of the words of a lesson | `write` |
| Open as a file, on a lesson | `open` (panel=markdown) |
| See it, Put it in and Throw it away, of a draft kept beside a text | none: A draft is the person’s own words that met a newer text: only they say which stands. |
| A value of This step, for a recipe | `tune` |
| A control or a button a simulation names | `sim` (set=NAME value=…, press=NAME) |
| The seed, a parameter, a step back and the timeline of a simulation written to the contract, in its own player | `sim` (seed=N, set=NAME value=…, do=back, at=N) |
| Keep, in Artifacts | `keep` |
| Keep mine and Take theirs, of a lesson both changed | `update` (take=false, take=true) |
| Add project, beside the search of the Projects tree | `project`, `rename` (name=…, then project=ID name=…) |
| Typing in the search of the Projects tree | none: It narrows only what the person sees of the tree, and keeps nothing. |
| A line of the Projects tree | `go` |
| A line of the Projects tree dragged to another place | `move` (id=ID into=ID at=N, to=ID) |
| Lines of the Projects tree dropped between the parts of a project | `move` (id=ID to=project at=N) |
| Put them in and Not now, of the new lessons a line at the end of a part offers | `offer` (part=ID take=true, take=false) |
| Put back, in the list under Deleted… | `deleted` (id=ID) |
| Put it back, in the notice of what another window deleted | `deleted` (id=ID) |
| An artifact, in Artifacts | `see` |
| Install, Try again and Remove of a pack, in Output | none: Only the person’s own press downloads a pack, accepting its maker’s licence; and only theirs removes what they installed. |
| Show in the hall and See the new shift, on a lesson’s page | `open` (panel=hall) |
| Continue, and a step of a machine, in the Hall | `go` (id=ID) |
| Measure again, in the Hall | `go`, `check` (id=ID of each such lesson, then check) |
| Continue, under order 1 in the Hall | `go` (id=ID) |
| Open as a file, and Go to the hall, of a factory | `open` (panel=factory, panel=hall) |
| Build a car factory, Make another factory, Write it as a file and Keep the one there is, in the Hall | none: The agent has no act that chooses the factory yet: `hall.car` and `hall.set` come with the agent’s part of the factory (docs/factory.md, part 6). A lesson it runs before one is chosen takes the factory that ships, as one the person runs does. |
| Typing in the Factory file, and Use this file, Put back the one in use, Take a car factory as it ships and Take back the one before | none: The agent does not write the factory file yet: `hall.check` and `hall.set` come with the agent’s part of the factory (docs/factory.md, part 6). |
| A lesson that one leans on, on its page | none: Which workspace and part is open is the person’s: another takes them away from this conversation. The agent works in any part by its id. |
| A machine pressed, the shift played, and its seed and what is set by hand, in the Hall | none: The agent has no act for these yet: `hall.show` and playing the shift come with the agent’s part of the factory (docs/factory.md, part 6). |

## The acts

Each is said by `mw emit` of the app's act topic, as the agent is told: `act=NAME` and what it takes.

| Act | Takes | What it does |
|---|---|---|
| `go` | `id=loop` | Opens a component of the part that is open, by the id the tree in screen.md gives it; to=next or to=back opens the lesson after or before the one open, as Next lesson does; piece=N puts cell N of the lesson on their page in focus, by the number screen.md gives it. |
| `see` | `id=loop:time` | Shows an artifact: an output of a file, by the file's id and registers, time, steps or picture; or one that was kept, by its own id. |
| `step` | `to=9` | Takes the run to that step, forward or back: 0 is before the first line. On their page it is the run of the cell in focus, where they see it. |
| `point` | `line=4 says="the sum grows here"` | Marks a line of the code being worked on and writes a few words by it, until they go on. line=0 takes it away. On their page it is a line of the cell in focus, marked where it stands. |
| `open` | `panel=time` | Opens a panel: lesson (Lesson), assembly (Assembly), shader (Shader), registers (Registers and memory), picture (Picture), time (Over time), made (Made for you), ask (Ask), projects (Projects), recipe (Recipe), steps (Steps), canvas (rocketfactory), tune (This step), notebook (Notebook), artifacts (Artifacts), program (Program), output (Output), graphics (Graphics), markdown (Lesson file). |
| `workspace` | `name="Compilers"` | Makes a workspace, with one empty project in it, at the end of the workspaces. It is not opened. With exact=true its name is kept as given: say it where the person asked for that name in so many words. |
| `project` | `name="Lean" part="1 · Numbers"` | Makes a project, empty, at the end of the workspace that is open, with one part called part (Part 1 where none is named). It is not opened. With exact=true its name is kept as given: say it where the person asked for that name in so many words. |
| `part` | `project=ID name="2 · Proofs"` | Adds a part, empty, at the end of a project of the workspace that is open, by the project id screen.md gives. It is not opened. With exact=true its name is kept as given: say it where the person asked for that name in so many words. |
| `folder` | `part=ID name="Exercises"` | Adds a folder, empty, at the top of a part by its id; with in=ID, in a folder of that part. It is not opened or unfolded. With exact=true its name is kept as given: say it where the person asked for that name in so many words. |
| `write` | `id=loop code="…"` | Offers new words for a file or a lesson, whole, by the id the tree gives it: the code of assembly, a shader, a recipe or a program, or the Markdown of a lesson (a notebook is its lesson, and its pieces are the blocks in it). It goes in as a change they can undo. |
| `file` | `kind=program name="sum.py" in=ID code="…"` | Makes a file, of a kind of assembly, shader, recipe, program, at the end of the part, or of a folder by in=ID. A program's name ends with its language (.py, .c, .rs). With code="…" it begins with that code; with none it is empty. A line that only stands in until they write their own ends in "placeholder: replace this line", as a comment, and never hands back what the function was given; a program that is whole has none. It is not opened. |
| `lesson` | `text="# What a loop is\n…" in=ID` | Offers a lesson, written as a lesson you attach is (its "# " title, its words, and the code it begins with in a block marked start), at the end of the part, or of a folder by in=ID; book=true makes it a notebook, whose blocks marked asm, glsl and rf run where they stand. Its name is put into the convention; with exact=true it is kept as its title says, where the person asked for that title in so many words. |
| `copy` | `id=loop` | Copies a file, with what is in it now, beside it, as Copy in the Project menu does. It is not opened. |
| `keep` | `id=loop:time` | Keeps an output of a file as it is now, beside the file, as Keep in Artifacts does, by the id see takes. A picture is kept as it is drawn: show it first (act=see). |
| `tune` | `line=3 name=opacity value=0.5` | Offers one value of one line of the recipe that is open, as This step sets it, as a change they can undo. screen.md lists what each command takes. |
| `rename` | `id=ID name="Loops"` | Renames something of the part by its id, or a part, a project or a workspace (part=ID, project=ID, workspace=ID, with no id), as Rename does, and can be undone. A name is put into the convention, a file's is not; with exact=true it is kept as given: say it where the person asked for that name in so many words. |
| `remove` | `id=ID` | Deletes something of the part by its id, a folder with all in it, or a part, a project or a workspace (part=ID, project=ID, workspace=ID, with no id), as Delete does, and can be undone. |
| `deleted` | `id=ID` | Lists the last things that were deleted, by them or by you, each with its id here, as Deleted… in the Project menu does; with id=ID it puts that one back where it was, with its words and its done marks. It goes over nothing made since: where its name was taken it gets a free one, and where its place is gone it goes to the end of its part. |
| `fresh` | `id=loop` | Puts a file back as it came, as Put this file back as it came does, and can be undone. A step that goes on from the one above is put back as it began: with their own code from there, as it is now, and what the step came with after it. |
| `update` | `take=true` | Settles an update of the lesson that is open where both they and a newer version changed it: take=false keeps theirs, take=true takes the newer one. With part=ID or project=ID, the same of its name. |
| `move` | `id=ID into=ID` | Moves something of the part by its id, or several in their order (id=A,B,C), each with all that is in it (a lesson's folder with its lesson and its files), as one change: into=ID puts it in a folder, into=top at the top of the part, to=ID in another part (at its top, or in its folder into=ID), and at=N makes it the Nth there. to=project makes each a part of the project the part is of (project=ID of another), as a drop between parts does: a folder becomes a part of its name holding what it held, and goes; a lesson or a file becomes a part holding it; at=N makes the first the Nth part. A project goes to another workspace with project=ID workspace=ID. A name it keeps stays as it is: Tidy names, after, numbers a series again. It can be undone. |
| `offer` | `part=ID take=true` | Answers the new lessons of a course that are offered in a part of their own, which the projects say after its name: take=true puts them in, each after the lesson of its course before it, and take=false is Not now, after which they are not offered again. They are the person's to choose: do either only where the person asks for it. take=true also puts in those they left before; with id=ID (several apart by commas) those lessons alone. |
| `tidy` | `only=KEY` | Puts Tidy names before them: each rename that would put their names into the convention, for them to choose or leave; with only=KEY (several apart by commas) those alone. |
| `play` | `on=true` | Plays the run of the code being worked on (the assembly, the recipe or the program's steps), or pauses it with on=false, as Play or pause does. |
| `speed` | `to=faster` | Makes the run of the code being worked on faster or slower (to=faster, to=slower, or one of its speeds by its number). |
| `run` |  | Runs the cell in focus, as Run under it and Ctrl+Enter do: a program in the page, where its language runs there, or on their computer (its first run asks them first), a shader drawn again, a recipe cooked, assembly to its end. screen.md says what came of it. |
| `stop` |  | Stops the program that runs in the page, as Stop in place of Run does. What it printed is kept. One that runs on their computer ends by itself after ten seconds. |
| `check` |  | Checks the answer of the lesson that is open, as Check my answer does. screen.md says what it found once it is done. |
| `hint` |  | Opens the next hint of the program they work on, as Show a hint under Check my answer does; they can undo it. screen.md says how many are open of how many. Where they are stuck and a hint is left, offer it, and open it only once they say yes or ask for one. |
| `sim` | `do=play` | Plays the simulation that is open as its bar does: do=play, pause, step, back (one step back), again (start again), faster, slower, page (all of the room, or as its page was made) or controls (shows or hides them). set=NAME value=… sets what it names, and press=NAME presses what it can be pressed for; screen.md lists both. One written to the contract also takes seed=N (begun again with that seed) and at=N (goes to step N). |
