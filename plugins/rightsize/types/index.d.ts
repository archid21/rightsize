export type RightsizeLevel = 'low' | 'medium' | 'high' | 'xhigh' | 'max'
export type RightsizeTier = 'haiku' | 'sonnet' | 'opus' | 'fable'
export type RightsizeTaskType =
  | 'lookup'
  | 'search'
  | 'bulk-edit'
  | 'extract'
  | 'summarize'
  | 'feature'
  | 'debug'
  | 'refactor'
  | 'review'
  | 'design'
  | 'writing'
  | 'other'

/** The person's answers to Q1-Q4, or the rules they set in /config (Lowering, Raising, Stronger model, Cheaper model); a missing key is asked the first time it comes up. */
export type RightsizeChoices = {
  lower?: 'auto' | 'ask' | 'never'
  raise?: 'auto' | 'ask' | 'never'
  up?: 'auto' | 'ask' | 'stay' | 'each'
  down?: 'auto' | 'ask' | 'stay' | 'each'
}

/** Changes in /config: rightsize acts on its own and says what it did (Auto), or asks first (Ask). */
export type RightsizeChanges = 'Auto' | 'Ask'

/** The areas the Prompt changes, Cache changes and Compact changes rows override Changes for. Prompt covers the choices before a prompt and raising effort mid-turn. */
export type RightsizeArea = 'prompt' | 'cache' | 'compact'

/** What an area does once its row and Changes are read together: act, ask first, or nothing (Off). */
export type RightsizeAreaMode = 'auto' | 'ask' | 'off'

/** When the band above the prompt shows (Band in /config). */
export type RightsizeBandMode = 'when it acts' | 'always' | 'off'

/** Where a learn run stands, for the band's top-left label. `tick` counts rated prompts. Declared here: this file may not import. */
export type RightsizeLearnPhase = { at: 'running'; tick: number } | { at: 'done' | 'capped' | 'none' | 'stopped' }

/** What the band above the prompt shows for the last rated prompt. */
export type RightsizeBand = {
  /** The one line: what rightsize did, or that it changed nothing. */
  text: string
  /** A second line under the row, buttons stay on the first: the task cost line, at the end of the turn. Not drawn on a folded band. */
  line2?: string
  /** True when rightsize changed something: the band shows under "when it acts". */
  acted: boolean
  /** True when a change was rated to fit but rightsize's own checks kept it (too small a saving, too few tasks, a guard): also shows under "when it acts". */
  skipped?: boolean
  /** The situation whose rule the band's buttons change. */
  rule?: keyof RightsizeChoices
  /** A route (`${type}:${tier}`) whose lowering is paused on misses: the band offers Try lowering again. */
  retryRoute?: string
  /** A session switch can be dropped. */
  canClear?: boolean
  /** The person stepped up the model or effort and rightsize is paused: the band offers Resume rightsize. */
  canResume?: boolean
  /** A suggested starting model and level (`sonnet:high`): the band offers Not now and Stop suggesting. */
  tip?: string
  /** The command that makes the suggested switch (`/model sonnet`): the band offers a button that puts it in the prompt box. */
  tipSwitch?: string
  /** The id of the run this band is about: the band offers 👍 and 👎, which tune rightsize on this machine only. */
  rate?: string
  /** The confidence behind the band, for the ⋯ menu's first line: `confidence high, 42 of your tasks, 4% missed`. Set only on a move to a cheaper model. */
  sure?: string
  /** The rater's reason, lowercase with no final period, for the ⋯ menu's first line (the row shows it cut to 40 characters). */
  why?: string
  /** Who decided the rule the first time it came up in a session: `the default decided` or `Changes: Ask decided`. For the ⋯ menu's first line. */
  decidedBy?: string
  /** The dollar amounts behind the line, for the ⋯ menu: the band itself shows one unit. */
  detail?: string
  /** The cache line, shown as a row of its own under `text`: the offer before the cache goes cold, or the keep-warm line. */
  coldText?: string
  /** The cache row's button (`id` says what pressing it does): the offer's first keep-warm choice, or the Stop of a keep-warm run. */
  cold?: { id: string; label: string }[]
  /** The offer's other choices, which the ⋯ menu lists; pressing one does what its `id` says, as a cache button does. */
  coldMore?: { id: string; label: string }[]
  /** A link the cache row draws after its buttons, for a note that points to a page (`href` opens it). */
  coldLink?: { label: string; href: string }
  /** A part of `coldText` drawn in a theme color: the offer's countdown. Found by its text, so words added around it keep it; absent there, nothing is colored. */
  coldTone?: { text: string; color: 'success' | 'warning' | 'error' }
}

/** A question the band asks while the work goes on: the next prompt, or the end of the turn, takes it away. */
export type RightsizeQuestion = {
  /** Which asking this is: a press of an older one's button does nothing. */
  id: number
  header: string
  question: string
  /** The options' labels, in order: the band numbers them after its own buttons. */
  options: string[]
  /** What happens with no answer, drawn dim under the question: "this session only". */
  ifNone?: string
  /** What a folded band's marker calls it: `risk` (Work at risk, red), `cost` (Costs more, yellow), `cache` (Cache), `setting` (Setting, dim). Missing: `setting`. */
  kind?: 'risk' | 'cost' | 'cache' | 'setting'
  /** True when the question holds the prompt: the band then draws unfolded, whatever the stored fold says (the stored fold does not change). Nothing sets it today: band questions never hold the prompt. */
  blocks?: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'rightsize': {
      /** The level chosen with "for this session"; null when none. */
      sessionEffort: RightsizeLevel | null
      /** The session's own level, as last seen on a main-thread request; null before the first. */
      seenEffort: RightsizeLevel | null
      /** The person's effort as the first step of the last main-chat turn carried it (the engine's own setting, before any rewrite); null before the first. A rise from it is a manual step up. */
      personEffort: RightsizeLevel | null
      /** Set while rightsize is paused because the person stepped up the model or effort: what they stepped to (`model`, `effort`), what they had before (`fromModel`, `fromEffort`), when (`at`, ms) and which step it was (`by`). Rightsize changes neither model nor effort until they resume. Null when not paused. */
      manualPause: { model?: RightsizeTier; effort?: RightsizeLevel; fromModel?: RightsizeTier; fromEffort?: RightsizeLevel; at: number; by: 'model' | 'effort' } | null
      /** The main thread's model id, as last reported by the API; null before the first. */
      seenModel: string | null
      /** The task in progress, from the last rating that started one; null before the first. A prompt that continues it is planned as its type and carries its id. `brief` is the first 600 characters of the prompt that started it, and `prompts` how many prompts it has had (rated or not): the rater is told both. `tests` is how its last turn ended when a test runner ran in it; after a failed run the next prompt is not lowered or handed down (ADR 0021). */
      task: { id: string; type: RightsizeTaskType; brief: string; prompts: number; tests?: 'passed' | 'failed' } | null
      /** The task's retry budget: how many of its chances are used, by a helper raised a level or a rework round on a hand-off. Resets when a new task starts; null before the first. */
      retries: { task: string; used: number } | null
      /** Tokens in the main conversation's last request. */
      context: number
      /** Whether Claude Code will compact this session by itself while it sits idle (ADR 0019), as read at the last main turn's end: `context` is the size it was read at, `at` the time in ms. Absent before the first turn that ended with a conversation. */
      idleCompact: { on: boolean; context: number; at: number }
      /** The rules for this session, followed from the /config rows (a rule set by Always do this or Stop asking is written to its row). */
      choices: RightsizeChoices
      /** The band above the prompt; null when there is nothing to show or it was closed. */
      band: RightsizeBand | null
      /** Whole percent of the context window in use (0: unknown); the Context fill backdrop redraws when it changes. */
      contextFill: number
      /** When the band shows. */
      bandMode: RightsizeBandMode
      /** True when the band is folded to one line (the ▾ / ▴ button). Kept in the plugin's store too, so a later session starts the same way; false by default. */
      bandFolded: boolean
      /** The question the band shows now; null when none is waiting. */
      question: RightsizeQuestion | null
      /** Counts the changes made in the /rightsize settings pane: the pane reads it while it draws, so a change draws it again with the new values. */
      menu: number
      /** Counts changes in the /rightsize optimize checklist (a tick, an apply): the pane reads it while it draws. */
      optimize: number
      /** A learn-from-past-chats run's stage, shown in the band's top-left label; null when none shows. */
      learnPhase: RightsizeLearnPhase | null
      /** The tip the band's Tip row shows (ADR 0039), and for the star tip the repos it names; null when none. */
      tip: { id: string; repos?: string[] } | null
    }
  }
}
