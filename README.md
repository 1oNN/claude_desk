<div align="center">

# Claude Desk

**Run many Claude Code sessions, across several accounts, in one Windows app.**

![Electron](https://img.shields.io/badge/Electron-45-2B2E3A?logo=electron&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?logo=windows&logoColor=white)
![xterm](https://img.shields.io/badge/xterm.js-6-1A1A1A)
![node-pty](https://img.shields.io/badge/node--pty-1.1-339933?logo=node.js&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-FF2E4D)

[Docs](https://1onn.github.io/claude_desk/) | [Download](https://github.com/1oNN/claude_desk/releases) | [Issues](https://github.com/1oNN/claude_desk/issues)

</div>

Every session in every project says whether it is working, needs you, finished or idle, with
the last thing you asked it underneath. When one stops to ask you something you get a Windows
notification and a taskbar flash, so you can leave five running and only look when one wants
you. Sessions can belong to different Claude accounts, and the Usage page shows every
account's limits side by side.

The terminals are Claude Code itself, in tabs and one to eight panes, in as many windows as
you like. Desk does not wrap the chat, edit your files or show git; it puts a frame around the
real `claude`.

![Three accounts across three projects: web-3a finishes its turn, web-1a starts a new one, the Usage page shows each account's limits, then api-1a stops to ask](docs/img/demo-readme.gif)

Claude Desk is an independent project. It is not made by or affiliated with Anthropic.

## Why

Running four or five Claude Code sessions means four or five terminal windows, a login per
account, and no way to see at a glance which one is waiting for you. Desk keeps them in one
place, marks the ones that need you, and gives each account its own config folder so logins
never mix. It adds nothing to your prompts unless you ask it to, so it costs no tokens. It does
not save any either, and it does not save memory: Desk itself is about 510 MB, and a Claude
session is the same size in Desk as in a terminal. Memory, under [How it works](#how-it-works), has the numbers.

## Why not just VS Code?

Desk is not a fork of VS Code and shares no code with it; it borrows the look. The official
Claude Code extension for VS Code is good at one thing Desk does not do at all: working on the
code itself, with edits, diffs and git beside the chat. Desk is for the other job, keeping a lot
of sessions running and knowing which one wants you. Plenty of people will want both.

| | Claude Code in VS Code | Claude Desk |
| --- | --- | --- |
| Accounts | one sign-in at a time; a second account means setting `CLAUDE_CONFIG_DIR` in the extension's environment variables | every session picks its account; each account has its own folder and its limits shown side by side |
| Commands | the chat panel has a subset of slash commands, no `!` shell shortcut and no tab completion | it is the real `claude` in a terminal, so every command, skill and shortcut works |
| Projects | sessions belong to the folder the window has open | every project is on the left in one window, each with its own sessions and pane layout |
| Who needs you | a coloured dot on a tab, and a Needs input filter in the sessions list | a needs you / working / finished word on every session in every project, plus a Windows notification and a taskbar flash |
| Usage | `/usage` shows plan bars computed from the sessions on this machine | five-hour and seven-day limits for each account at once, read from the status line |
| Editing code | yes: diffs, file mentions, git | no; keep your editor for that |

You can also run `claude` in VS Code's own terminal to get the full command set, but then you
have plain terminal tabs again, with no account per session and nothing telling you which one
is waiting. The VS Code column comes from the extension's documentation
([code.claude.com/docs/en/vs-code](https://code.claude.com/docs/en/vs-code)), read on
2026-11-08; the extension changes often, so check it there.

Anthropic also has a Claude Code desktop app for Windows, macOS and Linux (beta), with a session
sidebar, SSH sessions and one usage ring for the account you are signed in to. Its documentation
([code.claude.com/docs/en/desktop](https://code.claude.com/docs/en/desktop), read on 2026-11-08)
does not mention a second account. If you use one account and want diffs beside the chat, use
that app. Desk is for running several accounts at once and watching their limits side by side.

## Projects on the left

The sidebar holds every project you work in, each as its own section, so one window covers all
of them.

![Three projects in the sidebar, each session with its state and the last thing asked of it: two working, one needs you, one finished, one idle, and api open in three panes](docs/img/overview-1600.png)

- **Where projects come from.** Desk finds your projects folder (`~\Projects` and a few usual
  names, or `DESK_PROJECTS`). A project gets a section once it has a session or you add it. **All folders**
  at the bottom lists the rest of that folder, File > Open folder adds any folder on the PC, and
  File > New project makes a new folder and opens it.
- **A section per project.** The header shows the project's name, how many sessions it has, a
  badge with how many need you, and a + that starts a new session there. The arrow folds it
  away. Claude sessions started in that folder outside Desk are listed too, marked "not Desk".
- **Sessions under it.** Each row has its account number, a state (working, needs you,
  finished, idle), the last thing you asked it, and Resume or Stop. Finished means the turn
  ended and you have not started the next one; a turn whose shells still run in the background
  counts as working. Both come from files Claude Code already
  writes, so they cost no tokens.
- **Its own panes.** Clicking a project shows that project's tabs and panes, one to eight at
  once. Every project keeps its own layout, so switching from `api` to `web` and back puts the
  panes where you left them.
- **Your order.** Drag a project up or down, or a session within its project, and the order
  is saved. Alt+Up and Alt+Down do the same from the keyboard.
- **Stack view.** The Stack button (Ctrl+Shift+S) swaps the project's grid for one column of
  panes, up to eight, holding sessions from any project. Clicking a session on the left adds
  it, and the stack keeps the sidebar's order. Turning it off brings the project grid back.
- **More than one machine.** With a remote machine set up, its projects sit in their own
  section under the PC's.

Ctrl+P jumps to any project or session by name, and Ctrl+B hides the sidebar when you want the
room. The picture above shows three projects (`api`, `docs`, `web`) with `api` open in three
shell panes. `api-1a` and `web-3a` are working, `api-2a` needs you, `docs-2a` has finished
and `web-1a` is idle; the badges on `api` and `docs` count the ones waiting on you.

## Usage limits

The Usage page (the gauge in the activity bar, or View > Usage) shows every account's
five-hour and seven-day limits side by side, with when each resets, then each live Claude
session on that account with its model and how full its context is. The numbers come from
the status line Desk gives its own sessions, so reading them costs no tokens. Accounts that
pay by API key show cost this month instead.

![Usage page: three accounts with five-hour and seven-day limits, and five sessions with model and context](docs/img/usage-1600.png)

## How it works

```mermaid
flowchart LR
  W[Desk window] --> R[renderer: panes, tabs, sidebar]
  R -- IPC --> M[main process]
  M --> P[node-pty]
  P --> C[claude.exe or pwsh]
  C -- status line --> U[usage per account]
  REG[Claude Code session registry] --> M
  U --> M
  M -- snapshot when it changes --> R
```

Each session is a node-pty child of the main process. The renderer draws it with xterm.js.
Desk reads Claude Code's own session registry to know which sessions are alive and what they
are called, and a small status line script it gives its own sessions to read usage. Nothing
goes through a server.

<details>
<summary><b>Accounts</b></summary>

Each account gets its own Claude Code config folder (`CLAUDE_CONFIG_DIR`), so logins, history
and settings stay apart. A new account's folder lives in Desk's data folder, or you can point
it at a config folder you already have.

Sign in runs Claude Code's own login in a pane, with that account's folder. Desk never sees,
reads or stores your token; Claude Code keeps it in that folder like it always does.

A new account shares your skills, agents, commands, plugins and `CLAUDE.md` with the main
account through directory junctions, so you keep one copy. Junctions need no admin rights.

The account chip left of + session says which account new sessions start as. Click it for
every account with its limits: click a row to make it the default, or its + session button to
start a session as that account straight away.

</details>

<details>
<summary><b>Context and tokens</b></summary>

Desk can add a line to each session's system prompt. It is off by default.

| Setting | What Desk adds | About |
| --- | --- | --- |
| Nothing | nothing | 0 tokens |
| Name | "You are <name> in Claude Desk, working in <project>." | 12 tokens |
| Name and team | the name line plus the other sessions in the project | 26 tokens with 2 peers |

Token counts are characters divided by four, measured from the arguments Desk builds. When a
session is resumed after Desk was closed in the middle of a turn, an optional one-line note
(about 24 tokens) tells Claude to carry on. That is off by default too.

Usage limits (five-hour and seven-day, or cost this month for API-key accounts) come from the
status line Desk gives its own sessions, so they cost no tokens and make no network calls. If
an account already has its own `statusLine`, Desk leaves it alone and shows no usage for it.

</details>

<details>
<summary><b>Windows</b></summary>

File, New window opens a second window on the project you are in, with as many panes as the
window you opened it from, all empty, so eight chats here and eight more there is one click.
Each window keeps its own projects, panes
and layout, and Desk reopens them all at their saved size on the next start.

A session shows in one window at a time, and only that window's tab row lists it; the sidebar
lists every session and marks the ones open in another window. Move pane to a new window
(Ctrl+Shift+M) takes the focused pane out; the process keeps running and its output carries
on in the new window. The old window's sidebar marks it "in window 2". Closing a window that is not the last one only closes the
window. Closing the last one stops the sessions, as before.

</details>

<details>
<summary><b>Memory</b></summary>

Measured on Windows 11 with the build in this repo:

| | Private memory | Working set |
| --- | --- | --- |
| Desk idle, no sessions | about 200 MB | about 510 MB |
| Each extra window | about 45-50 MB | about 124 MB |
| Each Claude session (Windows process list) | 762-1,107 MB | 354-490 MB |

The sessions are what fill memory, not Desk. On one Desk running seven Claude sessions, Desk's
own processes were 479 of 3,771 MB working set (13%) and the Claude sessions 2,903 MB. The main
process grows about 11 MB per shell. By default Desk starts only the sessions that were in the
panes of the project you were last on; the rest show a Resume button. A pane hidden for a
minute drops its terminal buffer and gets the last 128 KB back when shown again. Software
painting in Settings drops the GPU process, about 100 MB.

Rewriting Desk in Rust would not change this much. Claude Code is its own program and stays
the same size. Tauri still draws with a Chromium (WebView2), so it would save an estimated
0-150 MB; a native UI an estimated 330-430 MB, about a tenth. Closing a session you are not
using saves 354-490 MB each.

</details>

## Use it

### Install

You need Windows 10 or 11 and Claude Code installed, so that `claude` works in a terminal.
Desk finds `claude.exe` on its own, or you point it there in Settings. PowerShell 7 is used
for plain shells when it is installed; Windows PowerShell is the fallback.

Download `Claude-Desk-Setup-<version>.exe` from
[Releases](https://github.com/1oNN/claude_desk/releases) and run it. The installer is not code
signed yet, so SmartScreen will say it does not recognise the app. Click "More info", then
"Run anyway". It installs for your user only and needs no admin rights.

Or run it from source (Node.js 20 or newer; node-pty ships a prebuilt Windows binary, so no
compiler is needed):

```
git clone https://github.com/1oNN/claude_desk.git
cd claude_desk
npm ci
npm start
```

`start-desk.cmd` does the same and installs the dependencies on its first run. Only one copy
runs at a time; a second launch brings the first one forward.

### First run

Setup is a full window with four steps on the left. Every step can be skipped and changed
later in Settings.

| | |
| --- | --- |
| ![Setup, check](docs/img/setup-check.png) | ![Setup, accounts](docs/img/setup-accounts.png) |
| ![Setup, look](docs/img/setup-look.png) | ![Setup, context](docs/img/setup-context.png) |

1. **Check.** Whether Claude Code, the shell and your projects folder were found. Desk looks
   for `~\Projects`, `~\projects`, `~\source\repos`, `~\code`, `~\dev` and `~\src`, in that
   order.
2. **Accounts.** Your normal Claude Code login is the first account. Add more with a name and
   a colour.
3. **Look.** Theme, accent, window zoom and terminal font, with a live terminal to preview it.
4. **Context.** How much Desk tells each session about itself, with the token cost of each.

Then the Welcome page opens: start a session or shell, open a recent project, and see what
every session is doing.

![Welcome page](docs/img/welcome-1600.png)

### Menus

The title bar has File, Edit, View, Window and Help. Alt opens them when no terminal has
focus; inside a terminal Alt stays with Claude Code.

| Menu | Holds |
| --- | --- |
| File | new Claude session, new shell, new window, new project, open folder, settings, close window, exit |
| Edit | copy, paste, select all, say one message to the idle Claude sessions in the projects you tick |
| View | command palette, go to, home, projects, needs you, sidebar, panes 1-8, zoom, theme, full screen |
| Window | new window, move pane to a new window or another window, the window list |
| Help | welcome, keys, these docs, release notes, report an issue, the log and the state folder, restart to update when one is ready |

### Closing a session

The power icon in a pane head, or Close session in the pane menu, stops the session and
removes it from Desk. Close and archive transcript, in the pane menu, also moves the
conversation file and the folder beside it into `_archive` in the same folder, named
`YYYY-MM-DD_<name>_<session id>_closed`, and writes the new path to `desk.log`. Nothing is
erased. Both ask twice, and the second check starts on Cancel, so Enter twice closes nothing.
The pane's x only closes the pane and leaves the session running. Shells and remote sessions
have no archive option.

### Keys

Ctrl+/ or F1 shows the full list in the app.

| Key | Does |
| --- | --- |
| Ctrl+K | command palette |
| Ctrl+P | go to a session or project |
| Ctrl+Shift+N, Ctrl+Shift+T | new Claude session, new shell |
| Ctrl+Shift+M | move the focused pane to a new window |
| Ctrl+1 to 8, Ctrl+Shift+1 to 8 | focus a pane, set the number of panes |
| Ctrl+Tab, Ctrl+Shift+Tab | next or previous session in the pane |
| Ctrl+Shift+S | stack view: sessions from every project in one column |
| Ctrl+B, Ctrl+Shift+B | sidebar, whole left panel |
| Ctrl+=, Ctrl+-, Ctrl+0 | zoom the focused terminal |
| Ctrl+Shift+=, Ctrl+Shift+-, Ctrl+Shift+0 | zoom the whole window |
| Ctrl+wheel | zoom whatever is under the pointer |
| Ctrl+, | settings |
| F11 | full screen |
| F2 on a sidebar row, double click a tab | rename a session (the label shows in Desk only; Claude Code keeps its name) |
| Esc | close a menu or the palette, clear the toasts |

Ctrl+C copies when text is selected and otherwise goes to the terminal. Ctrl+V or right click
pastes; right click copies instead when text is selected. Ctrl+click opens a link. In the
sidebar, the arrows move, Enter opens, Right reaches a row's buttons, Alt+Up and
Alt+Down reorder, Delete stops a session and F2 renames it.

### Settings

Settings is a full page with a search box and a list of sections: Accounts, Appearance,
Terminal, Sessions, Context, Attention, Updates, Paths and Keyboard. A changed setting gets a
bar on the left and a reset button.

![Settings](docs/img/settings-1600.png)

### Small windows

A window can be as small as 480 by 360. Under 900 wide the sidebar opens over the panes and
closes when you pick something, and under 640 the menus fold into one button.

| | |
| --- | --- |
| ![Panes at 375 px](docs/img/panes-375.png) | ![Sidebar over the panes](docs/img/sidebar-480.png) |
| ![Usage page at 480 px](docs/img/usage-480.png) | |

## Known issues

| | |
| --- | --- |
| Windows only | The window frame, the shells and the account junctions are Windows code. |
| Unsigned installer | SmartScreen warns on first install until the app is code signed. |
| Mouse in Claude Code | Claude Code turns on mouse reporting, so selecting text in its pane needs Shift held while you drag. Right click pastes rather than opening a menu. |
| Memory | Every Claude session is its own process at 350-490 MB working set, so eight panes of Claude is several GB. Resume on demand is the default for that reason, and the power icon on a pane stops a session you are done with. |

## Settings and data

Settings are saved in `settings.json` in Desk's data folder:

- installed: `%APPDATA%\Claude Desk\`
- from source: `state\` in the repo folder

That folder also holds `accounts.json`, `desk.json` (projects, sessions, windows and layout)
and `desk.log`, which says what Desk did and why. Settings, Paths has buttons that open them.

An environment variable wins over the saved value:

| Variable | Sets |
| --- | --- |
| `DESK_PROJECTS` | the projects folder |
| `DESK_CLAUDE` | the Claude Code executable |
| `DESK_PWSH` | the shell |
| `DESK_STATE_DIR` | the data folder |
| `DESK_NO_UPDATE` | set to 1 to skip the update check |

## Updates

The installed app checks GitHub Releases a little after it starts and every six hours after
that. A new version downloads in the background and installs when you close Desk. When one is
ready a notice says so with a Restart now button, and Help lists Restart to update; if a session
is still working, Desk asks first. Settings, Updates shows your version, has a Check now button
and can turn the check off. A copy run
from source never updates itself; use `git pull`.

## Privacy

Desk has no account, no telemetry and no server. It does not read or store Claude tokens. It
makes two kinds of network connection, and only these:

- the update check against `github.com/1oNN/claude_desk` releases, in the installed app,
  unless you turn it off;
- ssh to a remote machine, only if you set one up (below).

Claude Code itself talks to Anthropic as it always does.

## A remote machine (optional)

Desk can also run sessions on a Linux or macOS machine over ssh, inside tmux, and show them
next to your local ones. You need `ssh` key login, `tmux` and `claude` on that machine. Add
these to `settings.json`:

```json
{
  "remoteHost": "mybox",
  "remoteProjects": "projects",
  "laptopAccounts": [1, 2]
}
```

`remoteHost` is a `Host` entry in your `~\.ssh\config`. `remoteProjects` is a folder under
the remote home. `laptopAccounts` lists the account ids that may run there. Account 1 uses the
remote's own `~/.claude`; any other account gets `~/.claude-desk/accounts/<id>` and signs in
the first time it starts. Host keys are checked against your `known_hosts`.

## Reporting a problem

Open an [issue](https://github.com/1oNN/claude_desk/issues) with what you did, what you
expected and what happened, and attach `desk.log` (Help, Open the log). For a security
problem, see [SECURITY.md](SECURITY.md).

## Source

- `src/main/main.js`: windows, IPC, start queue, updates, close handling.
- `src/main/consts.js`: finds Claude Code, the shell and the projects folder; settings.
- `src/main/accounts.js`: the accounts store, sign-in state, shared setup.
- `src/main/sessions.js`: local sessions as node-pty children.
- `src/main/registry.js`: Claude Code's session registry, liveness, names.
- `src/main/usage.js` and `src/statusline.js`: usage from the status line.
- `src/main/laptop.js`: ssh, tmux and the remote poll.
- `src/main/memory.js`: process-tree memory.
- `src/main/state.js`: `desk.json`, with one record per window.
- `src/renderer/`: title bar and menus, sidebar, tabs and panes, terminals, palette, welcome,
  setup, settings.
- `test/`: `npm test`.

Plain JavaScript with no bundler. Runtime dependencies: Electron, node-pty, xterm and its fit
addon, ssh2 and electron-updater.

## License

MIT, see [LICENSE](LICENSE). Cascadia Mono is under the SIL Open Font License, see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
