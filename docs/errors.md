# Errors by number

When something goes wrong Moonforge shows one line, such as "Service disconnected: error 2002". A press on it says more.

Whoever makes an error gives it its number:

- **1000 on: Moonforge.** The window, and the server Moonforge runs for it.
- **2000 on: Moonforge and the Mythwright it carries.** Programs and the agent run in a Mythwright that comes inside Moonforge. These are
  about starting it and reaching it.
- **3000 on: Mythwright.** It was reached, and something went wrong there. Moonforge passes on what it said.

Mythwright numbers none of its own errors yet. It gives each a kind, such as `not_found`, which is shown beside 3001.

| Number | What happened | What to do |
|---|---|---|
| 1001 | Moonforge's server does not answer. | Wait a moment: the window goes on by itself once it is back. Else open Moonforge again. |
| 1002 | The window is not signed in. | Open Moonforge again. |
| 1003 | The link was used already, or is too old. | Open Moonforge again. |
| 1004 | What was asked for is not there. | Open it again from where it is listed. |
| 1005 | The window asked for something in a way the server does not take. | This is a fault of Moonforge's: report it with its number. |
| 1006 | Another page asked Moonforge's server for something, and was refused, or it was asked at a name it was not told. | Nothing, where you did not open it yourself. To open it at a name of your own, such as your private network's, list that name on the machine Moonforge runs on: `./moonforge reach add NAME`. |
| 1007 | What you made could not be written to the disk. | Look whether the disk is full. |
| 1008 | Another window could not be opened. | What was tried is behind the press. The browser may do it where a window does not. |
| 1009 | An app over MCP was not let in: it sent no secret, or one that is not the app's, or one Disconnect ended. | Press "An app over MCP" in the Ask panel, and give the app the address and secret it shows. |
| 1010 | A model was chosen for an agent of your own, which chooses its own. | Choose its model where you run it. Only the agent Moonforge starts for you is given one in the Ask panel. |
| 1011 | A link was asked for at a name Moonforge was not told it is reached at. | List it first on the machine Moonforge runs on: `./moonforge reach add NAME`. |
| 1020 | What was asked for cannot be installed on this computer, such as CUDA where there is no NVIDIA driver. | Nothing: the lessons that would use it run without it, and say how. |
| 1021 | A pack could not be fetched, checked or unpacked, and nothing of it was kept. | What went wrong is behind the press. Press Try again; if a file is not what its maker says again, do not install it. |
| 1022 | A pack was asked for without its maker's licence accepted. | Read the licence it names, and press Install again to accept it. |
| 1023 | A pack is being installed, and cannot be removed until that is done. | Wait until it is done, then remove it. |
| 2001 | The Mythwright inside Moonforge is missing, so the install is not whole. | Install Moonforge again (`desktop/windows.sh`, or `./moonforge build` in its folder), which carries it. Assembly, shaders and what runs on the graphics card work without it. |
| 2002 | Mythwright did not start. | Press Try again. The end of `engine/engine.log` in Moonforge's folder says why. |
| 2003 | Mythwright took longer than half a minute to start. | Press Try again. |
| 2004 | Mythwright was started and does not answer now. | Press Try again: it is started anew. |
| 2005 | Moonforge is starting again, after an update for one. | Wait a moment. |
| 2006 | Something answered, and it was not Mythwright. | Open Moonforge again. |
| 2007 | The program chosen for the agent is not on this machine. | Choose another, or install it. |
| 2008 | It takes the owner of the Mythwright you connected, and Moonforge never signs in as them. | Run the command it names there yourself, or `./moonforge connect --off` to use the one inside. |
| 3001 | Mythwright was asked for something and refused it. | What it said is behind the press. |
| 3002 | The agent could not answer. | What its program said is behind the press. Often it is not signed in. |
| 3003 | Mythwright did not let Moonforge do that. | Press Try again: Moonforge makes itself a new key. |
