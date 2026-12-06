# Timers, monitors, and routines

**Status: proposed, 2026-12-06.** The user asked for two kinds of scheduled and event-driven work: inside a session, timers and monitors that have a maximum lifetime and end with the session; and at the gateway, triggers and schedules that last until they are removed, such as collecting the news every day or reacting to a new pull request on GitHub. Everything below that the user did not say is the agent's proposal. It builds on [0003](0003-modules-entries-and-context-tools.md) (the harness runs in the gateway for entries, the core tools) and fills in the routines of the [Stage 5 roadmap](../../.agents/plan/roadmap.md#stage-5-extend-tools-routines-remote-capabilities).

## 1. What the references do

Read on 2026-12-06: the Claude Code source in `.ref/claude-code` (`69593ba`, 2026-06-19), the Codex source in `.ref/codex` (`ee344ca`, 2026-11-15), and Claude Code's [scheduled tasks documentation](https://code.claude.com/docs/en/routines).

| Reference | What it has | What NL takes |
|---|---|---|
| Claude Code, session cron (`CronCreate`, `CronList`, `CronDelete`) | A prompt queued into the session on a five-field cron, one-shot or recurring; jobs live only in the session and end with it; at most 50 jobs; recurring jobs expire after a set age (7 days in the source read, 30 days in the current tool text) and fire one last time; jobs fire only when the session is idle; a deterministic per-job jitter spreads load away from :00 and :30 | Session timers (section 2): same shape, an expiry, firing only between turns, jitter |
| Claude Code, `Monitor` | Runs a script; every line it prints is an event delivered to the session; at most 30 minutes, then re-armed; too many events stop it; the filter must catch failures as well as success | Session monitors (section 2): events as lines, a lifetime, a rate limit |
| Codex, `sleep` | Waits up to 12 hours inside a turn; new input ends the wait early | Not taken: a turn that waits holds the session; in NL the turn ends with `finish` and a timer or monitor wakes the session |
| Claude Code, cloud scheduled tasks (formerly routines) | Saved prompts that run in the cloud as a new session per run, started by a schedule (cron, one-off; minimum interval one hour), an HTTP `/fire` call with a per-task bearer token, or a GitHub event (pull request, issue, release) with filters; the saved prompt is the run's assignment, while fire text arrives wrapped and labeled untrusted and can never approve anything; hourly caps per task and per account | Routines (section 3): the same three triggers, a new session per run, the same trust rule, caps |

## 2. In a session: timers and monitors

Both belong to the session that made them: they appear in its record, the user sees them on the session, and ending or archiving the session cancels them.

**Timers.** The model sets a timer with a prompt and a time: once at a moment or after a delay, or repeating on a cron expression. When it fires, the harness appends the prompt to the session as a notice (M2) and starts a turn.

- Fires only between turns; a timer due during a turn waits for the turn to end.
- **Lifetime:** a timer ends when it has fired for the last time or when it reaches its maximum age, *proposal* 24 hours, whichever comes first; a repeating one fires one last time at its maximum age and says so. Work that should outlive that is a routine (section 3).
- Repeats at most every minute; at most 20 timers per session; a per-timer jitter of a few seconds to minutes, as Claude Code does.
- A session with a pending timer is not idle, so it is not archived (UI note, 4.11) while the timer runs.
- Each firing is a request. When the time since the session's last request will exceed the cache's safe idle time ([0003](0003-modules-entries-and-context-tools.md), 4.7), the tool's result says the next firing will read the context uncached, so the model can choose a shorter interval or a routine.

**Monitors.** The model starts a monitor on a watchable source; each event becomes a notice in the session and wakes it if it is idle.

- Sources come from toolsets: on a node with the shell toolset, the lines a command prints; a file or folder that changes; and any toolset that declares a watchable source (a device's sensor, an entry's button). A source on another node is watched there and its events travel through the gateway (S8).
- **Lifetime:** *proposal* at most 1 hour, then it stops and the session is told; the model starts it again if it still needs it.
- Events are untrusted data (T6), batched when they arrive close together, and a monitor that sends too many is stopped.
- A session with a running monitor is not idle.

**Tools.** *Proposal:* a built-in `timers` toolset (set, list, cancel) and a `monitors` toolset (start, list, stop), found with `tool_search` and called through `use_tool` (M6), so the core tool list stays as it is. There is no sleep tool: the turn ends with `finish`, and a timer or monitor wakes the session.

## 3. At the gateway: routines

A **routine** is a saved prompt with one or more triggers, kept at the gateway for the account until the user removes it. It runs whether or not any device is on, and once per account however many nodes are running.

**Triggers.**

- **Schedule:** a cron expression in the user's time zone, or one moment. *Proposal:* the minimum interval is one hour, as in Claude Code's cloud tasks.
- **Event:** a webhook the gateway receives. GitHub first: pull requests, issues, releases, and pushes, each with filters (author, title, branches, labels, draft, merged; equals, contains, matches). The gateway checks GitHub's signature with the routine's secret. Other sources are generic webhooks with a per-routine secret. A gateway that GitHub cannot reach polls GitHub instead, *proposal* every 5 minutes.
- **Call:** a URL with a per-routine token, shown once and replaceable, for scripts and other services.

**Runs.** Each firing starts a new session from the saved prompt, which archives itself when the work is done, as every session does. By default the run is a shared session in the gateway's harness, using the remote tools of the account's online nodes; the user may pin a routine to a node instead, and a run whose node is offline waits for it, up to a limit, and then fails with a notice. Optionally a routine hands its result to an existing session that accepts tasks (UI 4.12) instead of only keeping it in its own session.

**Trust** (T6, T7, as in Claude Code). The saved prompt is the run's assignment, because the user saved it. What the trigger brings (the webhook payload, the call's text) reaches the run wrapped and labeled as untrusted data, and the prompt must say what to do with it. A run never counts as the user's approval: an action that needs approval waits for the user, and the run says so where the user will see it.

**Limits** (E7, product rule 4). Runs per hour per routine and per account, *proposal* 30 and 100 as in Claude Code, with events beyond them dropped and counted; a daily spending limit per routine, low by default; contacting the user respects quiet hours and the limit on proactive contact. Creating a routine from a conversation, through a `routines` toolset, needs the user's confirmation, because a routine spends money on its own (reserved decision 7).

**Where it shows.** A Routines screen in the desktop main window (and the user site): each routine with its triggers, next run, the last runs that open their sessions, Run now, Pause, and spending. A run's session is marked with its routine and trigger.

## 4. Where it lands

- Stage 3: timers, with the harness. Monitors on the built-in shell and file sources come with those toolsets.
- Stage 5: routines (schedules, GitHub and generic webhooks, calls), monitors on remote sources, and the Routines screen; this replaces the roadmap's "routines as data" with this design.
- Stage 2 needs nothing new, but the gateway's public listener must be able to receive webhooks later (an unauthenticated route that checks a signature, T5).

## 5. For approval

1. Session timers: firing only between turns, a 24-hour maximum age, one-minute minimum repeat, 20 per session, and a pending timer keeping the session from archiving.
2. Session monitors: sources from toolsets, a 1-hour lifetime, and a running monitor keeping the session from archiving.
3. Timers and monitors as built-in toolsets, not core tools, and no sleep tool.
4. Routines as described in section 3, running by default as shared sessions in the gateway's harness, with a one-hour minimum schedule, GitHub events by webhook with polling as the fallback, and Claude Code's caps as starting limits.
5. The names: timer (定时器), monitor (监视器), routine (例行任务).
