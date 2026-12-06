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

**Session monitors.** The model starts a session monitor on a watchable source; each event becomes a notice in the session and wakes it if it is idle. (The monitors of 3.4 are another thing: long-lived, on monitor nodes, feeding routines.)

- Sources come from toolsets: on a node with the shell toolset, the lines a command prints; a file or folder that changes; and any toolset that declares a watchable source (a device's sensor, an entry's button). A source on another node is watched there and its events travel through the gateway (S8).
- **Lifetime:** *proposal* at most 1 hour, then it stops and the session is told; the model starts it again if it still needs it.
- Events are untrusted data (T6), batched when they arrive close together, and a monitor that sends too many is stopped.
- A session with a running monitor is not idle.

**Tools.** *Proposal:* a built-in `timers` toolset (set, list, cancel) and a `monitors` toolset (start, list, stop), found with `tool_search` and called through `use_tool` (M6), so the core tool list stays as it is. There is no sleep tool: the turn ends with `finish`, and a timer or monitor wakes the session.

## 3. At the gateway: routines

A **routine** is a saved prompt with one or more triggers, kept at the gateway for the account until the user removes it. It runs whether or not any device is on, and once per account however many nodes are running.

**Triggers.**

- **Schedule:** a cron expression in the user's time zone, or one moment. *Proposal:* the minimum interval is one hour, as in Claude Code's cloud tasks.
- **Webhook** *(user, 2026-12-06: event triggers are webhooks only)*: a URL with its secret or token, shown once and replaceable, with filters. A source that pushes calls it (GitHub's pull requests, issues, releases, and pushes; any service with webhooks), as can a script, or a monitor watching a source that cannot push (3.4).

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

*Proposal, 2026-12-06.* The user named this the hardest part: one gateway carries the triggers of a great many accounts, and simple periodic polling, a loop that wakes every so often to look for due work, both fires late and keeps the server busy when nothing is due. So nothing here wakes up to look. Time is held by timers that sleep until the next firing, outside events reach the gateway only as webhooks, and whatever must be watched is watched by monitors on other machines (3.4), so the work done is proportional to what fires, never to how many triggers exist. All of it runs on PostgreSQL and Redis alone (E4), from one process on the small server to many instances of the same binary.

**What the references do** (read 2026-12-06):

| Reference | How it fires | What NL takes |
|---|---|---|
| sub2api (`.ref/sub2api`, `6679025`), the operator's scheduled reports | A one-minute tick checks the cron expressions, under a Redis leader lock; a go-zero timing wheel ticks every second, even when empty | Adequate for a few operator jobs; this is the polling NL avoids |
| Kafka's request purgatory ([Confluent](https://www.confluent.io/blog/apache-kafka-purgatory-hierarchical-timing-wheels/)) | Hierarchical timing wheels: insert and cancel in constant time, and the thread wakes only when a bucket of timers is due, never on an empty tick | The timer structure |
| Airbnb's Dynein ([post](https://medium.com/airbnb-engineering/dynein-building-a-distributed-delayed-job-queueing-system-93ab10f05f99)), Dropbox's ATF ([post](https://dropbox.tech/infrastructure/asynchronous-task-scheduling-at-dropbox)) | Jobs spread over partitions that scheduler instances divide among themselves; the next time is stored with each job; at-least-once delivery with at most one copy running; Dynein's instances query for overdue jobs on every tick | Partitions, the stored next time, idempotent firing; not the tick |
| AWS EventBridge Scheduler ([flexible time windows](https://docs.aws.amazon.com/scheduler/latest/UserGuide/managing-schedule-flexible-time-windows.html)), Claude Code's session cron | A schedule may run anywhere in a window the user allows, which disperses invocations; Claude Code offsets each job by a fixed jitter | Spreading the firings set for one moment |
| Zapier ([triggers](https://docs.zapier.com/integrations/build/trigger), [deduplication](https://docs.zapier.com/integrations/build/deduplication)) | REST hooks, which subscribe a webhook through the source's API, or polling every 1 to 15 minutes by plan, deduplicated by item id within each Zap | Push through the source's API; polling only in monitors (3.4), as the last resort; deduplicating once per source instead of per trigger |
| WebSub ([W3C Recommendation](https://www.w3.org/TR/websub/)) | A feed names a hub; the subscriber registers a callback with a lease it must renew; the hub posts new content signed with the subscriber's secret | Monitors subscribe to hubs where feeds name one (3.4) |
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

**2. Outside events: webhooks only** *(user, 2026-12-06)*. The gateway never watches a source: it does not poll, hold a stream, or subscribe to a hub. Events reach it only as webhook calls, from three kinds of caller:

- a source that pushes by itself: GitHub's repository webhooks, or, on a deployment that registers a GitHub App, the app's one webhook URL, which receives the events of every installation; any service that can call a URL;
- a script or another service calling a routine's URL with its token;
- a monitor (3.4), which watches a source that cannot push and calls the gateway when something changes there.

**Sources are shared; triggers are not.** The gateway keeps a source registry keyed by the canonical source (a repository and its kind of event; a feed's URL) and by whose credential reaches it, and triggers subscribe to sources. One event of a source fans out to every trigger subscribed to it: a public feed that ten thousand accounts follow arrives once and fires their ten thousand triggers, while a private repository's events reach its own account alone (S6). A source is kept while at least one active trigger needs it; when the last goes, its webhook is removed or its monitor released.

**Intake is cheap and bounded.** A webhook is routed by the id in its URL, its signature is checked against a secret cached in memory, the raw event is written with its key, and the gateway answers within GitHub's 10 seconds; matching happens after. Size caps and per-source and per-account rate limits apply at the door, so an event costs the gateway one verified insert.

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
- Webhooks missed while the gateway was down: monitors keep their events until the gateway acknowledges them (3.4); for GitHub's hooks the gateway, on its return, asks GitHub once for the deliveries that failed and has them sent again (GitHub's REST API lists and redelivers them).
- PostgreSQL is down: nothing fires and webhooks are answered with an error; Redis is down: runs are not admitted (0002), and firings wait.
- A source keeps failing (a revoked token, a deleted repository): after a few attempts its triggers pause and the user is told.
- Schedules are kept with an IANA time zone, and a time that daylight saving skips or repeats fires once.

**Credentials.** A source that needs an account (a GitHub token for the repositories) is a connection of the user's, stored in the gateway's vault (T3): usable, never shown again, and removed with the account. The gateway calls the source with it only to register the webhook when a trigger is made and to ask for missed deliveries after an outage; where the token cannot manage the repository's hooks, the gateway shows the webhook URL and secret for the user to add.

**Account quotas** bound what one account can make the gateway hold: routines, triggers, webhook events per hour, and monitors (3.4), with numbers set in Stage 5.

**Targets** (*proposal*, measured in Stage 5 and then entered among the roadmap's budgets, E7):

- With nothing due and nothing arriving, the trigger service does no work: no timer fires and no query runs, whatever the number of routines.
- A schedule fires within one second of its spread time, and a webhook's event is matched within one second of its arrival (p99), on the small-server profile holding 100,000 routines.
- A partition taken over after its instance is killed fires its overdue firings within 10 seconds.
- Killing instances while firings are under way loses no firing and duplicates none (an automated test with a fake clock).

### 3.4 Monitors on monitor nodes

*(user, 2026-12-06)* Whatever has to be watched is watched away from the gateway, by **monitors** running on **monitor nodes**, which report what they see by calling the gateway's webhooks. The watching load falls on machines that can be added as needed, not on the gateway's server, and because the watching is distributed and metered, an operator can price it instead of giving server time away.

**What the references do** (read 2026-12-06):

| Service | What it does | Priced by |
|---|---|---|
| Superfeedr ([subscribers](https://superfeedr.com/subscriber)) | Watches feeds for its subscribers, through a feed's hub where it has one and otherwise by polling, up to every minute for busy feeds, and pushes new entries to the subscriber's webhook | The peak number of feeds in each 30 days; the first 10 free, and cheaper per feed at volume |
| UptimeRobot ([pricing](https://uptimerobot.com/pricing.md)) | Checks endpoints from its own network of probes | The number of monitors and the check interval: 50 at 5 minutes free; 60, 30, and 15 seconds on paid plans |
| Zapier ([how triggers work](https://help.zapier.com/hc/en-us/articles/8496244568589-How-Zap-triggers-work)) | Polls the apps that cannot push | The interval, 1 to 15 minutes, set by plan |
| changedetection.io ([source](https://github.com/dgtlmoon/changedetection.io)) | Watches web pages and notifies through webhooks among other channels; self-hosted for free, or hosted | Hosted plans by number of watches |

All of them price the same two things: how many sources are watched, and how often. Those are what NL meters.

**Monitor nodes.** The `nl-node` binary in its monitor role: no harness and no model, only monitors, a timing wheel, and an HTTP client, light enough for a small rented server or a machine at home. Two kinds:

- **Shared monitor nodes**, run by the operator, serve every account of the gateway. The host CLI enrolls one (`nl-gateway monitor add`) and gives it a monitor credential that allows only this: receiving the monitors assigned to it, posting their events, and reporting their usage. It reaches no account's data, no model, and no key. *Proposal; the credential and what it allows is reserved decision 1.*
- **An account's own nodes** (a desktop, a home server) may run monitors for that account alone, under their existing credential with that grant added. They cost the operator nothing, and they reach what only they can reach: the local network, or a site where the user is signed in on that machine. They watch only while online, and the Routines screen says so.

**Assignment is pushed.** A monitor is data at the gateway: its source, how it is checked, its interval, and the triggers it feeds. The gateway assigns each monitor of a shared source to one shared node, by consistent hashing over the source key, and sends a node its assignments, when they change, over the connection the node keeps open (`nl-link`); no node asks the gateway for work on a timer. When a node's connection drops, its monitors move to the others after a grace, *proposal* 30 seconds. Each monitor's cursor (the last item seen, an `ETag`) travels with it: the node reports the cursor with every event and in periodic checkpoints, the gateway keeps it with the monitor, and the next node starts from it, so nothing is missed, and the gateway's event keys catch any item reported twice.

**How a monitor watches**, best way first: subscribing to a feed's WebSub hub where the feed names one, with the callback on the shared node and each lease renewed before it lapses; holding a stream where the source offers one (IMAP IDLE, a WebSocket, server-sent events); otherwise conditional requests at the interval the account chose, never more often than the source asks and with backoff on errors, so an unchanged source costs one small `304`. Each check is a timer in the node's wheel. The monitor turns what it finds into short normalized events, each with its key and the new cursor.

**One monitor per source.** A public source (a feed, a public repository, a public page) has one monitor however many accounts follow it, and each of its events is posted once; the gateway fans it out (3.3). A source that needs a credential is watched for its own account only.

**Delivery.** A node posts events to the gateway's monitor intake, a webhook route signed with the node's credential. Delivery is at least once: the node keeps undelivered events on disk, within a bound, and retries with backoff until the gateway acknowledges them, so an outage of the gateway loses nothing, and the gateway's event keys make a repeat harmless.

**Credentials.** Shared nodes watch only sources that need no credential. A source that needs one is watched by the account's own node, or reaches the gateway by its own webhooks, as GitHub does. Giving a user's credential to a shared node is left to a later design note (reserved decision 1).

**Isolation.** Fetching the URLs that users name happens on monitor nodes, never on the gateway. A hostile URL meets a machine that holds no account data and no keys, behind the operator's egress policy (no private addresses unless configured). What a source returns is untrusted (T6).

**Metering, for pricing.** Each monitor is metered by what it costs: its interval class (how often it checks, or that it holds a stream), the checks made, the bytes fetched, the stream time, and the events delivered. A shared monitor is metered once and divided among the accounts it serves. The usage goes into each account's aggregate buckets beside its model usage (0002, section 7). The operator sets free allowances (how many monitors, the shortest interval) and prices; NL ships the metering, the quotas, and the screens, not a billing system. *Proposal:* by default an account may hold 10 monitors on shared nodes, checking every 15 minutes or less often, and any number on its own nodes.

**Where it shows.** The Routines screen shows each trigger's monitor: where it runs (shared, or which of the account's nodes), its interval, its last check and last event, and its usage; the usage screens show monitor usage beside model usage.

**Session monitors** (section 2) are a different thing: they belong to one session, run on its node, and end with it.

## 4. Where it lands

- Stage 3: timers, with the harness. Monitors on the built-in shell and file sources come with those toolsets.
- Stage 5: routines (schedules and webhooks), monitors and monitor nodes with their metering, session monitors on remote sources, and the Routines screen; this replaces the roadmap's "routines as data" with this design.
- Stage 2 needs nothing new; the webhook routes and the monitor intake come in Stage 5, as routes without a login that check a signature or a monitor credential (T5).

## 5. For approval

1. Session timers: firing only between turns, a 24-hour maximum age, one-minute minimum repeat, 20 per session, and a pending timer keeping the session from archiving.
2. Session monitors: sources from toolsets, a 1-hour lifetime, and a running monitor keeping the session from archiving.
3. Timers and monitors as built-in toolsets, not core tools, and no sleep tool.
4. Routines as described in section 3, running by default as shared sessions in the gateway's harness, with a one-hour minimum schedule and Claude Code's caps as starting limits. That triggers are schedules and webhooks only was settled by the user on 2026-12-06.
5. The hidden `routines` toolset (3.1): approval for create, update, and delete, and no routines created by a routine's own run.
6. Reusing one session through archive summaries (3.2); the two modes and the default were settled by the user on 2026-12-06.
7. How triggers fire (3.3): timing wheels per partition with advisory-lock ownership and no polling for due work; one source shared by its triggers and fanned out at the gateway; matching by index; fair, coalescing run admission; time-partitioned storage; the targets.
8. Monitors (3.4): shared monitor nodes enrolled through the host CLI with a credential limited to their monitors (reserved decision 1); the account's own nodes as monitors; assignment pushed by consistent hashing; cursors kept at the gateway; delivery at least once; no user credentials on shared nodes; the metering units; and the default allowance. That watching happens on distributed monitor nodes reporting by webhook, and is metered so that it can be priced, was settled by the user on 2026-12-06.
9. The names: timer (定时器), session monitor (会话监视器), monitor (监视器), monitor node (监视节点), routine (例行任务).
