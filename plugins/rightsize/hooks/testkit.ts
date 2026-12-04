// Shared helpers for the register.*.test.ts files: the engine stand-in, the band and pane drivers and the constants.
import { type TestBody } from 'claude-code/testing'
import { KEYS, inOptions } from './settings'
import { TIPS } from './tips'

declare const setTimeout: (fn: (...a: unknown[]) => void, ms: number) => unknown

// Typed loosely: the AskUserQuestion matcher's full type is too deep for tsc.
export type AskInput = { questions: { question: string; header?: string; options?: { label: string }[] }[] }
export type LooseOn = (event: 'tool.call', match: object, hook: (api: unknown, e: AskInput) => Promise<unknown>) => void
export type StepInput = { effort?: string; model?: string; turnId: string; index: number; agentId?: string }
export type LooseStep = (event: 'turn.step', hook: (api: unknown, e: StepInput) => AsyncGenerator<never, unknown>) => void
export type Run = { text?: string }
export type Engine = {
  session: { start: (x: unknown) => Promise<unknown>; end: (x: unknown) => Promise<unknown> }
  prompt: { submit: (x: unknown) => Promise<unknown>; attachment: (x: unknown) => Promise<unknown> }
  turn: { start: (x: unknown) => Promise<unknown>; step: (x: unknown) => unknown; complete: (x: unknown) => Promise<unknown> }
  tool: { call: (x: unknown) => Promise<unknown> }
  agent: { spawn: (x: unknown) => Promise<unknown> }
  command: { run: (x: unknown) => Promise<Run> }
}

/** Where this session's logs go: its own folder, and only its own. */
export const LOGS = '/home/test/.claude/mods-logs'
/** The star ask's file shared with whatsnext (ADR 0039). */
export const STARS = '/home/test/.config/archid21/stars.json'
export const SESSION_DIR = `${LOGS}/rightsize/sess-1`
export const RUNS_FILE = `${SESSION_DIR}/runs.jsonl`
export const SWITCHES_FILE = `${SESSION_DIR}/switches.jsonl`
export const LOG_PATH = `${SESSION_DIR}/rightsize.log`
/** whatsnext's plugin folder in the fake's list of installed plugins, and the project folder it is started in. */
export const WHATSNEXT_ROOT = '/plugins/whatsnext'
export const WHATSNEXT_SCRIPT = `${WHATSNEXT_ROOT}/skills/whatsnext/scripts/whatsnext.py`
export const WHATSNEXT_CMDS = [{ name: 'whatsnext:whatsnext', description: 'whatsnext', source: 'plugin', plugin: 'whatsnext' }]
/** The prompt whatsnext's `compact-instructions --json` hands over. */
export const WHATSNEXT_COMPACT = '/compact Keep: the task. Handoff: docs/project/HANDOFF.md says where the work stands.'
/** What follows `/compact ` there: the arguments the slash command runs with. */
export const WHATSNEXT_ARGS = WHATSNEXT_COMPACT.slice('/compact '.length)
/** What `compact-instructions --json` prints; the fields rightsize reads are the first two. */
export const wnAnswer = (wrapUpFirst: boolean, project = true) =>
  JSON.stringify({ instructions: WHATSNEXT_ARGS, compact_prompt: WHATSNEXT_COMPACT, handoff: 'docs/project/HANDOFF.md', handoff_exists: true, wrap_up_first: wrapUpFirst, wrap_up_state: wrapUpFirst ? 'none' : 'written', wrap_up_prompt: 'wrap up', project, session_found: true }, null, 2)
/** The texts `fresh-instructions --json` hands over (whatsnext ADR 0025): deliberately not whatsnext's real ones, so a test fails when rightsize writes its own. */
export const FRESH = {
  wrap_up_prompt: 'wrap up',
  continue_prompt: 'Pick up from the note: read it first.',
  terminal_command: 'claude "Pick up from the note: read it first."',
}
/** What `fresh-instructions --json` prints. */
export const freshAnswer = (wrapUpFirst: boolean, project = true, over: Record<string, unknown> = {}) =>
  JSON.stringify({ project, session_found: true, handoff: 'docs/project/HANDOFF.md', handoff_exists: true, handoff_foreign: false, wrap_up_first: wrapUpFirst, wrap_up_state: wrapUpFirst ? 'none' : 'written', ...FRESH, ...over }, null, 2)
/** Makes whatsnext installed (its commands, its entry in installed_plugins.json, its script), and the project `whatsnext init`-ed unless `initialized` is false. */
export function installWhatsnext(h: { commands: { name: string; description: string; source: string; plugin?: string }[]; files: Record<string, string>; cwd: string; wnReply: { exitCode: number; stdout: string; stderr?: string } }, over: { initialized?: boolean; listed?: boolean } = {}) {
  h.commands = WHATSNEXT_CMDS
  if (over.listed !== false) {
    h.files['/home/test/.claude/plugins/installed_plugins.json'] = JSON.stringify({ version: 2, plugins: { 'whatsnext@whatsnext': [{ scope: 'user', installPath: WHATSNEXT_ROOT, version: '0.0.1', lastUpdated: '2026-11-01T00:00:00.000Z' }] } })
    h.files[WHATSNEXT_SCRIPT] = '#!/usr/bin/env python3\n'
  } else {
    delete h.files['/home/test/.claude/plugins/installed_plugins.json']
    delete h.files[WHATSNEXT_SCRIPT]
  }
  // Whether the folder is a whatsnext project is whatsnext's answer (`project` in compact-instructions --json), not a file rightsize reads.
  if (over.initialized === false) h.wnReply = { exitCode: 0, stdout: wnAnswer(false, false) }
}
/** Makes trim installed: its entry in installed_plugins.json, kept beside any other plugin's. `projectPath`: installed for that project only. */
export function installTrim(h: { files: Record<string, string> }, over: { projectPath?: string } = {}) {
  const file = '/home/test/.claude/plugins/installed_plugins.json'
  const have = h.files[file] ? (JSON.parse(h.files[file]) as { version?: number; plugins?: Record<string, unknown> }) : { version: 2, plugins: {} }
  have.plugins = { ...have.plugins, 'trim@trim': [{ scope: over.projectPath ? 'project' : 'user', ...(over.projectPath ? { projectPath: over.projectPath } : {}), installPath: '/home/test/.claude/plugins/cache/trim/trim/0.0.1', version: '0.0.1', lastUpdated: '2026-11-01T00:00:00.000Z' }] }
  h.files[file] = JSON.stringify(have)
}
/** What core returns when the person says no at the permission prompt. */
export const REJECTED = "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed."
/** The shared files of 0.7 and before: still read, never written. */
export const LEGACY_RUNS = `${LOGS}/rightsize-runs.jsonl`
export const LEGACY_SWITCHES = `${LOGS}/rightsize-switches.jsonl`

export const LOOKUP = 'what does the parseConfig function in src/config.ts return exactly'
export const DEBUG = 'find and fix the race in token refresh across the auth services please'
/** An answer for h.answers: nobody is there, so the question is never answered. */
export const NO_ONE = '(no one answers)'
export const SEARCH = 'find every call site of the old logger across the whole repo and list them'
export const REVIEW = '{"level":"high","model":"opus","size":"small","type":"review","read":30000,"write":3000,"steps":10,"reason":"subtle bug hunt"}'
export const NO_CHANGE = '{"level":"medium","model":"same","size":"small","type":"lookup","read":2000,"write":300,"steps":1}'
/** Stored rows that turn Before the cache goes cold off. It has no size bar: a small session gets a keep-warm row too, so a test that is about something else on the band sets this. */
export const NO_COLD = { beforeCold: 'off' }
export const FREE_SWITCHES = { 'cache:effort-switch': { n: 20, ratio: 0 } }
/** A main request that read 80,500 tokens: on Opus a cold return costs $0.63, over the $0.50 bar for Before the cache goes cold. */
export const BIG_TURN = { input_tokens: 200, output_tokens: 400, cache_read_input_tokens: 80_000, cache_creation_input_tokens: 300 }
// A report table row's cells (session, 7 days, 30 days), by its label.
export const cellsOf = (text: string, label: string) => text.split('\n').find(l => l.startsWith(`  ${label}`))?.slice(2 + label.length).trim().split(/ {2,}/)

export function h$(api: { ui: { resolve: (e: never) => { Box: unknown } } }, e: unknown) {
  return h(api.ui.resolve(e as never).Box as never, {}) as never
}

// Stands for the engine beneath the plugin, and records what reaches it.
export function engine(reg: LooseOn & LooseStep & Parameters<TestBody>[1], start: { model: string; effort: string; store?: Record<string, unknown>; stored?: Record<string, string>; configKey?: string }) {
  const h = {
    model: start.model,
    effort: start.effort,
    subModel: 'claude-haiku-5-5',
    rating: '{"level":"medium"}',
    answers: {} as Record<string, string>,
    /** Answers to a header's questions in order, used before `answers`: a loop of questions needs a different answer each time. */
    answerQueue: {} as Record<string, string[]>,
    /** Every pane $.ui.open was asked for, and every $.ui.close; `panePlaced` is what an open answers (false: no surface draws panes). */
    paneOpens: [] as { id: string; title?: string; focus?: boolean; closeOnEscape?: boolean; holdToasts?: boolean }[],
    paneCloses: [] as string[],
    panePlaced: true,
    asked: [] as { header: string; question: string; options: string[] }[],
    /** The test's `$`, which `drive` hands over: band questions are answered by pressing their buttons through it. */
    test$: undefined as unknown,
    /** The question the band shows now, as rightsize last wrote it; the ids already answered from `answers`. */
    question: null as BandAsk | null,
    bandAnswered: new Set<number>(),
    /** Headers whose band answer came after the question had gone: the press found nothing to press. */
    tooLate: [] as string[],
    sent: [] as { effort?: string; model?: string; agentId?: string; turnId: string }[],
    submitted: [] as { text: string; context?: readonly string[]; asUser?: boolean }[],
    logs: [] as string[],
    filled: [] as string[],
    /** Every $.prompt.fill with its mode, and what the prompt box holds now (what $.prompt.read answers); a fill that lands in the box adds to it. */
    fills: [] as { text: string; mode?: string }[],
    draft: '',
    /** What a $.prompt.fill answers: not filled, with the engine's refusal (`dialog`, `no_composer`), as under a dialog or headless. */
    fillRefused: undefined as 'dialog' | 'no_composer' | undefined,
    /** startDayOne: the day-one tip was shown already, so a session on Opus does not open with its band (the tests of the tip clear it). */
    /**
     * welcomed and every tip seen: the welcome and the tips (ADR 0039) stay out of the way; register.welcome.test.ts clears them. backfilled, installHintAt
     * (a time far ahead: the last hint was under 30 days ago) and initHinted (P-42): the history stretches are not made and the two hints about whatsnext stay out
     * of the way; register.wrapup.test.ts clears them. No hide flag here: a flag an older release kept moves to its /config row at the start (the Tips row).
     */
    store: { startDayOne: true, welcomed: true, backfilled: true, learnOffered: true, installHintAt: 9e15, initHinted: ['/repo'], tips: { tipsOff: false, seen: TIPS.map(t => t.id) }, ...(start.store ?? {}) } as Record<string, unknown>,
    ratings: 0,
    now: 1_800_000_000_000,
    page: '',
    fetches: 0,
    /** POST requests: rightsize sends none. */
    posts: [] as { url: string; body: string }[],
    /** The address of every GET: only the pricing page. */
    urls: [] as string[],
    // A session told to write the 1-hour cache everywhere, as Claude Code's own variables say it: the fixtures' prices and
    // times were set under one life. register.ttl.test.ts clears these to test how the life is read.
    env: { CLAUDE_CODE_PROMPT_CACHE_TTL: '1h', CLAUDE_CODE_SUBAGENT_PROMPT_CACHE_TTL: '1h' } as Record<string, string>,
    hold: null as Promise<void> | null,
    /** A Bash command that starts "slow" waits for this. */
    toolGate: null as Promise<void> | null,
    fetchFails: false,
    pricesFile: '',
    backup: '',
    files: {} as Record<string, string>,
    /** Last-modified times of the files, in ms; a file not listed was written now. */
    mtimes: {} as Record<string, number>,
    /** Every program the plugin ran, as its arguments. */
    ran: [] as string[][],
    /** Set to a reason: the next prompt that reaches the engine is refused with it, as a hook beneath would. */
    dropNext: undefined as string | undefined,
    /** Run while a submit is entering, before it answers: where the engine starts the prompt's turn. */
    duringSubmit: undefined as (() => Promise<unknown>) | undefined,
    /** gh as the star ask finds it (ADR 0039): undefined is not installed; `starred` by repo, `canStar` for -X PUT. */
    gh: undefined as { starred: Record<string, 'starred' | 'not' | 'unknown'>; canStar: boolean } | undefined,
    /** True: `open` fails, as on Linux. */
    openFails: false,
    /** ~/.config/archid21/stars.json, shared with whatsnext; undefined when there is none. Kept apart from `files`, which hold rightsize's own logs. */
    stars: undefined as string | undefined,
    /** True: ~/.config/archid21/stars.json cannot be written. */
    starsUnwritable: false,
    /** False: the session's folder is not inside a git repository (`git rev-parse --is-inside-work-tree` exits 128). */
    inGit: true,
    /** True: rm and rmdir fail to start. */
    rmFails: false,
    /** What $.session.id() answers. */
    sessionId: 'sess-1',
    toasts: [] as string[],
    /** Status bar texts, in order; undefined clears it. */
    statuses: [] as (string | undefined)[],
    /** Rows whose writes Claude Code refuses, as the desktop app does with no /config menu. */
    refuse: [] as string[],
    configSet: [] as unknown[],
    /** Every config.set that reached the writer, with who made it. */
    sets: [] as { key: string; value: unknown; origin?: { kind: string } }[],
    /** The plugin's options as settings.json holds them: only what the person (or rightsize on their behalf) set. */
    stored: { ...(start.stored ?? {}) } as Record<string, string>,
    /** The key settings.json files them under: `rightsize`, or `rightsize@<marketplace>`. */
    configKey: start.configKey ?? 'rightsize@archid21',
    /** True: settings cannot be read. */
    settingsFail: false,
    /** Claude Code's own Output style row as /config lists it; undefined: no such row. Locked: a trusted source owns it. */
    outputStyle: { value: 'default', options: ['default', 'Explanatory', 'Learning', 'Concise'], isLocked: false } as { value: string; options: string[]; isLocked: boolean } | undefined,
    /** A policy or flag setting that wins over a write: the row is set, and still reads this. */
    outputPinned: undefined as string | undefined,
    /** Other top-level settings a read of one key returns (`idleCompaction`, `autoCompactEnabled`). */
    settings: {} as Record<string, unknown>,
    /** promptCacheTtl, Claude Code's own setting: a reason makes its write be refused; `cacheTtlPinned` true makes a write land nowhere a read sees it (a policy sets it). */
    cacheTtlRefuse: undefined as string | undefined,
    cacheTtlPinned: false,
    /** What reached the engine, in order: each question asked (`ask:<header>`) and each workflow started (`workflow`). */
    events: [] as string[],
    // A gateway's spend limit by default: billed per token, so reports show dollars.
    rateLimits: [{ kind: 'spend_limit', percentUsed: 1 }] as { kind: string; percentUsed: number; resetsAt?: string }[],
    /** The session's cost ledger in dollars; undefined: the host keeps none. */
    ledger: 0 as number | undefined,
    /** Runs inside the next main-chat request, once: what else ends while it is out (ADR 0078). */
    duringStep: undefined as (() => Promise<void>) | undefined,
    stepCost: 0.01,
    /** Percent each main request adds to every rate-limit window. */
    windowStep: 0,
    ratingUsage: {} as Record<string, number>,
    /** Every model.complete call's model, in order: the rater is sonnet (haiku as the fallback or when Rater says so), the spot-check sonnet. */
    completions: [] as string[],
    /** The text of every rating call (the rater's, not the spot-check's), in order. */
    ratingPrompts: [] as string[],
    /** The system text of every model.complete call, in order: what a separate call's own cache prefix is made of. */
    completionSystems: [] as string[],
    /** Every key each $.model.fork call was given, in order: a keep-warm request may carry only its prompt. */
    forkKeys: [] as string[][],
    /** The conversation as $.session.messages() reports it: Claude's last reply is what the rater is shown. */
    messages: [{ role: 'assistant', text: 'Done: the change is in.' }] as { role: string; text: string }[],
    /** The transcript file's tail as the cold-return check reads it (JSONL); undefined: this session has no transcript file. */
    transcript: undefined as string | undefined,
    /** How many times the transcript was looked for. */
    lookups: 0,
    /** True: finding or reading the transcript fails to start. */
    transcriptFails: false,
    /** True: $.session.messages() throws. */
    messagesFail: false,
    /** The conversation as $.session.messages({ as: 'api' }) reports it: where SessionStart hooks' text is read from. */
    apiMessages: [{ role: 'user', content: [{ type: 'text', text: 'Hello.' }] }] as { role: string; content: { type: string; text?: string }[] }[],
    /** True: $.session.messages({ as: 'api' }) throws. */
    apiMessagesFail: false,
    /** What the spot-check answers; the rating's own reply when unset. */
    checkRating: undefined as string | undefined,
    checkUsage: {} as Record<string, number>,
    /** What a spot-check adds to the session's ledger when it answers. */
    checkCost: 0,
    /** While set, the spot-check waits on it before it answers. */
    checkHold: null as Promise<void> | null,
    spawned: [] as { description: string; model?: string }[],
    /** While set, a spawn waits on it before it settles: its subagent can step first. */
    spawnHold: null as Promise<void> | null,
    agents: [] as { id: string; description: string; type: string; status: string; parentId?: string }[],
    /** What /context would break the window into; undefined: no breakdown. */
    breakdown: undefined as Record<string, unknown> | undefined,
    /** Where the session draws: the surface it started on. */
    surfaces: [] as string[],
    /** What $.session.model() answers: the model in use now, as /model shows it. Defaults to the starting model. */
    liveModel: undefined as string | undefined,
    /** The input tokens of the live window's last response, as $.session.usage() reports; undefined: none yet. */
    contextTokens: undefined as number | undefined,
    /** What $.theme.set was given, in order; and what it answers (false: a surface that draws no theme). */
    themeSets: [] as unknown[],
    themeDrawn: true,
    /** The window $.session.usage() reports for the session; undefined: none reported. */
    contextWindow: 200_000 as number | undefined,
    /** Rating replies to give before `rating`, in order; a reply starting with "timeout" is a timed-out call, one starting with "unavailable" a refused one. */
    ratingQueue: [] as string[],
    /** How long each rating call takes, in ms, in order: the clock moves on by it before the call answers. A call with none listed takes no time. */
    ratingTakes: [] as number[],
    /** The timeoutMs each rating call (not the spot-check) was given, in order. */
    ratingTimeouts: [] as number[],
    /** True: a $.clock.sleep ends after a moment (the wait ran out), after any answer that is ready. False: it never ends, so an answer always comes first. */
    sleepEnds: false,
    /** A header's question answers only once its promise settles: an answer that comes after the wait. */
    answerGate: {} as Record<string, Promise<void>>,
    /** What a main request's usage says (stepUsage): the conversation's size is the sum of the input fields. */
    stepUsage: { input_tokens: 200, output_tokens: 400, cache_read_input_tokens: 20_000, cache_creation_input_tokens: 300 },
    /** What a request's response wrote: its visible text and its tool calls (the output split reads them). */
    stepAnswer: '',
    stepToolUses: [] as { name: string; input: unknown }[],
    /** What $.command.list() answers: the commands other plugins add. */
    commands: [] as { name: string; description: string; source: string; plugin?: string }[],
    /** True: $.command.list() throws. */
    commandsFail: false,
    /** Every prompt $.model.fork was given, in order (the keep-warm requests). */
    forks: [] as string[],
    /** Replies for the next forks, in order; when none is left a fork answers with `forkUsage`. */
    forkReplies: [] as unknown[],
    /** What an answered fork's usage says: it read the whole conversation from the cache. */
    forkUsage: { input_tokens: 12, output_tokens: 4, cache_read_input_tokens: 80_000, cache_creation_input_tokens: 0 } as Record<string, number> | undefined,
    /** How many times $.session.compact() ran, and what it answers: a reason to skip, or the compaction. */
    compactions: 0,
    /** What each $.session.compact() call was given. */
    compactCalls: [] as unknown[],
    compactSkip: undefined as string | undefined,
    /** An error $.session.compact() throws instead, as in the desktop app and other SDK sessions (ADR 0077). */
    compactThrows: undefined as string | undefined,
    /** The sizes a compaction reports (`tokensBefore`, `tokensAfter`); left out, the engine reports none. */
    compactTokens: undefined as { before: number; after: number } | undefined,
    /** Every $.state.set, in order: the key, the plugin it was given with (a bare name has none) and the value. */
    stateWrites: [] as { key: string; plugin?: string; value: unknown }[],
    /** What $.session.cwd() answers; `git rev-parse --show-toplevel` answers it too, so it is the project folder. */
    cwd: '/repo',
    /** Every slash command the plugin ran with $.command.run, and a reason to make the next one fail. */
    commandRuns: [] as { command: string; args?: string }[],
    commandRunFails: undefined as string | undefined,
    /** Every whatsnext.py run (python3 ...), as its arguments. */
    wnRuns: [] as string[][],
    /** What the next whatsnext.py runs answer, in order; when none is left, `wnReply`. */
    wnReplies: [] as { exitCode: number; stdout: string; stderr?: string }[],
    wnReply: { exitCode: 0, stdout: wnAnswer(false) } as { exitCode: number; stdout: string; stderr?: string },
    /** Whether whatsnext's `config show --json` says `wrapup.autoIdle` is on (its default is off); `wnConfigReply` replaces the whole answer. */
    wnAutoIdle: false,
    wnConfigReply: undefined as { exitCode: number; stdout: string; stderr?: string } | undefined,
    /** Every `config show` run, as its arguments (kept apart from `wnRuns`, which the compaction tests count). */
    wnConfigRuns: [] as string[][],
    /** What `fresh-instructions` answers; the default is a whatsnext that does not know the command yet (P-69 is open). */
    wnFresh: { exitCode: 2, stdout: '', stderr: "whatsnext.py: error: argument command: invalid choice: 'fresh-instructions'\n" } as { exitCode: number; stdout: string; stderr?: string },
    /** What the next `fresh-instructions` runs answer, in order; when none is left, `wnFresh`. */
    wnFreshReplies: [] as { exitCode: number; stdout: string; stderr?: string }[],
    /** Every $.ui.copy, and a reason to make the next one fail (isCopied false). */
    copies: [] as { text: string; surface?: string }[],
    copyFails: undefined as string | undefined,
    /** True: sleeps are on a virtual clock. They end only when `advance` reaches them, and the clock moves to each one's time. */
    virtual: false,
    sleepers: [] as { due: number; release: () => void }[],
    /** Every wait the plugin asked $.clock.sleep for, and every $.clock.after, in ms: a long wait has to be an `after`, which does not hang on a hook's budget. */
    sleeps: [] as number[],
    afters: [] as number[],
    /** Every repeating timer the plugin asked $.clock.every for, in ms. */
    everies: [] as number[],
    /** How many times the plugin asked the engine to draw again ($.ui.invalidate). */
    invalidations: 0,
    /** Fields a test merges into a plugin state value as the plugin writes it, by key (`band`, `question`). */
    patch: {} as Record<string, Record<string, unknown>>,
    /** True: the repeating timer fires on the virtual clock. Off by default: a long advance would run every 3-second tick. */
    ticks: false,
    /** Moves the virtual clock on by `ms`, ending each sleep that comes due on the way and letting the plugin run before the next. */
    advance: async (ms: number) => {
      // What the plugin has started waits for first: a sleep it is about to start counts from now, not from the time moved on to.
      await flush()
      const target = h.now + ms
      for (;;) {
        const due = h.sleepers.filter(x => x.due <= target).sort((a, b) => a.due - b.due)[0]
        if (!due) break
        h.sleepers.splice(h.sleepers.indexOf(due), 1)
        h.now = Math.max(h.now, due.due)
        due.release()
        await flush()
      }
      h.now = target
      await flush()
    },
  }
  reg('session.start', async ($, e) => {
    h.surfaces = e.surface ? [e.surface] : []
    return { cwd: e.cwd } as never
  })
  reg('session.end', async () => ({ sessionId: h.sessionId }) as never)
  reg('session.surfaces', async () => ({ value: h.surfaces }) as never)
  reg('ui.open', async ($, e) => {
    h.paneOpens.push(e as (typeof h.paneOpens)[number])
    return { value: h.panePlaced ? { isPlaced: true } : { isPlaced: false, reason: 'no surface draws panes' } } as never
  })
  reg('ui.close', async ($, e) => {
    h.paneCloses.push((e as { id: string }).id)
    return { value: undefined } as never
  })
  reg('ui.invalidate', async () => {
    h.invalidations++
    return { value: undefined } as never
  })
  reg('command.register', async () => ({ value: undefined }) as never)
  // A repeating timer: on the virtual clock it ends each time `advance` reaches its next tick, so the plugin's callback runs once per tick.
  reg('clock.every', async ($, e) => {
    const ms = (e as { ms: number }).ms
    h.everies.push(ms)
    if (h.virtual && h.ticks) await new Promise<void>(release => h.sleepers.push({ due: h.now + ms, release }))
    return { value: undefined } as never
  })
  // The merged settings, as the engine holds them: a read of one key is this object, projected.
  reg('settings.read', async ($, e) => {
    if (h.settingsFail) throw new Error('settings could not be read')
    const all: Record<string, unknown> = { pluginConfigs: { other: { options: { floor: 'high' } }, ...(Object.keys(h.stored).length ? { [h.configKey]: { options: h.stored } } : {}) }, ...h.settings }
    const key = (e as { key?: string }).key
    return { value: key === undefined ? all : all[key] } as never
  })
  reg('session.messages', async ($, e) => {
    if ((e as { as?: string } | undefined)?.as === 'api') {
      if (h.apiMessagesFail) throw new Error('messages could not be read')
      return { value: h.apiMessages } as never
    }
    if (h.messagesFail) throw new Error('messages could not be read')
    return { value: h.messages } as never
  })
  reg('session.cwd', async () => ({ value: h.cwd }) as never)
  reg('session.root', async () => ({ value: h.cwd }) as never)
  reg('config.list', async () => {
    const o = h.outputStyle
    return { value: o ? [{ key: 'outputStyle', label: 'Output style', kind: 'choice', value: h.outputPinned ?? o.value, options: o.options, provider: { kind: 'core' }, isLocked: o.isLocked }] : [] } as never
  })
  reg('session.id', async () => ({ value: h.sessionId }) as never)
  reg('session.model', async () => ({ value: h.liveModel ?? h.model }) as never)
  reg('theme.set', async ($, e) => {
    h.themeSets.push(e)
    return { value: h.themeDrawn ? { isDrawn: true, requestId: 'theme-1' } : { isDrawn: false, reason: 'this surface draws no theme' } } as never
  })
  reg('theme.clear', async () => {
    h.themeSets.push(null)
    return { value: { isDrawn: true, requestId: 'theme-0' } } as never
  })
  reg('session.usage', async ($, e) => {
    const breakdown = (e as { breakdown?: string }).breakdown && h.breakdown ? { breakdown: h.breakdown } : {}
    return { value: { startedAt: 0, context: { ...(h.contextWindow === undefined ? {} : { window: h.contextWindow }), ...(h.contextTokens === undefined ? {} : { tokens: h.contextTokens }), ...breakdown }, rateLimits: h.rateLimits, ...(h.ledger === undefined ? {} : { cost: { usd: h.ledger } }) } } as never
  })
  reg('fs.exists', async ($, e) => {
    const { path } = e as { path: string }
    return { value: path.endsWith('/prices.json') ? h.pricesFile !== '' : path === STARS ? h.stars !== undefined : path in h.files } as never
  })
  reg('fs.read', async ($, e) => {
    const { path } = e as { path: string }
    return { value: path.endsWith('/prices.json') ? h.pricesFile : path === STARS ? (h.stars ?? '') : (h.files[path] ?? '') } as never
  })
  reg('fs.write', async ($, e) => {
    const { path, text } = e as { path: string; text: string }
    if (path.endsWith('/prices.json')) h.pricesFile = text
    if (path.endsWith('/prices.json.bak')) h.backup = text
    if (path === STARS) {
      if (h.starsUnwritable) throw new Error('EACCES')
      h.stars = text
    }
    if (path.includes('/mods-logs/')) {
      h.files[path] = text
      h.mtimes[path] = h.now
    }
    return { value: undefined } as never
  })
  // The files under a folder, and the folders in it (the fake keeps files only); a folder with nothing in it lists as empty.
  reg('fs.list', async ($, e) => {
    const { path } = e as { path: string }
    const prefix = `${path}/`
    const names = new Map<string, 'file' | 'dir'>()
    for (const key of Object.keys(h.files)) {
      if (!key.startsWith(prefix)) continue
      const rest = key.slice(prefix.length)
      const slash = rest.indexOf('/')
      names.set(slash < 0 ? rest : rest.slice(0, slash), slash < 0 ? 'file' : 'dir')
    }
    return { value: [...names].map(([name, kind]) => ({ name, kind, size: kind === 'file' ? (h.files[`${prefix}${name}`] ?? '').length : 0, mtimeMs: kind === 'file' ? (h.mtimes[`${prefix}${name}`] ?? h.now) : 0, isLink: false })) } as never
  })
  reg('clock.now', async () => ({ value: h.now }) as never)
  // A timer: the plugin keeps its callback and cancels it itself. Not on the virtual clock, it never fires.
  reg('clock.after', async ($, e) => {
    const ms = (e as { ms: number }).ms
    h.afters.push(ms)
    if (!h.virtual) await new Promise(() => {})
    await new Promise<void>(release => h.sleepers.push({ due: h.now + ms, release }))
    return { value: undefined } as never
  })
  reg('clock.sleep', async ($, e) => {
    h.sleeps.push((e as { ms: number }).ms)
    if (h.virtual) {
      await new Promise<void>(release => h.sleepers.push({ due: h.now + (e as { ms: number }).ms, release }))
      return { value: undefined } as never
    }
    if (!h.sleepEnds) await new Promise(() => {})
    await new Promise(r => setTimeout(r, 25))
    return { value: undefined } as never
  })
  reg('env.get', async ($, e) => {
    const name = (e as { name: string }).name
    return { value: name === 'HOME' ? '/home/test' : h.env[name] } as never
  })
  reg('http.fetch', async ($, e) => {
    const { url, init } = e as { url: string; init?: { method?: string; body?: string } }
    if (init?.method === 'POST') {
      h.posts.push({ url, body: init.body ?? '' })
      return { value: { status: 200, ok: true, headers: {}, text: '{"accepted":1}' } } as never
    }
    h.fetches += 1
    h.urls.push(url)
    if (h.hold) await h.hold
    if (h.fetchFails) return { value: { status: 503, ok: false, headers: {}, text: '' } } as never
    return { value: { status: 200, ok: true, headers: {}, text: h.page } } as never
  })
  reg('ui.copy', async ($, e) => {
    const { text, surface } = e as { text: string; surface?: string }
    h.copies.push({ text, ...(surface ? { surface } : {}) })
    if (h.copyFails !== undefined) {
      const reason = h.copyFails
      h.copyFails = undefined
      return { value: { isCopied: false, reason } } as never
    }
    return { value: { isCopied: true } } as never
  })
  reg('ui.toast', async ($, e) => {
    h.toasts.push((e as { text: string }).text)
    return { value: undefined } as never
  })
  // The writer: a value outside a row's options does not fit, so the row is left as it was; one that fits goes into settings.json.
  reg('config.set', async ($, e) => {
    const { key, value, origin } = e as { key: string; value: unknown; origin?: { kind: string } }
    if (key === 'outputStyle') {
      if (!h.outputStyle) throw new Error('no such row')
      if (h.outputStyle.isLocked) return { deny: 'a trusted source owns this row' } as never
      if (typeof value !== 'string' || !h.outputStyle.options.includes(value)) return { deny: `${String(value)} does not fit` } as never
      h.sets.push({ key, value, ...(origin ? { origin } : {}) })
      if (h.outputPinned === undefined) h.outputStyle.value = value
      return { value } as never
    }
    if (key === 'promptCacheTtl') {
      if (h.cacheTtlRefuse !== undefined) return { deny: h.cacheTtlRefuse } as never
      h.sets.push({ key, value, ...(origin ? { origin } : {}) })
      if (!h.cacheTtlPinned) h.settings.promptCacheTtl = value
      return { value } as never
    }
    const field = key.startsWith('rightsize.') ? key.slice('rightsize.'.length) : ''
    const known = KEYS.find(k => k === field)
    if (known && !inOptions(known, value)) return { deny: `${String(value)} is not one of ${known}'s options` } as never
    if (known && h.refuse.includes(known)) return { deny: 'only its dialog changes it' } as never
    h.configSet.push(value)
    h.sets.push({ key, value, ...(origin ? { origin } : {}) })
    if (known) h.stored[known] = value as string
    return { value } as never
  })
  // Only rm and rmdir do anything: the fake has files, not folders.
  reg('process.run', async ($, e) => {
    const { argv } = e as { argv: string[] }
    // The cold-return check looks for this session's transcript and reads its tail; it is not one of the programs the tests count.
    if (argv[0] === 'find' || argv[0] === 'tail') {
      if (h.transcriptFails) throw new Error('no such program')
      if (argv[0] === 'find') h.lookups += 1
      const path = `/home/test/.claude/projects/p/${h.sessionId}.jsonl`
      const out = argv[0] === 'find' ? (h.transcript === undefined ? '' : `${path}\n`) : (h.transcript ?? '')
      return { value: { exitCode: 0, stdout: out, stderr: '' } } as never
    }
    // Where whatsnext starts: git's top level of the session's folder.
    if (argv[0] === 'git' && argv[1] === 'rev-parse' && argv[2] === '--is-inside-work-tree') return { value: h.inGit ? { exitCode: 0, stdout: 'true\n', stderr: '' } : { exitCode: 128, stdout: '', stderr: 'fatal: not a git repository' } } as never
    if (argv[0] === 'git' && argv[1] === 'rev-parse') return { value: { exitCode: 0, stdout: `${h.cwd}\n`, stderr: '' } } as never
    if (argv[0] === 'python3' && argv.includes('config')) {
      h.wnConfigRuns.push(argv)
      const answer = { 'wrapup.autoIdle': { value: h.wnAutoIdle, source: h.wnAutoIdle ? 'user' : 'default', file: h.wnAutoIdle ? '~/.config/whatsnext/config.json' : null } }
      const reply = h.wnConfigReply ?? { exitCode: 0, stdout: JSON.stringify(answer, null, 2) }
      return { value: { exitCode: reply.exitCode, stdout: reply.stdout, stderr: reply.stderr ?? '' } } as never
    }
    if (argv[0] === 'python3') {
      h.wnRuns.push(argv)
      const reply = argv.includes('fresh-instructions') ? (h.wnFreshReplies.shift() ?? h.wnFresh) : (h.wnReplies.shift() ?? h.wnReply)
      return { value: { exitCode: reply.exitCode, stdout: reply.stdout, stderr: reply.stderr ?? '' } } as never
    }
    h.ran.push(argv)
    // gh: missing unless a test sets h.gh. `user/starred/<repo>`: exit 0 is starred, HTTP 404 is not; -X PUT stars.
    if (argv[0] === 'gh') {
      if (!h.gh) throw new Error('no such program')
      if (argv.includes('PUT')) return { value: { exitCode: h.gh.canStar ? 0 : 1, stdout: '', stderr: h.gh.canStar ? '' : 'HTTP 403' } } as never
      const answer = h.gh.starred[(argv[argv.length - 1] ?? '').replace('user/starred/', '')] ?? 'not'
      return { value: answer === 'starred' ? { exitCode: 0, stdout: '', stderr: '' } : { exitCode: 1, stdout: '', stderr: answer === 'not' ? 'gh: Not Found (HTTP 404)' : 'gh: not signed in' } } as never
    }
    if (argv[0] === 'open') return { value: { exitCode: h.openFails ? 1 : 0, stdout: '', stderr: '' } } as never
    if (h.rmFails && (argv[0] === 'rm' || argv[0] === 'rmdir')) throw new Error('no such program')
    if (argv[0] === 'rm') for (const f of argv.slice(1).filter(a => !a.startsWith('-'))) delete h.files[f]
    return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
  })
  reg('ui.status', async ($, e) => {
    h.statuses.push((e as { text?: string }).text)
    return { value: undefined } as never
  })
  reg('ui.log', async ($, e) => {
    h.logs.push((e as { text: string }).text)
    return { value: undefined } as never
  })
  reg('store.get', async ($, e) => ({ value: h.store[(e as { key: string }).key] }) as never)
  reg('store.set', async ($, e) => {
    const { key, value } = e as { key: string; value: unknown }
    h.store[key] = value
    return { value: undefined } as never
  })
  reg('prompt.fill', async ($, e) => {
    const { text, mode } = e as { text: string; mode?: string }
    h.filled.push(text)
    h.fills.push({ text, ...(mode ? { mode } : {}) })
    if (h.fillRefused) return { isFilled: false, refusal: h.fillRefused, text: h.draft } as never
    h.draft = mode === 'append' ? `${h.draft}${text}` : text
    return { isFilled: true, text: h.draft } as never
  })
  reg('prompt.read', async () => ({ value: { text: h.draft, cursor: h.draft.length } }) as never)
  reg('model.complete', async ($, e) => {
    const model = String((e as { model?: unknown }).model ?? '')
    h.completions.push(model)
    h.completionSystems.push(String((e as { system?: unknown }).system ?? ''))
    // The spot-check is the only call with a 15 s timeout; a rating call has what is left of its prompt's 12 s.
    if (model === 'sonnet' && (e as { timeoutMs?: number }).timeoutMs === 15_000) {
      if (h.checkHold) await h.checkHold
      if (h.ledger !== undefined) h.ledger += h.checkCost
      return { value: { isAnswered: true, text: h.checkRating ?? h.rating, usage: h.checkUsage } } as never
    }
    h.ratings += 1
    h.ratingTimeouts.push((e as { timeoutMs?: number }).timeoutMs ?? -1)
    h.now += h.ratingTakes.shift() ?? 0
    h.ratingPrompts.push(String((e as { prompt?: unknown }).prompt ?? ''))
    // The rating call is priced too; the turn's measured cost leaves it out.
    if (h.ledger !== undefined) h.ledger += 0.5
    const queued = h.ratingQueue.shift()
    if (queued?.startsWith('timeout')) return { value: { isAnswered: false, reason: 'aborted', usage: h.ratingUsage } } as never
    if (queued?.startsWith('unavailable')) return { value: { isAnswered: false, reason: 'api-error', status: 401, error: 'authentication_failed', usage: h.ratingUsage } } as never
    return { value: { isAnswered: true, text: queued ?? h.rating, usage: h.ratingUsage } } as never
  })
  reg('tool.call', { tool: 'AskUserQuestion' }, async ($, e) => {
    const q = e.questions[0]
    const header = q?.header ?? ''
    h.asked.push({ header, question: q?.question ?? '', options: (q?.options ?? []).map(o => o.label) })
    h.events.push(`ask:${header}`)
    const answer = h.answerQueue[header]?.shift() ?? h.answers[header]
    if (answer === undefined) return { deny: `no answer set for ${header}` }
    // Nobody there: the question stays open and is never answered.
    if (answer === NO_ONE) await new Promise(() => {})
    await h.answerGate[header]
    return { result: { questions: e.questions, answers: { [q?.question ?? '']: answer } } }
  })
  // A timed question on the band, answered from `answers` as the dialog's are.
  reg('state.set', async ($, e0, next) => {
    const at = (e0 as { key: string; value: unknown }).value
    const over = h.patch[(e0 as { key: string }).key]
    const e = over && at && typeof at === 'object' ? { ...e0, value: { ...at, ...over } } : e0
    const result = await next(e)
    const { key, value, plugin } = e as { key: string; value: unknown; plugin?: string }
    h.stateWrites.push({ key, ...(plugin ? { plugin } : {}), value })
    if (key === 'question') {
      h.question = (value as BandAsk | null) ?? null
      if (h.question && !h.bandAnswered.has(h.question.id)) {
        h.bandAnswered.add(h.question.id)
        // A press after the test ended finds nothing to press.
        void answerBand(h, h.question).catch(() => undefined)
      }
    }
    return result
  })
  reg('tool.call', { tool: 'Agent' }, async () => ({ result: { content: 'done' } }))
  reg('tool.call', { tool: 'SendMessage' }, async () => ({ result: { content: 'sent' } }))
  reg('tool.call', { tool: 'SubagentHandback' }, async () => ({ result: { content: 'delivered' } }))
  reg('tool.call', { tool: 'mcp__ccd_turn__update_plan' }, async () => ({ result: { content: 'Plan shown.' } }))
  reg('tool.call', { tool: 'Workflow' }, async () => {
    h.events.push('workflow')
    return { result: { content: 'started in the background' } }
  })
  // A command starting "fail" fails, and so does one ending " --red" (a test run that is red); one starting "denied" is refused by a hook;
  // one starting "rejected" is refused by the person at the permission prompt, which core reports as an error result; one starting "env:" fails with the text after it.
  reg('tool.call', { tool: 'Bash' }, async ($, e) => {
    const command = String((e as unknown as { command: string }).command)
    // "slow …" runs until the test lets it go (h.toolGate): a long foreground call.
    if (command.startsWith('slow')) await h.toolGate
    if (command.startsWith('denied')) return { deny: 'permission denied' }
    if (command.startsWith('rejected')) return { result: REJECTED, text: REJECTED, isError: true }
    // "env:<text>" fails with that text, as the environment does (no network, a missing program); the text is part of the call.
    // A command ending " # exit1" ends with exit code 1, as core reports it: an error result that starts "Exit code 1".
    if (command.endsWith(' # exit1')) return { result: 'Exit code 1', text: 'Exit code 1', isError: true }
    // A command ending " # missing" ends with exit code 1 on a file that is not there.
    if (command.endsWith(' # missing')) {
      const text = 'Exit code 1\nhead: CHANGES.rst: No such file or directory'
      return { result: text, text, isError: true }
    }
    if (command.startsWith('env:')) return { result: command.slice(4), text: command.slice(4), isError: true }
    return command.startsWith('fail') || command.endsWith(' --red') ? { result: { stdout: '', stderr: 'boom' }, text: 'boom', isError: true } : { result: { stdout: 'ok', stderr: '' }, text: 'ok' }
  })
  reg('agent.spawn', async ($, e) => {
    h.spawned.push({ description: e.description, model: e.model })
    const id = `agent-${e.description}`
    h.agents.push({ id, description: e.description, type: e.subagentType, status: 'running', ...(e.parentAgentId ? { parentId: e.parentAgentId } : {}) })
    if (h.spawnHold) await h.spawnHold
    return { model: e.model ?? h.subModel, agentId: id } as never
  })
  reg('agent.list', async () => ({ value: h.agents }) as never)
  reg('prompt.submit', async ($, e) => {
    if (h.dropNext !== undefined) {
      const drop = h.dropNext
      h.dropNext = undefined
      return { drop } as never
    }
    h.submitted.push({ text: e.text, context: e.context, ...((e.origin as { asUser?: boolean } | undefined)?.asUser ? { asUser: true } : {}) })
    const during = h.duringSubmit
    h.duringSubmit = undefined
    if (during) await during()
    return { text: e.text } as never
  })
  // The settings hook beneath the plugins: nothing to say.
  reg('classic.UserPromptSubmit', async () => ({}) as never)
  reg('turn.start', async ($, e) => ({ turnId: e.turnId }) as never)
  reg('turn.step', async function* ($, e) {
    h.sent.push({ effort: e.effort, model: e.model, agentId: e.agentId, turnId: e.turnId })
    if (h.ledger !== undefined) h.ledger += h.stepCost
    // Something else that runs while this main-chat request does (a background helper's request): the test's own.
    const during = e.agentId ? undefined : h.duringStep
    if (during) {
      h.duringStep = undefined
      await during()
    }
    if (!e.agentId && h.windowStep) h.rateLimits = h.rateLimits.map(l => ({ ...l, percentUsed: l.percentUsed + h.windowStep }))
    const usage = h.stepUsage
    return { turnId: e.turnId, index: e.index, answer: h.stepAnswer, toolUses: h.stepToolUses, stopReason: 'end_turn', usage: { ...usage, model: e.agentId ? h.subModel : (e.model ?? h.model) } } as never
  })
  reg('turn.complete', async () => ({ text: '' }) as never)
  reg('command.run', async ($, e) => {
    const { command, args } = e as { command: string; args?: string }
    if (h.commandRunFails !== undefined) {
      const why = h.commandRunFails
      h.commandRunFails = undefined
      throw new Error(why)
    }
    h.commandRuns.push({ command, args })
    return { value: { text: '' } } as never
  })
  reg('command.list', async () => {
    if (h.commandsFail) throw new Error('commands could not be listed')
    return { value: h.commands } as never
  })
  reg('model.fork', async ($, e) => {
    h.forks.push((e as { prompt: string }).prompt)
    h.forkKeys.push(Object.keys(e as object).sort())
    const queued = h.forkReplies.shift()
    if (queued !== undefined) return { value: queued } as never
    return { value: { isAnswered: true, text: 'OK', ...(h.forkUsage ? { usage: h.forkUsage } : {}) } } as never
  })
  reg('session.compact', async ($, e) => {
    // The kit cannot make $.session.compact reject (a hook's throw is skipped), so the engine's refusal comes back as a skip.
    if (h.compactThrows !== undefined) return { skip: h.compactThrows } as never
    h.compactions += 1
    h.compactCalls.push(e)
    return (h.compactSkip !== undefined ? { skip: h.compactSkip } : { messages: [{ role: 'user', text: 'Summary of the conversation.', toolUses: [] }], ...(h.compactTokens ? { tokensBefore: h.compactTokens.before, tokensAfter: h.compactTokens.after } : {}) }) as never
  })
  // The engine's own band above the prompt: an empty row.
  reg('ui.render', ($, e) => {
    return h$($, e)
  })
  return h
}

/** A timed question as the band shows it. */
export type BandAsk = { id: number; header: string; question: string; options: string[]; ifNone?: string }

// Answers a band question as the person would: presses the option `answers` names (× for none, or one not offered),
// after its gate. An answer whose question has gone by then (its wait ran out) presses nothing.
export async function answerBand(h: ReturnType<typeof engine>, q: BandAsk) {
  // The band draws what happens with no answer on a line of its own; the test reads it as the question's last sentence.
  h.asked.push({ header: q.header, question: q.ifNone ? `${q.question} No answer: ${q.ifNone}.` : q.question, options: q.options })
  h.events.push(`ask:${q.header}`)
  const answer = h.answerQueue[q.header]?.shift() ?? h.answers[q.header]
  if (answer === NO_ONE) return
  await h.answerGate[q.header]
  await flush()
  if (h.question?.id !== q.id || !h.test$) return void h.tooLate.push(q.header)
  const at = answer === undefined ? -1 : q.options.indexOf(answer)
  const ui = await mount(h.test$, h.surfaces[0] ?? 'terminal')
  // × is the question's own when it is alone on the band, else the band's.
  const close = (await ui.find({ type: 'Button', key: 'q-close' })) ? 'q-close' : 'close'
  await ui.press({ key: at < 0 ? close : `q-${at}` })
  await ui.unmount()
}

export const drive = (api: unknown, h: ReturnType<typeof engine>) => {
  const e = api as Engine
  h.test$ = api
  return {
    start: (surface: string, isInteractive = true) => e.session.start({ source: 'startup', cwd: '/tmp', surface, isInteractive }),
    /** The session ends (exit by default). */
    end: (reason = 'prompt_input_exit') => e.session.end({ reason, sessionId: h.sessionId, resume: { id: h.sessionId } }),
    /** `turnId`: the turn that was running when the prompt was typed; left out, the session was idle. */
    submit: (text: string, turnId?: string) => e.prompt.submit({ text, origin: { kind: 'composer' }, wait: false, ...(turnId ? { turnId } : {}) }),
    /** The engine starting a main-chat turn for this text ("" for a continuation). */
    turnStart: (turnId: string, text: string) => e.turn.start({ turnId, text }),
    step: async (turnId: string, index = 0, agentId?: string) => {
      const it = e.turn.step({ turnId, index, model: h.model, effort: h.effort, messageCount: 1, ...(agentId ? { agentId } : {}) })
      for await (const _ of it as AsyncIterable<unknown>) void _
    },
    complete: (turnId: string) => e.turn.complete({ turnId, answer: '', durationMs: 1, isAborted: false, reason: 'answer' }),
    /** The person stopped the turn (Esc, or Stop on the desktop app): it completes aborted. */
    abort: (turnId: string) => e.turn.complete({ turnId, answer: '', durationMs: 1, isAborted: true, reason: 'aborted' }),
    // A subagent's own answer, in its own loop.
    answer: (agentId: string, isAborted = false) => e.turn.complete({ turnId: `${agentId}-turn`, agentId, answer: '', durationMs: 1, isAborted, reason: isAborted ? 'aborted' : 'answer' }),
    agent: (model: string) => e.tool.call({ tool: 'Agent', description: 'x', prompt: 'brief', model }),
    send: (to = 'agent-helper') => e.tool.call({ tool: 'SendMessage', to, message: 'fix the failing test' }),
    /** The app's task list moving to its next step: the same call every time. */
    advance: () => e.tool.call({ tool: 'mcp__ccd_turn__update_plan', advance: true }),
    workflow: (id?: string) => e.tool.call({ tool: 'Workflow', script: 'export const meta = {}', ...(id ? { tool_use_id: id } : {}) }),
    /** A subagent delivering its report: the call that ends its run. */
    handback: (agentId: string) => e.tool.call({ tool: 'SubagentHandback', message: 'report', agentId }),
    /** `extra`: more of the Bash input, such as `timeout` (ms) and `run_in_background`. */
    bash: (command: string, agentId?: string, extra: Record<string, unknown> = {}) => e.tool.call({ tool: 'Bash', command, description: `try ${command} ${h.sent.length}`, ...(agentId ? { agentId } : {}), ...extra }),
    // The engine starting a subagent from the main chat's Agent call; its steps carry `agent-<description>`.
    spawn: (description: string, model?: string, over: Record<string, unknown> = {}) =>
      e.agent.spawn({ prompt: 'brief', description, subagentType: 'general-purpose', provider: { kind: 'core' }, parentModel: h.model, background: false, fork: false, ...(model ? { model } : {}), ...over }),
    /** A change to one of rightsize's /config rows, made by the person in the menu unless `kind` says otherwise. */
    config: (key: string, value: string, kind: 'composer' | 'bridge' | 'plugin' = 'composer') =>
      (e as unknown as { config: { set: (x: unknown) => Promise<{ value?: unknown; deny?: string }> } }).config.set({
        key: `rightsize.${key}`,
        value,
        origin: kind === 'plugin' ? { kind, name: 'other' } : { kind },
      }),
    command: (args: string) => e.command.run({ command: 'rightsize', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } }),
    /** /rightsize report details alone. */
    details: async () => ((await e.command.run({ command: 'rightsize', args: 'report details', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })).text ?? ''),
    /** /rightsize report details, then /rightsize report, as one text: a label both views use (Saved) reads the details' row first. */
    report: async () => {
      const run = (args: string) => e.command.run({ command: 'rightsize', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })
      return `${(await run('report details')).text ?? ''}\n${(await run('report')).text ?? ''}`
    },
  }
}

// The test runner has timers; the hook environment's types do not declare them.
export const timers = globalThis as unknown as { setTimeout: (f: () => void, ms: number) => unknown }
export const flush = () => new Promise<void>(resolve => timers.setTimeout(resolve, 20))
/** Lets a band question that just showed be answered: the test presses its button a moment later. */
export const settle = async () => {
  for (let i = 0; i < 5; i++) await flush()
}
/** Waits until a question was asked (more than `before` so far) and its answer was handled: the ⋯ menu asks through the engine, which takes a moment. */
export const untilAsked = async (h: { asked: unknown[] }, before: number, questions = 1) => {
  for (let i = 0; i < 50 && h.asked.length < before + questions; i++) await flush()
  await flush()
}
/** Opens the band's ⋯ menu and returns the question it asks: its first line is `Why: …`. */
export const menuQuestion = async (api: unknown, h: { asked: { question?: string }[]; answers: unknown }, surface: string) => {
  h.answers = {}
  const before = h.asked.length
  const ui = await mount(api, surface)
  await ui.press({ key: 'mode' })
  await untilAsked(h, before)
  await ui.unmount()
  // The menu's question is not one the test is about: it leaves `asked` as it was.
  return h.asked.pop()?.question ?? ''
}
export const DAY = 24 * 60 * 60 * 1000
export const PAGE = [
  '| Claude Fable 5.2 | $8 / MTok | $10 / MTok | $16 / MTok | $0.20 / MTok | $40 / MTok |',
  '| Claude Opus 5.5 | $4 / MTok | $5 / MTok | $8 / MTok | $0.20 / MTok | $20 / MTok |',
  '| Claude Sonnet 5.5 | $2 / MTok | $2.50 / MTok | $4 / MTok | $0.10 / MTok | $10 / MTok |',
  '| Claude Haiku 5.5 (for prompts up to 100,000 tokens) | $0.10 / MTok | $0.125 / MTok | $0.20 / MTok | $0.01 / MTok | $0.50 / MTok |',
].join('\n')
export const OLD_PRICES = JSON.stringify({
  cacheTtl: '5m',
  models: {
    haiku: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite5m: 0.125, cacheWrite1h: 0.2 },
    sonnet: { input: 2, output: 10, cacheRead: 0.2, cacheWrite5m: 2.5, cacheWrite1h: 4 },
    opus: { input: 4, output: 20, cacheRead: 0.2, cacheWrite5m: 5, cacheWrite1h: 8 },
    fable: { input: 8, output: 40, cacheRead: 0.2, cacheWrite5m: 10, cacheWrite1h: 16 },
  },
})

export const last = <T>(xs: readonly T[]) => xs[xs.length - 1]

export const BAND = {
  plugin: 'rightsize',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 80, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const
export type Found = { type?: string; key?: string; text?: string; props?: { key?: string; label?: string; value?: string; options?: { value: string }[] }; children?: Found[] | string[] }
export type Mounted = {
  find: (q: object) => Promise<Found | undefined>
  findAll: (q: object) => Promise<Found[]>
  press: (t: object) => Promise<unknown>
  select: (t: { key: string; value: string }) => Promise<unknown>
  unmount: () => Promise<void>
}
/** The settings pane (bare /rightsize), as an engine asks for it. */
export const PANE = {
  plugin: 'rightsize',
  component: 'Pane',
  requestId: 'rightsize-menu',
  props: { title: 'Rightsize', isFocused: true, bodyColumns: 80, placement: 'inline', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const
export const mountPane = (api: unknown, surface: string) => (api as { ui: { mount: (x: unknown) => Promise<Mounted> } }).ui.mount({ ...PANE, surface })
export const mount = (api: unknown, surface: string) => (api as { ui: { mount: (x: unknown) => Promise<Mounted> } }).ui.mount({ ...BAND, surface })
/** A band row's line: the Text after its label ("Prompt", or "rightsize · Prompt" when it is the only row); '' when the row is not drawn. */
export async function rowText(ui: Mounted, label: string) {
  const texts = (await ui.findAll({ type: 'Text' })).map(t => t.text ?? '')
  const at = texts.findIndex(t => t === label || t === `rightsize · ${label}`)
  return at < 0 ? '' : (texts[at + 1] ?? '')
}
// The band's line as drawn (the prompt's row, else the cache row when it is the only one), or '' when it draws nothing.
export async function bandText(api: unknown, surface: string) {
  const ui = await mount(api, surface)
  const first = await rowText(ui, 'Prompt')
  const text = first || (await rowText(ui, 'Cache'))
  // The Prompt row's second line (the task cost line), when it has one: after the first, on its own line.
  const texts = first ? (await ui.findAll({ type: 'Text' })).map(t => t.text ?? '') : []
  const under = texts.slice(texts.indexOf(first) + 1).find(t => /^This task (cost|used) /.test(t))
  await ui.unmount()
  return under ? `${text}\n${under}` : text
}
export const setBand = (api: unknown, value: string) => (api as { config: { set: (x: unknown) => Promise<unknown> } }).config.set({ key: 'rightsize.band', value })
export const LOWER = '{"level":"low","model":"same","size":"small","type":"lookup","read":2000,"write":3000,"steps":1,"reason":"one function lookup"}'
