# Timers, monitors, and routines

**Status: proposed, 2026-12-06.** The user asked for two kinds of scheduled and event-driven work: inside a session, timers and monitors that have a maximum lifetime and end with the session; and at the gateway, triggers and schedules that last until they are removed, such as collecting the news every day or reacting to a new pull request on GitHub. Everything below that the user did not say is the agent's proposal. It builds on [0003](0003-modules-entries-and-context-tools.md) (the harness runs in the gateway for entries, the core tools) and fills in the routines of the [Stage 5 roadmap](../../.agents/plan/roadmap.md#stage-5-extend-tools-routines-remote-capabilities).

## 1. What the references do

Read on 2026-12-06: the Claude Code source in `.ref/claude-code` (`69593ba`, 2026-06-19), the Codex source in `.ref/codex` (`ee344ca`, 2026-11-15), and Claude Code's [scheduled tasks documentation](https://code.claude.com/docs/en/routines). The other products were read only through third-party guides and announcements found by search on 2026-12-06, so their details are less certain.

| Reference | What it has | What NL takes |
|---|---|---|
| Claude Code, session cron (`CronCreate`, `CronList`, `CronDelete`) | A prompt queued into the session on a five-field cron, one-shot or recurring; jobs live only in the session and end with it; at most 50 jobs; recurring jobs expire after a set age (7 days in the source read, 30 days in the current tool text) and fire one last time; jobs fire only when the session is idle; a deterministic per-job jitter spreads load away from :00 and :30 | Session timers (section 2): same shape, an expiry, firing only between turns, jitter |
| Claude Code, `Monitor` | Runs a script; every line it prints is an event delivered to the session; at most 30 minutes, then re-armed; too many events stop it; the filter must catch failures as well as success | Session monitors (section 2): events as lines, a lifetime, a rate limit |
| Codex, `sleep` | Waits up to 12 hours inside a turn; new input ends the wait early | Not taken: a turn that waits holds the session; in NL the turn ends with `finish` and a timer or monitor wakes the session |
| Claude Code, cloud scheduled tasks (formerly routines) | Saved prompts that run in the cloud as a new session per run ("two PR updates produce two independent sessions"), started by a schedule (cron, one-off; minimum interval one hour), an HTTP `/fire` call with a per-task bearer token, or a GitHub event (pull request, issue, release) with filters; the saved prompt is the run's assignment, while fire text arrives wrapped and labeled untrusted and can never approve anything; hourly caps per task and per account. In a session, the model manages them through `RemoteTrigger`, a deferred tool it loads with tool search, guided by the `/schedule` skill | Routines (section 3): the same three triggers, the same trust rule, caps; a hidden tool to create them (3.1) |
| ChatGPT scheduled tasks | The user picks per task: standalone tasks open a new chat on every run; tasks made in a chat return to that chat and reuse its history, and pause if the chat is deleted. Users ask for more, such as a new chat per day | Both modes (3.2) |
| OpenClaw cron | `isolated` runs a fresh session per run and announces a summary; `main` enqueues an event into the main session for its next heartbeat, with that session's context. Guides recommend isolated for most jobs | Both modes; new each run as the default |
| Manus Scheduled Tasks 2.0, Perplexity Automations | Recurring work continues in the same task, so each run builds on the previous one; a history of runs and what triggered them | The continuing mode, carried on through archives (3.2) |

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
- **Event:** something new at a source: GitHub (pull requests, issues, releases, pushes), a news or blog feed, a device's event, or a generic webhook, each with filters. How the gateway learns of it is section 3.3.
- **Call:** a URL with a per-routine token, shown once and replaceable, for scripts and other services.

**Runs.** A run is a session started or continued from the saved prompt (3.2), and it archives itself when the work is done, as every session does. By default the run is a shared session in the gateway's harness, using the remote tools of the account's online nodes; the user may pin a routine to a node instead, and a run whose node is offline waits for it, up to a limit, and then fails with a notice. Optionally a routine hands its result to an existing session that accepts tasks (UI 4.12) instead of only keeping it in its own session.

**Trust** (T6, T7, as in Claude Code). The saved prompt is the run's assignment, because the user saved it. What the trigger brings (the webhook payload, the call's text) reaches the run wrapped and labeled as untrusted data, and the prompt must say what to do with it. A run never counts as the user's approval: an action that needs approval waits for the user, and the run says so where the user will see it.

**Limits** (E7, product rule 4). Runs per hour per routine and per account, *proposal* 30 and 100 as in Claude Code, with events beyond them dropped and counted; a daily spending limit per routine, low by default; contacting the user respects quiet hours and the limit on proactive contact. Creating a routine from a conversation needs the user's confirmation (3.1).

**Where it shows.** A Routines screen in the desktop main window (and the user site): each routine with its triggers, next run, the last runs that open their sessions, Run now, Pause, and spending. A run's session is marked with its routine and trigger.

### 3.1 Creating routines from a conversation

*(user, 2026-12-06)* The harness has a tool that creates a routine for the user, so the user can say "collect the news for me every morning" in any session. Because it is seldom used, it is a hidden tool: a built-in `routines` toolset (create, list, update, pause and resume, run now, delete) in the catalog, found with `tool_search` and called through `use_tool` (M6), as Claude Code loads `RemoteTrigger` through tool search. The fixed list of tool categories in the system prompt names scheduling, so the model knows to search for it.

- Create, update, and delete show an approval card with the whole routine: prompt, triggers, session mode, where it runs, and its spending limit (T7, reserved decision 7). Listing, pausing, and running now need no approval.
- The saved prompt must stand on its own, since a run starts without the conversation that made it; the tool's description says so.
- *Proposal:* a session started by a routine cannot create routines, so that a routine cannot multiply itself (E7).
- The timers and monitors of section 2 are hidden the same way, in the `timers` and `monitors` toolsets.

### 3.2 New session each run, or one session reused

*(user, 2026-12-06)* The user chooses per routine:

- **New each run**, the default *(user, 2026-12-06)*. Every run starts a new session from the saved prompt. The runs are independent, and a run knows earlier ones only through memory (S3) and the archive. This suits a review of each pull request, and matches Claude Code and OpenClaw.
- **One session, reused** *(user, 2026-12-06)*. The first run creates the routine's session, and every later run is appended to it, so it knows what earlier runs found, as in ChatGPT's tasks made in a chat, Manus, and Perplexity. This suits a daily news digest that should not repeat yesterday's. Sessions here are short-lived too (S5): when the previous run's session has archived itself since, the next run carries it on from its archive summary, which keeps the context small and needs no cache that has long expired. The routine's screen shows the line as one history.

In either mode, runs of one routine never overlap: a firing that arrives while a run is still going waits for it, and firings beyond the routine's limit are dropped and counted.

### 3.3 How triggers fire

*Proposal, 2026-12-06.* The user named this the hardest part. A gateway may be self-hosted behind a home router, and its listeners bind to loopback by default (T5), so the outside world often cannot call it, while a webhook needs exactly that. And a trigger fires on its own, so a careless one spends money unseen. The design rests on four rules.

**1. The gateway decides, the model does not.** Watching, filtering, and deduplicating are plain gateway code with no model call. A trigger costs no tokens until an event matches; filters are declarative (a field, an operator, a value) and never user code (T8). Whether an item is interesting beyond what filters can say is for the run to judge, and a run may end silently (M5).

**2. Every source can be pulled; push is an addition.**

| Way | Works when | How |
|---|---|---|
| Clock | Always | The gateway's scheduler |
| Pull | The gateway can reach the source; nothing needs to reach the gateway | The gateway polls with conditional requests: GitHub's REST API with `If-None-Match`, where an authorized request answered `304` does not count against the rate limit, at least the interval GitHub's `x-poll-interval` asks for ([GitHub's REST best practices](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api), read 2026-12-06); feeds (RSS, Atom, JSON Feed) with `ETag` and `Last-Modified`. *Proposal:* every 5 minutes for GitHub, 15 for feeds, and never more often than a source asks |
| Push | The operator has given the user listener a public HTTPS origin (0002) | A webhook to `/hooks/<routine>/<trigger>` on the user listener; GitHub's `X-Hub-Signature-256` or a generic HMAC with the trigger's secret is checked before anything else, the gateway answers within GitHub's 10 seconds and works afterwards ([GitHub's webhook best practices](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks)) |
| Devices | A node or entry is online | Its events (a button, a sensor, something a desktop sees on the local network) travel up the connection it already holds (`nl-link`), so nothing has to reach in |

A pushed source is still pulled now and then, *proposal* hourly, to catch deliveries lost while the gateway was down; GitHub's documentation leaves redelivery after an outage to the receiver. So push brings speed, and pull keeps it correct. Every self-hosted agent that was read meets the same wall: n8n needs a public base URL or a tunnel for webhooks and falls back to polling behind a VPN, and OpenClaw's Gmail trigger needs a public endpoint through Tailscale Funnel. NL does not hard-wire a relay or tunnel service (E6); an operator who wants push gives the gateway a public origin, and the Routines screen says which way each trigger uses ("Checked every 5 minutes: this gateway cannot be reached from the internet").

**3. Each event fires at most once.** An event is recorded at the gateway (PostgreSQL, E4) under a key from its source, such as GitHub's `X-GitHub-Delivery` or the item's id with the repository, so a redelivery, a poll that sees it again, or both ways finding it fire one run. Each pulled source keeps a cursor. Due schedules and pending events are claimed in a transaction (`FOR UPDATE SKIP LOCKED`), so several gateway instances fire a routine once (the Stage 5 exit criterion).

**4. Events are made small and grouped.**

- The run receives a short normalized event (for a pull request: repository, number, title, author, branches, labels, link), wrapped as untrusted data, rather than a GitHub payload of many kilobytes; the run fetches more with its tools if it needs it.
- *Proposal:* a trigger can collect events over a window and fire once with all of them, for instance new pull requests at most once an hour, which turns a busy repository into one run instead of dozens.
- Beyond the routine's hourly limit, events are dropped and counted, never queued without bound.

**Credentials.** A source that needs an account (a GitHub token with read access to the repositories) is a connection of the user's, stored in the gateway's vault (T3): usable, never shown again, and removed with the account. For push from GitHub, *proposal:* the gateway shows the webhook URL and secret for the user to add to the repository; it registers the hook itself through the API only when the token is allowed to. A GitHub App per deployment is left for later, since each operator would have to register their own.

**When something goes wrong.**

- The gateway was down when a schedule came due: on its return it fires once if the run is less than one interval late, and otherwise records the run as missed; it never fires every missed time in a row.
- A source keeps failing (a revoked token, a deleted repository): after a few attempts the trigger pauses and the user is told.
- Schedules are kept with an IANA time zone, and a time that daylight saving skips or repeats fires once.

## 4. Where it lands

- Stage 3: timers, with the harness. Monitors on the built-in shell and file sources come with those toolsets.
- Stage 5: routines (schedules, pulled sources, webhooks, device events, calls), monitors on remote sources, and the Routines screen; this replaces the roadmap's "routines as data" with this design.
- Stage 2 needs nothing new, but the gateway's public listener must be able to receive webhooks later (an unauthenticated route that checks a signature, T5).

## 5. For approval

1. Session timers: firing only between turns, a 24-hour maximum age, one-minute minimum repeat, 20 per session, and a pending timer keeping the session from archiving.
2. Session monitors: sources from toolsets, a 1-hour lifetime, and a running monitor keeping the session from archiving.
3. Timers and monitors as built-in toolsets, not core tools, and no sleep tool.
4. Routines as described in section 3, running by default as shared sessions in the gateway's harness, with a one-hour minimum schedule and Claude Code's caps as starting limits.
5. The hidden `routines` toolset (3.1): approval for create, update, and delete, and no routines created by a routine's own run.
6. Reusing one session through archive summaries (3.2); the two modes and the default were settled by the user on 2026-12-06.
7. How triggers fire (3.3): no model call before an event matches, pull for every source with push as an addition and pull as its check, one firing per event, small and grouped events, the user's connections in the vault, and webhooks the user adds by hand unless the token may register them.
8. The names: timer (定时器), monitor (监视器), routine (例行任务).
