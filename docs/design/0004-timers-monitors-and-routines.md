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

*Proposal, 2026-12-06.* The user named this the hardest part: one gateway carries the triggers of a great many accounts, and simple periodic polling, a loop that wakes every so often to look for due work, both fires late and keeps the server busy when nothing is due. So nothing here wakes up to look. Time is held by timers that sleep until the next firing, outside events arrive by push wherever a source can push, and the work done is proportional to what fires, never to how many triggers exist. All of it runs on PostgreSQL and Redis alone (E4), from one process on the small server to many instances of the same binary.

**What the references do** (read 2026-12-06):

| Reference | How it fires | What NL takes |
|---|---|---|
| sub2api (`.ref/sub2api`, `6679025`), the operator's scheduled reports | A one-minute tick checks the cron expressions, under a Redis leader lock; a go-zero timing wheel ticks every second, even when empty | Adequate for a few operator jobs; this is the polling NL avoids |
| Kafka's request purgatory ([Confluent](https://www.confluent.io/blog/apache-kafka-purgatory-hierarchical-timing-wheels/)) | Hierarchical timing wheels: insert and cancel in constant time, and the thread wakes only when a bucket of timers is due, never on an empty tick | The timer structure |
| Airbnb's Dynein ([post](https://medium.com/airbnb-engineering/dynein-building-a-distributed-delayed-job-queueing-system-93ab10f05f99)), Dropbox's ATF ([post](https://dropbox.tech/infrastructure/asynchronous-task-scheduling-at-dropbox)) | Jobs spread over partitions that scheduler instances divide among themselves; the next time is stored with each job; at-least-once delivery with at most one copy running; Dynein's instances query for overdue jobs on every tick | Partitions, the stored next time, idempotent firing; not the tick |
| AWS EventBridge Scheduler ([flexible time windows](https://docs.aws.amazon.com/scheduler/latest/UserGuide/managing-schedule-flexible-time-windows.html)), Claude Code's session cron | A schedule may run anywhere in a window the user allows, which disperses invocations; Claude Code offsets each job by a fixed jitter | Spreading the firings set for one moment |
| Zapier ([triggers](https://docs.zapier.com/integrations/build/trigger), [deduplication](https://docs.zapier.com/integrations/build/deduplication)) | REST hooks, which subscribe a webhook through the source's API, or polling every 1 to 15 minutes by plan, deduplicated by item id within each Zap | Subscribing push through the source's API; polling as the last resort; deduplicating once per source instead of per trigger |
| WebSub ([W3C Recommendation](https://www.w3.org/TR/websub/)) | A feed names a hub; the subscriber registers a callback with a lease it must renew; the hub posts new content signed with the subscriber's secret | Push for feeds that offer it |
| PostgreSQL `NOTIFY` ([docs](https://www.postgresql.org/docs/current/sql-notify.html), [Recall.ai](https://www.recall.ai/blog/postgres-listen-notify-does-not-scale)) | Delivered to listeners at commit; identical payloads in one transaction fold into one; a commit that notified took a lock across the whole database, which serialized such commits under tens of thousands of writers until it was fixed upstream | A wake-up for rare changes, never one per event |

**The path of an event.** Source → intake → match → firing → run admission → run. Every step is woken by the step before it, and every step is bounded on its own.

**1. Time: a timer per partition, never a scan.**

- Routines are hashed into a fixed number of partitions, *proposal* 1024. Gateway instances divide the partitions by PostgreSQL session advisory locks, held on one dedicated connection: when an instance dies, its connection ends, its locks are released, and the others take its partitions over, with no lease timing to tune. On the small server one instance holds them all. The connection that holds the locks bypasses a transaction pooler.
- Each routine's next firing time is stored with it (`next_fire_at`, indexed). The owner of a partition holds the firings due within a horizon, *proposal* the next hour, in a hierarchical timing wheel in memory (tokio's timer is one), and the process sleeps until the earliest is due. Loading the next stretch of the horizon is one indexed range query per partition: work proportional to what is due, never to how many routines exist.
- A change reaches the owner at once: creating, changing, pausing, or deleting a routine commits with a `NOTIFY` naming its partition, and the owner updates its wheel. Changes are rare beside firings, so the notifying commits stay few. If the listening connection drops, the owner reloads its horizon when it reconnects, so a lost notification cannot lose a firing.
- A firing writes in one transaction: the firing itself, under a unique key of routine, trigger, and scheduled time, so that two owners during a takeover still write one; the routine's next `next_fire_at`; and the run request (a transactional outbox). The firings due in one instant go in one transaction.
- **Spreading.** Each routine gets a fixed offset derived from its id inside its time window, *proposal* up to one minute by default, as Claude Code's jitter does; the user may ask for the exact minute, or a wider window ("some time this morning"), as EventBridge allows. A million routines set for 9:00 become a steady stream rather than one spike.
- **Catch-up.** An instance that takes a partition over, or starts, first fires what is overdue there, found by one indexed query, once each by the missed-run rule below.
- Session timers of sessions that run in the gateway (entries' sessions, shared sessions, routine runs) live in the same wheels; on a desktop, a session's timer is a local timer.

**2. Outside events: push first, and one watch per source, never one per trigger.**

Each kind of source has an adapter that uses the best way the source offers:

1. **Push subscription.** The gateway subscribes through the source's API, as Zapier's REST hooks do: GitHub repository webhooks registered with the user's token, or, on a deployment that registers a GitHub App, the app's one webhook URL, which receives the events of every installation; WebSub for feeds that name a hub, renewing each lease before it lapses; other providers' push APIs as their adapters are added.
2. **A stream**, where the source keeps a connection open (IMAP IDLE, a WebSocket, server-sent events): one connection per source. An idle connection costs memory, not processor time.
3. **Polling**, only where neither exists: conditional requests, so an unchanged source costs one small `304` (which GitHub does not count against its rate limit), at an interval learned from how often the source actually changes and never shorter than it asks, with backoff on errors. Each poll is a timer in the same wheels, so polling brings no loop of its own. The Routines screen says so ("checked about every 20 minutes"), while a pushed source shows as instant.

**Sources are shared; triggers are not.** A source registry is keyed by the canonical source (a feed's URL; a repository and its kind of event) and by whose credential reaches it. Triggers subscribe to sources. A source is watched while at least one active trigger needs it and released when the last one goes: the hook deleted, the WebSub subscription cancelled, the polling stopped. A public feed that ten thousand accounts follow is fetched once; a private repository is watched with its owner's credential and for that account alone (S6).

**Intake is cheap and bounded.** A webhook is routed by the id in its URL, its signature is checked against a secret cached in memory, the raw event is written with its delivery key, and the gateway answers within GitHub's 10 seconds; matching happens after. Size caps and per-source rate limits apply at the door. The account's devices send their events up the connection each already holds (`nl-link`).

**3. Matching by index, never by scan.** An event looks up the triggers subscribed to its source and kind, then evaluates their filters, compiled once, with equality fields indexed so that a popular source checks only the candidates. Patterns use a regular expression engine that guarantees linear time (Rust's `regex`), with a size cap, so no filter can stall the gateway. Each event is recorded once per source under its key (a delivery id, an item id), and each matching trigger gets one firing, unique per trigger and event. No model is called on the way: filters are declarative (a field, an operator, a value) and never user code (T8), so a trigger costs no tokens until it matches, and whether an item is worth more than its filters can say is for the run to judge, which may end silently (M5). The run receives a short normalized event (for a pull request: repository, number, title, author, branches, labels, link), wrapped as untrusted data, rather than the source's payload of many kilobytes.

**4. Firing is cheap; running is metered.** A firing is a row; a run is a model session. Run admission is woken when firings commit (in the same process, or across instances by a Redis message that is only a hint; PostgreSQL holds the truth) and claims run requests with `FOR UPDATE SKIP LOCKED`:

- **Fair across accounts:** requests are taken round-robin by account, with a per-account limit on runs at once, *proposal* 2, so that one account's ten thousand firings never delay another account's one.
- **Within capacity:** a global limit per model binding, from the provider's rate limits and the gateway's capacity; routine runs yield to interactive sessions; the budgets are reserved at admission (0002).
- **Coalescing:** while a routine's run is queued and has not started, new firings of that routine join it instead of making another run, and the run receives them together. A burst becomes one run, by backpressure rather than a fixed window.
- **Shedding:** firings beyond a routine's hourly limit are dropped and counted; a run still queued past its deadline, *proposal* its window plus one hour, is recorded as missed.

**5. Storage that stays small.** Firings, events, and run requests are append-mostly and kept in tables partitioned by time and dropped by age, not deleted row by row, so the queue does not bloat PostgreSQL with dead rows. If a deployment outgrows PostgreSQL as its queue, adding a broker is a reserved decision (E4).

**6. When something fails.**

- An instance dies: its partitions are taken over and their overdue firings caught up (1).
- The gateway was down when a schedule came due: it fires once if the run is less than one interval late, and otherwise records it as missed; it never fires every missed time in a row.
- Webhooks missed while the gateway was down: on its return it asks each pushed source for what changed since that source's last event, and for GitHub hooks it can list the failed deliveries and ask for them again through the REST API.
- PostgreSQL is down: nothing fires and webhooks are answered with an error; Redis is down: runs are not admitted (0002), and firings wait.
- A source keeps failing (a revoked token, a deleted repository): after a few attempts its triggers pause and the user is told.
- Schedules are kept with an IANA time zone, and a time that daylight saving skips or repeats fires once.

**Credentials.** A source that needs an account (a GitHub token for the repositories) is a connection of the user's, stored in the gateway's vault (T3): usable, never shown again, and removed with the account. Where the token cannot manage the repository's hooks, the gateway shows the webhook URL and secret for the user to add.

**Account quotas** bound what one account can make the gateway hold: routines, triggers, watched sources, and polled sources, with numbers set in Stage 5.

**Targets** (*proposal*, measured in Stage 5 and then entered among the roadmap's budgets, E7):

- With nothing due and nothing arriving, the trigger service does no work: no timer fires and no query runs, whatever the number of routines.
- A schedule fires within one second of its spread time, and a webhook's event is matched within one second of its arrival (p99), on the small-server profile holding 100,000 routines.
- A partition taken over after its instance is killed fires its overdue firings within 10 seconds.
- Killing instances while firings are under way loses no firing and duplicates none (an automated test with a fake clock).

## 4. Where it lands

- Stage 3: timers, with the harness. Monitors on the built-in shell and file sources come with those toolsets.
- Stage 5: routines (schedules, webhooks, polled feeds, device events, calls), monitors on remote sources, and the Routines screen; this replaces the roadmap's "routines as data" with this design.
- Stage 2 needs nothing new; the webhook route comes in Stage 5 as a route without a login that checks a signature (T5).

## 5. For approval

1. Session timers: firing only between turns, a 24-hour maximum age, one-minute minimum repeat, 20 per session, and a pending timer keeping the session from archiving.
2. Session monitors: sources from toolsets, a 1-hour lifetime, and a running monitor keeping the session from archiving.
3. Timers and monitors as built-in toolsets, not core tools, and no sleep tool.
4. Routines as described in section 3, running by default as shared sessions in the gateway's harness, with a one-hour minimum schedule and Claude Code's caps as starting limits.
5. The hidden `routines` toolset (3.1): approval for create, update, and delete, and no routines created by a routine's own run.
6. Reusing one session through archive summaries (3.2); the two modes and the default were settled by the user on 2026-12-06.
7. How triggers fire (3.3): timing wheels per partition with advisory-lock ownership and no polling for due work; push subscriptions and streams first, with learned conditional polling only where a source offers neither; one watch per source shared by its triggers; matching by index; fair, coalescing run admission; time-partitioned storage; the targets.
8. The names: timer (定时器), monitor (监视器), routine (例行任务).
