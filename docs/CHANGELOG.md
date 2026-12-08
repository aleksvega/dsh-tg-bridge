# CHANGELOG — DSH Telegram bridge

## 1.55.13

- **`/file` is on the phone's command menu**, next to `/rewind`, with a one-line
  description in all three languages. The command shipped in 1.55.12 without a
  menu row, which on a phone means a command only `/help` knows about; the menu
  is the place a person actually looks.

## 1.55.12

- **An answer can be filed on request — and only on request.** The reply always
  arrives in the chat; `/file` (also `/md`) takes the last answer of the topic and
  sends it again as one `answer-<time>.md` document, for keeping, forwarding, or
  reading on a laptop. It is the same text the chat showed: the file goes through
  the same scrub, so planning paragraphs cut from the message are not smuggled
  back in through the document. A topic with no session, or a last turn with no
  text, says so instead of writing an empty file; the document lands in `reports/`
  next to the `/history` exports.

- **`writeHistory` takes a name prefix**, so one answer is `answer-…` and a whole
  conversation stays `history-…`. The unit test pins both names, and a new test
  drives `/file` against a real session file — the first version of the command
  crashed on that path because `scrubReply` returns `{ text, dropped }`, which
  only a real call could reveal.

## 1.55.11

- **A long answer is answered, not attached.** Past 3800 characters the bridge
  wrote the reply to a `.md` file and sent the file with a caption — a rule added
  for one complaint and removed for a louder one: on a phone it reads as "the bot
  refused to answer and handed me a document", and the person asked for the text.
  Every answer now goes through `send`, which splits it into readable messages at
  the same 3800 characters it always used, and the temp file, the caption and the
  unused `bridge.answer.asFile` string in all three locales are gone.

- **The model's English thinking no longer leaks into a Russian answer.** The
  scrub dropped a line only when it opened with a narrow plan cue — "Should I",
  "Let me", "Keep 5 lines" — so a model that *reported* instead of *announced*
  went through: "I verified the flag in the profile" carried no cue and reached
  the chat. Two rules close it. A line that opens with first-person narration of
  the work ("I checked", "We verified", "I ran") is a plan line, and an English
  block of 40+ characters wedged between two lines of the conversation's language
  is dropped without needing a cue at all. A foreign block with no Russian on one
  side stays — that is a quoted source or a deliberately English section, and a
  fence still protects everything inside it.

## 1.55.10

- **The `/mcp add` hint now names the Windows trap, and the cost of a big
  server.** The host starts a local MCP command with `shell: false`
  (`StdioClientTransport` in the MCP SDK), so a `.cmd` shim — `npx`, which is
  what every README suggests — fails with `EINVAL` instead of starting. The
  hint says so, and names the two shapes that do work: `node <path to index.js>`
  and `cmd /c npx …`. It also says that every tool a server lists is registered
  in every session, because a server with 28 tools is 28 schemas in the prompt,
  not a free extra: the choice to add one is a choice about the context budget.
  Both facts were measured on this machine against `firecrawl-mcp` 3.42.0 —
  28 tools listed, keyless mode free for `firecrawl_scrape` and
  `firecrawl_search`.

## 1.55.9

- **`/mcp add` takes a local program, not only a URL.** A server that runs from
  the machine — `firecrawl-mcp`, `fastsh`, anything that speaks MCP over its own
  stdin and stdout — had to be written into the profile by hand, because the
  command only accepted `https://…`. The second word is now read as an address
  when it starts with `http`, and as a program otherwise:
  `/mcp add firecrawl npx -y firecrawl-mcp` previews a `stdio` block, and the
  press writes it with the same guards as before — a re-read of the file, the
  duplicate check, and the check that the address survived the round trip. The
  command is quoted in the YAML, so a path with spaces (`C:\Program Files\…`)
  stays one program instead of becoming a program and three arguments. A second
  word that is neither — `example.com/mcp` — is refused with both shapes named,
  rather than starting nothing and failing later in the host.

## 1.55.8

- **A step that says nothing no longer takes a row.** The turn card renders what
  the model streamed between tool calls, and part of that stream is a lone `"`, a
  run of spaces, or a bracket the model was about to finish. Live, the card keeps
  only the last three steps, so three of these pushed out the steps that name the
  work; finished, they read as `текст: " "` in a list of edits and test runs. A
  chunk now earns a step line only when it carries a letter or a digit, and
  repeated chunks fold into one `×N` row through the same path as tool calls.

## 1.55.7

- **A document you send works like text you send.** The turn used to be handed a
  path and a mime type — "file: report.pdf (application/pdf, 210000 bytes)" — and a
  model given facts instead of an instruction either answers about the path or
  declares it cannot open PDFs; both read as the bridge failing. Every document
  now carries one sentence naming the tool that opens it: `read_image` for a
  picture (including a screenshot sent as a file), a conversion for a pdf/docx/
  xlsx/pptx, an unpack for an archive, `read` for a text file too large to paste,
  and "open it with your own tools" for anything else. Text under 8 KB is still
  pasted straight into the prompt.
- **A file Telegram will not hand over no longer kills the turn.** The download
  threw out of the handler, and the person's message disappeared with no reply at
  all — the Bot API stops at 20 MB. The turn now runs with one honest line about
  the limit and can ask for a link or a smaller file.
- The README's attachment table said 60 KB for a pasted text file; the real limit
  has been 8 KB since two attached documents overflowed the command line. Corrected,
  along with the new behaviour.

## 1.55.6

- **A long answer arrives as one document instead of a wall of messages.**
  Telegram cuts a message at 4096 characters, so a reply longer than that has
  always been split into parts — on a phone that is a page the person reassembles
  by scrolling. Past 3800 characters the answer is now written once as a `.md`
  file, sent into the topic with its size in the caption, and the temp copy is
  removed after the upload. An answer that fits a bubble is untouched. Three
  tests cover it: a long answer sends no message parts, a short one sends no file,
  and an empty turn keeps its honest sentence.

## 1.55.5

- **A reasoning level a branch recorded and the model no longer takes stops
  ending the turn.** Dropping the level from the profile fixes a level that lives
  in the profile, but an existing session sends the level it was created with and
  no profile value overrides that. Measured 05.12.2026 on
  opencode-go/deepseek-v4.1-flash: all seven levels written into the profile, the
  same refusal every time, while a new session on the same profile answered
  normally. The retry now has a second step — the turn continues in a new branch,
  that branch is adopted for the topic, and the reply says why. A branch that can
  never run is worse than a fresh one, and `/sessions` still lists the old one.

## 1.55.4

- **A pid whose command line cannot be read is still the app.** 1.55.3 read the
  table as `pid<TAB>command line`, and PowerShell prints the tab alone when the
  line is denied — which is exactly the elevated-app case the restart exists to
  explain. The tab did not survive `trim`, the row failed to parse, the pid
  vanished, and `/app restart` would have called the app "not running" and
  launched a second copy. A bare pid now counts as the app, with a test for both
  spellings.

## 1.55.3

- **The chat stops carrying the model's own language.** Two surfaces leaked it.
  The card's reasoning block showed the raw thinking text by default — always in
  whatever language the model thinks in, usually English — so a Russian topic got
  a page of English on every turn; the default is now the step counter, and
  `/thoughts on` names the text explicitly (before, it deleted the key and now
  would have meant the same as off). And a 💭 note written in another language is
  no longer forwarded as its own message or shown in the card: the filter counts
  letters, so a Russian line with code inside it ("0.100.0: сборщик в своём слое
  lib/build") still passes while a wholly English line is dropped. The note stays
  in the log file. A note shorter than twelve letters is never judged — "ok" has
  no language.
- **`/app restart` no longer calls a running turn "the app".** Every turn is the
  same executable with `--profile headless`, a child of the bridge, so the image
  name match listed turns as app processes: the card promised pids whose death
  would have ended somebody's work. The app is now what has no headless flag —
  a process whose command line cannot be read (an elevated app) still counts as
  the app, which is the safe way round.
- **The refusal says why.** `taskkill`'s own answer was thrown away, so every
  refusal read as "DSH looks protected from termination" — the real cause was
  usually access denied, because an app started by a Highest-level bridge task
  runs with higher rights than the bridge that later tries to kill it. The card
  now quotes the reason and says what to do about it.

## 1.55.2

- **A note goes to the turn that wrote it, not to the folder.** `say.mjs` gained
  `--to <file>`: the bridge puts this turn's own note file into the prompt, and the
  flag outranks the environment and the marker. A tool shell does not inherit the
  bridge's env, so the marker of the turn running in this folder was the only
  fallback — and in a workspace shared by every topic that never ran `/cd`, two
  turns make it a guess. The line then died with `no target`: a 💭 that never lands
  looks exactly like an agent that had nothing to say, so the loss was silent. With
  a single foreign marker it landed in that topic's card instead. A path outside the
  notes folder is now refused, never written.
- **The card's speed is tokens over generation time.** It divided by the whole turn,
  so a turn that spent four minutes in tool calls and forty seconds generating read
  as 3 tok/s. The number now counts generation only: 100–121 tok/s on a clean turn
  instead of 19.

## 1.55.1

- **A voice note is echoed whole.** The transcript always reached the model in
  full, but the chat echo stopped at 1200 characters. A minute of dense dictation
  runs to 2000–2400 characters, so the visible transcript was cut in the middle of
  a word — which reads as the recogniser giving up rather than the bridge showing
  less than it heard. The echo now allows 3600, just under Telegram's 4096 limit,
  so only a note longer than the platform's own voice limit can reach the ellipsis.
- **Nothing else moved.** The prompt still carries the full transcript and the
  engine is untouched; the number shown to the person is the only change.

## 1.55.0

- **The parallel ceiling goes to twelve.** `/jobs` was closed at eight by two
  separate rules — the card's range and the queue's clamp — so `config.maxParallel`
  could not exceed it even when edited by hand. Both now stop at twelve, and the
  card offers `1 2 3 4 6 8 10 12` so the ceiling is reachable by thumb. The clamp
  in `turn/queue.mjs` matches `CAP_MAX`: a hand-edited `20` becomes twelve, not
  twenty DSH processes.
- **The card says what twelve actually costs.** A parallel turn is a whole DSH
  process of a few hundred megabytes, so the range text now calls twelve a
  ceiling rather than a target and says which way it fails past the machine's
  real capacity — everything gets slower, nothing gets faster. A refusal also
  names the range (`1 to 12`) instead of clamping silently.
- **Four tests, one of them on the buttons.** Twelve is accepted and lands in
  config; thirteen is refused and writes nothing; every offered button is inside
  `1..12` and the card can actually reach the ceiling; the queue clamps a
  hand-edited `20` to twelve, a `0` to one, and an unset cap to the old default
  of three.

## 1.54.0

- **A set can carry the topic's own rules.** `/crew instructions AGENTS.game.md`
  names a candidate file for the set's profile; the harness then loads it after
  the project's `AGENTS.md`, so a topic gets instructions of its own without
  editing a file every other topic reads. Naming the file creates it in the
  directory this topic's turns run in, and the answer says where — a candidate
  that does not exist loads nothing, and a setting that reads as applied while
  nothing changed is the failure this command exists to avoid. `inherit` clears
  it, `/crew show` lists it. The name is a bare `*.md` file name: candidates are
  matched per directory, so a path would never match and is refused instead of
  stored. Verified end to end on a real turn: with the project file and the topic
  file both present, both markers arrive, in that order.
- **A set can carry its own skill directory.** `/crew skills <dir>` adds
  directories to the catalog this topic scans, on top of the install's own roots
  (`includeDefaultRoots` stays on), so project skills stop leaking into every
  other topic.
- **Both fields are a delta like every other field.** An empty list inherits, the
  derived profile's name hashes them, and a set that only names a rule file still
  materialises a profile — otherwise the edit would land in the directory it did
  not change and never be loaded. `docs/TOPIC-PROFILE.md` explains the five-layer
  chain and what it costs; `/help` and `docs/COMMANDS.md` name the two verbs.
  8 tests.
- **`/model` works for routes whose model id carries a slash.** Subscription
  gateways name their models `gateway/model`, and the card drew a button whose
  tap the route parser silently rejected — the offered route was the one tap
  that did nothing, with no message saying why. The provider half stays
  prefix-free; the model half may now contain `/`.
- **`/model auto` names where the topic actually lands.** A topic that chose a
  model boots a generated copy of the profile in which the choice is the only
  rewritten row, and the command read the default out of that copy — so
  un-pinning answered with the very route it had just cleared ("back to the old
  provider" while the topic went back to the profile). The answer now reads the
  profile the commands edit. 2 tests.
- **A speech engine other than `edge-tts` can actually start.** `docs/VOICE.md`
  promised that a local Piper install is a config block, not a code change, but
  `speechConfig` never copied `command` and `args`, so every other provider
  spawned itself by name and died with ENOENT. Both fields are read now, and
  `{voice}` joins `{text}` and `{out}` as a placeholder — `/voice <name>` sets the
  voice per topic, and an engine that owns its own voices needs that name or the
  card confirms a change nothing makes.

## 1.53.0

- **`/voice` now speaks the whole answer.** 1.52.0 cut the spoken text at
  `maxChars` — a 3300-character answer arrived as its first 1155 characters and
  the person heard a reply that ended mid-thought, which read as a stitching
  defect ("parts of different messages in one voice"). The answer is now
  **several voice notes sent in order**, each cut at a sentence, each its own
  engine run: `maxChars` is the per-note limit, not the limit of what is spoken.
  A note that fails is logged as `speech failed for note 2/4` and costs that
  note, never the notes after it and never the answer. 4 tests for the split
  (sentence end, word boundary, no dropped tail) and the sequence (order,
  per-note failure, one log line per failure).
- **`speech.ogg: true` is read now.** It was documented in `docs/VOICE.md`
  before `speechConfig` read it, so an engine already speaking OGG/Opus still
  paid an ffmpeg run it did not need.
- **`sent voice` log lines carry the topic.** A voice note in the log had
  `chat=` but no `topic=`, which made a voice sent to its own topic look
  indistinguishable from one sent to the wrong one when reading `bridge.log`.

## 1.52.0

- **`/voice` — the answer can be listened to.** `/voice on` makes the topic send
  each finished answer as a voice note after the text, `/voice off` returns to
  text, `/voice <name>` sets the voice for that topic, and the card's button does
  the same as the command. The switch is per topic: one chat can be listened to
  while another stays quiet, and a fresh install is silent until asked — audio
  nobody asked for is the one failure a person cannot undo by reading.
  The engine is config, not code: `speech.provider` runs with `{text}` and `{out}`
  placeholders, `edge-tts` (male voice per topic language) is the default shape and
  a local Piper install is a config block, not a new module. The text is always
  sent first and is never delayed by the engine: a missing interpreter, a hang or
  an outage costs the sound, is logged, and never costs the answer. Markup, code
  blocks, tables, links and emoji are stripped before speaking, and a long answer
  is cut at a sentence — a voice that stops mid-word sounds like a fault.
  `docs/VOICE.md` has the block and both shapes; `docs/COMMANDS.md` the command.
  13 tests, and one pre-existing flaky test fixed: `active-sweep` compared a
  sorted directory listing against an unsorted expectation, so it passed only
  while the runner's pid sorted before `333`.

## 1.51.2

- **`say.mjs` sweeps stale markers too.** 1.51.1 taught the bridge to sweep, but
  `say.mjs` runs as its own process and reads the marker folder itself: it does
  not import `turn/active.mjs`, so the sweep never ran on the path that suffers
  from a stale marker — two live markers in one folder is a refusal to place a
  line, and a marker from yesterday is not live. The same rule now lives there,
  with the same 12 h age limit for pid reuse, and it deletes the file it read.
  1 test.

## 1.51.1

- **Stale turn markers are swept, not left behind.** A marker named a turn that
  was over, and `say.mjs` reads two live markers in one folder as ambiguous and
  refuses to place a line. The old check ran only for the folder that asked, so
  a marker left by a turn in another folder stayed forever; and a marker whose
  pid Windows had handed to some other process looked alive, because the only
  test was `process.kill(pid, 0)`. Eight such markers had piled up in one bot's
  folder before anyone looked. `sweep()` now runs on every marker write and
  every read, drops a marker whose process is gone or whose file is older than
  any turn could be (12 h — the age limit exists for pid reuse, not for long
  turns), and deletes the file it read rather than the file its pid names: the
  two are the same until one of them is wrong, and then a sweep would take a
  live turn with it. 4 tests.

## 1.51.0

- **A second instance keeps its own 💭 lines, markers and steer files.**
  `DSH_TG_HOME` already moved the state folder, but four paths were still built
  from `~/.dsh/tg-bridge`. The turn preamble named the agent
  `<state>/say.mjs` — `chat/handle-message.mjs` built the path from `DIR`
  instead of the `SAY` that `core/paths.mjs` already exported — so a second
  instance's very first step failed with `MODULE_NOT_FOUND`, and a turn asked
  to greet a person went off to repair the bridge instead of answering: the
  word "Привет" cost nine tool calls and two minutes. `say.mjs` itself took its
  `active/`, `thoughts/` and `steer/` folders from `~/.dsh/tg-bridge` whatever
  the instance was, so the adviser bot's lines landed in the first bot's
  thoughts folder — a file nobody reads, and the card stayed empty. And two
  bots running turns in the same folder both wrote a marker into one shared
  `active/` folder, which `say.mjs` reads as "more than one live turn here" and
  refuses to place a line at all. Markers now live under `DIR`, `say.mjs` takes
  its folders from `DSH_TG_HOME`, and `SAY` is built from `SELF_DIR` the way
  `GOAL_CMD` already was. A single instance behaves exactly as before. 2 tests.

## 1.50.0

- **↻ — the last answer, asked again.** Every finished turn's card now opens a
  `↻` row above the file buttons, and `/regen` does the same from the keyboard:
  the exchange leaves the session the way `/rewind 1` would (a backup copy
  stays), and the question is fed back through the queue as a fresh message
  from the person — so the new answer is generated by the same machinery, not
  replayed from history. The button carries the turn number and the session
  tail, and the press re-reads both from the live file: a card left behind by
  an older turn of the same session answers "the card is stale" instead of
  cutting the wrong turn, and a topic that moved to another session, or is
  running a turn right now, is refused with the sentences the rewind commands
  already use. A turn whose only content was an attachment is not re-asked as
  empty text — the refusal says to send the file again, because attachments
  do not repeat. The ↻ row is built where the file rows are, so the finished
  card stays one keyboard; the router half of the press lives beside the
  branch picker's, and `/regen` stays the only implementation of a
  regeneration. Three locales, 6 tests.

- **The heavy session commands answer before the disk work.** `/fork`, `/branch`
  and `/history` now say "working" the moment the request passes the cheap
  checks, instead of going quiet for the seconds a session copy or a topic
  history takes to read: the pause after a command is now an answer, not
  silence. Refusals that cost nothing to know — no session, busy, unsupported —
  still answer in one line and nothing else.

## 1.49.0

- **Branching from any turn, as a tap instead of a count.** The `/rewind`
  card's buttons now carry a second row: 🌿 with a turn number for each of the
  recent turns. One tap rewrites the card into a confirm — "branch from turn
  N, the copy keeps the first N turns, the original stays whole" — with two
  destinations: in this topic, or in a new topic of its own. The buttons
  carry turn numbers, not steps, so a press stays honest however many turns
  arrived since the card was drawn; the plan is rebuilt from the file at
  press time, and a session that is being written, rewound or switched away
  is refused with the same sentences a typed command gets. The actions
  themselves type `/fork` and `/branch new` — the commands stay the only
  implementations of a branch, and the buttons can never disagree with them.
  `/branch new <n>` accepts the turn count in typed form too. Three locales,
  5 tests.

## 1.48.0

- **`/remember` — long-term memory the person can read whole, kept in the one
  file the agent already reads on every request.** `/remember <fact>` appends a
  dated line to a `## Learned (DSH memory)` section of `$DSH_HOME/AGENTS.md`;
  `/remember` shows the section; `/remember forget <word>` (or `forget all`)
  erases whole lines; `/remember tidy` does the one part the bridge cannot
  judge itself — it queues a real turn that rereads its own memory, merges
  duplicates and drops the stale, through the same per-topic queue a typed
  message takes. No second store and no hidden vector file: the memory is
  markdown the person can audit, the section is capped at 60 notes so the
  injection budget stays predictable, and every write copies `.bak` first and
  lands by rename so the harness never reads a half-written instructions
  file. Everything around the section — the person's own hand-written text,
  the persona — is moved, never rewritten. Three locales, 10 tests.

- **`/branch` — a copy of a conversation that crosses topics, in the two
  directions people actually asked for.** `/branch <id>` brings another session
  into this topic and moves this topic onto the copy; `/branch new` carries this
  topic's session into a topic of its own, seeded and pinned, and leaves this one
  exactly as it was. Both are snapshots: the source session is never written to,
  the copy gets a new id, and the topic's project directory and route follow the
  copy so a branch does not also change the model. The reason it exists at all is
  the window `/sessions <id>` leaves open — it only moves the pointer, so a
  message sent before `/fork` writes into the foreign session; `/branch` copies
  first and switches after. When Telegram refuses to open the topic the copy is
  removed and nothing changes. Three locales, 7 tests.

- **`/help <word>` answers with the commands whose own sentence mentions it.**
  `/help ветка` used to answer "нет команды /ветка" while the sentence explaining
  branching sat one line away: the lookup matched command names only. It now
  searches the explanations in the chat's language, lists at most three, and needs
  three characters — two for a CJK word, where two characters are a word and not a
  fragment. The `/rewind`, `/fork` and `/branch` sentences now name each other in
  all three locales, so the difference is readable without asking.

- **A reasoning level the model does not declare no longer kills the turn — and it
  is never answered with a switch.** The host validates `reasoningEffort` against
  the levels a model declares and refuses the turn before its first token when the
  two disagree; the failure arrived as `TURN_FAILED: repeat the request`, the one
  piece of advice that cannot work, because the same profile fails the same way.
  Measured on `grok-4.7`: the profile asked for `max` while the model declared a
  list ending at `high`, and the provider answered `200` to all seven levels when
  asked directly. The level is what is wrong with the request; the model is what
  the person chose — so the level is removed from the profile and the same route is
  tried once more, and the chat says which level went. The chain deliberately does
  not treat this as a route fault: moving to another model would change the model
  to fix a setting. It has its own sentence naming `/effort` instead of the generic
  retry. Three locales, 6 tests.

- **Switching the model drops a level the new model does not declare, and says
  which one.** The setting does not vanish without a word, and a model that declares
  no levels at all keeps whatever is set, because nothing objected to it.

- **A level belongs to the provider that declares it, not to the model name.**
  `deepseek-v4.1-flash` is declared by two providers in one profile, and one of the
  two leaves `minimal` out, so reading the file by name returned whichever entry
  came first — and the guard above would have kept a level the route refuses, the
  exact failure it exists to prevent. The lookup now starts and ends inside the
  provider's own block; a provider the file does not name still falls back to the
  name, so an overlay carrying only the route row keeps working. 2 tests.

- **`/balance` — the number behind the fallback, from the provider itself.** A 403
  was answered with "the provider balance is empty", which was a guess: one router
  sends the same status for an empty account and for a key that may not use the
  model, so the sentence sent people to top up accounts that were not empty. The
  command asks the provider's own accounting route instead of reading an error.
  It prints two numbers, because the two disagree: the key, which can run past its
  own grant and read negative while the account still pays, and the account, which
  decides the verdict. A provider that answers no accounting route is named as
  such rather than shown as empty, and a `403` still says the account is empty
  only when the number says so. The client is vendor-agnostic — the paths are the
  ones the common router implementations answer on, root before `/v1`, and the one
  that answered is remembered for the rest of the process. Three locales, 22 tests.

- **The turn-file row answers with the file, and the quota line names `/balance`.**
  The finished-turn card offers the paths the turn wrote, and a press sends that
  file into the chat. Duplicate names are disambiguated by their folder only when
  they collide, and a card older than the turn's last file answers "stale" instead
  of sending whatever now sits at that index. `bridge.fail.quota` now points at
  `/balance` in all three locales, so the hint and the command agree.

- **`/history` — the whole topic as one file, readable on a phone.** Telegram
  cannot import old turns as messages, and the session file is the only complete
  record — a zstd-framed store no phone app opens. `/history` exports it as one
  markdown document: every turn numbered the way the session numbers it, the
  person's words and the answer under it, tool noise left out. It arrives as a
  document in the chat, small enough to carry and big enough to hold a thousand
  turns; in a place without file upload it answers with the path. Reading a live
  session is safe — a half-written last frame is the one thing the reader skips.
  Three locales, 4 tests.

- **Long tasks stop dying at the spawn.** The task text travels as the last
  argv element of the headless CLI, and Windows cuts a whole command line at
  32 767 UTF-16 chars: two attached text files, pasted in as content at the old
  60 000-char excerpt cap, made one 72 000-char prompt — and the turn died as
  `spawn ENAMETOOLONG` in five seconds, tool calls zero, before the model saw a
  word. Two guards now hold: a task past 24 000 chars moves to a temp file and
  passes the CLI one short sentence pointing at it, and text attachments paste
  an excerpt of 8 000 bytes, with the full file already saved under `inbox/` and
  its path in the message. Two tests keep both limits honest.

## 1.47.1

- **`/subagents` — the panel the turn card could not keep.** The live panel showed
  each subagent while a turn ran, and forgot it the moment the turn ended, because
  the rows lived in a closure. The bridge now keeps the last 24 runs per topic in
  its state and prints them on demand: the task each was given, how long it took,
  and a mark on the ones that failed. A subagent still running when the turn ends
  is listed without a duration rather than with the time the turn happened to stop.
  The card also says what it cannot show — the headless host reports no tokens per
  subagent, so it does not split the turn's count. `/subagents clear` forgets them.
  Three locales.

- **`/cost` stops promising a fetch it never made.** With no price catalog on
  disk the card said "run `/cost` again to fetch one", and `/cost` only ever read
  the file: `/prices` is the one command that touches the network. The sentence
  now names `/prices`, and a test keeps it that way in all three locales.

- **The plugin activates again in a live host.** Cordis answers only for the
  services an entry declares in `inject` and throws on the rest, so the
  `workspaceRegistry` read in `apply` failed with "cannot get property
  workspaceRegistry without inject": the entry never activated and the bridge was
  never started. The read is guarded now, and a scratch profile booted with a live
  DSH shows the entry activating and the bridge child polling.

## 1.47.0

- `/plugin settings` — the plugin settings page of the desktop app, as far as a
  headless profile can honestly have one. The card reads `cordis.patch.yml` and
  draws a switch only where a tap can change the value: a boolean flips, a number
  or string is printed, a nested block is named with its line count. Every write
  is read back, so the answer names the value the file holds, not the one that was
  asked for; a card older than the profile refuses instead of flipping whatever
  now sits at that position. Reachable from `/plugin settings [row]` and from the
  settings card. Three locales.

## 1.46.0

- **`@bot rew` answers inline with the commands that start with `rew`.** The bot
  has had a command menu for a while, and it only appears after you half-type a
  command — the spelling this repo spent a release making unique was still a thing
  to remember. Inline mode lists up to twenty matches with the same sentence
  `/help` gives, in the install's language, built from the registry alone: no chat,
  no state, no file, so a stranger who finds the bot learns the command names and
  nothing else, and the answer is cached across requesters. Nothing matched offers
  the hub button instead of an empty dropdown. One honest deviation: Telegram has
  no way to drop text into somebody's input box from an inline result, so a chosen
  row posts the usage line — written without its slash — and anything that arrives
  through the bot (`via_bot`) is dropped before it reaches a turn. Send @BotFather
  `/setinline` once to switch inline mode on; without it the chat never sends a
  query. `/help` ends with that line — the bot's own username included — and
  `docs/TELEGRAM-SETUP.md` lists the switch in its BotFather table, so the step is
  read before the silence is mistaken for a missing feature.

- **`/plan` is a control now, not a report about one.** The old card said the
  plan switch belongs to the host and cannot be flipped from the chat — true, and
  useless. Plan mode is a per-topic state the bridge keeps, so `/plan` turns it on
  or off (`/plan on`, `/plan off` also work), it survives a restart with the rest
  of `state.json`, and a neighbouring topic is untouched. While it is on, every
  turn is asked for a plan and told to change nothing — do not edit files, do not
  run commands that change or create, do not commit — and each answer ends with a
  card: **Approve** replays the same request with the mode already off, **Keep
  planning** asks for a revision and stays in the mode. The card carries an id, so
  a tap on an older card runs nothing and says the plan changed. It also says
  which promise it is making: on a `read-only` preset the sandbox itself refuses
  the write, on any other preset the guarantee is the model's and the card says so
  instead of implying a wall. `/plan` is in the registry, `/help` and the Tuning
  group it already sat in; `docs/COMMANDS.md` is regenerated.

- **`/mcp` shows the MCP servers the profile runs, and adds one.** The install
  already carries `mcp-exa` — `web_search_exa` and `web_fetch_exa` are tools the
  agent can call — and the chat said nothing about it. The card reads the profile's
  own `cordis.patch.yml`, so it cannot disagree with what the host loads: one row
  per server with its transport, `/mcp <name>` for one server with its address and
  profile row, and `/mcp add <name> <url>` previews the YAML it would insert and
  writes only after the **Add** press. The write re-parses the file first and is
  refused if the file changed under the preview; `/mcp rm` removes only an entry
  the chat itself added, marked with a line the writer leaves behind, and points
  at the profile file for anything hand-written. Two limits are stated on the card
  rather than discovered later: no tool is executed from here (a tool row copies
  its name, the agent calls it), and a write is not a running server — the profile
  is read at startup, so **`/restart confirm`** is needed. Secrets are redacted in
  every view by the same rule as `/logs`: a query parameter, a header value, a
  credential in the URL's userinfo and an `env` value all print as `***`, while the
  host and path stay visible so two servers remain distinguishable. Three locales,
  no new dependency, and every press lands inside the quiet guard.
- **The reply scrub is smart, not a language filter.** The first version caught
  every line that began with "now", "so", "also" or "next", which in a Russian
  conversation is also how a quoted English sentence, a library name or a list
  entry begins. It now needs the planning *shape* — a first person ("Should I",
  "Let me"), a label ("Final answer", "Keep ~5 lines"), or a sentence about the
  answer itself — and it never touches a line that carries a quote, a link, a
  bullet or a numbered item. When the person asks for another language outright
  ("ответь по-английски", "in Chinese, please", "用英语"), the reply is left alone
  and no second attempt is made: their instruction outranks the topic.
- **A photo now says how to open it.** The turn is handed a path, not image bytes,
  and reads the file with `read_image`; a model that answered "I cannot see
  images" had simply not tried the tool. The prompt in all three languages names
  the tool and asks for the tool's own error instead of a refusal.
- **A reply that carries the model's plan is cleaned before the chat sees it.**
  The reasoning guard caught the turn that sent *only* its notes; it stayed quiet
  when a real answer arrived with the notes stuck on top — "Now the answer",
  "Should I update the list?", "Keep ~5 lines." in front of a Russian reply, which
  reads as the bot thinking out loud in a language the person did not ask for. The
  scrub is deterministic: a line that is not in the conversation's language and
  announces what the model is about to do is dropped, a label like `Mention:` loses
  only the label, code fences are never touched, and an answer that would come out
  empty goes out untouched. A reply in the wrong language is logged, not rewritten.
- **`/dsh` installs the app update it finds.** The card used to stop at a version
  number and a link. It now downloads the installer the feed names, checks it
  against the feed's SHA-512, and only then opens it — a hash that does not match
  deletes the file and says so, because an installer is the one download a person
  double-clicks. The size is shown before the download starts.
- **`/help` is a list by topic, not a paragraph.** Every command in the registry
  appears exactly once under one of eleven topics, with `/help <command>` for one
  and a link to `docs/COMMANDS.md` — a page generated from the same table and the
  same translations, so the list, the sections and the sentences cannot drift from
  the bot. Asking about a command that had no sentence of its own used to answer
  with a heading and nothing under it in Russian and Chinese; it now quotes its
  topic.
- **`docs/COMMANDS.md` holds all three languages behind a language bar.** The page
  opens with English, Russian and Chinese links and repeats the whole list in each,
  including the old spellings that still work, because "read the docs" should not
  depend on which language the reader speaks. The README index now lists every page
  in `docs/`, and a test fails when one is added without an entry.
- **`/settings` says what it is before it shows switches.** Each page opens with a
  line about what the page is for, every row reads as label, current value and a
  plain sentence about what it changes, and the foot line says that the buttons
  below are the same list. The two "reasoning" rows that both said "notes along
  the way" are now the live trail and the last answer's thoughts.
- **The app's own update feed is what "latest" means there.** `resources/app-update.yml`
  names a feed and a channel, and the channel's manifest names the build the app
  would install. `/dsh` now reads both, so on a desktop install the number comes
  from the same place the app's updater looks — with a line saying which channel
  it came from, and a different line when the feed was unreadable and the number
  fell back to npm.
- **`/dsh` reads the DSH the desktop app carries.** The app keeps its CLI inside
  `app.asar`, where `dsh --version` cannot reach it, so the one screen about
  versions answered "unknown" on the platform where "am I current" is the
  question. Its package manifest is now read straight out of the archive: the
  card names the version the app has next to the one npm publishes, and says
  plainly when the app is behind.
- **`/update` points at `/dsh`.** Someone looking for updates finds the bridge's
  updater first and had no way to learn that the harness has its own answer.
- **A long task list keeps its finished work.** The goal block dropped the oldest
  ticked tasks past sixty lines, so a month-old plan silently shrank whenever one
  more task arrived; the bound is 120 now.

## 1.45.0

- **A restart marker no longer outlives its restart.** The minute supervisor
  clears `restart.pending` when the bridge is alive and the marker is more than
  ten minutes old. Left behind, it made a much later start announce an interrupted
  turn that had ended weeks earlier.
- **`/doctor` says whether anything is still watching.** Two new rows: the restart
  marker with its age, and how long ago the supervisor last ticked. A supervisor
  that stopped is invisible otherwise — the bot looks idle until the next crash,
  which then becomes permanent.
- **A corrupt `state.json` is kept, not silently dropped.** Goals, schedules and
  sessions used to vanish with no trace; the file is now copied to
  `state.json.bad`, the parse error goes to the log, and the bridge starts empty.
  The limit: only the first corrupt copy is kept, so a second corruption is
  logged but not saved.
- **An unhandled rejection ends the bridge instead of being logged.** It used to
  keep running in a state nobody designed for, with `/doctor` reporting a healthy
  process. The tick starts a clean one; a running turn is announced as
  interrupted, as with any restart.
- **`/every` help states its limit** in all three languages: a schedule fires only
  while the bridge runs, and a missed time fires once on the next start, not once
  per missed day.
- **No provider name in the public tree.** The routing service this bridge was
  developed against was named in 81 places — comments, fixtures, specs. Replaced
  with a deliberately fake name; the pre-release scan is clean again.

## 1.44.0

- **Change a file from the chat: `/edit`.** `/edit app.mjs:12` shows line 12 and
  asks for the replacement; `/edit app.mjs:12-14` takes a range. The next plain
  message in the topic is the new text — it is not a turn, so a typo fix costs
  one message instead of a provider round trip. A diff appears with «Применить»
  and «Отмена», and nothing on disk changes until the first is pressed. A single
  dash as the replacement deletes the lines, because a chat never sends an empty
  message.
- **Lines, not a text match.** The first design was "send the old text, send the
  new text, refuse an ambiguous match". That asks the person to solve a problem
  the command created: a string that appears three times needs a fourth message
  of context to disambiguate. Naming the lines has no such state — the file
  position is the answer — and the spec now says so instead of describing the
  version that was not built.
- **The write re-reads the file.** The button carries a decision, not a copy of
  the file: on the press, the lines are read again and compared with what the
  diff showed. If a turn changed them in between, the answer is "the file
  changed, run /edit again" and nothing is written. That is the difference
  between an undoable edit and a silently overwritten turn.
- **The fence covers writing.** `writeTextFile` sits next to `readTextFile` in
  `lib/file-fence.mjs`, with the same refusals: nothing outside the topic folder,
  never a directory, nothing that would grow past 512 KB, and never a new file —
  editing a file that disappeared is a refusal, not a creation.
- The file keeps the trailing newline it had. Adding one would show up as a
  change nobody asked for, and some of this repo's own checks read that byte.
- `/edit` is in `/help` (work), `/menu`, the registry, and all three locales.
  Fifteen tests cover the parse, the preview, apply, cancel, delete, a multi-line
  range, a stale press, a file changed under the preview, the fence, and the
  no-folder answer. The full suite is 935 passing.

## 1.43.1

- **A state file that cannot be written no longer fails the command.** 1.43.0
  shipped `/ls` and `/view` calling `saveState()` directly, and on a machine
  that has never run the bridge — CI's clean home, or a fresh install — the
  atomic write throws before the card can be drawn. Remembering a card's rows is
  a convenience: the card already reached the person, so the save now logs
  `state save failed [STATE]` and lets the command finish. This was invisible
  locally because the developer machine has that folder.
- The bug is covered by a test that points `DSH_HOME` at an empty directory, so
  the clean-machine answer is checked instead of assumed.
- Nothing else changed: same commands, same behaviour on a machine that works.

## 1.43.0

- **Read the folder from the chat: `/ls` and `/view`.** Until now the only way
  to see what a turn had to work with was `/find` — which answers "where is this
  string", not "what is in here". `/ls [folder]` lists one folder of the topic as
  buttons, folders first, and `/view <file>[:line]` opens a file with line
  numbers, forty lines at a time with a «More» button for the next page.
  `app.mjs:412` and `app.mjs 412` both open at line 412, because a path pasted
  out of another app carries a colon and a path typed on a phone carries a space.
  Both commands read through the same fence `/find` uses: nothing outside the
  topic folder, nothing binary, nothing over 512 KB, and `/ls <file>` opens the
  file instead of complaining that it is not a folder.
- **A card outlives the folder it was drawn from.** Pressing a folder replaces
  the card with that folder, so walking back is `/ls ..` rather than a growing
  stack of messages; pressing a file opens it under the folder card. Rows carry a
  number, not a path — callback data is capped at 64 bytes and a path is longer
  than that — so a card from an older listing answers "run /ls again" instead of
  opening whatever moved into that place.
- **The topic's own folder, and no other.** `/ls` and `/view` do not fall back to
  the install folder the way `/find` does: a topic with no `/cd` is told to bind
  one, rather than listing the bridge's own directory.
- `/ls` and `/view` are in `/help`, `/menu` (the work section), the panel, and
  all three locales.

## 1.42.0

- **The workspace group is written by the host that owns it.** 1.39.0 closed
  issue #3 by editing `workspace.json` from the bridge process, with the
  caveat that a running `dsh web` holds that file in memory and can drop the id
  on its next write. The addendum on the issue named the better place: the
  shipped DSH plugin runs inside the host, so it can call
  `workspace.attachSession` itself. `plugin-bridge.mjs` now reconciles once at
  boot and every 30 s: every persisted session that no workspace lists and whose
  folder matches one gets attached through the public API, and a folder that
  matches nothing stays Ungrouped. Subagents and child sessions are never grouped
  on their own, an id already listed is untouched, and a host without
  `workspaceRegistry` / `sessionPersistence` is left quiet rather than broken.
  Seven tests drive `reconcileOnce` with a fake context, so the grouping itself
  is checked without booting a desktop.

## 1.41.2

- **An empty note file is removed when its turn ends.** Every turn creates a
  per-turn thought file; a turn that wrote no note left it at 0 bytes, and one
  real folder had 269 of them out of 285. The card is finished before the unlink
  runs, so nothing reads the file afterwards, and a file with a line is kept.

## 1.41.1

- **A note cannot land in General while its turn is elsewhere.** `say.mjs
  --chat <id>` without `--thread` meant thread 0, and thread 0 is a group's
  General topic: a session that knew only the chat wrote its working notes there
  while its card named another topic, and nothing said so. The live marker for
  the folder completes the half a flag carries and prints `--thread missing:
  using topic N of the turn running in this folder`; a caller that passes both
  keeps its own topic, and no target at all is still a refusal.
- Reported from a real group. The markers and files on disk were consistent when
  checked, so this closes the hole the symptom needs rather than claiming the
  exact line that produced it.

## 1.41.0

- **`/start` opens a five-step tour.** The command list answers "what is the
  syntax"; it never answered "which of these do I need today". Five cards —
  the topic is a session, the model and its price, files, the turn and the way
  back, the switches and the rhythm — each naming one command and carrying it as
  a button, so the tour hands the person to the real command instead of
  describing it. The step lives in the callback data, so a card survives a
  restart, a stale button is clamped to a real step, and the last card ends at
  `/menu` and `/help`.

## 1.40.1

- **`/start` answers.** Telegram sends it when somebody opens the bot — the
  first thing a new person presses — and the bridge knew no such command, so a
  beginner's first sentence was "unknown command". It now answers with what the
  bot is and the three commands that make it usable, and appears in `/help` and
  the button panel like any other command.
- **README: `First run`** — the defaults `setup.mjs` leaves behind in one table
  (profile, folder, idle limit, ceiling, parallelism, fallback, voice, log) with
  where to change each, and the three commands to start with.
- **README: `Lines in the bridge log`** — the phrases people paste when
  something looks broken, each with what happened and what to do: the long-poll
  timeout that was simply retried, the 409 conflict of two pollers, the idle
  interrupt, a CLI that printed nothing, a stale button card. `TG_POLL` and
  `TG_NET` join the reply-code table.

## 1.40.0

- **`/find <text> [path]` — where a string lives in this project.** The chat could
  send a file and show a diff, but not answer "which file has this line", the
  question that sends a person back to their desk. The search is literal, so a
  query with `.`, `*`, `(` or `\` searches for those characters instead of
  throwing; it is bounded by files, milliseconds and depth, and says when the
  walk stopped. Twenty rows come back as buttons, with the total and a hint how to
  narrow; a file that is binary or over 512 KB is skipped and counted, never read.
  Pressing a row opens the file at the matched line, marked `▶`, with a **more**
  button that pages forty lines at a time.
- **One fence for every file the chat touches** (`lib/file-fence.mjs`): a path
  outside the topic folder is refused with the folder named, a file is opened only
  when it is plausibly text and under the cap, and the walk skips `.git`,
  `node_modules` and their kind. `/ls` and `/edit` will read through the same
  fence, so the rule cannot drift between three commands.
- `lib/` joins the published files; the fence is imported by shipped modules.

## 1.39.1

- **A subagent is visible in the card as one honest line.** The headless stream
  has no event type for subagents — a scan of its JSON stream found seven types,
  and `subagent` is not one of them — so a subagent reaches the bridge as an
  ordinary tool call plus a later result. The card now shows the task it was
  given when the call starts, and adds the measured duration when the result
  arrives (`subagent: Проверить релиз · 42s`), with a `✖` when it failed. The
  duration is wall clock between the two events, because that is the only source
  the stream offers; token counts and live progress would need a DSH plugin.

## 1.39.0

- **A Telegram session now appears under its folder in the desktop sidebar**
  (issue #3). The sidebar groups by a membership list — `workspace.json` →
  `tables.workspaces[<id>].sessionIds` — and only the web host or a one-time
  migration ever wrote to it, so a headless turn produced a session that worked
  and looked homeless. After a turn the bridge adds that session id to the
  workspace whose `path` is the turn's folder: once, idempotently, atomically
  (temp file plus rename, so a host holding the file never reads half of it), and
  only when the id is absent everywhere. A folder no single workspace claims is a
  refusal, logged and left alone — the wrong group is worse than "Ungrouped",
  because it claims the session ran somewhere it never did.
- **A 💭 line finds its turn without the environment** (follow-up to 1.38.8). The
  bridge now writes one marker per running turn — pid, topic, folder, note file —
  and `say.mjs` reads it when the shell inherited nothing: a turn running in this
  folder is a fact, so no guessing is involved. Zero or two live turns in one
  folder is still a refusal, for the reason the guessing was removed in the first
  place.

## 1.38.8

- **A 💭 line is no longer lost when the sandbox forbids the write.** A turn that
  runs in a project folder may have `~/.dsh` outside its writable area: the note
  file refused the append with `EPERM`, `say.mjs --thought` exited 6, and the
  decision never reached the chat. It now falls back to sending the line as a
  real `💭` message — the person sees it, the stderr line says why it did not go
  into the card, and the exit code is a failure only when both paths fail.
- `DSH_TG_THOUGHTS` overrides the thoughts directory, so the fallback is
  testable without breaking a real installation.

## 1.38.7

- **The turn card is now a choice, not a wall.** Every turn ends with one card,
  and it used to carry everything the bridge knew: speed, thoughts, steps,
  context, cost, cache and reasoning, in that order, for everyone. `/card` lists
  those rows as buttons: tap one and that block stops appearing in this topic
  from the next turn. The choice is per topic and survives a restart.
  A topic that never chose keeps the full card, so an update never shortens a
  card someone was reading. The head stays either way: a card without a duration
  is not a summary of a turn.
- **The renderer reads the same switch the command writes.** `chat/panel.mjs`
  takes the chosen set and drops the rows it excludes, instead of deciding for
  itself what a card carries — the drift that would otherwise make `/card` a
  promise the card does not keep.
- **A press answers.** Toggling redraws the card from state (a double tap settles
  on one truth), answers «Включено»/«Выключено», and an id this build does not
  know says the button is stale instead of writing a key nothing reads.
- `/help` documents `/card` next to `/model`, `/cost` and `/thoughts`, in all
  three locales, with a sentence of its own.

## 1.38.6

- **A refused key is no longer reported as an unrecognised voice message.** A
  speech engine answering 401 or 404 says the same thing on every attempt, but
  the chat got «Не распознал голосовое» — the same sentence a mumbled clip gets —
  and the batch sent every clip through the same doomed request. The transcript
  result now carries `fatal` and the status: a refused key, a model the server
  does not have, a rejected request, a missing key, a broken `voice.cwd` or a
  non-absolute `voice.python` all stop the batch at the first clip and say which
  setting to fix. Load is left retryable, because 429 and 5xx do change their
  mind: those keep the old line, with the status in it.
- **The rest of a batch is counted, not sent.** One refusal explained, the
  remaining clips are skipped and one line at the end says how many were left
  out — previously each clip cost a download and printed the identical warning.

## 1.38.5

- **The settings card opens the thing it names.** A row like «Модель» runs
  `/model`, whose answer is a card with buttons. The press handler kept only the
  text of whatever the command answered, so the model card arrived as a plain
  message: it named the current model and gave no way to change it — the settings
  screen could describe the install but not edit it. A card-shaped answer is now
  sent under the settings card with its keyboard, in the topic it was asked in,
  and a plain answer still comes as one line. `/fallback`, `/permissions`,
  `/preset` and `/cd` sit behind the same door and open the same way.
- **The last thought of a turn reaches the card.** The progress card re-reads the
  decision trail every three seconds, so a line written in the final seconds —
  "the result is checked", the one that says how the turn ended — landed between
  two ticks and never appeared at all. The card now reads the trail once more
  before it is finished, and only while `/thoughts` is not off.

## 1.38.4

- **A rewind button no longer answers "undefined".** `answerRewindPress()` was
  handed the unbound `t`, and it calls `t(key, vars)` with one argument, so the
  i18n read the key as a language and returned `String(undefined)` — every press
  on the card replaced it with the single word *undefined*, in every language.
  The caller now binds the topic's language, and the helper itself falls back to
  the key when a translation is missing, so a caller's binding mistake stays
  visible instead of becoming a message.
- **"Back N" on the usage card cuts; it no longer only cancels.** Both buttons
  carried the verb `n`: the quick pick as `rw:n:<steps>`, the cancel as `rw:n::`.
  The handler read the verb alone, so `/rewind` followed by "back 2" cancelled
  and removed nothing — the one path the feature exists for. A step count now
  decides: `rw:n:<n>` cuts, `rw:n::` cancels, and both take the same one-use
  ticket, so a double tap still cannot cut twice.
- **Picking a model for one topic acknowledges the press.** That branch switched
  the route, wrote the state and sent its confirmation, but never answered the
  callback, so Telegram kept the spinner for 45 seconds and then reported that
  the tap never answered — a switch that worked, shown as a failure, with the
  confirmation arriving after the person had already pressed something else. The
  toast now carries the route that took, before the confirmation text.
- **Three cards stop losing their buttons on the way out.** `/load`
  (control/cmd-load.mjs), the held-turn notice (work/load-guard.mjs) and the
  sandbox notice (chat/handle-message.mjs) hand their markup over as
  `reply_markup`, and `sendWithMarkup()` read only `extra.keyboard` — so the
  `/load` card arrived without its refresh and guard buttons, and the sandbox
  notice told a person to open `/permissions` with a button that was never drawn.
  Both shapes now go through the same conversion, and a keyboard with nothing
  pressable is logged and sent without buttons instead of arriving empty.

## 1.38.3

- **The `/model` endpoint tap now reaches the model list.** The report was always
  the same: tap an endpoint, nothing happens, the card stays on step one, and
  there is no way to test a turn on another model without asking an agent to do
  it by hand. The cause was one field name. `modelCard()` builds buttons as
  `{ text, data }` — this module's own shape — and the redraw sent
  `card.keyboard` straight to Telegram, which knows only `callback_data` and
  rejects a button that has text and no payload with `can't parse
  InlineKeyboardButton: Text buttons are not allowed in the inline keyboard`.
  That rejects the whole edit, so the second step was built, sent, and refused
  every time since the two-step card shipped. The redraw now converts with the
  same `inlineKeyboard()` every other keyboard uses, and the re-send fallback
  gets the converted rows too — a fallback carrying the bad shape fails for the
  same reason the edit did.
- **The test asserts the wire shape, not the local one.** Twenty-five green tests
  covered this card and none of them caught it, because they checked that the
  keyboard had rows after building it in memory, where `data` is correct. The
  press test now walks every button of the edit and of the re-sent message and
  requires `callback_data`, at most 64 bytes, and no leftover `data` field — the
  three things Telegram checks before it will draw anything.

## 1.38.2

- **A turn that ends without an answer asks once more instead of apologising.**
  Reported from a live topic, with the log to prove it: `turn ok … 994s
  tools=39`, then `reasoning echo suppressed … (3252 chars)`, then `sent …
  len=96`. The turn did the work; the CLI reported the model's own notes as the
  final text; the bridge refused to forward a page of thinking — correctly — and
  sent only the apology, so nearly seventeen minutes of work ended in a sentence
  that said nothing. The work was still in the session, so `chat/reply-guard.mjs`
  now asks once more in that same session with `REPLY_NUDGE` and sends the real
  answer when it arrives. The apology stays for the case where the second attempt
  also comes back as notes, because silence is worse than either.
- **A leaked thinking block no longer reaches the chat.** Some routes stream
  reasoning into the text channel, so the reply arrives as
  `<thinkingAll done. Now the final answer. …` — a string the reasoning block
  does not contain, which is why the guard missed exactly its target case:
  `reasoning.includes(answer)` was false by one marker. `stripThinkingBlocks()`
  now runs before the comparison: a closed `<thinking>…</thinking>` block is
  dropped whole, a stray or unclosed marker is removed and the rest kept, and the
  final send strips it too, so a real reply with a leaked marker keeps its text
  without showing the marker.
- **The `/model` endpoint step reaches its models even when Telegram refuses the
  edit.** Tapping an endpoint was handled — `model press md:!p:unorouter` in the
  log — and the screen still did not change, because `redraw()` ended in
  `.catch(() => {})`: the one failure that matters was the one failure that said
  nothing. The refusal is now logged, and the card is sent as a new message so
  step two is reachable either way. Both halves are pinned by tests: the router
  that a real tap goes through must translate, redraw and claim, and a refused
  redraw must still produce a keyboard.
- **Command reading moved out of the message handler.** `handle-message.mjs` had
  grown past its 500-line ceiling, and the block it was carrying — mapping a
  collapsed head like `/apprestart.confirm` onto `/app restart confirm` — is
  command knowledge, not the business of one-message-becomes-one-turn. It is
  `commandParts()` in `chat/commands.mjs` now, with the reply guard in
  `chat/reply-guard.mjs`.

## 1.38.1

- **Speech runs before the first `init`.** `chat/media.mjs` spawned the local
  engine with the live install (`~/.dsh/tg-bridge`) as its working directory. On
  a checkout that had never been initialised that directory does not exist, the
  spawn failed with `ENOENT`, and `transcribe` returned an empty transcript with
  no hint why. CI had been red on all three runners since 1.34.1 for exactly
  this reason, while the suite stayed green on the one machine that had an
  install — a test that only passes where the product is already installed
  proves nothing. The working directory now falls back to the temp directory
  when the install is absent, and `test/voice-providers.test.mjs` runs the engine
  in a child process with `DSH_TG_HOME` pointed at a path that does not exist,
  so the empty-install case stays covered.

## 1.38.0

- **A provider's timeout page is no longer posted as the answer.** Reported from
  a live topic: `[req_e00194ab] [deepseek-v4.1-flash] **Request exceeded 570s
  limit** … **Recommended tools:** — these responses are optimized for
  opencode, [CC] and Codex`. The turn exited 0 — the provider delivered its
  error page through the normal channel and the CLI reported it as the model's
  final answer — so the bridge logged `turn ok`, sent the wall of text to the
  chat, and never walked the fallback chain: nothing had failed as far as the
  pipeline could tell. `turn/provider-banner.mjs` now recognises the shape (a
  request id or a `request exceeded Ns limit` line, plus the vendor's own
  "How to fix" / "Billing" / "Recommended tools" scaffolding) and `turnOutcome`
  turns it into `PROVIDER_TIMEOUT: 570` with no text, so the chain runs and the
  chat gets one line in its own language instead of an advertisement. A banner
  with real work behind it keeps the work. Detection is strict on purpose: an
  answer that merely QUOTES such an error is an answer. `timeout` is its own
  fallback family, claimed first — the vendor page also says "large context
  window" and "Billing", so a later rule would explain the switch with the
  wrong sentence — with a one-replay budget: the first attempt already spent
  the provider's whole clock.
- **`/dsh` says which harness is installed, and updates it in two steps.** The
  bridge now checks the running [DSH] against `engines.dsh` (`core/dsh-version.mjs`:
  a real semver comparison, prerelease rules included) and offers one button
  when npm has a newer one. `/dsh update` shows the exact command, the button
  asks again, and `/dsh update confirm` installs and names the restart. `/doctor`
  gained the same row, so "is my harness the one this release was tested with"
  is answerable without leaving Telegram.
- **`/status` no longer re-parses the whole session log on every press.** The
  stats are cached per file (`chat/thoughts.mjs`), four entries at most, and a
  file that only grew is resumed from its last frame instead of decompressed
  from the start.
- **`/status` names the desktop profile only where it applies.** The UI row
  described the desktop's route inside a card about one topic.
- **The pin switch could not be applied to every topic.** It read only the
  topic's own pin, so `/pin <value> all` looked accepted and changed nothing;
  the settings card now falls back to the global pin and has a second row that
  writes it.
- **A turn could file a goal under any topic it named.** `goal.mjs` refuses a
  `--key` that disagrees with `DSH_TG_KEY` (exit 2) unless `--force`, so a turn
  in one topic cannot move another topic's goal.
- **Commits are reviewed before they land.** `jev-gate.mjs` runs the Jev review
  over the staged diff in the pre-commit hook, skips cleanly without a key, and
  writes its verdict into the commit itself.
- **`/compact` answers instead of denying it exists.** The engine's manual
  compaction is a command of the *app* chat: sent as plain text through the CLI
  it reaches the model as an ordinary prompt, is billed, and compacts nothing
  (measured: one extra turn, 13319 input tokens, no compaction). The bridge used
  to answer "Неизвестная команда", which was also wrong. `control/cmd-compact.mjs`
  now reads the live `thresholdRatio` out of the profile's `cordis.patch.yml`,
  names the tokens the last turn actually sent, says where manual compaction
  lives, and offers the one press that works here — `/new` — as a button. Three
  languages, and the threshold is read from the install, never assumed.
- **The bot's menu is re-asserted on every start.** `bot-menu.mjs` claimed the
  bridge "re-asserts it on start" and had no caller outside `init`/`setup`;
  `setMyCommands` is global state any other plugin can overwrite, and one already
  had (31 Chinese rows this bridge cannot run). Startup now installs the
  registry's menu for `ru`/`en`/`zh` and logs the count it read back — three API
  calls and a log line, never fatal.

## 1.37.1

- **Every `/model` button works again.** `control/model-card.mjs` passed `t` into
  the press handler without importing it, so `modelPressRouter` — the only caller
  that has to supply the translator itself — threw `ReferenceError: t is not
  defined` on every tap. The card always drew; nothing it offered ever acted.
  The picker's own tests missed it because each one calls `handleModelPress`
  directly and passes its own `t`, and the `unresolved-calls` guard missed it
  because it looks for calls (`t(`) and treats a parameter of any function in the
  file as visible module-wide. `test/model-picker.test.mjs` now drives
  `modelPressRouter` itself with a stubbed transport, so the path a real tap
  takes is covered; removing the import makes that test fail and only that test.
- **`/model` can switch the whole install from the card.** The scope row
  (`🌍` / `💬`) had no test through the router either, so it shipped dead in the
  same way: the mode toggle is what makes "change every topic at once" reachable
  without typing `/model <route> global`. It now carries the endpoint it was
  pressed on, so switching the mode while choosing a model keeps that model list
  on screen instead of throwing the choice away.
- **The route picker is two steps: the endpoint, then its model.** Every provider
  used to be drawn as a `— provider —` heading row, which is a button with no
  callback data, and `inlineKeyboard` deletes those (it must: Telegram rejects the
  whole message otherwise). The headings never reached the chat, so the card
  arrived as a flat list of model names — seventeen of them on this profile — in
  which `deepseek-v4.1-flash` from two different endpoints was two buttons with
  the same text and different actions. The card now opens on the endpoints, each
  with its route count and the tick on the endpoint answering, and a second screen
  lists that endpoint's models. The endpoint is on the header there, so a model
  name is unambiguous and nothing is drawn that the keyboard would drop. Choosing
  a model returns to the endpoint list with the tick moved; the back row is one
  tap; refresh keeps the step it was pressed on.
- **A stream the provider cuts mid-call moves to the next route.** A 1134 s turn
  with 130 tool calls ended as `PI_AI_ERROR: OpenAI Responses stream completed
  with an unfinished tool call: pwsh (…)`. The stream closes between
  `output_item.added` and `output_item.done`, so the arguments never arrive: the
  pipe was cut, not the task. It matched no failure family, so the chain logged
  "not a route fault" and broke on its first entry, and the turn ended holding
  an error no other route had been asked about. It is now the `stream` family,
  the switch line calls it "the provider ended the answer mid-call", and it
  carries a budget of one — the replay costs a whole turn, so one other route
  answers "this proxy or this turn" and the chain stops instead of spending seven
  turns on the same question.

## 1.37.0

- **`/every 09:00 text` runs that text every day at that time.** The schedule
  reuses `/remind`'s parser and clock instead of a second time implementation:
  `parseEvery` refuses `+15m`, `25:00` and a missing text with the same words a
  reminder uses, and `nextClock` turns the wall clock into the next local
  `09:00`. `/every list` numbers this chat's schedules with their next run and
  their text,
  `/every rm 2` removes one by that number, and a bare `/every` answers with the
  usage line — in the language of the topic, like every other command.
- **A firing is a real turn, not a notification.** The tick builds a synthetic
  message for the row's own `(chatId, threadId)` and hands it to the same
  `redeliver` path an incoming message takes, so the agent reads the text and
  does the work; the firing path never calls `send()` itself. Because
  `redeliver` resolves only when the turn ends, the due rows are dispatched
  together rather than one after another.
- **Catch-up fires once, and nothing fires twice.** A tick claims a due row by
  moving `at` to the next occurrence and persisting that in the same
  `saveState()` *before* delivery: a bridge that was down for four days fires
  the missed occurrence exactly once, a restart replays nothing it already
  claimed, and a delivery that fails is one log line rather than a retry every
  twenty seconds. The next occurrence always comes from `nextClock`, never from
  `at + 24h`, so a schedule follows the clock across a DST change instead of
  drifting an hour.
- **A deleted topic is a log line, not a crash.** A row whose topic no longer
  exists (`sendChatAction` is rejected) is skipped under the tick's own
  `try/catch`, the skip is written to the log with the chat and thread, and the
  row still advances to its next occurrence. The cap is twenty schedules per
  chat, across topics, and the refusal names the number.
- **The words live in `i18n/{en,ru,zh}/every.mjs`.** Thirteen strings pushed
  `ctrl.mjs` past the 500-line ceiling, and a table of its own is where the
  neighbours (`diff.mjs`, `endpoint.mjs`) already keep a command's surface.
  `every` is a documented control command, has a `/help every` page and a
  `Tuning` entry beside `remind`. `test/every.test.mjs` covers the parser, the
  claim function, a restart catch-up, double-fire, the cap, the three locales
  and the lost topic.

## 1.36.0

- **The chain no longer dies on the first error it cannot name.** A prompt past a
  model's window comes back as `CONTEXT_WINDOW_EXCEEDED`, which matched no failure
  family, so the walk read it as "not a route fault" and stopped — six routes
  untried, and a turn that had been failing over correctly ended frozen on a raw
  provider string. Context is a family of its own now, the longest-window route is
  asked first when it hits, and the walk carries on. The same error is no longer
  replayed: `replaySafe` covers `refused` and `context` together, because those two
  are properties of the request, not of the route that happened to answer it.
- **A spent balance behind a 403 is a balance, not a refused key.** `AUTH: …
  (403): Your subscription allowance for this period is used up and your wallet`
  was classified `auth`, which told the reader their key was rejected and sent them
  to the wrong fix. Money words now win over the status code, `explainFailure`
  splits `INSUFFICIENT_QUOTA` (a balance) from `INVALID_KEY` (a key), and
  `MISSING_CREDENTIAL` keeps its own sentence in front of both. The two failures
  read as what they are: "баланс провайдера пуст" versus "ключ не принят".
- **`/model` can change the whole install, not only the topic it was opened in.**
  `/model <route> all` existed and the card never offered it, so the panel's only
  visible switch moved one topic while the profile — the default every other topic
  follows, and the thing a fallback chain is built from — stayed where it was. The
  card carries a scope row that names the mode that is on, route buttons carry the
  scope they will write, and the header stops claiming to describe this topic while
  the card is in the global mode. `@` marks a global press, which leaves a provider
  legitimately named `all` reachable.
- **Advice stopped naming a command that does not exist here.** The
  context-overflow messages told the reader to run `/compact`. The desktop profile
  mounts `command-compact`; the headless profile that serves Telegram does not, so
  the one line meant to rescue a stuck turn answered "unknown command". They now
  point at `/new` and `/rewind 2`, both real. `test/commands.test.mjs` gains a
  guard: any `/command` in a user-facing string must be one the dispatcher accepts,
  matched in command position so `on/off` and a `~/…/cordis.patch.yml` path are not
  read as commands.

## 1.35.0

- **The checkout has a shape.** Seventy-seven modules left the repository root for
  six folders named after the question they answer — `core/` (paths, state, keys,
  the dictionary), `chat/` (one message, arrival to card), `turn/` (queue,
  progress, steer, failures), `model/` (routing, prices, cost), `profile/` (the
  person, the agent, their settings), `work/` (diffs, forks, schedules, reports).
  The root keeps eleven entry points and nothing else. 566 import specifiers were
  rewritten across 153 files; no behaviour changed. `docs/LAYOUT.md` is the table.
- **Entry points stayed put on purpose.** `README.md`, `QUICKSTART.md` and the
  progress protocol every agent turn uses say
  `node ~/.dsh/tg-bridge/say.mjs --thought "…"`. A library may move; a path a
  person types may not.
- **Two path bugs the move made visible.** `control/cmd-bridge.mjs` built its
  `/restart confirm` target as `./bridge.mjs` next to itself — a file that has
  never existed — so a restart that reached that line spawned nothing and the chat
  went quiet; it now resolves `../bridge.mjs`. And `cli.mjs` derived its copy list
  by keeping the `files[]` entries that end in `.mjs`; now that `files[]` names
  folders, that filter would have mirrored eleven modules and none of the code they
  import, so `expand()` walks the folders first. `test/sync-runtime.test.mjs` runs
  the real script into a temp directory and boots the result.
- **Coverage tests had to follow the files.** `test/bridge-wiring.test.mjs`,
  `test/engines.test.mjs` and `test/package-files.test.mjs` scanned the root with
  `readdirSync`; after the move that would have checked eleven files and passed.
  They now read `files[]` (which expands folders) or recurse the tree.
  `test/cli-sync.test.mjs` asks whether a module is *covered by* a listed folder
  instead of whether it is named literally.
- **Two stray documents came in from the cold.** `INJECTION-AND-REPLIES.md` and
  `ONBOARDING-PLAN.md` moved under `docs/`, which already ships whole.

## 1.34.1

- **The docs are in the package.** `docs/VOICE.md` was written for 1.34.0, linked
  from the README and quoted by the bot's own "voice is not set up" answer — and
  then left out of `files[]`, so every npm install got a dead pointer. Eight other
  pages were missing the same way: the list named five documents by hand and had
  drifted. `files[]` now ships the folder, and `test/package-files.test.mjs` fails
  if a page under `docs/` stops shipping.

## 1.34.0

- **Speech is a choice, not a vendor.** `voice.provider` picks the backend, and the
  bridge stops assuming the model it happened to install: `script` runs a local
  Python transcriber, `command` runs any program that prints or writes the
  transcript, and `openai` posts to any OpenAI-compatible `/audio/transcriptions`
  endpoint — OpenAI, Groq, or a local server. A `command` engine may answer as
  plain text, as JSON (`{"text": …}` or Vosk's `{"result": […]}`), or into a file
  named by `{out}` in the argument template. The old keys still work: with no
  `provider` the shape is guessed from them, in that order. `docs/VOICE.md` has a
  ready-made block for each. `test/voice-providers.test.mjs` runs a real HTTP
  server and real child processes, because the request body and the three output
  shapes are the whole feature.
- **A voice note with no backend is no longer silence.** The audio was dropped
  with a log line and nothing in the chat — the person was ignored and had no way
  to learn it was a setting. The bridge now answers once per batch with what is
  missing and the three ways to fill it in, in the topic's language.
- **Both cards name the model that answered.** The settings card and `/model`
  describe the route a topic is *configured* with; after a fallback that is not
  the route that replied. A successful turn records `{ model, switched }` per
  topic and the card adds `Ответила deepseek-v3.2 (fallback)` — once the primary
  answers again the line goes back to naming it without the caveat.
  `test/answered-model.test.mjs`.
- **Four ways a string reached outside the directory the bridge owns.** `/app
  restart` killed every `DeepSeek Harness.exe` by image name instead of the pids
  it had just listed; a session id from `/sessions <id>` was joined into a path
  unchecked; `/skills <name>` could be walked out of `skills/` with `../..`; and
  the voice backend accepted a relative interpreter (looked up on `PATH` *and* in
  the working directory) and any `cwd` at all. Each is closed at the point the
  string arrives, `test/guards.test.mjs` pins the first three, and the update
  root, `/soul` rewrite and derived-profile prune already had their containment
  checks — they are named in the same audit and stay.

## 1.33.3

- **Comments are back to the characters they were written with.** Five dashes in
  `callbacks.mjs` had gone through a cp1251 round trip and shipped as `â€”`.
  Behaviour never changed — it was a comment — which is exactly why nothing
  caught it: no test reads the files. There is one now. `test/encoding.test.mjs`
  reads every shipped module and fails on the shapes a cp1251 round trip leaves
  behind, so the next edit that mangles text is caught before the release rather
  than by a reader.

## 1.33.2

- **The tabs of the settings card now change the page.** `commandFor` answered a
  tab press with `{ tab: 'agent' }` and no page, so the press redrew the default
  page — `reply` — whatever tab was tapped. Telegram refused the edit as
  "message is not modified" and the press looked dead: the fourth tab of a card
  that had been "broken" for weeks was one missing field, and the log from 1.33.1
  named it in one line. A tab answer carries its own page now, and the invariant
  is a test: pressing `agent`, `updates` or `health` must produce a message that
  differs from the one on screen.
- **Pressing the value already in force says so.** The redraw is refused in that
  case, which used to be silence; the toast is `Уже так и стоит` in the presser's
  language.

## 1.33.1

- **A press always answers.** Three paths could leave a button with no reaction
  and no line in the log: a payload from an older card, a handler that threw
  before answering, and a card that redrew itself into an identical message. All
  three now answer — the stale one with an alert that stays on screen, the failed
  one with `/logs errors` pointed at — and every accepted press is named in the
  log the moment it arrives, so "the menu does nothing" can be told apart from
  "the press never reached the bridge".
- **Silence has a deadline.** `quietGuard` watches the press and the command that
  follow it: if nothing visible is produced within 45 seconds the guard says so
  once, in the chat, whether the handler is still running or already returned.
  This is the case that had no answer before — not a crash, just a wait with no
  end visible from the phone.
- **Card calls are fast now.** `tg` allows 60 seconds and three attempts, so a
  single tap on a card could sit on a spinner for three minutes while the flaky
  route retried underneath. `tgFast` gives every press-path call 8 seconds and two
  attempts; the fast path stays fast and the retry still covers the bad route.
- `handleCardPress` and `boundSetOf` moved from `callbacks.mjs` into
  `settings-press.mjs`, and `/stop`'s inline turn kill now uses the `killTurn` it
  duplicated. The router stays a router, and both files fit the ceiling.

## 1.33.0

- **A model per topic, and the profile is only the default.** One model for the
  whole install meant the choice that suits an engineering chat slowed down a chat
  for thinking out loud. `/model` now names the scope it changes — `This topic:`
  or `Profile default:` — and a press stores the route in that topic alone, with
  `↩ Follow the profile again` as the way back. The next turn boots a copy of the
  topic's profile with the `agent-default-model` row rewritten; every other key of
  that row survives, so a model switch cannot silently drop `reasoningEffort`, and
  the copy is rebuilt whenever the profile changes. `/model <route> all` writes the
  profile itself and says how many topics keep their own choice; `/model auto`
  deletes the topic's route and reports it when there was none. Commands edit the
  bound profile, never a generated copy, and `/profile` no longer lists those
  copies among the profiles a person made.
- **The description was rewritten around what the bridge does.** The README opened
  with four lines of scene-setting and then twenty-four bullets of mixed weight;
  it now opens with what a topic is, puts the model-per-topic rule in the first
  bullet, and states the remaining features as claims with their scope attached
  instead of adjectives. The npm description says the same thing in one line.
- `/help` and the `/menu` panel name the new scope in every language.

## 1.32.0

- **`/model` is a picker, not a list of names.** The old card printed bare model
  ids, and the same id can be served by several providers — `deepseek-v4.1-flash`
  appeared twice with nothing to tell the rows apart, and `/model
  deepseek-v4.1-flash` quietly kept whichever provider the profile already had.
  A bare `/model` now draws every **route** — provider and model together,
  grouped under the provider, with `✓` on the one in force — and each route is a
  button. A press names the full route, so it cannot mean "the fourth model" if
  the profile changed between drawing and tapping; a route whose name will not
  fit in Telegram's 64-byte payload gets no button at all rather than a wrong one.
- **`/endpoint` adds a provider from the chat, without a model turn.** Adding one
  is four facts typed once, so it is parsed and written directly:
  `/endpoint add <id> <https://url/v1> <KEY_ENV> [model,model]`, `/endpoint list`,
  `/endpoint rm <id>`. Only the *name* of the key variable is typed — a pasted
  `sk-…` is refused and the profile is not touched. The URL must be https (http
  only for localhost) because a key rides on every request. Re-adding an endpoint
  adds models and never reorders or drops the ones already there, and a new model
  shows up on `/model` as a button immediately.
- **Working notes have two scopes.** `/reasoning` already followed the topic
  first and the install second, but the install default could only be set by
  editing `config.json`. `/reasoning off all` (or `card`/`chat`) now sets the
  default every other topic reads, while a bare `/reasoning off` still changes
  this topic only. The settings card shows both rows side by side. A topic with
  its own choice keeps it, and the answer says so instead of claiming every topic
  changed.
- The `/help` models row and the `/menu` panel now name `/endpoint`.

## 1.31.1

- **`/version` and `/update` can no longer disagree.** They are one card, but
  each asked npm separately, and on a slow runner one `npm view` answered while
  the other timed out — so the same question, asked twice, gave "1.31.0" and
  "offline". The answer is now memoised for a minute. A minute of staleness means
  nothing to a release check; two answers to one question is a bug a person can
  see. It also stops `/update` twice in a row from blocking the bot for 45
  seconds each time.

## 1.31.0

- **`/diff`: the review loop, from a phone.** A turn that changes files used to end
  with "done" and a `git diff` a person had to open on a desktop. `/diff` parses
  the working tree into files and hunks and draws one card: the file list with
  `+n -m` per file, the hunks that fit, and two buttons per hunk — **explain this
  hunk** (which asks the agent about exactly that patch, not about "the diff") and
  **revert this hunk**. Reverting one hunk is the case that matters: the change was
  right except one piece, and undoing the whole turn to fix one piece is not an
  option. `/diff stat` draws the file list alone, because on a phone that is often
  the whole answer.
- **A button is a hash of the hunk it was drawn from.** The id under each button is
  a SHA-1 of the path, the hunk header and the hunk body. A press that arrives
  after the file moved on — reverted, edited, committed — matches nothing and is
  refused with "that hunk is not in the diff any more", instead of reverting
  whatever now sits at that line number. This is the whole reason the feature is
  safe to expose as a tap: a stale button cannot act.
- **A revert is one patch, not a checkout.** `git apply -R --recount` replays the
  single hunk with its own header, so the rest of the file keeps what the turn did.
  The `index` line is dropped — it pins blob hashes that make a single-hunk revert
  fail for a reason nobody can act on — and a hunk that no longer applies changes
  nothing and says why.
- **The card says what it left out.** A character budget, not a hunk count: one
  lockfile hunk is bigger than twenty hunks of source. Whatever does not fit is
  counted in the text ("…N more hunks", "…N more files"), and the keyboard is capped
  at twelve rows for the same reason — a button that was not drawn is a button
  nobody presses, and a card Telegram refuses is worse than a card that admits it
  is partial.
- **`/diff` is on the panel and in `/help`.** One row in the Work section, one line
  in the help body, one sentence in `ctrl.help.about.diff`, in `en`, `ru` and `zh`
  — the same day, in all three, as everything else here.

## 1.30.2

- **1.30.1 was published and immediately superseded.** The first upload left the
  version staged and the retry could not overwrite it, so the same code went out
  again as 1.30.2. The two are identical apart from the version string; 1.30.1 is
  deprecated and points here. Nothing to do if you installed either.

- **A version earns its place by answering a turn, and a version that only ever
  throws is replaced by the last one that did.** 1.30.0 shipped a call to a
  function that did not exist. Every import resolved, every file parsed, the
  whole suite was green — and the first real message threw, so the person was
  left on a release that answered nothing. Nothing in the update path can catch
  that: a name that is never defined inside a function body is invisible to a
  static check, and only a turn that runs can prove otherwise. So the install now
  keeps a record per version: it is *proven* once it has answered, *faulted* when
  it throws a code fault, and *unknown* until then. Two code faults on a version
  that has never answered, while a proven version is still on record, put the
  proven one back — from npm, or from the copy the last update saved when the
  registry cannot be reached — announce it in the chat, and ask the supervisor
  for a restart instead of exiting under a half-finished turn. The record is
  narrow on purpose: a 402, a 429, a timeout and "all providers are busy" all
  reach a turn as errors, and none of them is a verdict on the release. Rolling a
  working install back because someone's balance ran out would be a worse bug
  than the one this fixes.
- **The supervisor catches the failure the bridge cannot report.** A release that
  throws while it loads never runs a turn, so nothing above ever sees it: the
  bridge dies, the minute tick starts it, it dies again, forever. The tick now
  keeps its own evidence — two starts in a row that never became healthy — and
  applies the same rule before it starts the bridge again. It also refuses to
  repeat a restore it just performed, and resets the count the moment a bridge is
  alive, so a laptop that reboots twice is not mistaken for a broken release.
- **`/update rollback` is the manual way back.** The automatic rule needs two
  faults before it acts, which is right for a machine deciding alone and wrong
  for a person who has already seen one. The command returns to the last proven
  release immediately, and says so when there is nothing to return to.
- **`/update` says what is proven about the version it is running.** The card
  used to list a version number and leave the reader to guess whether it worked.
  It now says "proven, N turns answered", "faulted, N code faults", or
  "installed, not yet answered", and names the release a rollback would return
  to. An install that has just updated is marked unproven rather than inheriting
  the old version's record — a rollback to nothing is not a rollback.
- **A 💭 line is no longer cut mid-word.** The thought stream clipped each line at
  140 characters with no ellipsis, so the chat showed sentences that stopped in
  the middle of a word ("…при провале — от", "…откатывается на по") and read as
  broken output rather than as a decision. Lines are now clipped at a word
  boundary with a trailing `…`, at a budget that keeps a real sentence readable,
  and the card and the chat show exactly the same text because both read it from
  one function.

## 1.30.0

- **A sandbox refusal no longer reads as a breakdown.** The CLI marks three
  different things with a `[sandbox: …]` line in a failed tool result: the policy
  denied a write, an escalation is available, or the sandbox runner itself broke.
  All three arrived in the chat as an ordinary failed turn, and the turn then
  ended with "сбой хода" — a word that sends someone to the logs for a decision
  they made themselves. The refusal is now its own line, after the answer, saying
  which mode refused, that nothing broke, and — for a broken runner — that this is
  a sandbox problem rather than a task one. One button leads to `/permissions`,
  because someone who has just been refused should not have to remember a command
  name. Repeated refusals in one turn are counted once per wall, not per attempt.
- **A release that cannot load no longer replaces one that works.** `/update`
  copied the fetched files over the running install and then asked for
  `/restart`; if the new code could not load, the restart killed a working bridge
  and started nothing, leaving the person in a terminal on a machine they
  installed a bot to avoid touching. The candidate for 1.29.0 did exactly that: a
  new module imported a name that did not exist, and 557 green tests said nothing
  because none of them loaded the file. The install is now checked before it is
  trusted — every relative import must resolve to a file that exports the name,
  and the entry points must parse — and a failed check puts the previous files
  back and says what is wrong with the release.
- **An update refuses to write into a filesystem root or the home directory.**
  The target comes from `DSH_BRIDGE_ROOT`, and a directory that merely contains a
  `bridge.mjs` — a checkout, a copy, a nested install — used to pass the only
  check there was. "Does it look like a bridge" is now backed by "is it a place
  where writing the whole package would be a catastrophe".
- **`/soul` stops deleting the rest of `AGENTS.md`.** The persona lives in the
  person's own global instructions file, and the old code replaced everything
  from the persona heading to the end of the file: a section below it, or a
  second persona heading, was silently lost by a `/soul` call, with no backup.
  Only the persona section is replaced now, the file is copied aside first, and
  whatever followed the section stays where it was.
- **A recursive profile sweep proves where it is sweeping.** `pruneDerived`
  deleted every `aset-*` directory under `DSH_HOME/profiles`, trusting the name
  pattern and the environment variable. It now refuses a target that resolves
  outside the directory it was given, so a `DSH_HOME` pointing somewhere real
  cannot turn a cleanup into a deletion.
- **Two tests that would have caught the release fault.** One walks every shipped
  module and asserts each named import exists in the module it comes from; the
  other asserts every relative import points at a file on disk. Both are static,
  because importing the bridge starts a poller.

## 1.29.0

- **The progress card says how full the context is.** A turn that runs into its
  model's context window dies expensively: the prompt is re-sent, billed, and
  rejected. The card now carries `📊 контекст 812k / 1M (81%)`, built from the
  provider's own `usage` and the window the profile declares. A live card shows
  it only from 75 % — a percentage that is always there is read once and then
  ignored — and the final card always shows it. When either side of the fraction
  is unknown the row is absent, not guessed: a percentage of an unknown
  denominator reads as a measurement and is not one.
- **`/cost`: what this session has spent.** Input, output and cache-read tokens
  are billed at three different rates, and the old single total could say "how
  big" but never "how much". `/cost` shows the three counts, the total, the
  per-turn average and the rates it used, and names its source: OpenRouter's
  published price for the same model, a market reference rather than the
  provider's invoice. Prices are cached for a week and filled by `/prices`; a
  turn never waits on the network for a number. The final card adds
  `💰 этот ход: $0.0042` when the cache knows the model, and says nothing when
  it does not — an invented invoice is worse than none.
- **Every "unknown" on the bill is named.** No usage in the log, no catalog on
  disk, no published price for this model, and a rate missing for one of the
  three kinds are four different sentences, and a partial total announces itself
  as a lower bound. The failure this replaces is a confident `$0.00` on a paid
  session.

## 1.28.1

- **`/profile` no longer throws on a fresh install.** It listed
  `~/.dsh/profiles` without asking whether the directory exists, and on a machine
  where DSH has not written one yet `readdirSync` is ENOENT: the first command a
  new user tries answered with an exception. Found by asking the suite a
  different question — "does every documented command answer?" — instead of "do
  the tests pass?".
- **Every documented command is now covered in every language.** Seven tests walk
  all 38 commands in en/ru/zh and assert three things a translation can break: the
  command claims its message, the answer is not empty, and no `{placeholder}`
  survives. `/soul`, `/skills`, `/seed`, `/send` and `/crew` had no test at all
  before — reachable, listed in `/help`, and nothing had ever proved they answer.
## 1.28.0

- **A turn starts on macOS and Linux too.** The turn runner spawned the Electron
  app by an absolute Windows path, and that was the only path in the code: on a
  Mac or a Linux box every turn failed with ENOENT on a file that cannot exist
  there, while the README promised three platforms. Which binary runs a turn is
  now one decision in one place (`dsh-launch.mjs`): the app with
  `--expose-internals <cli.js>` where the app is installed, the `dsh` command from
  PATH everywhere else, and `DSH_BIN` / `DSH_CLI_JS` / `DSH_APP_DIR` when the
  answer is neither. The plugin commands had already learned the PATH form; they
  ask the same question now, so there is no second copy of the answer.
- **App paths are computed per platform.** `LOCALAPPDATA` is empty on macOS and
  Linux, so the app directory used to collapse into the relative
  `Programs/…` — a path that means "somewhere under the current directory".
  Windows installs are unchanged, byte for byte; macOS gets the bundle's
  `Contents/MacOS` and `Contents/Resources` split, Linux gets the usual share
  directory.
- **`/doctor` answers on every platform.** Its disk row shelled out to
  `(Get-PSDrive C)` and was labelled "Disk C", so on a Mac the row silently
  disappeared — a diagnostic that is quiet on the platform you are debugging is
  worse than none. The reading comes from `statfs` and the label names the disk
  it measured. The report also gained a **Turn command** row: the exact binary a
  turn would start, which is the one fact that explains an ENOENT.
- **The error message stopped naming a key that does not exist.** "point
  `dshApp` in config.json at it" was never a setting; the sentence now names
  `DSH_BIN` / `DSH_APP_DIR`, which are real.
- **CI runs on macOS.** The matrix tested Ubuntu and Windows, which is why a
  Windows-only turn runner stayed green for a release.
- **Tests are platform-neutral.** `/cd` path expectations and the disk-drive
  probe were written against Windows separators, so the same suite failed on
  Linux for reasons that had nothing to do with the code. Both now describe a
  platform instead of assuming one: 520 tests, green on Windows and Linux.

## 1.27.0

- **A restart no longer leaves other topics guessing.** `/restart confirm` now
  records which turns it is about to kill, and the new process posts one line in
  each of those topics: the turn was stopped, the session is intact, send the
  message again. Before, the card there stayed on ⏳ forever and nothing said why.
  The note itself had been written to the wrong directory since it was introduced
  (`control/` instead of the bridge root), so even the "back online" confirmation
  after a restart was silently lost — that is fixed too.
- **`/fallback test` measures the wait, not just the verdict.** Each live route
  now reports milliseconds to the first token and the fastest one is named once.
  Two routes that both answer are not equally good, and the head of the chain is
  chosen on that number. A route that did not answer prints no time, so
  `no balance · 120 ms` can never read as "works, just slow". The probe streams
  and stops at the first chunk; a provider that ignores `stream` is still read as
  the plain JSON answer it is.
- **`/fallback first <provider>/<model>`** puts a route at the head of the chain,
  or moves it there if it is already in the list. `add` appends, which is right
  for a spare and wrong for the route that should answer before the primary:
  moving it up eight times was eight presses and a guess about where the head is.
- **`/model provider/model` moves the route as well as the model.** Asking for
  the same model on a different provider used to rewrite only the model name and
  silently keep the old host — the one case where "I changed the model" and "the
  answers come from somewhere else now" are different claims. The reply now names
  the route the patch actually carries, and a provider the profile does not
  declare is refused before the file is touched.
- **A flaky album test is no longer flaky.** Its quiet window was 60 ms against
  10 ms gaps, so a busy machine failed a test about ordering because of the clock.
- **`/stop` stops looking like a crash.** A turn killed on purpose was reported as
  a failure, twice over: the card said «сбой хода», and the sentence underneath
  read `CLI завершился с кодом {code} без вывода` — with the placeholder still in
  it, because a killed child reports `code === null` and the formatter only fills
  the variables it is given a value for. A deliberate stop is now its own outcome
  (`turn-outcome.mjs`), the card says the turn stopped and the session is intact,
  and an unknown exit code prints as `?` rather than as `{code}`.
- **`/load`: the machine's own numbers, and a limit that holds a turn.** This
  bridge runs on somebody's desktop, next to whatever else that desktop is for. The
  card shows free space on the disk the topic writes to, free RAM, average CPU
  since the last reading, how many turn slots are busy and how many prompts are
  waiting — the one row Task Manager cannot answer, because it sees Electron
  children and not Telegram topics. `/load on` makes a prompt that arrives while
  the machine is over a limit wait instead of starting: the message is kept, not
  refused, and one press sends it anyway. Limits are `/load limit cpu 80`,
  `limit ram 10`, `limit disk 20`; the guard ships off, so an upgrade never holds
  a turn nobody asked it to hold.

## 1.26.1

- **The card's buttons work again.** 1.26.0 taught a switch press which page to
  redraw, and the caller read "has a page" as "show me that page": every switch
  redrew an identical card, Telegram refused the no-op edit, and the tap changed
  nothing at all. No error in the chat, no reply — a dead button. The two actions
  are now named apart (`tab` for the view, `command` for the setting), and a test
  fails if a switch ever looks like a tab again.
- **Tapping the tab you are on is quiet.** Telegram refuses an edit that changes
  nothing; that refusal was logged as a failure and looked like a broken button.
- **A topic without a name says its id.** The head read "Тема: тема {n}" whenever
  the name was not cached yet — the first turn after a restart always raced the
  cache, and the literal `{n}` looked like a template that forgot to render. It
  now says `Тема: id 337382`, in all three languages.

## 1.26.0

- **The settings card stays.** A tap used to turn the whole card into one line
  naming the change, which answered "what did I just do" and took away "what can
  I do next": the menu vanished the moment it was used, and the answer to a door
  like `/jobs` landed as a separate message while the line above it claimed the
  press had only been recorded. A press now edits the card in place — same
  message, same buttons — with the new value marked and one `✓ row: value` line
  above the rows. A door's answer arrives under the card, which is where it
  belonged all along.
- **A way out is a button, not a chore.** The card gained a full-width `✓ Done`
  row that deletes the message. Before, "close it" meant deleting a chat message
  by hand, and a card that cannot be put away is a card people learn to fear.
- **Only the value in force is marked.** Both the text row and the button now
  carry `●` on the end that is on, and nothing at all on the ends that are not.
  The old `○`/`●` pair marked every option, which said nothing about which one a
  tap had left in place.
- **`/pin on|off` — the progress card in the pinned slot.** Telegram gives a chat
  one pinned message, so the running card takes it and each turn's card replaces
  the last: the clock, the speed and the steps are one tap away instead of a
  scroll back. Off by default — pinning someone's chat uninvited is not a favour,
  and a group needs the right to pin at all. The pin is silent, a refusal is
  logged rather than shown, and `state.pin` reads `true`/`false` from an older
  file the way the notes switch does.
- **A failed press says so on the card.** The redraw alone looks exactly like
  success, so an error from the command behind the button is shown as `⚠️` in the
  card's note line and is not repeated underneath it.
- **Two more doors on the agent tab**: `/cd` (which folder the topic works in) and
  `/fallback` (who answers when a provider refuses), because both were reachable
  only by remembering their names.
- Dead code out: the `reasoningOf` reader had no callers since the notes switch
  moved to `notes.mjs`; the paths it was threaded through are gone.

## 1.25.3

- **The decision trail can reach the chat itself.** `/reasoning` had two ends,
  on and off, and "on" meant the last two 💭 lines inside the progress message —
  which a person only sees if they are looking at that one message. It now has
  three: `card` (the default, unchanged), `chat` (every line also arrives as its
  own message, so a twenty-minute turn is read while it runs instead of scrolled
  back to afterwards) and `off`. One switch, one name: a separate `/notify` would
  have been the second name for one job that this surface spent a release
  removing.
- **The prompt knows which end is on.** In `chat` mode every turn says so, so a
  line is written to stand alone — and says what must never be in one: a token, a
  key, a private path. The line reaches a chat, not a grey card.
- **A switch mid-turn does not replay the card.** Turning `chat` on while a turn
  runs forwards from the next line written, not the ten already on screen; a turn
  that starts in `chat` forwards from its first line. The forwarder keeps a set of
  what went out, so an edit of the card never repeats a step, and a failed send
  leaves the note in the card where it always lived.
- **The old value still reads.** `state.json` written by an earlier release holds
  `true`/`false` for this switch; they now mean `card`/`off`, and `/reasoning on`
  is still accepted as the old spelling of the card. A settings file must not need
  editing by hand after an update.
- The settings card offers the three ends as buttons and marks the current one,
  `/status` names the mode in words, and `test/notes.test.mjs` pins the mode
  migration and the "every line of the turn, not just the two the card shows".

## 1.25.2

- **A throttled route is no longer called a refused key.** The first live
  `/fallback test` on a free route came back `key refused` while the provider's
  own sentence said "This model is at its provider's per minute limit right
  now" — the probe read the HTTP status before the words, and one router answers
  a rate limit with a 403. That verdict sends a person to re-enter a key that
  works. The words about a limit now win over the status; a bare 401/403 is
  still a refused key, an empty balance still outranks both, and a 5xx with no
  words of its own is `busy` instead of `unknown`.
- **`/fallback test` asks the routes at once.** Seven routes at a 15-second
  timeout each is nearly two minutes of a command that looks frozen, with the
  poller waiting behind it. One round of requests answers in the time of the
  slowest route — and a rate limit on the router is itself a verdict, so a burst
  of probes was the wrong way to learn about throttling.
- `test/probe-verdict.test.mjs` pins the four answers that used to be confused:
  a limit behind a 403, a bare 403, an empty balance behind a 429, a 5xx with
  no body.

## 1.25.1

- **The failover chain fires on a refusal.** A turn that ended with
  `dsh: INVALID_REQUEST: wikivibe API error (400)` stopped the walk on its first
  iteration while six configured routes sat unused, and the log said nothing —
  the trigger list knew 5xx, quota words, `AUTH` and an empty answer, and a 400
  from a vendor's own validator matched none of them. Failures are now grouped
  into named families (`refused`, `quota`, `auth`, `busy`, `rate`, `transport`,
  `model`, `empty`), every family starts the chain, and every decision writes one
  `fallback …` line, so "no route was left" can no longer look like "no route was
  ever tried". The negative list stays explicit: the turn time cap, `/stop`, a
  session or directory error and a missing `dsh` are not a route's fault and are
  not replayed on six vendors.
- **A refusal costs one route, not the whole chain.** A 400 is replayed in full —
  the same long conversation, the same tools — so one other vendor answers the
  only useful question, "is it this route or this prompt". If the second refuses
  identically the request is what is wrong, and the reply now says so and points
  at `/new` instead of suggesting a top-up. Busy, quota, rate and transport
  failures keep walking the whole chain: those are per-route facts.
- **`/fallback`: the chain as a card.** The list was invisible from the chat, so
  the honest answer to "why did it not switch" was often "nothing was configured
  to switch to". The card shows the route this topic answers on, the numbered
  chain, how many routes a turn would really try (a switched-off route and one
  whose overlay file is missing are counted separately, not silently), what
  starts a switch and what does not. Every line has a button: `● n` switches a
  route off or on, `↑ n` / `↓ n` move it, `test` asks each route with a 1-token
  request, `add <provider>/<model>` writes the overlay and appends the route,
  `remove` asks for a second named press. A press and a typed line run the same
  verb, so the two cannot disagree.
- **`/fallback test` is honest about what it proves.** A probe shows the key and
  the channel are alive; it does not show the provider accepts this conversation,
  and the card says exactly that — a route that answers `ping` can still refuse a
  long prompt with a 400.
- **`fallbackEnabled`** switches the whole chain off without editing the list,
  and `runFallbackChain` reads it before sending anything, so a person who turned
  the chain off never sees a "running on another model" line. `off: true` does the
  same for one entry; both keep the route in `config.json` with its overlay.
- **`/report` prints the chain the card shows**, from the same renderer: a report
  that counted routes a turn would skip is the report that hides the bug it was
  opened for.
- `ctrl.fallback.*` moved into its own locale table (`i18n/<lang>/fallback.mjs`)
  when `ctrl.mjs` reached the 500-line ceiling; `/help` documents the command and
  the panel carries it under "Talk".

## 1.25.0

- **A bound topic no longer writes the whole home directory.** `/cd my-app` used
  to change only the turn's working directory: the sandbox still pointed at the
  profile's own root, so a model that wandered into a sibling project was allowed
  to write there. On a permission-enabled profile `/cd` now writes
  `sandbox-policy.workspaceRoot` with the same directory, which makes the
  boundary real — measured, not assumed: a write outside the root comes back as
  `[sandbox: file access denied under workspace-write mode]`, and switching the
  turn's own `working-directory` does not move the boundary. `danger-full-access`
  is now an explicit per-topic choice (`/cd <dir> wide`, or `/permissions
  danger-full-access`) instead of the quiet default. A profile with no permission
  table keeps the old behaviour, and `/cd` says which of the two it is doing.
- **One row is not a setting.** The `sandbox-policy` row alone is ignored when the
  profile also has a permission table: `mode: read-only` next to `defaultPreset:
  danger-full-access` still wrote outside the root. Both rows are now written by
  one function (`permission-rows.mjs`) from one preset, so a file cannot end up
  disagreeing with itself, and `/permissions` reads the *effective* preset rather
  than the table's current value. A preset with `approval: ask` is listed with the
  reason it cannot be used from a chat — a headless turn has no approval channel,
  and picking it used to mean a turn that failed closed.
- **Per-topic permissions.** A topic bound to an agent set gets that set's preset
  on its own derived profile, so two topics can hold two presets without reading
  each other's row. `/permissions` writes the set when the topic is bound and the
  profile when it is not, and says which. `/settings` shows the topic's effective
  preset, not the install's.
- **`/cd` survives a real filesystem.** Resolution moved into `control/cd-path.mjs`
  as a pure function: `~`, a drive letter, a UNC path, a POSIX absolute path, a
  bare project name under `projectsDir`, a relative path, `reset` — and the three
  failures a chat actually hits (empty, missing, exists-but-is-a-file) each get
  their own sentence. A bound directory that disappeared is reported as such
  instead of silently falling back to `config.cwd`.
- **`/report` turns "it broke" into data.** One command collects version, node,
  platform, profile, preset, model, fallback chain, cwd, the turn's tool names,
  the topic's last failure and the last 120 log lines — then removes tokens, bot
  tokens, `Bearer` headers, private keys, home paths, chat ids, machine ids and
  email addresses before writing the file. In a direct chat it arrives as a
  document; in a group the answer is the path only. `test/report.test.mjs` runs
  the repo's own `scan-secrets.mjs` rules over a fixture that looks like a real
  log tail and fails if a single rule matches. `docs/SUPPORT.md` says what to
  send, what never to send, and how to tell the three kinds of silence apart.
- **The docs say what is true.** README gained the three sandbox modes with what
  each one actually allows, the measured note that the sandbox row alone changes
  nothing, and an attachment table that names the one hidden prerequisite: voice
  needs `faster-whisper` and is off by default.

## 1.24.0

- **The fallback chain could not cross providers.** `model-probe.mjs` read the
  *first* provider block of the profile and asked that host about every model in
  the chain. With one router that was right; the moment the chain mixed
  companies it became the bug: a 503 from the first router was reported as the
  verdict for a model that lives on a different company's host, and
  `handle-message.mjs` stopped the chain after one probe. The log of a live turn
  says it plainly — `channel down after 2 model(s): probe says ok; not trying
  kimi-k3:free`, then `all fallbacks exhausted … : 3 probe=n/a`, while a working
  provider sat right behind it. `providerFor(id)` now returns the named
  provider's row, `probeModel(model, { provider })` asks that company, and each
  entry is probed on its own route, so a dead pool skips only its own models.
- **A chain that mixes companies is a documented shape.** Each `fallbackModels`
  entry may carry `provider`, and the switch notice names the route as
  `provider/model`, because the same model id on two routers is two different
  attempts. README explains the overlay file, the ordering rule (different
  companies next to each other, `:free` last) and why one vendor twice in a row
  is one outage rather than two chances.
- **The walk lives in `fallback.mjs`.** `handle-message.mjs` was at the 500-line
  ceiling and the chain is a decision of its own — which model, on whose route,
  and when to stop asking. Its three regexes and the give-up condition are now
  exported and tested as data (`test/fallback-chain.test.mjs`), including the
  case that used to be silent: a short chain with no verdict must not claim
  "all models are unavailable".

## 1.23.0

- **Buttons were never sent.** Every card built its keyboard as `{ text, data }`
  — a payload, not a Telegram field. Telegram wants `callback_data` and rejects
  the *entire message* when it sees `data`, and every send wrapped its API call
  in `.catch(() => {})`, so `/menu`, `/settings` and the task card drew nothing
  for four releases and said nothing about it. One conversion now happens at the
  transport edge (`inlineKeyboard`), a button with no payload is dropped instead
  of sinking the message, and a keyboard Telegram refuses is logged and retried
  as text without buttons. Verified against the live API, not only in a test.
- **One typed command, one answer — across restarts.** `/update confirm` on
  1.22.0 installed the release and then threw on an undefined name. It was never
  acked, so it stayed in the journal; each restart replayed it, it threw again,
  and one command produced "already on 1.22.0" three times. A command that
  throws is now answered in one line and acked, a replayed turn gets exactly one
  retry, and a journal entry older than the replay window is dropped instead of
  being re-run as a fresh turn.
- **The parallel ceiling is reachable from the chat.** It was a config-file key
  (`maxParallel`, 1–8) nobody could find; a fourth topic simply said "waiting for
  a free slot" with no way to widen it. `/jobs 5` sets it, the `/jobs` card
  carries a row of buttons for 1–8, and both go through one function, so a tap
  cannot store a value the command would refuse. Written to `config.json`; a
  failed write still applies to the running process and says so.
- **Three refactor casualties that `node --check` cannot see.** `saveState` was
  called but never destructured in `cmd-bridge.mjs` and `cmd-plugin.mjs`, `tg`
  was used but not imported in `steer.mjs`, and `deliverTurn` had been renamed to
  `redeliver` while two call sites kept the old name. A new guard test
  (`test/unresolved-calls.test.mjs`) scans every shipped module for a call to a
  helper it neither declares nor imports.

## 1.22.0

- **💭 notes actually reach the progress card.** Two files exist for one topic:
  the turn's own (`DSH_TG_THOUGHT`) and the stable per-topic one that `say.mjs`
  writes whenever the tool shell lost the bridge's environment. The card read
  only the first, so the block stayed empty while the file on disk kept growing.
  Both are read now, filtered by the turn's start time, deduplicated, and a
  previous turn's line can no longer surface as this turn's decision.
- **A turn that waits for a slot says so.** The parallel cap was a hard 3 and a
  fourth topic waited in total silence — not even "queued", which reads exactly
  like a dead bot. The cap is `config.maxParallel` (1–8, default 3) and a waiting
  turn posts one line in its own topic, removed the moment it starts.
- **The notes instruction is not optional any more.** The per-turn prompt used
  to offer "skip it for one-step work", which turned into skipping it always.
  Now: a 💭 line at each decision point, and a `--note` line for the four things
  a person must not have to ask about — a release, a root cause, a blocker, and
  a turn running longer than a couple of minutes.

## 1.21.1

- **The task list no longer freezes at 30.** The cap counted finished tasks as
  well as open ones, so once a goal ran long every new task was rejected in
  silence and the checklist stopped matching the work — the agent kept working
  while the list stood still. The cap is now on open work; ticked entries stay
  as history, and a goal that runs for months trims its oldest closed lines
  instead of refusing new ones. A rejected add says why in the log
  (`task rejected: 30 open`) instead of looking like a lost file.

## 1.21.0

- **Four commands became two, and the argument picks the variant.** Going back
  was `/rewind` + `/fork` + `/branches` — three names for one job, and the
  desktop app calls all of it branching. It is now `/rewind 2` (cut),
  `/rewind fork [n]` (copy), `/rewind branches` (list). Switching a session is
  `/sessions <id>` instead of a separate `/resume`, and "am I current?" is
  `/update`, which now opens with the version card instead of needing
  `/version` first.
- **The old spellings still work and are never advertised.** `control.mjs`
  rewrites them into the verb and its argument, and logs the rewrite, so an
  instruction written down months ago does not turn into an AI turn. `/help`
  and the panel list the two names; `menu-card.mjs` lost three buttons and no
  section fell below a usable size.
- **`/help <command>` answers for the merged name too**: asking about `/fork`
  explains `/rewind`, because the sentence belongs to the job, not the spelling.
- **One card for versions.** `/update` prints the bridge version, what npm has,
  the install directory and the update mode in a single message; the second
  half of that answer used to require a second command.

## 1.20.6

- **All three locales checked, string by string.** 663 keys in each of `en`,
  `ru`, `zh`: the same keys, the same placeholders, nothing empty, no mojibake.
  Two real defects came out of it.
- **`/help tasks` printed literal double quotes** around its sentence in every
  language — the string was written as a JS literal that already contained
  quotes, and nothing looked at the shape of a translated string, only at
  whether the key existed.
- **The Russian plugin list said "(disabled)" in English.** Now "(отключён)".
- A new test guards the shape rather than the key set: no string may be wrapped
  in ASCII quotes, none may leak `undefined`/`NaN` or an unsubstituted `${…}`,
  and a Russian or Chinese string may not be the English one unless it is pure
  formatting, a product name, or a model id.

## 1.20.5

- **`/prices` has one source: OpenRouter.** The card used to mix models.dev with
  a scraped provider page, and could print `$0.0000` for the model the install
  actually runs — a free mirror standing in for a real price. A price that is
  wrong is worse than no price, because it gets believed.
- **The number is labelled as a reference.** A private route (unorouter,
  wikivibe, any reseller) does not publish its own tariff, so the card shows
  OpenRouter's rate for the same model id and says in words that this is the
  market rate, not the invoice: `deepseek/deepseek-v4.1-flash — reference:
  OpenRouter price for the same model, not your route`. The id stays visible so
  the number can be checked in one click.
- `pricesUrl` is retired: a second catalog only reintroduced the bug it was
  meant to fix — two numbers for one model, and a guess about which is yours.

## 1.20.4

- **A prompt written in General ("Все") now starts its own topic.** The old
  lobby rule moved such a message into the most recently active topic — so text
  typed into the main stream ran in whatever project happened to be touched
  last, and the answer appeared in a conversation the person was not looking at.
  The owner hit this twice, once with a voice message.
- **The topic is named from the first words of the message.** Six words or forty
  characters, whichever comes first, cut with an ellipsis; media without a
  caption gets a neutral name. A title is a handle in a sidebar, not a summary.
- **The message itself becomes the first message of the topic.** It is copied
  with `copyMessage` — media included, no "forwarded from" header — and pinned,
  which also pins the topic to the top of the list. The copy is recorded as the
  topic seed, so the duplicate guard does not answer the same text twice.
- **Commands are not prompts.** `/status` typed in General still answers where it
  was typed; a state-changing command is still refused with the name of the
  topic it would have changed. Only text without a leading slash opens a topic.
- If Telegram refuses to create the topic (no topic permission, a rate limit),
  the old recovery runs instead, so the message is not lost.

## 1.20.3

- **The Telegram menu is thirteen rows, and it is built from the registry.**
  It had thirty-six, written by hand inside `bot-menu.mjs` — a second list next
  to the one `commands-registry.mjs` already kept. That is how `/task` survived
  in the menu for a release after it had become an alias: two lists, one truth,
  and neither knew about the other. `MENU_COMMANDS` now lives beside the
  registry, `bot-menu.mjs` renders it with the `menu.cmd.*` strings, and a test
  fails if a row is an alias, a duplicate, one letter away from another row
  (`task`/`tasks`, `sessions`/`resume`), or written by hand again.
- **Nothing was removed, only unadvertised.** Every command still works and
  `/help <name>` still explains it; the menu is what a person presses, not what
  exists. `/menu` draws the whole surface as sections.
- The menu had also been replaced at some point by the 31-command list of
  `@xmanrui/dsh-im`; the bridge re-asserts its own list on start, and this is the
  list it now asserts.

## 1.20.2

- **`/task` and `/tasks` are one command again, and the menu shows it once.**
  They had been split because `/tasks`, as an alias, swallowed the argument:
  `/tasks 1` added a task whose text was "1". Splitting fixed that and doubled
  the list — two nearly identical names, one of which did nothing the other could
  not. `/tasks` now takes the argument itself: a bare number ticks that task,
  `done|rm|edit <n>` say it out loud, any other text adds, and no argument shows
  the card. `/task` still works and is never advertised, the way `models` and
  `plugin` already work. `ctrl.help.about.task` folded into
  `ctrl.help.about.tasks`; `/help`, the panel, the README and the start guide
  teach one name.

## 1.20.1

- **A voice note now arrives as a transcript, and says so.** The turn used to get
  the recognised words with nothing marking where they came from, so a misheard
  word was read as a deliberate one: "dodge" recognised as "дождь" turned a car
  into weather, and the answer was about the wrong subject. The prompt now opens
  with a line saying the text was produced by speech recognition, that names,
  Latin words and rare terms may be misheard, and that the model should ask what
  was meant instead of guessing. The echo in the chat is unchanged — the person
  still sees what was heard before the reply. `test/voice-marker.test.mjs`.
- **The published package no longer names a provider.** `model-probe.mjs` fell
  back to a hard-coded provider environment variable while its own comment
  promised that nothing was hardcoded; the probe now reads the first provider row
  of the profile, with `DSH_PROBE_BASE_URL` and `DSH_PROBE_KEY_ENV` as the generic
  overrides.

## 1.20.0

- **A turn shows its answer, not its reasoning.** When a turn ended without a
  final answer, the CLI's `final` event reported the last assistant text it had
  — the reasoning — and the bridge sent that as the reply. The chat then held a
  page of thinking with no answer under it. The answer is now compared with the
  reasoning block the panel already holds (whitespace-normalised, and only when
  it is at least 120 characters, so "ok" cannot be swallowed); an echo becomes
  one line saying the turn ended without an answer. `test/reasoning-echo.test.mjs`.
- **Every shipped module fits in one screen.** `bridge.mjs` 3116 → 411 lines,
  `control.mjs` 2734 → 97, each dictionary 2024 → an 8-line header over
  `core.mjs` (214 keys) and `ctrl.mjs` (421). The ceiling is a test, not a
  promise: `test/module-size.test.mjs` fails above 500 lines and its `MIGRATION`
  set — which once carried the files still waiting — is empty, so there is no
  file left to exempt. The moves themselves change no behaviour; the process is
  in `docs/REFACTORING.md` and the archived change is
  `openspec/changes/archive/2026-10-28-split-giant-files/`.
- **The pre-push scanner stopped flagging merged pull requests.** GitHub writes
  its own merge commits as `Committer: GitHub <noreply@github.com>`, and the
  exemption in `scan-secrets.mjs` was written where it could never match, so the
  first merged PR made every later push fail the check. The rule now reads the
  address from its `@` and allows the whole `github.com` domain; a personal
  domain is still a finding, and both cases are tested.

## 1.19.12

- **The speed number added in 1.19.11 was wrong.** The harness reports
  `outputTokens` per step, not for the turn, so dividing the last step by the
  whole clock claimed 0.6 tok/s for a turn that was running at eighty. The panel
  now sums the per-step numbers and divides that, and the test asserts the sum
  rather than the assignment.
- **The bot answers again.** 1.19.11 moved the allowlist check to the very front
  of every update and called `allowedSender(msg)` without the config, so the
  list of allowed users was read from `undefined` and came back empty: every
  message, the owner's own included, was logged as `ignored update` and dropped
  silently. One argument restores it, and the wiring test now asserts
  `allowedSender(msg, config)` rather than a bare call name, which is exactly
  how the regression got through.

## 1.19.11

- **The turn panel shows how fast it is generating**, in tokens per second, next
  to the clock: `⏳ работаю… 412 с · 37 т/с`. The clock alone could not answer
  "почему так долго" — a slow provider and a turn that spends its minutes in a
  test run look identical. The number is the turn's average, output tokens over
  wall time, and it is absent below three seconds rather than wrong.
- **A steer is confirmed the moment it is queued.** It used to produce nothing
  at all: the `steer-inbox` plugin hands the addition to the running agent at its
  next step, and a step can be a six-minute test run, so the addition looked
  lost. There is now one short line at queue time; the 90-second notice is kept
  for a job the plugin really has not picked up.

## 1.19.10

- **A command typed in the General topic no longer changes another topic.**
  General ("Все") is the lobby: a message written there is moved into the most
  recently active topic so one project stays in one place, and the answer appears
  there. That is right for a prompt and for reading — but `/new` typed in General
  wiped the session of a topic the person was not looking at, and `/rewind` rolled
  one back. Reading commands and `/stop` still follow the work; everything that
  changes state is answered in General with the name of the topic it would have
  changed. A command never creates a topic.

## 1.19.9

- **`/tasks` is a command of its own again.** It had been an alias of `/task`,
  which made the tappable checklist — the thing the README advertises —
  unreachable, and made `/tasks 1`, the obvious way to mean "task 1", add a task
  whose text was "1". The card also refused to draw for goals with fewer than
  three tasks, which is most goals.
- **`/plugin add` installs into the topic's profile.** It wrote to the literal
  `desktop` whatever profile the topic ran on, so on a fresh machine the only
  in-chat install landed in a profile that does not exist. The `headless` /
  `desktop` word is now read at either end of the line, as the help text always
  said.
- **`setup` refuses on macOS and Linux instead of failing obscurely.** It stops
  the old bridge with `taskkill` and registers autostart through `schtasks`, yet
  the README promised "any platform" and `launchd`/`systemd` from that command.
  It now names `install.sh` and exits 2; `--check` still runs everywhere.
- **`init` calls a missing headless profile a blocker**, because with no profile
  the bot answers every message with an error. It names the one command that
  fixes it.

## 1.19.8

- **Fixed: sync-runtime copied only the root .mjs files, so the dictionary
  split in 1.19.7 left the runtime directory with an import that could not
  resolve — the bridge would refuse to start after the next /restart confirm.**
  It now copies exactly what package.json says the package is made of,
  including subdirectories, and test/sync-runtime.test.mjs runs the real script
  into a temp directory and boots the result. Caught minutes after publishing
  1.19.7, before anyone restarted into it.

## 1.19.7

- **Fixed: three files promised Node 20 (and one promised 18) while the package
  requires 24.** `install.sh`, `install.ps1`, `QUICKSTART.md` and the sanity check
  inside `setup.mjs` each had their own idea of the floor, so a person on Node 22
  passed every check and then died on the first session read — the failure looked
  like a broken plugin, not a version requirement. All four now say 24, and
  `test/node-floor.test.mjs` fails the build if any of them drifts again.
- **Changed: the dictionary is one file per locale.** `i18n.mjs` was 2024 lines
  and every translation change meant scrolling a wall; it is 94 lines plus
  `i18n/{en,ru,zh}.mjs` at ~640 each. No behaviour change — the existing parity
  test compares the three tables key by key, and `sync-runtime` learned to create
  the directory a nested `files[]` entry needs.
- **New: `docs/REFACTORING.md`.** The order in which the two remaining big modules
  get split, what breaks during a move, and the rule that a refactor never shares
  a commit — or a release — with a behaviour change.

## 1.19.6

- **Security: a stranger the bot can see could steer the owner's live turn.**
  `allowedUserIds` was checked inside `handleMessage`, but the mid-turn addition
  path (`steerRunningTurn`) runs one step earlier in the update loop and never
  reaches that check — so any Telegram user who could message the bot could put
  text inside a turn that already has shell and file tools. The allowlist is now
  the first thing every update meets, in `accept`, before any branch; the rule
  lives in `allowlist.mjs` so it can be tested without booting the bot.
- **Fixed: `/update confirm` never worked, for anyone.** It read
  `<tmp>/package`, a layout npm stopped producing years before this project
  existed (the package goes to `node_modules/`), and copied every entry with
  `copyFileSync`, which throws on the first directory (`plugin/`, `skills/`).
  The copy is now `cpSync` over the real path, split into `copyRelease()` so the
  two faults are covered by tests instead of by hope.
- **Fixed: a missing DSH app killed the bridge on every turn, silently.**
  `runTurn` spawned the desktop executable with no `error` listener; an
  unhandled `EmitError` terminates the process, so a moved install looked like a
  bot that answers nothing. The turn now fails with one line naming the exact
  path and the config key that points elsewhere.
- **Fixed: `/task` and `/goal` printed the same card.** `/goal` is the plan
  (objective, checklist, progress) and `/task` is the list you tick — it now
  answers with the numbered checklist only, so typing either one tells you which
  command owns what.

## 1.19.5

- **New: `/logs file` test no longer needs a machine that has run the bridge.**
  The test stat'ed the real `bridge.log`; on a laptop it exists, so the branch
  that answers when it does not was never exercised. It writes its own log into
  the sandbox home now.
- **Fixed: `/thoughts` promised a disappearing message and sent a permanent one.**
  The title said the block would be gone in a few minutes while the send was an
  ordinary reply — the one thing a person cannot check until they scroll back a
  day later. The report now goes through the bridge's self-deleting send, the
  promise names the interval (three minutes), and a test asserts the block never
  leaves as a permanent message.
- **Fixed: CI was red for the whole 1.19.x line.** Two faults, both invisible on a
  developer machine: the Node 20 leg died on the zstd import, and one test matched
  a whole statement against `\n` only, which a Windows checkout turns into CRLF.
  Both are fixed and the suite runs green on the real matrix.

## 1.19.4

- **Fixed: the package claimed Node 20 and died on it.** Every command that touches
  a session reads zstd frames, and `node:zlib` only grew the zstd codec in Node 24 —
  the version DeepSeek Harness ships in its own runtime. The suite went red on the
  Node 20 leg of CI for a month of releases, which nobody saw because the badge was
  not part of the release gate. `engines.node` now says `>=24`, CI runs 24, and a
  test fails the build if the declared floor and the CI matrix ever drift apart
  again.
- **Fixed: the failure is now readable.** Importing a missing export is a syntax
  error thrown before any code runs, so an old Node got
  `does not provide an export named 'zstdDecompressSync'` and nothing else. The
  zstd import is guarded: the message names the requirement.
- **Fixed: a test only passed on one line ending.** `cli-sync` matched
  `const RUNTIME_FILES = ...;\n`, which is false on a Windows checkout that hands
  the test CRLF — so the test was green locally and red in CI. It matches either
  ending now.

## 1.19.3

- **New: `/plugins info <name>` — what a package is before it gets in.** The card
  shows the version, what the package does, its licence, its repository, and the
  line that decides the outcome: whether the manifest declares `dsh.bundle`. A
  package that does not declare it is an ordinary npm package and DSH will not
  load it — the chat now says that instead of installing it hopefully.
- **New: `/plugins update` — a report first, installs one at a time.** A wordless
  call compares every installed bundle with the registry and answers with a list
  plus one up-arrow button per package; the button runs
  `/plugins update <name>`, which is the only thing that starts pnpm. Saying one
  word must not start twenty installs.
- **Fixed: a closed goal stayed closed only until someone fixed a typo.**
  `/goal <text>` reset the `done` flag, so editing the wording silently reopened
  the work. The mark now survives a re-wording, the card says the goal is still
  closed, and `/goal reopen` is the explicit way back.
- **Fixed: the plugin tests could install into the desktop profile.** One test
  walked the real profile and ran pnpm for every bundle it found — while this
  release was being prepared it upgraded 14 packages on the development machine.
  Every test that imports `control.mjs` now gets a throwaway `DSH_HOME` from
  `test/sandbox-home.mjs`, and a guard test fails the suite if a new one forgets.

## 1.19.2

- **Fixed: system commands answered a stranger in Russian.** `/restart`,
  `/stop`, `/cd`, `/new`, `/help`, the start greeting and reminders each
  carried their own `|| 'ru'` fallback, so an install whose owner never ran
  `/lang` — and whose config had no default — spoke Russian to everyone, while
  `resolveLang` promised English for an unknown reader. One rule now:
  topic language, then `config.lang`, then English. A topic that chose Russian
  still gets Russian; the difference is only what happens when nobody chose.
- **New: `/task edit <n> <text>` rewrites a checklist line in place.** The
  desktop lets you edit a task; the chat could only delete it and add it again,
  which renumbered every line below and broke whatever the conversation had been
  quoting. An edit keeps the number, the position and the done mark;
  `/task set` is the same action, and an impossible number is refused instead of
  appending a line.
- **Docs: the changelog no longer names anyone's providers.** The published
  changelog recorded the provider accounts and private channels of one install.
  The portability grep used to skip that file, which hid the one place a public
  reader could see them; both are fixed, and the grep now covers every file.
- `package.json` gained the repository's homepage and issue tracker, and npm's
  own `pkg fix` shortened the `bin` path.

## 1.19.1

- **Fixed: a tap in the panel ran an explanation instead of the command.** Every
  command that takes an argument opened its help page, so most of the panel
  answered with a paragraph — the buttons looked like text, not like commands.
  A press now runs the command bare, exactly as typing it would, and the command
  answers with its own usage line or its own card. Only `/new` and `/stop`
  still stop at their explanation: a stray tap must not start a session or kill a
  turn.
- **Fixed: the English progress header was Russian.** `bridge.progress.topic`
  was left in the Russian block's spelling, so an English chat read
  "Тема: main (id 42)" above every tool line. Three new tests now check that each
  dictionary stays in its own language: no Cyrillic in the English or Chinese
  values, and no untranslated English sentence in the Chinese one.
- **The panel leads with what is used daily.** `/menu` opens with four buttons —
  status, model, new session, stop — above the six sections, so the common case
  costs one tap instead of three. Nothing is listed twice.
- **The Telegram command menu no longer advertises aliases.** `/tasks`,
  `/models`, `/plugin` and `/agentset` are still accepted, but they are gone
  from `setMyCommands` (and their two Russian descriptions with them), matching
  what the panel already did.
- **New: `/plugins search <word>` — the marketplace, from the chat.** It asks the
  npm registry for the `dsh-plugin` keyword and answers with name, version and a
  line of description; each result carries a plus button that runs
  `/plugins add <name>`. A wordless search lists what exists at all. A refused
  registry is reported as a failure with its status, never as "nothing found" —
  the two send a person in opposite directions.
- **Fixed: the failure rules live in `failures.mjs`.** Extracting them from
  `bridge.mjs` is what lets `TURN_TIME_CAP` be tested without starting a bot;
  the module is published with the rest.

## 1.19.0

- **Fixed: a turn stopped by its own time ceiling no longer reads as a
  failure.** The bridge's clock reported `turn exceeded 75 min` as an unknown
  error and told the person to repeat the request — which throws away a finished
  hour of work that is, in fact, safely on disk. It is now its own cause,
  `TURN_TIME_CAP`, saying that nothing is lost and that Continue picks up where
  it stopped. The failure rules moved to `failures.mjs` so they can be tested
  without starting a bot.
- **New: `/fork` and `/branches` — branches, as on the desktop.** `/fork`
  copies this topic's session as a session of its own and moves the topic onto
  the copy; `/fork 2` copies it as it stood two turns back. Nothing is cut: the
  session you were in stays byte for byte as it was, and `/branches` lists the
  branches with a button each, so going back is a tap and not a guess. The copy
  gets a new id in its header — a copy that kept the old one would be two
  sessions with one name. Same refusals as `/rewind`: a session being written,
  or one whose tail is half-written, is not copied.
- **New: `/menu` is a real menu — six sections, pages, and a keyboard you can
  keep.** The old panel was one card of sixteen buttons that vanished on the
  first press. It is now a hub and six pages (work, sessions, goals, model,
  extensions, service), each page one card that edits itself as you move, with
  its commands as buttons, a way back and a way onward. Every documented command
  is reachable from it and nothing else is: a test fails if the panel hides one.
- **New: `/menu on` puts four keys under the message field** — status, menu,
  stop, new — and `/menu off` takes them away, remembered per topic. A tap sends
  the key's own word, so the bridge maps those four words back to their commands
  in all three languages; any other word stays a prompt, exactly as before.
- **Fixed: the `/help` body ran two lines together.** `/subscribe on|off` and
  `Other:` were printed as `on|offOther:` in all three languages — a missing
  newline from an earlier edit, which also made the whole body unparseable as a
  single line.
- **The panel no longer advertises old spellings.** Buttons carry the command
  they run (`/model <id>`, `/rewind [n]`), which is also how the panel teaches
  the names — and a test walks every button of every page for a stale name.

## 1.18.0

- **Fixed: "all models are unavailable" gave no reason.** After the probe found
  out *why* nothing answered, the hint was built by gluing the verdict onto a raw
  provider string, and the first thing in the message was the tail of an English
  error (the chat showed `in`, from `insufficient …`). The hint lives in
  `model-probe.mjs` now, is a sentence in the reader's language, and says which of
  four things is wrong: empty balance, overloaded provider, rejected key, dead
  network.
- **Faster: a dead channel pool no longer costs a turn per model.** A
  `get_channel_failed` / `all providers are busy` 503 is the provider's own pool,
  not the model — it is down for every model in the chain. One probe after the
  first refusal now decides in seconds instead of four full turns: a real outage
  that took 741 seconds reports in under two minutes, and a pool that answers
  again lets the chain continue as before.
- **Fixed: a chain that stopped early went silent.** The "all models are
  unavailable" message only fired when every model had been tried, so the new
  early stop would have ended the turn with nothing. A verdict now counts as the
  report, and a test pins the rule: no verdict and a short chain is not proof.

## 1.17.0

- **Fixed: `/rewind` could cut a session the desktop app had open.** The first
  1.16.0 rule only refused while a *bridge* turn was running, but the app keeps a
  write handle on a session it has open, and DSH then throws "stored log shrank
  below a previously observed prefix" at the next message. A session written to
  in the last half minute is now refused with a sentence that says to wait. The
  projection cache needs nothing: rows past the new end are discarded and the
  title is refolded from what remains.
- **Fixed: two refusals were a key name or a sentence that said nothing.** Every
  refusal the planner can return now has words in all three languages, and a test
  holds the planner's own list to the translations, so a new refusal cannot ship
  wordless. Two Chinese messages were rewritten: they were correct but so short
  they did not say what to do.

## 1.16.0

- **New: `/rewind [n]` — go back a turn and say it differently.** The desktop
  app can branch from an earlier turn; the bridge now can too, from Telegram.
  `/rewind 2` shows a card naming every turn that will go and the turn the
  session will continue from, with one button to confirm and one to cancel.
  Nothing is cut until the button is pressed, the file is never edited in place
  (a copy is written first, and `/rewind undo` puts it back), and a turn that is
  running refuses the whole thing — a session being written is the one file this
  must never touch. Every ambiguous case refuses with a reason instead of
  guessing: no session, too few turns, a half-written tail, a button from
  another session, a button pressed twice.
- **New: `/menu` — the panel.** Four short screens of buttons (work, answers,
  session, service). A press runs the command a person would have typed, and the
  card is replaced by that command's answer, so it never lingers. A button that
  needs an argument opens its explanation instead of guessing.
- **New: `/help <command>`.** One sentence per command, and the lookalikes
  explain each other: `/task` adds, `/tasks` is the list; `/model` switches,
  `/models` is the catalogue; `/plugins` is the command, `/plugin` its old
  spelling. The full list is still `/help`.
- **Fixed: two crashes in unreleased work, found by an audit before release.**
  `/help <anything>` and `/rewind` both threw a `ReferenceError` — one on a
  function that was called and never written, one on a variable read outside its
  scope. `node --check` cannot see either. A test now calls the real dispatcher
  with every command and asserts that none of them throws.
- **Fixed: the commit history carried a personal email address.** Two commits,
  one of them reachable from every release since v1.10.0, were authored with the
  maintainer's private address. The whole history was rewritten to the project
  identity and every tag moved with it; nothing in the published package changed.
  The secrets scan now fails on a commit author, not only on file contents.

## 1.15.1

- **Fixed: `/settings` answered "Неизвестная команда".** It was in `/help`, in
  the Telegram menu and in the code that draws the card, but not in the list the
  bot checks before handling a command — the one list nothing compared against
  the other two. Now one test reads all three: a command in help or in the menu
  that the dispatcher does not know fails the build, and so does a command the
  dispatcher knows that nothing documents. The test was run against the broken
  code first, so it fails for the right reason.

## 1.15.0

- **New: `/settings` is one card with four tabs.** What the bot says (reasoning,
  language, thinking), who answers and how hard it works (model, effort,
  permissions, preset, agent set, agents), new releases, and the health checks.
  Each row shows what the value is now and what a tap would change it to, and a
  tap runs the command a person would have typed — the card cannot drift from
  the commands because it is a view of them. After a change it collapses into one
  plain line that can be deleted.
- **Fixed, and it was the worst kind: `/prices` printed a wrong number.** The
  catalog holds the same model on about a hundred gateways, 567 entries at cost 0,
  and the matcher took the shortest substring hit — a free mirror of DeepSeek. The
  install's own model was reported as `$0.0000 / $0.0000`. A price is now chosen
  in a fixed order (published and yours, published, yours at zero, nothing), every
  line says whose price it is, and a route nobody publishes says
  "no public price" and names gateways that do.
- **Fixed: a Chinese question in an English client got an English answer.** The
  reply language now comes from the message itself before the Telegram locale:
  Cyrillic switches the topic to Russian, Han characters to Chinese. Three letters
  minimum, so a model name or a path does not flip it.
- **Fixed: the first command a new reader runs was a 404.** QUICKSTART said
  `npx dsh-tg@latest` eight times; the package is `dsh-tg-bridge`. Every copy-paste
  line now works as written, and the `ERR_MODULE_NOT_FOUND` row says what a global
  install does and does not update.
- **Fixed: `/status` said the context window was unknown.** It looked for
  `contextWindow` in the wrong block of `cordis.patch.yml`, and the advice it gave
  pointed at a file that never holds the setting. It now reads the model's row,
  then the provider's default, and says which one is in force.
- **Fixed: every progress card was one more message in a chat that is already
  busy.** One card per turn, edited in place, now carrying the topic it belongs to
  — a card that lands in the wrong place says so instead of raising the question.
- **`/agents` explains itself.** Who a subagent is, what depth and the tool filter
  change, whose model list the "routes" are, and the one command for each. The
  numbers are still there; the sentence above them is new.
- **The release notice goes to the last topic that ran a turn**, not to whichever
  topic happened to be open when the check ran.
- `scan-secrets` reads commit identities too (`--all`): an address in an
  `Author:` line is personal data that no file in the tree shows, and it used to
  pass every check. Docs corrected where they described behaviour that had
  changed: `/logs file`, `/profile` in `/help`, the module count in the release
  criteria, the menu-language fallback.

## 1.14.0

- **New: updates have a policy.** The npm tag `latest` is a label, not an
  updater — installing pins a version on disk and nothing moves until something
  moves it. Now `/update` answers where the install stands, and takes a mode:
  `check` (the default: one message per new release), `auto` (the release installs
  by itself), `off` (no checks, nothing installs), and `confirm` (install now).
  The mode is per install, not per topic, because it is the install that updates.
- In every mode the running process keeps its modules until `/restart confirm`,
  so a bad release never arrives in the middle of a chat. `confirm` and `auto`
  leave the replaced files in `update-backup-<date>`, and `/update` prints that
  path: one folder is the way back.
- `/update off` pins the version it runs; `/update auto` refuses to be switched on
  top of a pending update, since that would mean two updates at once, one of them
  unattended.
- `/subscribe on|off` is the same switch said plainly, for people who do not want
  to read `/update` first. It is not in the Telegram menu: a person who turned it
  off should not have to look for it there again.
- The check rides the poll loop's idle and asks npm at most once a day (`check`)
  or once an hour (`auto`). The first check runs three minutes after a start so a
  restarting machine does not hit the registry on every boot.
- Docs brought back in line with the code: `/models`, `/plugin`, `/tasks`,
  `/subscribe` and the whole `Sets:` and `Updates:` groups are in the README, in
  `/help` in all three languages, and in the Telegram menu; `/models` and
  `/plugin` were missing from the menu entirely.

## 1.13.2

- `QUICKSTART.md`: from no Telegram account to an answering bot in twelve steps,
  with a table of what actually goes wrong and what each symptom means. It ships
  in the package and is linked from the top of the README.
- `skills/dsh-tg-bridge-onboarding/SKILL.md`: the same path as a skill, so an
  agent next to a newcomer can ask three questions, run the install and verify it
  by asking the person to send `hi` — not by reading logs.

## 1.13.1

- **Fix: the npm package could not start.** `format.mjs` was imported by
  `bridge.mjs` but missing from `files[]`, so `npm i -g dsh-tg-bridge` installed a
  package whose entry point fails on its first import. The check that would have
  caught it (does every shipped `.mjs` exist and does every relative import
  resolve?) now runs in the test suite.
- `npm run secrets` and `npm run hooks` expose the scanner and the git hook
  installer from a published install.
- Fix: a step note could land in another topic. Two turns running at once shared
  one note file per topic, and `say.mjs` learned the topic by picking the newest
  file on disk. Every turn now gets its own file, its path travels to the tools
  as `DSH_TG_THOUGHT`, and with no target `say.mjs` exits (7) instead of guessing.
- **New: `/tasks` — the task list as buttons.** One tap closes a task, a second
  tap reopens it, and the card is redrawn from state, so a double tap cannot
  stack ✅ marks. The list is in the menu in all three languages.
- Fix: `goal.mjs` took the topic from `--key`, which was easy to forget, so a
  task update could be written to the wrong topic or refused. It now takes
  `DSH_TG_KEY`, which the bridge passes to every turn.
- A turn with no goal is told to set one before starting multi-step work, so the
  plan the person can see and the plan the agent follows are the same list.
- **Security: a local push guard.** `scan-secrets.mjs` refuses tokens, private
  keys, paths that carry a user name and personal ids kept outside the repo;
  `.githooks/pre-commit` and `pre-push` run it, `install-hooks.mjs` installs them.
  `jev-gate` asked a remote model about secrets and only when run by hand, which
  is why an identifier reached a push earlier.

## 1.13.0

- **New: `/agentset` — named settings for a topic.** A set holds a model, an
  effort, a permission preset, a DSH agent preset and a language; every field is
  a delta, so an empty one inherits the profile. `/agentset use <id>` binds it to
  the current topic, `/agentset off` returns to the profile, `/agentset new`,
  `copy`, `rm` and `/agentset model <value> [id]` edit it without a text editor.
  Four builtins ship read-only — `normal`, `careful`, `fast`, `reviewer`; copy one
  to change it. Two topics can now run two models on one profile, which was
  impossible before: each of those switches wrote the shared profile patch.
- Sets live in `agentsets.json` next to `state.json`, with their own revision and
  one silent rebase when two processes write at once, so a set saved by a second
  bridge is not lost by the first.
- The progress message says which set a turn runs on (`On it: … · 9 s ·
  Reviewer · glm-5.3/high`), and nothing when no set is bound.
- **Security: every inline button now checks the allowlist.** A callback used to
  be accepted from any user in any chat the bot was in; the message path was
  guarded, the button path was not. A press from outside `allowedUserIds` (and
  outside an allowed chat) is answered with the same "unknown button" text and
  changes nothing.
- Fix: `agentsets.json` is refused, not overwritten, when it cannot be parsed.

## 1.12.1

- Fix: `bridge.mjs` spelled out one machine's secret name
  (`DSH_TELEGRAM_BOT_TOKEN_<hex>`, a per-install id), so a clone carried the
  original author's machine fingerprint. The suffix is now discovered from
  `~/.dsh/.credentials.yaml` instead of being written into the code.

## 1.12.0

- Fix: a restart went silent. Extracting the formatting helpers into `format.mjs`
  took `langFor` with them while two call sites stayed behind, so `send()` threw
  on its first line and the restart confirmation was logged and swallowed. The
  bridge now sends `✅ Мост поднялся` again after `/restart confirm`.
- Fix: the npm README linked to `docs/*` files that the tarball does not ship, so
  every such link opened a 404 right after install. The links now point at the
  GitHub sources, and the install scripts and SECURITY.md are published too.
- New: `test/bridge-wiring.test.mjs` reads `bridge.mjs` and fails when a called
  name is neither defined nor imported, and checks that every i18n key used by
  the bridge exists in all three languages.

## 1.11.0 — 2026-10-25

- The progress message opens with the request echoed back — `⏳ Принял: «…» · 3 с` — instead
  of a bare spinner. It is the first thing sent after a message arrives, so the person sees
  their own task named within a second, before the model has produced anything.
- `say.mjs --note "…"` sends a real short chat message, for decisions that change what the
  person should expect: a release shipped, a cause found, a blocker. `--thought` stays the
  decision trail inside the panel, so the chat does not get one message per step.
- The per-turn instruction now names both channels: 💭 for every significant step, `--note`
  only for what must be known now.
- Two more panel tests (122 total).

## 1.10.1 — 2026-10-25

- Long answers no longer arrive as literal `<b>` and `<code>`. The reply was turned
  into Telegram HTML first and then cut at 3800 characters, so a cut inside a
  `<pre><code>` block invalidated every part; Telegram rejected them and the fallback
  resent the same markup as plain text — which is what the chat showed.
- The reply is now split as markdown: never inside a fence, with the fence re-opened
  and its language tag kept, and each part converted on its own.
- The plain fallback strips tags and entities, so even a rejected formatted message
  arrives as readable text instead of markup.
- `format.mjs` holds the conversion and the splitting, with seven tests that pin the
  old failure (120 in total).

## 1.10.0 — 2026-10-25

- `/thoughts file` sends the **whole** reasoning of the last turn as a Markdown
  document (`reasoning-<date>-file.md`), and `/thoughts all` does the same for every
  turn of the session. Measured on a real session: the last turn was 15 steps /
  30 317 characters, the whole session 164 turns / 1 559 steps / 2.2 MB — fine for a
  document, impossible for a message.
- `/thoughts off` keeps the reasoning block out of the turn panel: it shows
  `🧠 Размышления · N · /thoughts file` instead, and `/thoughts on` brings the block
  back. The switch is per topic and lives in `state.json`.
- A cut block now points at `/thoughts file`, and the plain `/thoughts` reply ends
  with the hint that lists the three modes.
- Logs are built from the session file on demand and pruned after a week.

## 1.9.3 — 2026-10-25

- Reading a block no longer gets interrupted. Telegram re-collapses an expanded
  `<blockquote>` on every edit of its message, so tapping the reasoning open and
  then the next 3.5 s edit landed the chat back on an older message. Blocks now
  appear only in the final edit of a turn, which nothing edits again; while the
  turn runs the panel shows a reasoning counter (`🧠 Размышления · 4821`) and the
  last three steps. Edits are also skipped when the text did not change and the
  cadence dropped from 3.5 s to 5 s.

## 1.9.2 — 2026-10-25

- Step lines name the work instead of the shell plumbing: the `cd <dir>` prefix and
  the shell wrapper are dropped and the arguments kept, so a row reads
  `pwsh: node sync-runtime.mjs` rather than `pwsh: node`. A call that only changed
  directory is not a step at all, and repeats fold into the line above as `×3`.
  A 35-row wall of `pwsh: cd` is now six rows of what actually ran.
- A cut reasoning block says where the rest is (`… · /thoughts`) instead of starting
  mid-sentence with no explanation.
- `/thoughts` sends the whole reasoning of the last turn in parts (up to 20k
  characters) rather than stopping at 4000 with an ellipsis.

## 1.9.1 — 2026-10-25

- `/remind list` lists the reminders instead of failing as an unreadable time, and
  the hint line mentions it.
- `/help` shows the real `/agents set model|depth|filter … @tool` form, which was
  still documented as `/agents <id>`.

## 1.9.0 — 2026-10-25

- The turn message shows the whole turn: the reasoning block plus, when a turn
  makes more than three tool calls, the complete step list in a second collapsed
  block. Short turns keep their three inline steps; long ones no longer end at
  "…and 37 more" with no way to see them.
- Both blocks are budgeted against Telegram's 4096-character limit (reasoning
  2000, steps 1600, panel 3900) and keep their tails with a "beginning hidden"
  note, so the newest part of the turn is always the part on screen.

## 1.8.1 — 2026-10-25

- The turn panel respects `plainText: true`: it was sending the reasoning block as
  HTML regardless, which is exactly what someone who turned markup off does not
  want. Such an install now gets the same content without the tags.

## 1.8.0 — 2026-10-25

The settings the desktop app exposes as panels, and the reasoning it streams as a
section, reach the chat — each as one edited message instead of a stream of
notifications.

- **`/agents set model|depth|filter <value> @<tool>`** writes a delegation row in
  the profile patch: which model a child runs, its `maxDepth`, its tool filter
  (`deny:` list). A single row needs `@tool`, because a bare list of names is
  ambiguous with a filter list. An unknown tool is named back with the list of
  real rows instead of a wrong "depth" error. The patch is written atomically
  with a rolling `.bak`: it decides every later turn, so a half-written file must
  never exist.
- **`/effort`** reads the ids the route itself declares (`reasoningEfforts` in
  the model catalog), offers exactly those, shows the current one and writes or
  removes `reasoningEffort`. A value the route does not declare is refused; a
  route that declares nothing gets the value written with an explicit warning
  that nobody promised it works.
- **`/permissions`** lists the sandbox/approval presets in the profile, marks the
  current one and switches it. On an app-managed profile the table is owned by
  the bundle and the card says so instead of inventing a config row.
- **`/preset`** lists the agent presets a profile declares and switches the
  pinned registry default; a profile that declares none is described, not
  guessed at.
- **`/plan`** reads the session's plan projection: whether plan mode is on, what
  it is waiting for, and how to ask for a plan. It is read-only on purpose —
  headless cannot dispatch a mode change, and saying "off" when the truth is
  "unknown" would be worse than saying "unknown".
- **`/jobs`** is the jobs panel for this bridge: running turns with their topic,
  the queue depth and the parallelism cap. DSH jobs live inside the per-turn
  child process and die with it, so a panel that claimed otherwise would lie.
- **`/remind`** adds, lists, deletes and clears reminders (`+15m`, `+2h`, `+1d`,
  `HH:MM`). The scheduler is the bridge's own: the headless host exits after each
  turn, so a DSH schedule would never fire. Entries are per chat, capped at 20,
  and delivery is a plain message in the topic that asked.
- **Live reasoning**: the CLI's `thinking` events are folded into the turn's
  progress message as a native `<blockquote expandable>` — collapsed it is one
  line, tapped it shows the whole trail, and it stays with the turn after the
  turn ends. Edits are throttled, text is escaped, long reasoning keeps its tail
  with a "beginning hidden" note, and a rejected markup falls back to plain text
  rather than freezing the panel.
- `profile-edit.mjs` (indent-aware YAML row editor, `.bak`, atomic rename),
  `reminders.mjs` (parser + schedule helpers) and `panel.mjs` (the turn view) are
  separate modules with their own tests; the panel was split out because
  importing `bridge.mjs` claims the pid file and exits when a bridge is running.
- Six new commands in the menu and `/help` in all three languages; i18n parity is
  enforced by a test, not by review.

## 1.7.7 — 2026-10-25

- `/agents` answers the question the desktop sidebar answers: who can this
  session delegate to, on which model, how deep, with which tool filter, which
  routes a child may pick, and which children this session actually started
  (read from the catalog the delegation tools themselves publish). `/agents <id>`
  opens one child with its label, mode and the `/resume` line that continues it
  here.
- `/profile show [name]` is the profile card: model, rows in its patch, disabled
  rows, bundle count, delegation tools, child routes, and the file that owns them
  all. `/profile` alone says which profile you are on; this says whether the one
  you are about to switch to is the one you want.
- `agents.mjs` reads the delegation rows out of a profile patch (the bridge
  already edited those patches by hand for `/model` and plugin toggles). It is
  parse-only and tested, because a wrong indent assumption here reports the wrong
  model to a person setting a cost budget.
- The command menu and `/help` carry `/agents` in all three languages.

## 1.7.6 — 2026-10-25

- The status card names the session ("Название: Отвечай по игре сюда"). The
  bridge only knew the titles it had set itself, so a session resumed from the
  desktop, or seeded before the title was written, showed none — while
  `/sessions` had it all along. It now falls back to DSH's projection cache.

## 1.7.5 — 2026-10-25

- `/version` adds one line when the modules on disk are newer than the running
  process: the version number comes from `package.json`, the answers come from
  the code loaded at start, and after `sync-runtime.mjs` or `/update` those two
  disagree until `/restart confirm`. Say it instead of letting a fresh number
  read as live code.
- The `/logs` menu entry mentions `/logs file`.

## 1.7.4 — 2026-10-25

- `/logs file` sends `bridge.log` as a document instead of pasting a slice of it:
  when the question is "what exactly happened", the chat is the wrong container.
- `/logs errors` shows the bridge's own faults. It used to match every tool
  result line, so a routine non-zero exit buried the four real failures under
  four hundred lines of work the agent had already reported.
- A pending update that makes the replay throw is now logged and dropped. Before,
  it stayed in the journal forever: the bridge replayed it, died, was restarted,
  replayed it again — a crash loop every ninety seconds with nothing in the chat.
- `/logs` filtering moved into `filterLogLines()` and is covered by tests
  (seven new).

## 1.7.3 — 2026-10-25

- Report headers carry one glyph each (📊 status, 🩺 diagnostics, 🗂 sessions,
  📦 versions, 🧠 reasoning), so a chat full of answers can be scanned the way a
  dashboard is.
- `/status` says whether the agent is working right now ("Агент работает: нет
  (0 ходов)") and prints the full session id, because that id is what people copy
  into `/resume`.

## 1.7.2 — 2026-10-25

- A voice note or photo that arrived while a turn was running, but finished
  downloading after that turn ended, is now delivered as a turn of its own. It
  used to be written as a steer job and then sit in the directory until the
  watcher noticed ninety seconds later — long enough to look like the message
  was swallowed. The prepared text (transcript, file path, caption) is already
  the whole request, so it runs directly instead of re-transcribing the audio.
- An album flush no longer decides "steer or turn" from the state at upload
  time: the buffer holds photos for up to four seconds, and a turn that ended in
  that window must still get an answer.
- The mid-turn photo disclaimer ("only the path is attached") is left out when
  the text ends up as a fresh turn, where the image is readable after all.

## 1.7.1 — 2026-10-25

- `/status` is a card now, not a key dump: session title, when it was created and
  last active, how full the context is (`Context: 78,450 / 1,000,000 (8%)`, with
  the window taken from `contextWindow` in `config.json`), how many tokens the
  session billed over its whole life, how many turns it holds, and whether the
  working notes are on. The numbers come from the session log itself
  (`sessionStats` in `thoughts.mjs`), so they are right even for a session this
  process does not hold.
- `/thoughts` no longer dead-ends on a turn that planned nothing (a one-word "ok"
  has no reasoning part): it says so and shows what that turn answered instead.
- `/cd` with nothing bound printed an empty line where the directory belongs. It
  now says the bridge default is in use, or that nothing is set at all, and
  `/doctor` marks a default directory as inherited rather than silently shown.
- `sync-runtime.mjs`: one command copies the repo modules over the live bridge
  directory with a timestamped backup. Several fixes in this release had landed
  in the repo while the running copy kept the old file, so `npm test` passed and
  the bot still answered from stale code.

## 1.7.0 — 2026-10-25

- A command typed during a long turn is answered at once, not after it. The
  immediate set was a list of six "safe" reports; everything else queued, so
  `/model`, `/goal` or a mistyped command sat in the queue behind a turn that
  could run for twenty minutes — which is indistinguishable from a dead bot.
  The rule is inverted: only `/new`, `/resume`, `/seed`, `/send` and plugin
  mutations queue, because those replace or feed the session the running turn is
  writing. The list lives in `immediate.mjs`, and a test walks `CONTROL_COMMANDS`
  so a new command is never silently left in the queue.
- `/thoughts` shows what the model was thinking in the last turn, read straight
  from the session log (`thoughts.mjs` walks the zstd frames of
  `session.v4.jsonl.zstd` backwards to the last `turn/start`), so it works for any
  session, even one this process no longer holds. The reply deletes itself after
  a few minutes; so does an unknown command's menu.
- `/version` reports the bridge version, the latest on npm and where the
  bridge lives. `/update` says whether a newer release exists; `/update confirm`
  installs it into the bridge directory (fetched into a temp dir and copied over,
  with the previous files in `update-backup-*`). Until `/restart confirm` the old
  code keeps serving, so a bad release cannot take the chat down by itself.

## 1.6.0 — 2026-10-25

- A photo is read by the turn's own model, not by a second, billed one. The
  automatic switch to `vision.patch` dated from a text-only default model; a
  plain `headless` turn read the Chinese captions off a 720×1560 screenshot and
  answered with them verbatim. The overlay is now opt-in (`vision.enabled`) and
  mid-turn photos are honestly described as "here is the path" instead of "the
  model cannot see it".
- `/models` is gone from the menu: bare `/model` lists the models and
  `/model <id>` switches, the way every other command works. `/models` still
  answers as an alias so old habits do not break. `/app` and `/restart` now say
  which one restarts the desktop app and which one restarts the bridge.
- The package ships `profiles.mjs` and `cli-args.mjs`. Both are imported by
  `bridge.mjs`, and `files` in `package.json` did not list them: an install from
  npm would have died with `ERR_MODULE_NOT_FOUND` on the first turn.
- Model overlays that are materialised as profiles no longer show up in
  `/profile`, and they keep the base profile's plugins through a `node_modules`
  junction instead of booting a bare host without the steer inbox.
- Photo turns work again, and so does the fallback-model path: both passed
  `--patch` to `dsh` *after* `--json`, and the launcher hands everything from
  the first flag it does not know to the app, which rejected it with
  `unknown option '--patch'` and exited 1 in about five seconds ("CLI exited
  with code 1 and no output"). Launcher options now come first; `turnArgs()` in
  `cli-args.mjs` builds the argument list and a test pins the order.
- A button press answers in the topic's language. A callback carries no message,
  so `resolveLang` only had the config default there and answered in English
  under a Russian card ("Send /doctor — it collects the full report."). The
  first message in a topic now teaches the bridge what it speaks, the choice is
  kept in `state.lang`, and an explicit `/lang` still wins.
- The whole surface speaks en / ru / zh, not just the menu and the greeting:
  every `/command` reply in `control.mjs` (98 `ctrl.*` keys) and every runtime
  line in `bridge.mjs` — progress steps, the fallback-model notice, the failure
  explainer, approval buttons and callback answers (38 `bridge.*` keys). The
  Russian wording is unchanged; English and Chinese are new. A `/logs errors`
  filter keeps its Russian alternatives because it matches the bridge's own log
  text, not user output.
- An album is one hand-over, not ten. Telegram sends one update per file with a
  shared `media_group_id`; `albums.mjs` collects the group (1.2 s quiet, 4 s
  ceiling) and delivers it as one steer into a running turn or one turn when the
  topic is idle. Four tests cover ordering, separate albums, the ceiling and a
  single-item group.
- A turn stopped by the time ceiling is now a pause, not a dead end: the status
  message shows `⏱` with the localised explanation and a **Continue** button,
  which enqueues a continuation prompt in the same session instead of re-running
  the whole task from scratch (that is what Retry does). `runTurnLive` reports
  `reason: 'timeout'` so the button choice is made on a fact, not on parsing an
  error string.
- Attachments are a first-class part of a running turn, not just typed text.
  - A caption no longer downgrades a file to a text-only message. `handleMessage`
    only called the media helper when the message had no text, so every
    captioned document was silently dropped — idle and mid-turn alike.
  - Small text files (`.md`, `.json`, `.csv`, `.py`, `.log`, source, config, up
    to 60 KB) are pasted into the prompt as content, so a steer can use them
    without a tool round-trip; bigger or binary files keep the path.
  - Audio sent as a document is transcribed like a voice note; video, video
    notes and animations are saved under `inbox/` and handed over by path.
  - A photo steered mid-turn now carries one honest line: a running turn cannot
    apply the vision overlay, so the model says it cannot see the image instead
    of quietly ignoring it.
  - `inlineText()` lives in `media-text.mjs` with six tests.
- `/reasoning on|off` controls the `💭` decision trail per topic. On by default:
  each turn carries one instruction to leave a line at each decision point. Off
  removes both the instruction and the display, so nothing is written either.
  New i18n keys (`prompt.reasoning`, `msg.reasoning*`) in en/ru/zh.
- `/profile` ports the app's profile switcher into a topic: list, switch
  (`/profile research`), create from a shipped template
  (`/profile new research from web`), and return to the install default
  (`/profile default`). Turns, `/model`, `/plugins`, `/prices` and steering pick
  the topic's profile instead of the global one. A created profile is written
  with `dsh <name> --from-default-profile <template> --dump-config`, so nothing
  boots at creation time.
- Fixed a latent bug: `handleControl` destructured `profile` from its context but
  the bridge never passed it, so every profile-aware command silently used the
  install default.
- Steering covers attachments, not just typed text. A voice note sent while a
  turn runs is transcribed (`🎤 <transcript>` is echoed first) and the transcript
  is handed to the live agent; a photo or a file is downloaded and its local
  path is steered. Both go through the same helper an idle turn uses, so the
  agent sees the same text either way.
- The voice/photo/document conversion moved out of `handleMessage` into
  `mediaPrompt()`, which returns `{ text, extraArgs }`. A steer cannot apply the
  vision patch to a turn that is already running, so a photo steered mid-turn
  carries only its path.

## 2026-10-25 — v1.5.4

- Portability: no command depends on one provider any more.
  - `/prices` reads the public models.dev catalog; a provider page is optional
    and configured with `pricesUrl` (default `""`). The vendor was previously
    hardcoded.
  - Provider keys passed to a turn are declared per install with
    `"providerKeys": ["NAME"]` and read from `~/.dsh/.credentials.yaml`. The
    four fixed provider names are gone, so a fresh install sends no foreign keys.
  - `config.example.json` ships with `fallbackModels: []` and an empty vision
    patch instead of one vendor's free models and vision model.
- README: the command menu is installed by `init`/`setup`, not refreshed by a
  plain restart; run `dsh-tg menu` after upgrading.

## 2026-10-24 — v1.5.3

- `say.mjs --thought` no longer depends on environment variables: tool shells
  do not inherit the bridge's env, so it falls back to the newest active
  thought file and needs no chat/thread ids.

## 2026-10-24 — v1.5.2

- Fix a crash window in v1.5.1: the thought poller could fire before the
  progress scheduler was initialized. `schedule` is now a hoisted function.

## 2026-10-24 — v1.5.1

- Live thoughts: `say.mjs --thought "..."` appends a note to the turn's thought
  file, and the progress message shows the last two as `💭` lines. No extra
  Telegram messages, and chat/thread come from the turn environment.

## 2026-10-24 — v1.5.0

- Desktop-style goals per topic: `/goal <text>`, `/goal`, `/goal done`,
  `/goal clear`; `/task <text>`, `/task done <n>`, `/task rm <n>`.
- The goal and checklist are prepended to every turn, so they survive `/new`
  and a restart. The agent ticks tasks through `goal.mjs`; job files keep the
  bridge the only writer of `state.json`.
- `/status` shows goal progress; the Telegram command menu lists both commands.

## 2026-10-24 — v1.4.1

- Manifest corrected against DSH's actual compatibility gate: only
  `engines.dsh` is read, and it now carries an explicit `0.2.2-*` prerelease
  branch. The inert `dsh.manifestVersion` / `dsh.compatibility` fields are
  gone. Docs no longer present the market's display cache as the install gate.

## 2026-10-24 — v1.4.0

- The package is now a valid DSH bundle: `engines.dsh` declares the supported
  harness range, `dsh.bundle.patch` points at `cordis.patch.yml`, and
  `plugin-bridge.mjs` starts one bridge when DSH boots and stops it on
  shutdown. A live `bridge.pid` wins, so the plugin and the scheduled task
  never poll the same bot twice.
- Installation no longer embeds a GitHub account: `init` and `setup` run
  through `npx dsh-tg-bridge@latest`, and `install.sh` / `install.ps1`
  download the npm tarball instead of cloning a repository.
- README: supported harness range, ecosystem links to the Chinese DSH plugin
  catalogs, corrected autostart description (one guarded task, five-minute
  tick), no raw personal URLs.
- `docs/MARKETPLACE.md`: what the catalog checks, the exact listing entry, and
  the remaining blockers.

## 2026-10-24 — v1.3.5

- Supervisor fix: `bridge-kick.mjs` starts the bridge with `spawn()` +
  `unref()` instead of `spawnSync()`. The blocking call kept the tick alive
  for as long as the bridge ran, held `restart.lock` for hours and left the
  supervisor skipping every tick; the bridge was then started by a second
  timer without the lock, producing Telegram 409 conflicts.
- The restart lock now expires after 180 s even if its holder is alive, and a
  late holder only deletes a lock that still carries its own pid.
- Healthy ticks cost one `kill(0)`; the PowerShell process scan runs only when
  the pid file is missing or stale.
- `setup` points the scheduled task at the guarded hidden launcher
  (`wscript` + `bridge-kick.mjs`) instead of starting `node` directly, so
  starts go through the lock and no console window appears at logon.

## 2026-10-24 — v1.3.4

- `/prices` no longer assumes one provider: it merges the provider catalog and
  models.dev, prices the model of the configured profile, answers in the
  topic language, and does not crash when both catalogs are unusable.
- `/plugins add|remove|disable|enable` launch the DSH CLI the same way turns
  do (Electron + `cli.js`); spawning the `dsh.cmd` shim failed with `EINVAL`
  on Node 20 and newer.
- `/status`, `/models` and `/model` read and write `config.profile` instead of
  a hardcoded `headless`; the desktop line appears only when that profile
  exists.
- `/sessions` follows the topic's `/cd` directory.
- Turn telemetry reports the real model instead of a hardcoded id.
- `init` writes absolute voice and vision paths, and existing configs are
  repaired at bridge start. Relative paths silently disabled voice and photos
  after a fresh install.

## 2026-10-24 — v1.3.3

- All documentation is now English: README, setup, cost, roadmap, release
  criteria, UX analysis, injection notes and changelog.
- Removed personal data from the public repo: example Telegram ids are now
  `123456789`, project examples use `my-app`, the internal status log and
  archive notes are out of the tree, and `LICENSE` names the contributors.
- `allowedUserIds` defaults to an empty list, so a config-less bridge answers
  nobody instead of one hardcoded id.
- `/cd` lists projects from `projectsDir` (default `~/Projects`) instead of a
  hardcoded Windows path.

## 2026-10-24 — v1.3.2

- A steer message is now accepted by DSH: the bridge sends a full message with
  `id: randomUUID()` and `role: 'user'`. Without them every later turn failed
  with `event at seq N lacks an identified message` and the topic stayed dead
  until the session log was repaired by hand.
- The session log backup lives next to the session file.

## 2026-10-24 — v1.3.1

- A steer message is no longer lost when a turn ends before the plugin picks
  the job up. If the job is still unclaimed 90 seconds after the turn ended,
  the bridge runs it as a separate turn. Previously it expired after 10 minutes
  and the user got nothing.
- While the turn is running the bridge rechecks once a minute and does not post
  extra messages.

## 2026-10-24 — v1.3.0

- Steer while a turn is running: a message sent mid-turn is handed to the live
  agent on its next step (`dsh-steer-inbox`) instead of waiting in the queue.
  The agent posts a short line in the topic saying what it is doing now and
  where the addition went.
- `say.mjs` sends that line; with `--steer <id>` it takes chat and topic from
  the job and marks it so the bridge does not duplicate the confirmation.
- If the mark is missing after 90 seconds the bridge posts one neutral line in
  the topic language (ru/en/zh), so silence never happens.
- Without the plugin in the profile the bridge does not write the job (it would
  expire) and behaves as before: the message joins the queue. Guarded by
  `steerAvailable()`. The plugin ships in the repo at `plugin/steer-inbox`.
- Tests: 12, three of them new (steer job write).

## 2026-10-24 — v1.2.10

- Informational commands no longer wait for a turn: `/plugins`, `/models`,
  `/sessions`, `/skills`, `/prices`, plus `/soul` and `/lang` without arguments,
  answer immediately during a long turn. Previously they queued and arrived
  twenty minutes later, which looked like a failure.
- `/plugins add|remove|disable|enable` stay queued: they change the profile and
  must not run concurrently with a turn.
- The rule lives in `immediate.mjs` and is covered by `npm test` (9 tests).

## 2026-10-24 — v1.2.9

- Fixed a race when removing the queue notice. If a turn started exactly while
  "⏳ Previous turn is running…" was being sent, the notice stayed until the
  turn ended. The staleness rule moved to `queue-notice.mjs` and has a test
  (`npm test`, 4 cases).
- `queue-notice.mjs` added to the npm package files.

## 2026-10-24 — v1.2.8

- "⏳ Previous turn is running…" no longer clutters the chat. A topic now gets
  one such message instead of one per queued message, and the bridge deletes it
  once a turn picks up the user's message.
- `send()` returns the sent message id, which is required to remove the notice.
- If deletion fails (no rights in a group) it is logged and does not affect the
  turn.

## 2026-10-24 — v1.2.7

- Localization extended to automatic messages: restart confirmation, the queue
  notice, the cache line and "…and N more" in progress, new-topic log,
  "Transcribing…" and the unknown-command hint now come from i18n (ru/en/zh).
- Removed the duplicate Russian `CONTROL_COMMAND_HINT`: the hint is built from
  `help.body` in the topic language. Dead import in `bridge.mjs` dropped.
- Dictionary audit: 53 keys × 3 languages with no missing keys or placeholder
  mismatches; the command menu holds the same 20 commands in all languages.
- Long reports (`/status`, `/sessions`, `/models`, `/plugins`, `/prices`) are
  still Russian — a planned next step.

## 2026-10-24 — documentation

- **docs/TELEGRAM-SETUP.md**: what must be enabled in Telegram for the bridge
  to behave as designed — privacy mode, topics, bot rights, `allowedUserIds`,
  a single instance, a one-minute check, and what does not need configuring.
- README: short "Telegram bot setup" block linking to the document.

## 2026-10-24 — v1.2.6

- The progress message no longer has "Stop" and "Logs" buttons: `/stop` and
  `/logs` work during a turn now, so buttons would only duplicate them. The
  "Retry", "Doctor" and permission-confirmation buttons remain.
- Handlers for the old buttons are kept so pressing a button in an already sent
  message does not fail silently.

## 2026-10-24 — v1.2.5

- No more silence after `/restart confirm`: the old process wrote "Restarting
  the bridge…", exited and said nothing. It now leaves `restart-notice.json`
  with chat and topic, and the new process replies there first with
  "✅ Bridge restarted — online (pid N)". If the replacement never starts there
  is no reply, which is the honest signal.
- The notice is deleted right after sending and ignored if older than 10 minutes.

## 2026-10-24 — v1.2.3

- `/stop` now stops a turn instead of waiting for it. Commands used the topic
  queue, so `/stop` sent during a 26-minute turn reached the handler when there
  was nothing left to stop. Six commands — `stop`, `logs`, `status`, `help`,
  `doctor`, `restart` (including glued forms) — run off-queue and do not get a
  "message queued" notice.
- Commands that change session state (`/new`, `/model`, `/lang`) still go
  through the queue.

## 2026-10-24 — v1.2.2

- The queue no longer looks like a hang: if a turn is already running, the
  notice states how long ("running for 24 min") and mentions `/stop`. It now
  arrives after 30 s instead of 45 s.
- Hard turn limit raised from none to 40 minutes (`turnTimeoutMs`), so a hung
  child process cannot hold a topic forever; the 2-minute inactivity watchdog
  remains.

## 2026-10-24 — v1.2.1

- Menu and `/plugins` changes are now in the repository. Edits that merged
  `/plugin` into `/plugins` existed only in the working directory
  `~/.dsh/tg-bridge`, while npm still shipped the old version. `control.mjs`
  and `bot-menu.mjs` were moved into the repo: 21 commands in the dispatcher
  (alias `/plugin`), 20 in the menu, `/plugins` described as
  "List and manage: add/remove/disable/enable".
- `setup` code sync can no longer revert these changes: the repository is the
  source of truth.

## 2026-10-24 — v1.2.0

- One-command install: `dsh-tg init --token <t> --user <id>` writes the token to
  `~/.dsh/.credentials.yaml` (`refs.DSH_TELEGRAM_BOT_TOKEN`), creates
  `config.json` with the user id and working directory, and checks the
  `headless` profile. Also `--cwd`, `--voice`, `--dry-run`. Other sections of
  credentials are untouched and `config.json` is never overwritten.
- Token lookup accepts any `DSH_TELEGRAM_BOT_TOKEN*` name and the environment;
  a fresh install no longer fails with "token not found" right after `init`.
- `cli.mjs` copies the code to `~/.dsh/tg-bridge` from any clone location, so
  `setup` no longer answers "bridge not found".
- Autostart in `install.sh`: `launchd` (macOS) and `systemd --user` (Linux) with
  `--no-autostart`; Windows keeps the `DSH-TG-Bridge` task and `DSH-Bridge-Kick`.
- Error codes `INSUFFICIENT_QUOTA`, `TG_CONFLICT`, `MISSING_CREDENTIAL`,
  `NO_DSH_CLI`, `NETWORK`, `SANDBOX_DENY`, `UNKNOWN_MODEL`, `EMPTY_RESPONSE`,
  `TURN_FAILED`, each with a single action at the end of the failure message.
- `/plugins` is a single command: `add/remove/disable/enable` are forwarded to
  `/plugin`, which was removed from the Telegram menu (20 commands per language).
- `/lang` added to `CONTROL_COMMANDS` (it was reported as unknown) and to the
  command hint.
- `bridgePids` compares the full script path, so a second installation with its
  own `DSH_HOME` and bot is not treated as a duplicate bridge and killed.
  `DSH_HOME`/`DSH_TG_HOME` are honoured in `bridge.mjs`, `setup.mjs` and
  `bot-menu.mjs`.

## 2026-10-24 — v1.1.0

- Three languages: `i18n.mjs` (en/ru/zh), `t()`, normalization of `zh-hans → zh`.
- Menu in three languages: `setMyCommands` for default, `en` and `zh` (Telegram
  rejects `zh-hans`).
- `/lang en|ru|zh`: language is stored per topic; a new user gets one from
  `language_code`, anything outside ru/zh falls back to `en`.
- Localized: start message, progress headers, turn failure, `/cd`, `/new`,
  `/stop`, unknown-command reply and the Stop/Logs, Retry/Doctor buttons.
- An unknown command no longer starts the model — it returns a hint.
- Watchdog: 25 s pause and pid recheck before alerting; `requireDesktop: false`
  and the alert mentions the bridge, not the desktop app.
- Fixed the i18n import in `bridge.mjs` (`resolveLang is not defined` left the
  message stuck).

## 2026-10-23

- Timeouts reworked: the hard ceiling is gone (`turnTimeoutMs: 0`), silence no
  longer kills a turn, any stdout/stderr byte extends the window, and a
  heartbeat refreshes the status every 2 idle minutes.
- Fallback chain extended to 7 models (opus-5-5, glm-5.3-flash:free,
  qwen3.6-35b-a3b, free-mimo, deepseek-v4.1-flash:free, opus-4-7, sonnet-4-7
  across the configured providers).
- New switch triggers `AUTH`, `403`, `insufficient_user_quota`, `UNKNOWN_MODEL`,
  `MISSING_CREDENTIAL`, with a chat message when falling back to a free model.
- Extra providers added to the headless profile; keys live in
  `.credentials.yaml` and are passed to the CLI child environment.
  Subagents run on a cheaper model than the topic.
- Commands come from the single `CONTROL_COMMANDS` list; `/cd`, `/prices` and
  `/seed` were missing from the old hardcoded whitelist and were sent to the
  model as plain text.
- `restart.lock` prevents `setup` and the kick from starting two pollers at once
  (the cause of 409s).
- On a "was recorded in … not …" session error the bridge resets the session and
  starts a new one.
- Docs: UX-ANALYSIS.md and ROADMAP.md updated.

## 2026-10-22

- Turn journal in `pending/` with ack after send and replay on start.
- Two-phase restart: `restart.pending` → exit(75) → supervisor; one-minute
  `DSH-Bridge-Kick`.
- `/cd` binds a topic to a project; `setup.mjs` finds bridges by pid file (an
  elevated process has an empty cmdline).
- Files: `/send` (sendDocument) and incoming documents saved to `inbox/`.
- IPv4 forced (`dns` + `net`), polling backoff, error codes `TG_NET`/`TG_POLL`.
- Sandbox: `workspace-write` with an explicit `permission` preset (the service id
  is `permission`, not `permission-presets`).
- Progress: single status message, step list, cache stats in the final message.
- Vision: gemini declares `input: [text, image]`; canary test with "red, 42".
- Config and project backups to private GitHub repositories.
