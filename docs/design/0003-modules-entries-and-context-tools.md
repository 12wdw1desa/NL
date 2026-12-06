# Modules, microcontroller entries, and the context tools

**Status: proposed, 2026-12-05.** Sections 1 to 3 record what the user decided on 2026-12-05 and how the agent proposes to cut the code along those lines; section 4 records two tools the user designed. Items marked *proposal* are the agent's and wait for the user. The rules this changes (P2, P6, E1, E5, S2, S5, M6) were amended in [architecture-invariants](../../.agents/memory/architecture-invariants.md) the same day.

## 1. What the user decided

- **The gateway's service core makes the model requests.** It speaks every upstream protocol (DeepSeek first, others as they are added), holds the keys, enforces the limits, and keeps each session's last request. Nodes speak one NL protocol to the gateway and know no provider. *Why:* upstream protocols differ, and a device that is hard to update should never need new firmware because a provider changed.
- **A microcontroller is an entry, not a node that runs the harness.** It has no room for sessions or files and very little processing power. It signs in, carries the user's voice or text up and the character's messages and cues down, and offers what it has (speaker, screen, LEDs, sensors, actuators) as remote tools. Its sessions' records live at the gateway, and its turns run elsewhere. Everything on it must be sized for very weak hardware.
- **The agent loop and the distributed part are kept very light.** The harness, everything else (sessions, compaction, memory, the tool system), is a separate module above them.
- **The shared file system is a module of its own.**
- **Two context tools**, `mark` and `compact`, described in section 4.

## 2. Modules

| Module | Crate | Runs on | What it holds |
|---|---|---|---|
| Contracts | `nl-proto` (exists) | Everywhere | The messages between the ends (P1), including the NL model protocol of section 3 |
| Link | `nl-link` (new) | Everywhere, microcontrollers included; `no_std` with `alloc` | The node's side of the gateway connection: credential and refresh (0002), connect and reconnect, heartbeat, a stream of input up and messages and cues down, incoming remote tool calls handed to the node's own handlers, enrollment events and notices received. Bounded buffers and no per-message allocation growth |
| Loop | `nl-core` (new) | Wherever a harness runs: desktop, phone, server nodes, and the gateway for entries | One turn: build the request from the history it is given, stream the response, route tool calls (core, local, remote), enforce the message, ask, and finish rules (M5), interrupts (P7), cues (P8). No I/O, no async runtime, no operating system (E1); kept small because the gateway runs one loop per active entry session |
| Shared file system | `nl-fs` (new) | Client on every harness node; store in the gateway | Paths and their rules (`/memory/`, the read-only `/compacts/`), versioned writes (a write names the version it read), the node's cache, and the gateway's store. *Proposal:* the store is in PostgreSQL, since memory files and compacts are small text and one database backup then covers them; Stage 4 settles it |
| Harness | `nl-harness` (new) | Desktop, phone, server nodes, the gateway for entries; never a microcontroller | Sessions: the JSONL tree, checkpoints, rewinding, branches (M2, M3), shared and device sessions, idle archiving, dispatched tasks; the context: snapshot, notices, compaction of every kind (section 4), forks (M4), the output threshold and output files (M7); memory; the tool system (catalog, `tool_search`, `use_tool`, toolsets, MCP) |
| Gateway | `nl-gateway` (exists) | The server | The service core: the model protocol to every upstream, the vault, limits, last requests; accounts and sign-in (0002); the shared file system's store; notices; remote call routing; shared sessions' JSONL; the harness for entries (section 3); the host CLI |
| Shells | `apps/desktop`, `nl-node`, `firmware/esp32` | Their platform | Desktop and server node: link, loop, file system client, harness. Firmware: link, audio, cues, its affordances; nothing else |

`nl-assets` (pack validation) and `nl-transport` (direct routes, Stage 8) are unchanged. The phone (Stage 7) is a harness node like the desktop.

Dependencies point one way: `nl-harness` uses `nl-core`, `nl-fs`, and `nl-link`; `nl-core` uses only `nl-proto` types; `nl-link` uses `nl-proto`. Nothing below the harness knows about sessions, and nothing in the link knows about the loop, so the firmware links the link alone.

## 3. Requests and entries

**The NL model protocol.** A node sends the gateway a request in NL's own form: the messages, the tool definitions, and the binding it wants (a name the operator configured, never a URL or a provider's model id). The gateway's adapter for that binding turns it into the upstream request and turns the upstream stream back into NL events: thinking deltas, working text deltas, tool call starts and argument deltas, usage, and the stop reason. Two rules keep the prefix cache working (M2): the translation is deterministic, so the same NL request always produces the same upstream bytes, and an adapter appends, never reorders. The gateway records each session's last request from this form (S5). The provider-cache spike measures it through the gateway.

**Where an entry's turns run.** *Proposal:* in the gateway, which embeds `nl-harness` and `nl-core` and runs one loop per active entry session. A microcontroller's session is then a session like any other whose record the gateway keeps, as it keeps a shared session's (S2), and the device is complete on its own with only a gateway account (S7). Its "this device" tools are its affordances, offered through `nl-link` and called as remote tools. The other choice is to require a server node (`nl-node`) to host entry sessions; it keeps the gateway smaller but adds a deployable part that every device owner must run. The gateway's share of the small-server budget is measured with entry sessions running.

**What the entry does.** Wake word, capture and playback, speech streamed up and synthesized speech or text streamed down, cues rendered on what it has, its affordances executed within its own safe ranges (T7), signed updates (T8, P5). Recognition and synthesis go through the gateway like model requests. The entry keeps no transcript, no tool outputs, and no files.

## 4. The context tools

The user's design of 2026-12-05. Both tools are core tools (M6), so every session of the main agent has them on every node and provider.

### 4.1 `mark`

The context mark tool *(user, 2026-12-05)*.

The model calls it when it has finished a part of the work. The harness summarizes the stretch from the previous mark (or the start of the session) to this call, and appends the summary to the context as the tool's result.

- The summary is made by a fork that sends the whole current prompt from the start plus one instruction naming the stretch (M4), so it hits the provider's prefix cache.
- Nothing is removed: the stretch stays in the context with its summary after it, and the prefix stays unchanged. The stretch is dropped later, when the context is next rebuilt (4.4), and its summary then stands in for it.
- Arguments, both optional and not allowed together:
  - `instruction`: how to summarize, passed to the fork.
  - `summary`: the summary itself. The harness uses the model's text as it is and runs no fork.
- The loop goes on after the call, as after any tool.

### 4.2 `compact`

The model calls it when it judges that the context above is no longer needed. The harness summarizes the whole context and starts a new prefix from the summary (S5).

- The summary is made the same way, by a fork over the whole current prompt, unless the model supplies it.
- Arguments, all optional; `instruction` and `summary` are not allowed together:
  - `instruction`: how to summarize.
  - `summary`: the summary itself, used as it is, with no fork.
  - `continue`: whether the loop goes on after compacting. Default `true`: the next request is sent on the new prefix, as when part of a task is done and the rest follows. With `false`, as when compacting at the end of a task, the turn stops after compacting, and because a turn ends only through `finish` (M5), the same response must call `finish` after `compact`. A `compact` with `continue: false` and no `finish`, or with `continue: true` and a `finish`, is refused with an error the model sees.

### 4.3 Four kinds of summary, four framings

Each way of summarizing tells the model something different about what came before, so the summary enters the new context under its own framing, and the fork that writes it gets its own instruction:

| Kind | Made when | What the framing tells the model |
|---|---|---|
| Mark | The model called `mark` | A part of the work was finished and marked by the model; this is what it achieved |
| Compact | The model called `compact` (or the user chose Summarize now, *proposal*) | The model judged the earlier context no longer needed |
| Autocompact | The context reached the compaction threshold | The context was only full; the work may be in the middle, so what was in progress is kept exactly |
| Archive | The session was idle for its archiving time after its last turn and was archived (4.11 of the UI note); also, *proposal*, when the user ended it or the gateway compacted for a node that went away, with the reason named | The conversation ended some time ago; this is the record to carry on from |

The framings and instructions are English text in the harness (M1), each with a replay test (E3).

### 4.4 When marked stretches are dropped

*Proposal, 2026-12-05.* The user asked for marked stretches to leave the context while their summaries stay, for only the latest few summaries to stay in full so that a long session does not fill up with them, and for as little cache breakage as possible.

**What a rebuild costs.** The provider caches prompts by prefix, so a change at one position makes everything after it a cache miss. Dropping a stretch therefore costs one uncached read of everything after the first change, and nothing before it. Three rules follow:

1. **Never drop at the `mark` call.** The call appends its summary and changes nothing; the fork that writes the summary hits the cache.
2. **Drop in batches.** One rebuild removes every marked stretch at once and pays for one miss, instead of a miss per stretch.
3. **Change as late in the prompt as possible.** The parts that change least come first, so a rebuild leaves the start of the prompt cached.

**When the harness rebuilds.** Only between steps, before the next request, and only when there is a marked stretch to drop:

- **The context reaches the compaction threshold (4.7).** The harness rebuilds first, which needs no model call. Only if the context is still above the threshold does it autocompact.
- **The cache is already cold.** When the time since the session's last request exceeds the provider's cache lifetime (measured by the provider-cache spike), the next request misses entirely anyway, so a rebuild then costs nothing extra and makes every later request smaller. This is what lets a session with a short unmarked tail outlive its cache instead of being archived (4.6).
- **`compact` and archiving** start a new prefix anyway (4.2, 4.3); the rebuilt layout below carries over into it.

A rebuild must bring the context down to a target well below the compaction threshold, half of it to begin with, so that rebuilds are rare: each one is followed by at least half a threshold of new conversation before the next.

**The layout after a rebuild**, in order, from least to most often changed:

| Part | Content | Changes when |
|---|---|---|
| Fixed start | System prompt, tools, memory snapshot (M2) | Never within the session; also shared with other sessions |
| Index of older marks | One line per mark: its title and the path of its summary in `/compacts/` | Older summaries are moved into it |
| Recent summaries | The latest marks' summaries in full | A rebuild adds the new ones |
| The rest | Everything after the last marked stretch, as it was | Every step appends to it |

- **Every summary goes to the gateway's archive.** *(user, 2026-12-05)* Every summary of every kind (mark, compact, autocompact, archive) is stored in the account's read-only `/compacts/` folder at the gateway (S3, S5), which already collects them so that all of them can be traced in one place; its first line is its title, and it names its session and the stretch it covers. An older mark leaves the context as one index line pointing there, and the model reads the whole summary with `read` or finds it with `grep` when it needs it. Nothing is lost, and the context stays bounded.
- **Recent summaries are kept in batches.** To begin with, at least 4 and at most 8 stay in full. A rebuild that would leave more than 8 moves the oldest 4 into the index together. The other rebuilds leave the summaries block as it was and change the prompt only after it, so the miss covers only the rest. The number is also bounded by size: when the summaries would take more than a tenth of the compaction threshold (4.7), the oldest move to the index early.
- **The index is bounded too.** Past a tenth of the compaction threshold, its oldest lines collapse into one line naming how many earlier marks there are and where in `/compacts/` they are.
- **Determinism.** A rebuild appends a line to the JSONL naming the stretches it dropped and the summaries it moved, and the prompt is built from that line alone, so every device that runs a shared session's turn sends the same bytes. Rewinding to a checkpoint before the rebuild still restores the prompt sent there (M2), and every line stays in the JSONL (S2).

The numbers are starting points; Stage 3 measures them against the real provider and replaces them (E7).

### 4.5 Where they show

- Full view: a mark is a thin divider at the end of its stretch, "Marked · View summary"; a compact is the existing divider, with its kind ("Summarized by Dafeiyu", "Summarized: context full"). Chat view hides both, as it hides compacts now.
- The summary is recorded in the JSONL as a history line (M3), so replays and rewinds see it.

### 4.6 When Auto archives

*(user, 2026-12-05)* Auto archiving ([UI note](ui.md), 4.11) used to archive every idle session 5 minutes before its prompt cache expired. Archiving exists because carrying on a long conversation without the cache is expensive; a conversation that is not long costs little to read again uncached. So Auto now archives before the cache expires only when the **unmarked tail** is long: the context from the session's last mark (or its last compact, or its start, whichever is latest) to its last message.

- Idle means no running turn, task, approval, or question, so the tail does not grow while the session waits, and the harness decides when the session goes idle.
- **Tail above the archiving threshold:** archive before the cache expires (5 minutes before a stated lifetime, or before the safe idle time the gateway learned, 4.7), while the summarizing fork still hits the cache.
- **Tail at or below it:** let the cache expire. If the user comes back, the next request pays for one uncached read of the fixed start, the summaries, and the tail, and the cold-cache rebuild (4.4) drops the marked stretches at the same time. If nobody comes back, the session archives after 3 days, as a plain tidy-up; the archive summary is then made without the cache, which is cheap because the tail is short and the marked stretches are already summarized.
- The rule counts the tail only. The marked stretches before it already have summaries and leave the context at the next rebuild, and the summaries and the index are bounded (4.4).
- A number of minutes the user chose in Settings is kept as it is; only Auto follows this rule.
- **The archiving threshold** *(user, 2026-12-06)* is a setting in Settings > Sessions: 128K by default, with a floor and the context length (4.7) as its ceiling. *Proposal:* the floor is 32K, below which nearly every idle session would be archived early.
- **Claude Code's idle compaction, for comparison** (its settings reference, `idleCompaction`, read 2026-12-05): it compacts a conversation idle for about an hour since its last request, just before Anthropic's one-hour prompt cache expires, only on that one-hour cache (never on the five-minute one), and only when the whole context has reached `CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS`, 200,000 tokens by default and never below 100,000. It counts the whole context because it has no marks; NL counts the unmarked tail, since marked stretches are already summarized, and sets the threshold by the context length rather than a fixed minimum.

### 4.7 The context budget

*(user, 2026-12-06)* The user pointed out that nearly every model now has a context window of about 1M tokens, that some users will cap it lower, at 512K for instance, to save money, and that NL must spend very few tokens. A threshold set as a share of the window would then let every session grow to hundreds of thousands of tokens, and every step would read all of it. So the thresholds follow cost, not the window.

**What DeepSeek charges and caches** ([pricing](https://api-docs.deepseek.com/quick_start/pricing) and [context caching](https://api-docs.deepseek.com/guides/kv_cache), read 2026-12-06): both `deepseek-flash` and `deepseek-v4-pro` have a 1M window. Per million input tokens, a cache miss costs 50 times a hit on Flash ($0.30 against $0.006 at peak) and 30 times on Pro ($1.32 against $0.044); output costs $1.20 and $3.96. Off-peak hours cost half. The cache matches whole prefix units only, is built in seconds, is best effort, and is cleared "typically within a few hours to a few days" after it stops being used; no fixed lifetime is stated. Each response reports `prompt_cache_hit_tokens` and `prompt_cache_miss_tokens`.

**Three sizes.**

| Size | Who sets it | What it does |
|---|---|---|
| Window | The model | The most the model accepts |
| Context length | The user, in Settings > Sessions; by default the model's window, with 128K, 256K, 512K, and 1M offered up to it | The ceiling, which some users lower to save money: the harness compacts before the context passes it, whatever else holds |
| Compaction threshold (S5, M7) | The harness, per session, from prices (below) | Where it rebuilds (4.4) or autocompacts; the output threshold is set below it |
| Archiving threshold (4.6) | The user, in Settings > Sessions; 128K by default, between a floor and the context length *(user, 2026-12-06)* | How long the unmarked tail of an idle session must be for Auto to archive it before its cache expires |

**The compaction threshold is where carrying the context costs more than shrinking it.** Every step reads the whole context, at the hit price while the cache holds. A rebuild or a compact costs one fork on a cached prompt, the summary's output, and one uncached read of what follows the change. Carrying a context that is larger by one step's growth costs that growth at the hit price on every later step. The two balance where the context has grown, since its last rebuild, by about `sqrt(2 × rebuild cost × growth per step ÷ hit price)`.

- With DeepSeek's prices, a rebuild that leaves about 20K uncached and a 2K summary, and about 3K of growth per step, this comes to about 95K of growth on Flash and 70K on Pro: a compaction threshold of roughly 100K to 150K, whatever the window. A 1M window does not make long contexts cheaper; it only makes them possible.
- The harness computes it per session from the binding's prices, which the gateway serves with the binding, and from the session's own growth per step, and keeps it between 32K (so that short tasks do not rebuild over and over) and the context length. Peak and off-peak prices scale together, so the time of day does not move it.
- A user who lowers the context length gives a ceiling, not a target: the harness still compacts below it.
- With the compaction threshold usually between 100K and 150K, an unmarked tail seldom passes the default archiving threshold of 128K, so by default an idle session is seldom archived before its cache expires, and carrying it on later costs one uncached read of at most about 128K (about $0.04 at Flash's peak price).

**When the cache will expire.** DeepSeek states no lifetime, so "5 minutes before the cache expires" (4.6) needs an estimate. The gateway sees every request and its hit and miss counts, so it learns, per binding, the longest idle gap after which the first request still hit the cache almost entirely, and serves that as the binding's safe idle time. Until it has seen enough, it uses one hour. Where a provider states a lifetime (Anthropic's five minutes or one hour), the stated one is used.

**Other rules that keep the cache hit:**

- A session keeps one upstream key for its life (the gateway pins it), since a cache may not be shared across keys; the provider-cache spike checks.
- The fixed start is byte-identical across all sessions of all accounts (system prompt and core tools); the memory snapshot comes after it, so the sessions of one account share the snapshot too until memory changes.
- Background summaries that nobody waits for, such as the 3-day tidy-up archive of a cold session, run in off-peak hours, when they cost half.
- The gateway records hits and misses per request, the usage screen shows the cache hit rate, and a falling rate is a regression (E7).

## 5. The tools, all together

Every session of the main agent has the same core tools on every node and provider (M6). Working names; the Stage 3 design note fixes names and schemas.

| Tool | What it does | Decided |
|---|---|---|
| `message` | The only way to speak to the user; streams into a bubble (M5) | User, 2026-11-18 |
| `ask` | Asks the user a question with options and waits; the user may answer in their own words or skip (UI 4.13) | User, 2026-11-19 |
| `finish` | The only way to end a turn; a silent turn must say so in an argument (M5) | User, 2026-11-18 |
| `read`, `write`, `edit` | Read, create, and edit files: this node's, the shared file system's under `/memory/`, and the read-only `/compacts/`, and the session's output files | User, 2026-11-18 |
| `glob`, `grep` | Find files by path pattern; search file contents | User, 2026-11-18 |
| `web_search`, `web_fetch` | Search and fetch the web through the gateway (E5) | User, 2026-11-18 |
| `tool_search` | Finds tools in the catalog: keywords, or `select:<id>` for one definition | User, 2026-11-18 |
| `use_tool` | Calls a tool from the catalog whose definition the session has seen | User, 2026-11-18 |
| `mark` | Marks a finished part of the work and summarizes it (4.1) | User, 2026-12-05 |
| `compact` | Summarizes the whole context and starts a new prefix (4.2) | User, 2026-12-05 |

Open: whether dispatching tasks to other sessions (UI 4.12) is a core tool or a toolset (UI open question 11).

Behind `tool_search` and `use_tool`, in the catalog: the node's built-in toolsets (for example shell, device, audio); other nodes' toolsets while they are online, an entry's affordances among them; installed NL toolsets; MCP servers. The tool finder, a preset agent, has catalog tools of its own (list categories, toolsets, and tools; search; read definitions) and returns recommendations through `finish`. Forks and tasks, which cannot call `message`, return their result through `finish` (*proposal*, [tool-system](../../.agents/memory/tool-system.md)). Memory needs no tools of its own: memory is files.

## 6. What changes in the plan

- Stage 2: the model proxy is the gateway's service core with its adapters (DeepSeek and a fake), speaking the NL model protocol to nodes.
- Stage 3: `nl-proto` gains the model protocol; `nl-link`, `nl-core`, and `nl-harness` are built, with `mark` and `compact` among the core tools; the command-line and desktop shells use them.
- Stage 4: `nl-fs` and the gateway's store.
- V2: the device is an entry built on `nl-link`; the gateway runs its sessions.

## 7. For approval

1. The module cut of section 2, and `nl-link` as the only part that must fit a microcontroller.
2. An entry's turns run in the gateway (section 3), rather than on a server node every owner must run.
3. When marked stretches are dropped, and how many summaries stay in full (4.4): only at a rebuild, triggered by the compaction threshold or a cold cache, never at the `mark` call; summaries move to an index of files in batches.
4. The archiving threshold's floor of 32K (4.6); the threshold itself, 128K by default up to the context length, is the user's (2026-12-06).
5. The safe idle time the gateway learns (4.7). The compaction threshold set from prices, between 32K and the context length, was accepted by the user on 2026-12-06.
6. The names `mark` and `compact`, and that the user's Summarize now and a session the user ends or the gateway compacts use the compact and archive framings (4.3).
