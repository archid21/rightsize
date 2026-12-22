
import type { AgentSpawnInput, ConfigSetResult, EngineInterface, PromptSubmitInput, Register, Timer } from 'claude-code'
import type {
  RightsizeBand as Band,
  RightsizeBandMode as BandMode,
  RightsizeChoices as Choices,
  RightsizeLevel as Level,
  RightsizeQuestion as BandQuestion,
  RightsizeTaskType as TaskType,
  RightsizeTier as Tier,
} from '../types'
import {
  defaultLevel,
  DEFAULT_PRICES,
  DEFAULT_RULES,
  NORMAL_PACE,
  SWITCH_KEY,
  TIERS,
  TIER_NAME,
  type Calibration,
  type Pace,
  type Plan,
  type Prices,
  type Rating,
  type Rules,
  type Situation,
  type Tie,
  type Ttl,
  atPrompt,
  TTL_MS,
  fileTtl,
  resolveHelperTtl,
  resolveTtl,
  ttlText,
  coldCost,
  limitSaving,
  contextOf,
  idleCost,
  MISS_BLOCK,
  parseIdleWarning,
  delegateCost,
  delegateKeys,
  mainKeys,
  effortPlan,
  isLevel,
  isTaskType,
  levelRank,
  LEVELS,
  REVIEW_LEVEL,
  LIGHT_REVIEW_LEVEL,
  lightReview,
  learn,
  mainCost,
  money,
  parseCalibration,
  parsePrices,
  paceNote,
  LOWEST_EFFORT,
  MISS_PAUSED,
  NONE_FITS,
  paceOf,
  pacedRules,
  plan,
  ratioSample,
  rawDelegateCost,
  rawMainCost,
  share,
  usageVs,
  sizeSubagent,
  subagentKeys,
  tierOf,
  olderModel,
  effortRebuilds,
  fastOnApi,
  versionBefore,
  forModel,
  unpricedOlder,
  NEWEST,
  modelVersion,
  versionKey,
  versionName,
  tierRank,
  usageCost,
  outputCost,
  splitOutput,
  type OutputSplit,
  outputAdviceDue,
  outputShareText,
  type SessionSpend,
  type Usage,
  CAL_STORE,
  CAL_AT_STORE,
  routeFactor,
  rebaseCal,
  lowerSwitches,
  fastSupported,
  REESTIMATE_AFTER,
  reestimate,
  canLowerNow,
} from './cost'
import { type FastState, fastGuess, nextFast, speedFromCost, speedSwitchCost, speedSwitchText } from './fast'
import { type FreshRun, type HandedOff, NO_STEPS, type StepState, actingExp, mergeSteps, medians, parseStepState, STEP_PROVE, typicalShrink } from './steps'
import { type LearningNote, learningNote } from './learning'
import { applyPrices, diffPrices, familiesFound, isDue, parsePricingPage } from './prices'
import { RESEARCHED, confidence, currentVersion, missCounts, missMap, ownTasks, pauseRates, routeOutcomes, unsureKey, unsureOutcomes, unsurePaused, versionOfModel, type Rates, type UnsureOutcome, type Versions } from './misses'
import { type Pauses, capPauses, judge, livePauses, pauseLength, pausedNow, pausesOf, retryRoute, tick } from './lowerpause'
import { START_CHECK_DAYS, START_MIN_PROMPTS, START_SNOOZE_DAYS, adviseStart, startBlock, startKey, startTip } from './start'
import {
  ADVANCED,
  FIXED_ROWS,
  KEYS,
  NOT_SET,
  FIXED,
  PANE_KEYS,
  RULE_KEYS,
  SETTINGS,
  type SettingKey,
  type Values,
  afterSet,
  answersOf,
  defaults,
  fieldsSet,
  fixedValueOf,
  inOptions,
  inUse,
  legacyAskFirst,
  changesFromStored,
  areaMode,
  type Area,
  type AreaMode,
  manifestGaps,
  mark,
  plainTitle,
  resetKeys,
  ruleLabel,
  ruleValue,
  rulesOf,
  settingNamed,
  stillReset,
  storedOptions,
  valuesOf,
  watchOnly,
} from './settings'
import { BRIEF_MAX, cutRequest, parseRating, ratingPrompt, ratingSystem } from './rate'
import { isApprovalStep } from './approval'
import { CAP_HARD_X, WINDOW, capStop, HANDBACK, LIMITS, type Signals, type StepUpCause, type Struggle, blockedError, errorKind, callKey, hookFailed, isBookkeeping, isEditTool, isWait, resultMark, helperCap, SPEND_ASK_AT, SPEND_AUTO_MAX, spendMultiple, isTestCommand, noMatchExit, noSignals, noteCall, oneUp, refusedByHook, refusedByPerson, struggle, testsOutcome } from './struggle'
import { watchCheck, watchRange, type WatchCheck } from './check'
import { type Change, type HelperLine, type Lifetime, type RunLine, type SwitchLine, type Windows, SESSION_TOTAL, SESSION_TOTAL_FROM, bandShareShort, bandShareText, oneShareText, statusTotal, buildReport, costTag, foldLifetime, parseLifetime, parseLines, ratedInSession, sessionTotal, shareMessage, shareOf, taskCostLine, usedTag, windowCostText, windowRates } from './report'
import { CACHE_LIFE_KEY, isTracked, parseChanges, type ChangeLine } from './results'
import { LIFE_DAYS, LIFE_HEADER, LIFE_NO, LIFE_YES, PROBE_RESPONSES, type Provider, adviseLife, lifeEligible, lifeOffer, lifeQuestion, lifeRefusedText, lifeRevertedText, lifeSetText, lifeStuckText, lifeYes, probeRead, providerOf, settingDecides } from './cachelife'
import { type TrimSavings, isTrim, readTrimSavings } from './trim'
import { TIP_FILL, TIP_NEXT, TIP_HIDE, TIP_START, TIP_STEPS, TIP_STILL_SONNET, TIP_WHY, TIP_WHY_ID, type TipStep, isTipId, tipCommandAt, tipDue, tipText } from './coldtip'
import { LIMIT_BUTTON, LIMIT_COMPACT, LIMIT_HIDE, LIMIT_MORE, LIMIT_WHY, LIMIT_WHY_ID, effortTag, isLimitId, limitAskText, limitDue, limitText, modelTag, statusLine } from './limit'
import { FILL_SCENE, type FillMode, fillPercent, fillScene, fillWanted } from './fill'
import { SIZE_BUTTON, contextBase, SIZE_COMPACT, SIZE_FRESH, SIZE_FRESH_BUTTON, SIZE_FRESH_COMPACT, SIZE_FRESH_COPY, SIZE_FRESH_COPY_FAILED, SIZE_FRESH_NOT_NOW, SIZE_FRESH_PASTE_BUTTONS, SIZE_FRESH_SAVING, SIZE_HIDE, SIZE_MORE, SIZE_WHY, SIZE_WHY_FRESH, SIZE_WHY_ID, isSizeId, sizeFreshNotWritten, sizeFreshNotice, sizeFreshPaste, sizeStep, sizeText } from './size'
import { COMPACT_TEXT, INIT_HINT_MIN, NO_FRESH_HANDOFF, WRAP_HEADROOM, WRAP_TURNS, initHintText, installHintDue, installHintText, isWhatsnext, isWrapUp, noteCost } from './whatsnext'
import { ME, REPOS, SHARED_PATH, askText, blockedByClaim, parseShared, readStarCheck, reposToAsk, type Shared } from './star'
import { STORE_KEY as TIPS_KEY, type Tip, type TipsState, nextTip, parseState, tipById, withSeen } from './tips'
import { WELCOMED_KEY, welcomeMarkdown, welcomeText } from './welcome'
import { rebuildCause, rebuildTokens } from './rebuild'
import { safeStart } from './spend'
import { SEED_CAP_USD, SEED_DAYS, SEED_MAX_PROMPTS, SEED_RANGE, type Parsed, type SeedCal, type SeedResult, type SeedTask, buildTasks, joinParsed, learnLabel, learnQuestion, learnedText, parseTranscript, type LearnPhase, seedCount, seedFrom, withSeed } from './seed'
import { OPT_CHECK_DAYS, OPT_LEAD, OPT_NONE_TICKED, type OptId, type OptInput, type Suggestion, appliedText, optPeriod, optimize, optimizeRowText, optimizeText, suggestionBody, suggestionHead } from './optimize'
import { finishCompact, learnedSummary, loggedSummaries, startCompact, stepCompact, type CompactSource, type CompactStop, type CompactTrack } from './compactsave'
import { COMPACT_GAP_MIN, IDLE_COMPACT_AFTER, PING_PROMPT, clock12, coldBar, idleCompactTimerText, idleCompactDoneText, timerText, coldRowText, ROW_OF, WRAP_UP, addGap, planLength, alwaysText, compactBoundary, compactedText, idleCompactState, breakEvenMs, cacheHeld, clockText, coldPlan, ignoredLately, keepWarmChoices, leadMs, learnedChoice, COLD_MIN, breakEvenPings, netSaving, offerAt, offerCountdown, offerText, pingCost, pingEvery, standingChoice, usualStart, warmEndText, warmPlan, warmReturned, warmingText, IDLE_CAP, IDLE_GAP_MIN, PAYS_MAX, backfillLines, compactGate, paysCheck, paysSend, stretchesOf, PAYS_MIN_STRETCHES, type Stretch } from './warm'

// Before a prompt is sent, a quick Haiku call rates the effort, the model and
// the work needs on each model, and the cost model prices each route that fits. The first time
// each situation comes up in a session the person picks how to handle it
// (Q1 lowering, Q2 raising, Q3 a stronger model, Q4 a cheaper model), then the
// mod follows that answer. Effort changes rewrite each main-thread request
// (turn.step); a model change hands the work to a subagent through a hidden
// note beside the prompt (prompt.submit context), and that subagent's requests
// run at the level its model needs (turn.step). A subagent Claude starts on its
// own with no model named has its brief rated too, and runs on the cheapest model
// that fits, at that model's level (agent.spawn, turn.step). After each rated turn the
// real cost is read off the session's cost ledger (/cost) and fed back into the
// estimates. When a turn shows it is struggling (tools failing, the same call
// failing again or going round, far more steps than rated), effort goes up a
// level for the rest of the turn (tool.call, turn.step). The cheaper helpers are
// watched the same way: a struggling one is raised a level from its own retry budget, or
// sent back to the main chat when none is left (watches, escalateHelper). Billing (API or subscription) is read off the rate limits each
// response carries; the person is asked only when they say nothing. A band
// above the prompt shows what it did, with buttons to retry it at the original effort or change the rule.
// Your setting wins: every row in /config is a setting (settings.ts), and a value the
// person set, or answered, is never changed or bypassed by what rightsize does by itself.

const NAME = 'rightsize'
const CMD = 'rightsize'
/** The rater tried second, when the first is not available, and the one Rater row can pick first. */
const FALLBACK_RATER = 'haiku'
type Rater = 'sonnet' | 'haiku'
/** Claude Code's own system prompt and tools, before the first request is seen. */
const DEFAULT_CONTEXT = 20_000
/** About 30 days of heavy use, for /rightsize report. */
const RUNS_LOG_MAX = 1_000_000
const SPOT_CHECKER = 'sonnet'
const MISS_WINDOW_DAYS = 30

type Lower = NonNullable<Choices['lower']>
type Raise = NonNullable<Choices['raise']>
type Route = NonNullable<Choices['up']>
type Billing = 'api' | 'subscription'
type Resized = { from: Tier; tier: Tier; level: Level; type: Rating['type']; tie?: Tie }
/** A moved subagent: its estimates on the model it runs on and on its parent's, and what its own requests cost so far. */
type Measured = Resized & { raw: number; parentRaw: number; spend: number; inWorkflow?: boolean; task?: string; run?: string; /** The rating's guess of its tool calls: what a long run is measured against. */ steps?: number }
/** A spawn the engine is starting: its first step can come before its id does. */
type Spawning = { description: string; type: string; run?: Run; size?: Omit<Measured, 'spend'>; id?: string }
type SubagentMode = 'cheaper when it fits' | 'off'
type Question<V> = { header: string; question: string; options: readonly (readonly [string, V])[]; ifNone?: string }

// The four questions list the answer Changes prefers first (Ask when the Prompt area asks), marked (Recommended). The answer's
// value comes from its own option, so it is right whatever the order.
function recommend<V>(q: Question<V>, first: V): Question<V> {
  const at = q.options.findIndex(o => o[1] === first)
  if (at < 0) return q
  const [label, value] = q.options[at] as readonly [string, V]
  return { ...q, options: [[`${label} (Recommended)`, value], ...q.options.filter((_, i) => i !== at)] }
}

const qLower = (): Question<Lower> =>
  recommend(
    {
      header: 'Lowering',
      question: 'When a prompt needs less effort, what should I do?',
      options: [
        ['Lower automatically', 'auto'],
        ['Ask me each time', 'ask'],
        ['Never lower', 'never'],
      ],
    },
    answers.lower,
  )
const qRaise = (): Question<Raise> =>
  recommend(
    {
      header: 'Raising',
      question: 'When a prompt needs more effort on the same model, what should I do?',
      options: [
        ['Raise automatically', 'auto'],
        ['Ask me each time', 'ask'],
        ['Never raise', 'never'],
      ],
    },
    answers.raise,
  )
const qUp = (cur: string, to: string): Question<Route> =>
  recommend(
    {
      header: 'Stronger',
      question: `When a prompt needs a stronger model than ${cur} (such as ${to}), what should I do?`,
      options: [
        ['Use the stronger model automatically', 'auto'],
        ['Ask before using it', 'ask'],
        [`Stay on ${cur}, raise effort only`, 'stay'],
        ['Ask me each time', 'each'],
      ],
    },
    answers.up,
  )
const qDown = (cur: string, to: string): Question<Route> =>
  recommend(
    {
      header: 'Cheaper',
      question: `When a task could run on a cheaper model than ${cur} (such as ${to}), what should I do?`,
      options: [
        ['Send it to a cheaper subagent', 'auto'],
        ['Ask before sending it', 'ask'],
        [`Stay on ${cur}, lower effort only`, 'stay'],
        ['Ask me each time', 'each'],
      ],
    },
    answers.down,
  )
const qBilling: Question<Billing> = {
  header: 'Billing',
  question: 'I could not tell how you pay for Claude Code. Reports show dollars for the API, or a share of your usage for a subscription. Which is it?',
  options: [
    ['Subscription (Pro, Max, Team or Enterprise)', 'subscription'],
    ['API (pay per token)', 'api'],
  ],
}
const qBand: Question<BandMode> = {
  header: 'Band',
  question: 'When should the rightsize band show above the prompt?',
  options: [
    ['Only when it changes something (Recommended)', 'when it acts'],
    ['On every rated prompt', 'always'],
    ['Never (status line only)', 'off'],
  ],
}
type WorkflowMode = 'pause rightsize' | 'follow my rules' | 'right-size every agent'
const isWorkflowMode = (v: unknown): v is WorkflowMode => v === 'pause rightsize' || v === 'follow my rules' || v === 'right-size every agent'
const qWorkflow: Question<WorkflowMode> = {
  header: 'Workflow',
  question:
    'Claude is starting a workflow. It may start many helper agents at once, often 10 or more, and each picks its own model. What should rightsize do during workflows? You can change this any time with Workflows in /config.',
  options: [
    ['Pause rightsize for workflows (recommended)', 'pause rightsize'],
    ['Follow my rules for the main chat', 'follow my rules'],
    ['Also right-size every workflow agent (one Haiku rating per agent; many may run on cheaper models at once)', 'right-size every agent'],
  ],
}
/** Why the rater may have seen too little: the request was cut, or a task is in progress and Claude's last reply could not be read. */
/** Why the rating may be unreliable: the request was cut, the task's last reply was missing, or the rater said it was not sure (P-30). */
type Unsure = 'cut' | 'missing' | 'rater'

/** One rated prompt, from prompt.submit until its turn completes. */
type Run = {
  /** Unique to this run: its log line carries it, and 👍 and 👎 name it. */
  id: string
  /** The task this run belongs to: the id of the run that started it. */
  task: string
  /** The prompt as submitted, trimmed: a turn that starts with this text is the one this run is bound to. */
  text: string
  /** When the prompt was submitted, in ms. */
  submittedAt: number
  /** The turn that was running when the prompt was submitted: it was typed over that turn, or delivered into it. Absent when the session was idle. */
  during?: string
  /** Set once the run's first step has shown the session's real effort (settleStart). */
  startChecked?: boolean
  /** What the plan was made from, kept so a stale starting level can be priced again at the real one (settleStart). */
  start?: { s: Situation; d: Decision; p: Plan }
  /** True from the prompt's submit until the engine has answered it: it can still be dropped, so no idle submit unbinds it. */
  entering?: boolean
  /** The turn this run is bound to, once its turn has started. */
  turnId?: string
  rating: Rating
  tier: Tier
  /** The level the turn runs at with no change. */
  normal: Level
  /** The level for this turn only. */
  level?: Level
  /** The level the main chat runs at with rightsize's change: the estimate's level. */
  ranAt: Level
  /** Workflow calls (ultracode's fan-out) in the turn. */
  workflows: number
  /** Lowered without asking: steps back up when the turn gets hard. */
  auto: boolean
  delegate?: { tier: Tier; level: Level; dir: 'up' | 'down' }
  /** The hand-off's subagents, by the id their steps carry. */
  subAgents: string[]
  /** The effort the hand-off's subagent really ran at, as sent. */
  subLevel?: Level
  /** The version key of the model the hand-off's helper really ran on, from its requests. */
  helperModel?: string
  /** Claude's own subagents moved to a cheaper model this turn. */
  resized: Resized[]
  /** The hand-off was a close call that the task-type guide broke. */
  tie?: Tie
  /** The main chat runs this turn on another model, then goes back: a review on Opus. */
  switchTo?: { tier: Tier; level: Level }
  /** A fixed rule chose the route rather than the rating: reviews run on Opus at high or more. */
  rule?: 'review' | 'haiku'
  /** Learning mode: the plan the learned step exponent would have made, beside the real one (learning.ts). */
  learning?: LearningNote
  /** The learned step exponent when the learning plan was made (steps.ts scoreRun). */
  learnG?: number
  /** Set when this hand-off is one the learned exponent would have stopped: the saving bar it was held to (steps.ts scoreRun). */
  handedOff?: HandedOff
  /** The step exponent this turn's estimates were priced with. */
  stepExp: number
  /** Watch only: the change rightsize would have made, and the estimate of that route. Nothing was applied. */
  would?: Change
  wouldTaken?: number
  /** Uncalibrated estimates of the route taken, for calibration. */
  rawMain: number
  rawDelegate?: number
  /** Calibrated estimate of staying at the normal level, for the report. */
  stay: number
  /** The same estimate before calibration: logged beside `stay` (P-21) so the log shows what calibration changed. */
  rawStay: number
  /** The session's cost ledger (/cost) when the turn's first request went out; undefined where the host keeps none. */
  ledgerStart?: number
  /** Token counts priced from prices.json: the fallback when there is no ledger. */
  mainCost: number
  subCost: number
  /** The part of mainCost that ran in fast mode: on a subscription it is paid from usage credits, not the plan (P-29). */
  fastCost?: number
  /** The turn's cost projected again from its own pace after REESTIMATE_AFTER main-chat requests (P-44). */
  reestimate?: { after: number; spent: number; projected: number }
  /** Who decided the rule the first time it came up in a session (`the default decided`): the ⋯ menu's first line, kept for the hand-off's result row. */
  decidedBy?: string
  /** The rater was not sure and the plan was "lower effort" (P-83): 'lowered' went down one level, 'paused' was left as it was because its unsure bucket was paused. The run line carries both, with the bucket's key. */
  unsureTry?: 'lowered' | 'paused'
  unsureKey?: string
  /** What the turn's responses wrote, main chat and helpers: output tokens and cost split into thinking, text and code written (P-22), and what those requests cost. */
  out: OutputTotals
  /** What effort-switch cache misses cost this turn. */
  missCost: number
  /** A rater check's cost that landed in the ledger while the turn ran: not the turn's own. */
  sideCost: number
  errors: number
  /** Tool errors that came from the environment (blockedError): not struggling, so not in `errors`. */
  blocked: number
  /** The prompt continued its task: the type the rater gave it, when planning used the task's type instead. */
  ratedType?: TaskType
  /** The rating may rest on too little context, so no lowering or hand-down was made on it. */
  unsure?: Unsure
  steppedUp: boolean
  /** Why the turn stepped back up: the 5-step rule alone ('steps'), or a tool error ('error', which counts as a miss). */
  steppedUpBy?: 'steps' | 'error'
  /** The turn's first counted tool error: on a lowered turn it is what steps the turn back up (P-39). */
  firstError?: StepUpCause
  /** What stepped a lowered turn back up: the tool and the kind of its error (P-39). */
  stepUpCause?: StepUpCause
  delegated: boolean
  change: Change
  offered: Change
  /** Calibrated estimates of the main-chat route and of the hand-off, as decided. */
  takenMain: number
  takenDelegate?: number
  /** The model that rated the prompt. */
  rater?: Rater
  /** The rating call's cost. */
  overhead: number
  /** Wall time of all this prompt's rating attempts, in ms. Measured and reported; never used to choose a route. */
  ratingMs?: number
  agentCalls: number
  /** Main-chat steps only the person can approve (push, publish, deploy, send). */
  approvalSteps: number
  /** Rate-limit windows when the turn's first request went out. */
  before?: Windows
  /** How fast the tighter usage window was being used when the prompt was rated. */
  pace: Pace
  /** The main chat's tool calls so far: the signs it is struggling. */
  signals: Signals
  /** The level the rest of the turn runs at after a mid-turn raise. */
  raisedTo?: Level
  escalations: { step: number; from: Level; to: Level; why: string }[]
  /** Main-chat requests in the turn: each re-reads the fixed context. */
  requests: number
  /** Tokens in the main conversation when the prompt was rated. */
  context: number
}

let home = ''
let sessionId = ''
let off = false
/** Requests that were not the main chat's (helpers, forks, the rater), counted as each one ends: a main-chat request during which
 * this moved has their cost in its ledger reading too, so it says nothing about fast mode (ADR 0078). */
let otherSpend = 0
/** The person's on/off switch; `off` is this or an older main-chat model (ADR 0032). */
let switchedOff = false
/** "Opus 4.8" while the main chat runs an older model version than prices.json prices; null otherwise. */
let olderPause: string | null = null
/** Older models whose pause line this session already showed. */
const olderShown = new Set<string>()
/** Fast mode on the main chat, and what said so last: the settings' guess or a request's real cost (P-29, ADR 0069). */
let fast: FastState = { on: false, by: 'setting' }
/** The settings' last guess; undefined before the first read. A change is the person's /fast. */
let fastGuessed: boolean | undefined
/** The fast-mode line for the next prompt's band: fast mode turned on or off since the last prompt. */
let speedNote = ''
let floor: Level = 'low'
let billing: Billing = 'api'
/**
 * Where `billing` came from: read off this session's rate limits, the person's
 * answer (the question or Reports in /config), a reading saved by an earlier
 * session, or nothing yet (the Reports default).
 */
let billingBy: 'detected' | 'answered' | 'saved' | null = null
let billingAsked = false
/** Output suggestion in /config: whether rightsize may suggest the Concise output style. */
let outputAdvice = true
/** The hide rows in /config: each item shows only while its row is on. Their hide buttons write the row as off. */
let coldTipOn = true
let sizeWarningOn = true
/** The Task cost line row: whether the Prompt row ends a task with what it cost (P-93). */
let taskCostOn = true
/** The Context fill row: whether the window's backdrop rises with the context (fill.ts). */
let fillMode: FillMode = 'auto'
let limitAdviceOn = true
let tipsOn = true
/** What a helper does at 80% of its spend limit while it is making progress (the Long helpers row). */
let longHelpers: 'ask' | 'continue while making progress' | 'stop at the limit' = 'ask'
/** A person is at the prompt (the session start said so). A non-interactive run (-p, which is also the only way to pass --max-budget-usd) is never warned, asked or held. */
let interactive = true
/** The main chat's output cost, total cost and requests this session, at list prices (not subagents). Reset at session start and end. */
let spend: SessionSpend = { output: 0, total: 0, requests: 0 }
/** True once the Output question was asked this session, whatever the answer. */
let outputAsked = false
/** True once this session looked at the cache-life check (P-16): at most one look a session, so the runs are read once. */
let lifeTried = false
/** A switch to a 1-hour cache on a cloud provider or gateway whose cache writes are still being checked; `seen` counts responses that wrote no 1-hour entries. */
let lifeProbe: { from: Ttl; provider: Provider; seen: number } | null = null
/** What this session's rate limits showed, even when Reports is yours and they change nothing. */
let detectedBilling: Billing | undefined
let priceCheck: 'monthly' | 'off' = 'monthly'
let bandMode: BandMode = 'when it acts'
let checking: Promise<string> | null = null
let prices: Prices = DEFAULT_PRICES
/** prices.json as read, before the main chat's version stands in for its family (`forModel`, ADR 0031). */
let rawPrices: Prices = DEFAULT_PRICES
/** The main chat's model as last read, for `forModel`. */
let mainModel: string | undefined
/** The same prices at the helpers' cache life (their cache writes are 1.25x input, not 2x). */
let helperPrices: Prices = DEFAULT_PRICES
/** prices.json as last read or written, re-priced when the cache life changes. */
let priceFile = ''
/** What the estimates read: the live calibration with the past-chat seed blended in (seed.ts withSeed); `refreshCal` makes it. */
let cal: Calibration = {}
/** Calibration as the live runs taught it, the only part that is saved with CAL_STORE. */
let liveCal: Calibration = {}
/** The seed from past chats (P-95), kept in its own store key: never in the run log, so no report total reads it. */
let seedCal: SeedCal = {}
const refreshCal = () => {
  cal = withSeed(liveCal, seedCal)
}
/** The learned step exponent (steps.ts), and the runs it has not been saved with yet. */
let stepState: StepState = NO_STEPS
let unsavedSteps: FreshRun[] = []
const STEP_STORE = 'step-exponent-v1'
/** Rated prompts whose turn has not started, oldest first. A turn takes the first one with its text (turn.start). */
let pending: Run[] = []
let active: Run | null = null
/** Main-chat turns that have ended in this session: a prompt delivered into one of them never gets a turn of its own. */
const completed = new Set<string>()
let lastApplied: Level | undefined
/** The last main-chat step ran on a model rightsize rewrote. */
let lastSwitched = false
let lastContext = 0
/** The compact being measured (P-85, ADR 0098): its later main requests add to its saving until counting stops. */
let compactTrack: CompactTrack | null = null
/** Counts the session's compacts so two on the same millisecond keep their own ids. */
let compactSeq = 0
/** What rightsize's own next compact is for, set by the button that starts it; a plugin compact with none set is a button press. */
let nextCompactSource: CompactSource | null = null
/** The last main-chat request's model and effort, and whether rightsize chose them (P-35: a rebuild's cause). */
let lastReqModel: string | undefined
let lastReqEffort: string | undefined
let lastReqOurs = false
/**
 * The last prompt's route, for the band's one undo (ADR 0094): a lowering (Redo at <the level it was lowered from>) or a hand-off or
 * switch-run (Redo on <the current model>). `back` finishes "run it ...": where the prompt runs once the undo is pressed. `line` is the
 * Prompt row's text, which the undo keeps a row for when a newer band has none. One slot: a prompt takes one route. It lasts until
 * the next prompt, whatever band rows come after it.
 */
let lastAuto: { id: string; text: string; back: string; line: string; kind: 'lower'; level: Level; normal: Level } | { id: string; text: string; back: string; line: string; kind: 'route'; model: string } | null = null
/** The undo on the band now is the first one this person has seen: its label says it runs the prompt again (the store keeps `undoSeen`). */
let undoFirst = false
const UNDO_SEEN = 'undoSeen'
let skipOnce: string | null = null
/**
 * A workflow ran in this session (ultracode, or asked for). Claude is then fanning
 * work out itself. What rightsize does about it is the Workflows setting: by default it
 * hands nothing off until the session ends. A workflow runs on in the background, so its
 * agents' cost lands in later turns too: from here on no turn teaches calibration or
 * claims a saving, whatever the setting says.
 */
let workflowSeen = false
/** Characters per token, the rough estimate rightsize uses for text it has no count for. */
const CHARS_PER_TOKEN = 4
/** How the engine opens the reminder that carries a settings or plugin SessionStart hook's text in the messages. */
const START_HOOK_HEAD = '<system-reminder>\nSessionStart hook additional context: '
/**
 * The estimated tokens of what the SessionStart hooks of settings and plugins put into the main chat, read from the messages the
 * next request is built from: each distinct text once, 4 characters a token. That text sits in the messages, so every request reads
 * it from the cache. The messages are the main chat's and follow a compaction, so helpers' text and text a compaction dropped are
 * not counted. Undefined when the messages can't be read: the report then says "not measured", never 0.
 * (A `prompt.attachment` hook can't count it: the built-in cc-plugin-sec-default module skips user module hooks on that event.)
 */
async function startHookTokens($: EngineInterface): Promise<number | undefined> {
  const messages = await $.session.messages({ as: 'api' }).catch(() => undefined)
  if (!Array.isArray(messages)) return undefined
  const texts = new Set<string>()
  for (const m of messages as { role?: string; content?: unknown }[]) {
    if (m.role !== 'user' || !Array.isArray(m.content)) continue
    for (const b of m.content as { type?: string; text?: unknown }[]) {
      if (b.type === 'text' && typeof b.text === 'string' && b.text.startsWith(START_HOOK_HEAD)) texts.add(b.text.slice(START_HOOK_HEAD.length).replace(/\n<\/system-reminder>\s*$/, ''))
    }
  }
  return [...texts].reduce((n, t) => n + Math.ceil(t.length / CHARS_PER_TOKEN), 0)
}
/**
 * The person stepped up (a stronger model or a higher effort): rightsize changes neither until they resume. The same value is in
 * $.state ('manualPause') for the session; this copy is what the hooks read without awaiting. See manualCheck() and noteEffort().
 */
type ManualPause = { model?: Tier; effort?: Level; fromModel?: Tier; fromEffort?: Level; at: number; by: 'model' | 'effort' }
let manualPause: ManualPause | null = null
/** The pause row of this prompt's band, until the next prompt, a × or a resume: a later band of the turn (a cache offer) carries it. */
let pauseRow: string | null = null
/** The last main-chat turn whose first step was read for the person's effort. */
let effortTurn: string | undefined
/** Workflows: `ask` counts as `pause rightsize` until the person answers. */
let workflows: 'ask' | 'pause rightsize' | 'follow my rules' | 'right-size every agent' = 'ask'
/** Workflow calls already asked about, by tool_use_id: a call is asked about once, even if its hook runs again. */
const askedWorkflows = new Set<string>()
let askingWorkflow: Promise<void> | null = null
let subagentMode: SubagentMode = 'cheaper when it fits'
/** Budget pacing: move the thresholds by how fast the usage windows are being used. */
let pacing = true
/** Every row's value as /config holds it now: the value set, else the default. The variables above and below follow it. */
let cfg: Values = defaults()
/** The rows you set (see settings.ts): rightsize's own behaviour never changes or bypasses these. */
let yours: ReadonlySet<SettingKey> = new Set()
/** Rows reset to their default: Claude Code cannot unset a stored value, so they stay off `yours` while it is the default. */
let resetFields: ReadonlySet<SettingKey> = new Set()
/** When Cost measurement was restarted (ms; 0: never). The run log before it teaches rightsize nothing. */
let measureFrom = 0
/** The options Claude Code passed at load, to check plugin.json against the table. */
let declared: Readonly<Record<string, unknown>> = {}
/** The highest effort rightsize raises to. */
let ceiling: Level = 'max'
/** Models rightsize sends no work to (Use Haiku, Use Fable off). The rater is set apart: Rater picks it. */
let without: Tier[] = []
/** The Prompt area asks (Changes Ask, or the Prompt row Ask): every prompt case asks first while its rule row is not set. */
let askFirst = false
/** A Profile row a release before ADR 0021 stored as Quality: Changes Ask, while that row is not yours. */
let legacyQuality = false
/** /rightsize report's Markdown form, by the plain text its row carries: the last 20 reports, for the row's render hook. */
const reportMarkdown = new Map<string, string>()
/** The miss rate at which hand-downs and lowering pause; null: never. */
let missBlock: number | null = MISS_BLOCK
/** The tasks a kind of work must have logged on a model before a cheaper route to it is used; 0: no minimum. */
let minTasks = 0
/** The outcomes logged per task type and model (misses.ts): minTasks is counted against these. */
// Before the log is read, the research priors alone.
let counts: Record<string, number> = missCounts([])
/** The tasks the log itself holds per type and model, research priors left out: what the confidence in the band counts. */
let ownCounts: Record<string, number> = {}
/**
 * Chances each helper has to retry (P-79: per helper, not per task): a raise of it, or the main chat reworking it (a message to it,
 * or another subagent on its model). When they are used up, the helper goes back to the main chat and the main chat finishes the work.
 */
let chances = FIXED.chances
/** The first option of each of the four questions. */
let answers = answersOf(false)
/** The highest level a review switched to Opus runs at. */
let reviewCeiling: Level = FIXED.reviewCeiling
/** Mode: watch only rates and plans every prompt, applies nothing, and says what it would have done. */
let watching = false
/**
 * The three feature switches (Routing, Hand-offs, Cache), on unless the row says off. Routing: effort changes on the main chat,
 * the review switch to Opus and mid-turn raises. Hand-offs: a helper subagent, and right-sizing Claude's own subagents.
 * Cache: keep warm, the cold offer, what runs before the cache goes cold, and the idle warning. With Routing and Hand-offs
 * both off no prompt is rated.
 */
let routing = true
let handOffs = true
/** Prompt changes is Off (ADR 0094): rightsize makes no prompt change, so Routing and Hand-offs read as off, whatever their rows say. */
let promptOff = false
let cacheOn = true
/** Compact changes is Off (ADR 0094): rightsize never offers or runs its own compact (the usage-limit advice, Compact Now, the cold-compact tip). */
const compactOff = () => modeOf('compact') === 'off'
/** Cache timer in /config: whether the band shows the Cache row's timer line after every main-chat turn. */
let cacheTimer = true
/** The cases decided with no rule set for the prompt being rated (the default, or Changes: Ask), and those the band has already said so for this session. */
let profileChose: (keyof Choices)[] = []
const profileNoted = new Set<keyof Choices>()
/** A note for the prompt's band: the cache went cold, so this prompt writes the conversation again. */
let idleNote = ''
/** Claude Code compacted the session while it sat idle: what the return says. `shown` is true once the band has said it. Cleared by the returning turn's first request. */
let compactedAway: { before: number; after?: number; handoff?: string; shown: boolean } | null = null
/** The person or a plugin compacted the session since the last turn ended: a drop in context after that is not Claude's idle compact. */
let manualCompact = false
/** The next main-chat request is the first since a turn ended: the idle gap and the context are checked on it. */
let boundaryCheck = false
/** The pace the prompt being rated was decided at. */
let paceNow: Pace = NORMAL_PACE
/** The pace note, for a subscription only: it quotes how full a usage window is, and a window share is never shown on the API. */
/** The band's pacing note, with the bars it moved ("hand-off bar 90% → 95%, lowering 90% → 97%") when it moved them. */
const paceText = (acts: boolean, moved?: { from: Rules; to: Rules }) => {
  if (billing !== 'subscription') return ''
  const note = paceNote(paceNow, acts)
  if (!note || !moved) return note
  const pct = (x: number) => `${Math.round(x * 100)}%`
  const bars = [
    ...(moved.from.handOff !== moved.to.handOff ? [`hand-off bar ${pct(moved.from.handOff)} → ${pct(moved.to.handOff)}`] : []),
    ...(moved.from.lower !== moved.to.lower ? [`lowering bar ${pct(moved.from.lower)} → ${pct(moved.to.lower)}`] : []),
  ]
  return bars.length ? `${note} (${bars.join(', ')})` : note
}
/** Raise when stuck: `follow Raising` lets the Raising rule decide; the others are this row's own rule. */
type StuckRow = 'follow Raising' | 'ask me' | 'raise automatically' | 'off'
let escalation: StuckRow = 'follow Raising'
/** A stuck turn is raised: Raise when stuck is not off, and Routing is on. */
const raising = () => escalation !== 'off' && routing
/** Days between suggestions of a different starting model and level; null: off. */
let startEvery: number | null = START_CHECK_DAYS.weekly
/** Days between the automatic optimize checks, from the Optimize check row (P-94); null: off. */
let optimizeEvery: number | null = OPT_CHECK_DAYS.weekly
/** The model that rates first (Rater). The other one is the fallback. */
let rater: Rater = 'sonnet'
/** The run log's last 30 days, kept in memory to score the rater (misses.ts) without re-reading the file. */
let runLog: RunLine[] = []
/** How often the rater was wrong, by `${type}:${tier}`: what plan() skips hand-downs and lowerings on. */
let misses: Record<string, number> = {}
/** The rater's outcomes per route, as the pause reads them (missRate's research priors). */
let missTable: Rates = {}
/** The routes whose lowering is paused or on probation (lowerpause.ts), as the store holds them. */
let pauses: Pauses = {}
/** The prompts a lowering pause lasts (Advanced · Lowering pause). */
let pausePrompts = pauseLength(undefined)
/** Try lowering when unsure (P-83): an unsure rating whose plan was "lower effort" is lowered one level, with its own miss bucket. */
let lowerUnsure = true
/** The unsure buckets' prompts per `unsure:${type}:${tier}` (misses.ts unsureOutcomes): what the unsure pause reads. */
let unsureBy: Record<string, UnsureOutcome[]> = {}
/** Runs already given a 👍 or 👎, so a double press counts once. */
const ratedRuns = new Set<string>()
let runSeq = 0
/** Warn before sending into an expired cache when that costs over this many dollars; null: off. */
let idleWarning: number | null = 0.1
/** The main conversation's cache life in ms, and what decided it (see refreshTtl). */
let cacheTtl = 60 * 60_000
let ttlBy = 'default'
/** The cache life of helpers, Claude's subagents and forks: their own bucket, 5 minutes unless Claude Code is told otherwise. */
let helperTtl = 5 * 60_000
let helperTtlBy = 'default'
/** What a big session does before its cache goes cold (Before the cache goes cold, or the fixed value while that row is not yours). */
let coldMode: string = FIXED.beforeCold
/** What whatsnext last said about this folder (`project` in compact-instructions --json), and when. */
let projectFlag: { at: number; value: boolean } | null = null
/** True when the Before the cache goes cold row is the person's own (a row they set always wins over the fixed value). */
let coldYours = false
/** When this session's last main turn ended, in this process; 0 before one did (a resume reads the store). */
let lastTurnAt = 0
/** The idle gap already warned about: the person's answer stands for it. */
let idleWarnedFor = 0
/** Claude's own subagents moved to a cheaper model, by id: the level their steps run at, past the turn that started them. */
const resizedRuns = new Map<string, Measured>()
const spawning: Spawning[] = []

/** What rightsize has seen of one helper (the hand-off's subagent, or a moved one): its signs, steps and time, and what it did about them. */
type Watch = {
  kind: 'handoff' | 'moved'
  /** The run whose turn started it: that run's log line lists it. */
  run?: string
  /** The task it works for; its retry budget is its own (P-79). */
  task: string
  /** The level it was sent at, and the level of its later steps after a raise. */
  level: Level
  raisedTo?: Level
  /** The rating's guess of its tool calls. */
  rated: number
  signals: Signals
  steps: number
  startedAt: number
  /** When it answered; undefined while it runs. */
  ms?: number
  blocked: number
  raises: { step: number; from: Level; to: Level; why: string }[]
  stall?: 'struggling' | 'blocked'
  /** Stopped and sent back: its tool calls are refused from here on. */
  returned?: true
  /** The tier it runs on when that is a cheaper one than the session's (a hand-down or a moved subagent): the call cap applies to these. */
  tier?: Tier
  /** Tool calls it has made, counted as they go out. */
  calls: number
  /** The call cap that sent it back, when that is why. */
  capped?: number
  /** The can't-tell and blocked cases are logged once. */
  said?: boolean
  /** What its own requests cost so far, at list prices. */
  spend: number
  /** The spend limit: `limit` now, in blocks of `block` (the first limit), from `estimate` (the task's cost on the main model). Absent: no estimate, the call cap applies. */
  limit?: number
  block?: number
  estimate?: number
  /** Blocks added to the first limit. */
  extended?: number
  /** The question about going on past the limit was asked for the current block. */
  asked?: true
  /** The person chose Stop and report: the next call is refused. */
  stopNow?: true
  /** The spend limit that sent it back, when that is why. */
  limited?: number
}
/** Every helper watched this session, by agent id. */
const watches = new Map<string, Watch>()
/** One spend of the retry budget at a time: two helpers asking together never both take the last chance. */
let spending: Promise<unknown> = Promise.resolve()
/** The plugin's folder, read once at the session start. */
let pluginRoot = ''

const fromPerson = (e: PromptSubmitInput) => e.origin.kind === 'composer' || e.origin.kind === 'bridge'

// P-25 (ADR 0065): a turn the person did not type logs one 'auto' line with its prompt origin, so P-17 rests on logged origins.
// It is not a rated run: nothing rates it, routes it or counts it in a total.
type Auto = { origin: string; text: string; turnId?: string; ledgerStart?: number }
/** Non-typed prompts whose turn has not started, oldest first. A turn takes the first one with its text (turn.start). */
let autoPending: Auto[] = []
const autoTurns = new Map<string, Auto>()
/** The `source` the UserPromptSubmit hook carried, by prompt text (`loop_wakeup`, `schedule_wakeup`): the last few. */
let promptSources: { text: string; source: string }[] = []
const names = (tiers: readonly Tier[]) => tiers.map(t => TIER_NAME[t]).join(' or ')

// ---- Files -----------------------------------------------------------------

async function readText($: EngineInterface, path: string) {
  try {
    if (!(await $.fs.exists(path))) return ''
    return String(await $.fs.read(path))
  } catch {
    return ''
  }
}

async function readSwitches($: EngineInterface): Promise<Record<string, unknown>> {
  try {
    const json = JSON.parse((await readText($, `${home}/.claude/mods/switches.json`)) || '{}') as unknown
    return json && typeof json === 'object' && !Array.isArray(json) ? (json as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

// Every session writes its own folder, ~/.claude/mods-logs/rightsize/<session>/, and nobody else's, so two
// sessions never overwrite each other's lines. Readers merge every folder (and the old shared files).
const LEGACY_RUNS = 'rightsize-runs.jsonl'
const LEGACY_SWITCHES = 'rightsize-switches.jsonl'
/** A session folder nobody has written to for this long is removed at the next session start. */
const PRUNE_AFTER_DAYS = 45

const logsDir = () => `${home}/.claude/mods-logs`
const sessionsDir = () => `${logsDir()}/rightsize`
/** The session id as a folder name: nothing but letters, digits, "_" and "-", so it cannot reach outside the logs. */
const folderOf = (id: string) => id.replace(/[^A-Za-z0-9_-]/g, '_') || 'unknown'
const sessionDir = () => `${sessionsDir()}/${folderOf(sessionId)}`

/** The tail of each file's writes, by path: a write starts when the one before it has ended. */
const writing = new Map<string, Promise<unknown>>()

async function writeLine($: EngineInterface, path: string, line: string, max: number) {
  try {
    const old = await readText($, path)
    // New folders 700, new file 600; chmod only when the file is new.
    if (!old) await $.process.run(['mkdir', '-m', '700', '-p', path.slice(0, path.lastIndexOf('/'))])
    let text = `${old}${line}\n`
    if (text.length > max) text = text.slice(text.indexOf('\n', text.length - max) + 1)
    await $.fs.write(path, text)
    if (!old) {
      const dir = path.slice(0, path.lastIndexOf('/'))
      // mkdir -m sets the mode of the last folder only; the two above it are ours too.
      await $.process.run(['chmod', '700', logsDir(), sessionsDir(), dir])
      await $.process.run(['chmod', '600', path])
    }
  } catch {
    // Logging must never hold up a prompt.
  }
}

// The only way a log is written. A write reads the file, adds a line and writes it back, so two writes
// at once would both start from the same old text and one line would be lost: each waits for the one before.
function append($: EngineInterface, name: string, line: string, max: number) {
  const path = `${sessionDir()}/${name}`
  const turn = (writing.get(path) ?? Promise.resolve()).then(() => writeLine($, path, line, max))
  writing.set(path, turn)
  void turn.then(() => {
    if (writing.get(path) === turn) writing.delete(path)
  })
  return turn
}

// Changes to settings that alter what rightsize does, one shared file (ADR 0054): /rightsize report measures each against the days before it.
const changesFile = () => `${sessionsDir()}/changes.jsonl`
async function recordChange($: EngineInterface, key: string, from: string, to: string) {
  if (!isTracked(key) || from === to) return
  const line: ChangeLine = { at: new Date(await $.clock.now()).toISOString(), key, from, to }
  const path = changesFile()
  const turn = (writing.get(path) ?? Promise.resolve()).then(() => writeLine($, path, JSON.stringify(line), 100_000))
  writing.set(path, turn)
  void turn.then(() => {
    if (writing.get(path) === turn) writing.delete(path)
  })
  await turn
}
async function readChanges($: EngineInterface): Promise<ChangeLine[]> {
  return parseChanges(await readText($, changesFile()).catch(() => ''))
}

function log($: EngineInterface, line: string) {
  return append($, 'rightsize.log', `${new Date().toISOString()} ${line}`, 50_000)
}

const atOf = (l: { at: string }) => Date.parse(l.at) || 0

// Every line of one kind from every session's folder and from the old shared file, oldest first. A file that
// cannot be read or parsed leaves the others whole.
async function readAll<T extends { at: string }>($: EngineInterface, name: string, legacy: string): Promise<T[]> {
  const files = [`${logsDir()}/${legacy}`]
  try {
    for (const d of await $.fs.list(sessionsDir())) if (d.kind === 'dir') files.push(`${sessionsDir()}/${d.name}/${name}`)
  } catch {
    // No session folders yet.
  }
  const parts = await Promise.all(files.map(f => readText($, f).then(t => parseLines<T>(t)).catch(() => [] as T[])))
  return parts.flat().sort((a, b) => atOf(a) - atOf(b))
}

// trim's savings files (trim ADR 0012; rightsize ADR 0052): read only, never created or changed. A missing or damaged file shows no section.
async function readTrim($: EngineInterface, now: number): Promise<TrimSavings | undefined> {
  try {
    const dir = (await $.env.get('TRIM_HOME').catch(() => undefined)) || `${home}/.claude/trim`
    const [lines, totals] = await Promise.all([readText($, `${dir}/savings.jsonl`), readText($, `${dir}/savings-totals.json`)])
    return readTrimSavings(lines, totals, now, sessionId)
  } catch {
    return undefined
  }
}

/**
 * True when trim is in Claude Code's list of installed plugins (`<config>/plugins/installed_plugins.json`), for this project or for
 * the user. Same source as `whatsnextRoot`: a plugin loaded by `--plugin-dir` is not in the list. False when the list cannot be read.
 */
async function trimInstalled($: EngineInterface): Promise<boolean> {
  try {
    const plugins = (JSON.parse(await readText($, `${await claudeDir($)}/plugins/installed_plugins.json`)) as { plugins?: unknown }).plugins
    if (!plugins || typeof plugins !== 'object') return false
    const project = await projectFolder($)
    return Object.entries(plugins as Record<string, unknown>).some(
      ([key, list]) => isTrim(key) && Array.isArray(list) && (list as { projectPath?: unknown }[]).some(x => typeof x?.projectPath !== 'string' || x.projectPath === project),
    )
  } catch {
    return false
  }
}

function readRuns($: EngineInterface): Promise<RunLine[]> {
  return readAll($, 'runs.jsonl', LEGACY_RUNS)
}
function readSwitchLines($: EngineInterface): Promise<SwitchLine[]> {
  return readAll($, 'switches.jsonl', LEGACY_SWITCHES)
}

// The lifetime roll-up: totals of every run line older than 30 days, kept in the plugin's own store (~/.claude/plugins/store,
// outside any repository) so the report's Lifetime column survives the logs being trimmed and pruned. It holds sums only.
const LIFETIME_STORE = 'lifetime'
const ROLLUP_AFTER_DAYS = 30

async function readLifetime($: EngineInterface): Promise<Lifetime | undefined> {
  return parseLifetime(await $.store.get(LIFETIME_STORE).catch(() => undefined))
}

// Folds the lines older than 30 days into the roll-up once. It runs before pruneSessions, which only removes folders idle for 45 days.
// The store is read again just before the write, so a session that started at the same moment does not fold the same lines twice.
async function rollUpLifetime($: EngineInterface) {
  try {
    const now = await $.clock.now()
    const cutoff = now - ROLLUP_AFTER_DAYS * 24 * 60 * 60_000
    const before = await readLifetime($)
    const next = foldLifetime(before, await readRuns($), cutoff)
    // Another session folded while this one read the logs: its fold stands, and this one's lines are in it too.
    if (next && next !== before && (await readLifetime($))?.through === before?.through) await $.store.set(LIFETIME_STORE, next)
  } catch {
    // The lines stay in the logs and are folded at the next start.
  }
}

// Removes the folders of sessions that have not written for 45 days. Only a folder inside the
// sessions folder, never this session's, and only when every entry in it is a file that old.
async function pruneSessions($: EngineInterface) {
  try {
    const now = await $.clock.now()
    const own = folderOf(sessionId)
    const folderName = /^[A-Za-z0-9_-]+$/
    const fileName = /^[A-Za-z0-9_.-]+$/
    for (const d of await $.fs.list(sessionsDir())) {
      if (d.kind !== 'dir' || d.name === own || !folderName.test(d.name)) continue
      const folder = `${sessionsDir()}/${d.name}`
      const files = await $.fs.list(folder)
      if (!files.length || files.some(f => f.kind !== 'file' || !fileName.test(f.name) || now - f.mtimeMs <= PRUNE_AFTER_DAYS * 24 * 60 * 60_000)) continue
      for (const f of files) await $.process.run(['rm', '-f', `${folder}/${f.name}`])
      await $.process.run(['rmdir', folder])
    }
  } catch {
    // A folder that stays is tried again at the next start.
  }
}

// Model versions (P-77): misses, pauses and probation are kept per version, so a new version starts clean. The version each family
// is on is the one its last request ran on: the main chat's, a switched turn's, or a helper's of another family. A family not seen
// yet stands on the research's (misses.ts researchVersion).
const VERSIONS_STORE = 'seenVersions'
/** The version each family is on now, by version key. */
let versions: Versions = {}
/** The band line for a version seen for the first time: said at the next prompt, once. */
let versionNote = ''

async function readVersions($: EngineInterface): Promise<{ current: Versions; noted: string[] }> {
  const v = (await $.store.get(VERSIONS_STORE).catch(() => undefined)) as { current?: Record<string, unknown>; noted?: unknown } | undefined
  const current: Versions = {}
  for (const t of TIERS) {
    const key = v?.current?.[t]
    if (typeof key === 'string' && modelVersion(key)?.tier === t) current[t] = key
  }
  return { current, noted: Array.isArray(v?.noted) ? v.noted.filter((x): x is string => typeof x === 'string') : [] }
}

async function loadVersions($: EngineInterface) {
  versions = (await readVersions($)).current
}

/** A model ID is read: its version becomes its family's. A version newer than the one the research ran on says so once (P-77). */
async function noteVersion($: EngineInterface, model: string | undefined) {
  const mv = modelVersion(model)
  if (!mv) return
  const key = versionKey(mv.tier, mv.v)
  const { current, noted } = await readVersions($)
  versions = current
  if (currentVersion(current, mv.tier) === key) return
  const next = { current: { ...current, [mv.tier]: key }, noted: [...noted] }
  const newer = versionBefore(RESEARCHED[mv.tier], mv.v)
  if (newer && !noted.includes(key)) {
    next.noted.push(key)
    versionNote = `${versionName(mv.tier, mv.v)} is new: past misses from older versions no longer count.`
  }
  await $.store.set(VERSIONS_STORE, next).catch(() => undefined)
  versions = next.current
  await log($, `model version: ${mv.tier} is on ${key}; misses, pauses and probation count from here`)
  await refreshMisses($)
}

/**
 * The model a request really ran on, from its usage (ADR 0113): the alias a helper or a switched turn is sent on (`sonnet`) does not
 * say its version. A helper on the main chat's own family says nothing about the main chat, so it moves no version.
 */
async function seeRequestModel($: EngineInterface, model: string, helper: boolean) {
  const mv = modelVersion(model)
  if (!mv || (helper && mv.tier === tierOf(mainModel ?? lastReqModel))) return
  if (currentVersion(versions, mv.tier) !== versionKey(mv.tier, mv.v)) await noteVersion($, model)
}

// The routes whose first automatic miss was forgiven, across sessions (misses.ts pauseRates): each is forgiven once, ever.
const FORGIVEN_STORE = 'forgivenRoutes'

async function forgivenSeen($: EngineInterface): Promise<string[]> {
  const v = await $.store.get(FORGIVEN_STORE).catch(() => undefined)
  return Array.isArray(v) && v.every(x => typeof x === 'string') ? v : []
}

// Scores the rater again from the last 30 days of the run log (misses.ts). With `announce`, a forgiven miss
// also shows in the band: the turn that had it is the one that just ended.
async function refreshMisses($: EngineInterface, announce = false) {
  try {
    await loadVersions($)
    const now = await $.clock.now()
    runLog = runLog.filter(l => now - Date.parse(l.at) <= MISS_WINDOW_DAYS * 24 * 60 * 60_000)
    // Lines from before Cost measurement was restarted teach nothing.
    const measured = runLog.filter(l => Date.parse(l.at) >= measureFrom)
    const used = new Set(await forgivenSeen($))
    const { rates, forgiven } = pauseRates(measured, used, versions)
    misses = missMap(rates, versions)
    missTable = rates
    counts = missCounts(measured, versions)
    ownCounts = ownTasks(measured, versions)
    unsureBy = unsureOutcomes(measured, versions)
    await judgePauses($, routeOutcomes(measured, used, versions).byKey)
    if (!forgiven.length) return
    // Read again just before writing, so the routes another session forgave are kept.
    await $.store.set(FORGIVEN_STORE, [...new Set([...(await forgivenSeen($)), ...forgiven])]).catch(() => undefined)
    const routes = forgiven.map(key => key.split(':') as [TaskType, Tier])
    for (const [type, tier] of routes) await log($, `forgave the first miss on ${type} on ${TIER_NAME[tier]}: the next miss counts`)
    if (announce) {
      bandNote = routes.map(([type, tier]) => `${TIER_NAME[tier]} missed once on ${type} work; that one is forgiven, and the next miss pauses it.`).join(' ')
      await setBand($, { text: bandNote, acted: true })
    }
  } catch {
    // The old rates stand.
  }
}

// The lowering pause (lowerpause.ts, ADR 0082), kept in the store so it outlives the session and is shared by every session.
const PAUSES_STORE = 'lowerPauses'

async function readPauses($: EngineInterface): Promise<Pauses> {
  // A pause made on another version of the model does not apply (P-77).
  return livePauses(capPauses(pausesOf(await $.store.get(PAUSES_STORE).catch(() => undefined)), pausePrompts), versions)
}

const routeName = (key: string) => {
  const [type, tier] = key.split(':') as [string, Tier]
  return `${type} work on ${TIER_NAME[tier] ?? tier}`
}

/** Starts a pause on every route whose recent outcomes went wrong too often. */
async function judgePauses($: EngineInterface, byKey: Parameters<typeof judge>[0]) {
  const { pauses: next, started } = judge(byKey, await readPauses($), missBlock, pausePrompts, versions)
  pauses = next
  if (!started.length) return
  await $.store.set(PAUSES_STORE, next).catch(() => undefined)
  for (const key of started) await log($, `paused lowering ${routeName(key)} for ${pausePrompts} prompts: the rating was wrong too often`)
}

/** One prompt of `type` work on the session's `tier`: the pauses on it and on the cheaper models it could go to count down. */
async function tickPauses($: EngineInterface, type: TaskType, tier: Tier) {
  const keys = TIERS.filter(t => tierRank(t) <= tierRank(tier)).map(t => `${type}:${t}`)
  const now = await readPauses($)
  if (!keys.some(k => (now[k]?.left ?? 0) > 0)) return
  const { pauses: next, resumed } = tick(now, keys, await isoNow($))
  pauses = next
  await $.store.set(PAUSES_STORE, next).catch(() => undefined)
  for (const key of resumed) await log($, `lowering ${routeName(key)} is back on probation: one wrong rating pauses it again`)
}

/** Try lowering again (the band's ⋯ menu): the route comes back from the next prompt, on probation. */
async function retryLowering($: EngineInterface, key: string) {
  pauses = retryRoute(await readPauses($), key, await isoNow($), versions)
  await $.store.set(PAUSES_STORE, pauses).catch(() => undefined)
  await log($, `try lowering again: ${routeName(key)} is back on probation`)
  return `rightsize: lowering ${routeName(key)} resumes on your next prompt. One wrong rating pauses it again.`
}

/** Adds a line to the run log, and to the rater's record in memory. */
async function appendRun($: EngineInterface, line: RunLine) {
  await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
  runLog.push(line)
  await refreshMisses($, true)
}

// ---- Prices ----------------------------------------------------------------

// Compares prices.json with the published price list and updates the numbers in it,
// keeping the old file as prices.json.bak. A check that fails changes nothing and is
// tried again at the next session start. `claimedFrom` is
// the check time a monthly check replaced when it claimed the check; a failed
// check puts it back so the check stays due.
async function checkPrices($: EngineInterface, why: 'monthly' | 'manual', claimedFrom?: unknown): Promise<string> {
  const path = `${pluginRoot}/prices.json`
  const failed = async (msg: string) => {
    if (why === 'monthly') await $.store.set('pricesCheckedAt', typeof claimedFrom === 'number' ? claimedFrom : 0).catch(() => undefined)
    await log($, `${why} ${msg}`)
    return msg
  }
  let text = ''
  try {
    // The address is written out at the call so a reader sees where it goes; prices.ts PRICING_URL holds the same text (scripts/check-settings.mjs checks they match).
    const res = await $.http.fetch('https://platform.claude.com/docs/en/about-claude/pricing.md')
    if (!res.ok) throw new Error(`the pricing page answered ${res.status}`)
    text = res.text
  } catch (err) {
    return failed(`Price check failed: ${err instanceof Error ? err.message : String(err)}. prices.json is unchanged.`)
  }
  const page = parsePricingPage(text)
  const found = familiesFound(page)
  if (found < 4) {
    return failed(`Price check found ${found} of 4 models on the pricing page; its layout may have changed. prices.json is unchanged.`)
  }
  const now = await $.clock.now()
  await $.store.set('pricesCheckedAt', now).catch(() => undefined)
  const old = await readText($, path)
  const changes = diffPrices(old, page)
  if (!changes.length) {
    await log($, `${why} price check: no change`)
    return 'Prices checked: no change since the last check.'
  }
  if (old) await $.fs.write(`${path}.bak`, old)
  const next = applyPrices(old, page, new Date(now).toISOString().slice(0, 10))
  await $.fs.write(path, next)
  priceFile = next
  await refreshTtl($)
  const msg = `Prices updated from Anthropic's pricing page (old file kept as prices.json.bak): ${changes.join('; ')}.`
  await log($, `${why} ${msg}`)
  $.ui.log(`rightsize: ${msg}`)
  return msg
}

// One check at a time; a second ask waits for the first.
function runCheck($: EngineInterface, why: 'monthly' | 'manual', claimedFrom?: unknown) {
  checking ??= checkPrices($, why, claimedFrom).finally(() => {
    checking = null
  })
  return checking
}

// ---- State -----------------------------------------------------------------

async function sessionEffort($: EngineInterface) {
  const v = (await $.state.get({ plugin: 'rightsize', key: 'sessionEffort' }).catch(() => undefined))?.value
  return isLevel(v) ? v : null
}

/** The session switch in force: none while Routing is off (a switch made earlier is left stored, and applies again when Routing is back on). */
async function sessionEffortInUse($: EngineInterface) {
  return routing ? sessionEffort($) : null
}

/** The person's effort as the first step of the last turn carried it: the engine's own setting, before rightsize rewrote any step. */
async function personEffort($: EngineInterface) {
  const v = (await $.state.get({ plugin: 'rightsize', key: 'personEffort' }).catch(() => undefined))?.value
  return isLevel(v) ? v : null
}

async function seenEffort($: EngineInterface) {
  const v = (await $.state.get({ plugin: 'rightsize', key: 'seenEffort' }).catch(() => undefined))?.value
  return isLevel(v) ? v : null
}

// The task in progress, kept from the last rating that started one. A follow-up that continues the task
// is planned as its type, so a one-line "yes, go ahead" is not typed as a new kind of work, and carries its
// id, so the log ties the brief, the follow-ups, the repairs and the subagents to one task. It also keeps how the task
// began (the first 600 characters of its prompt) and how many prompts it has had, which the rater is told so that a
// short follow-up is read in its task. A task stored before those were kept reads as one prompt with no brief.
type CurrentTask = { id: string; type: TaskType; brief: string; prompts: number; tests?: 'passed' | 'failed' }
async function currentTask($: EngineInterface): Promise<CurrentTask | null> {
  const v = (await $.state.get({ plugin: 'rightsize', key: 'task' }).catch(() => undefined))?.value
  if (!v || typeof v.id !== 'string' || !isTaskType(v.type)) return null
  return {
    id: v.id,
    type: v.type,
    brief: typeof v.brief === 'string' ? v.brief : '',
    prompts: Number.isInteger(v.prompts) && v.prompts > 0 ? v.prompts : 1,
    // How the task's last turn ended, when a test runner ran in it: a red run means the next prompt is not lowered (ADR 0021).
    ...(v.tests === 'failed' || v.tests === 'passed' ? { tests: v.tests } : {}),
  }
}

// Notes on the task in progress how its turn ended, when a test runner ran in the turn. A turn that is not the task's writes nothing.
async function noteTests($: EngineInterface, task: string, tests: 'passed' | 'failed' | undefined) {
  if (!tests) return
  const kept = await currentTask($)
  if (!kept || kept.id !== task) return
  await $.state.set({ plugin: 'rightsize', key: 'task' }, { ...kept, tests }).catch(() => undefined)
}

// The text of a failed tool call, as the model read it.
function errorText(result: unknown): string {
  const r = result as { text?: unknown; result?: unknown }
  if (typeof r.text === 'string') return r.text
  if (typeof r.result === 'string') return r.result
  try {
    return r.result === undefined ? '' : JSON.stringify(r.result)
  } catch {
    return ''
  }
}

async function choices($: EngineInterface): Promise<Choices> {
  const v = (await $.state.get({ plugin: 'rightsize', key: 'choices' }).catch(() => undefined))?.value
  return v && typeof v === 'object' ? v : {}
}

// Samples learned since the last save. Other sessions save calibration too, so a
// save applies these to the stored copy rather than writing this session's over it.
let unsaved: { key: string; sample: number; amounts?: { actual: number; estimated: number } }[] = []
let saving: Promise<void> = Promise.resolve()

/** Learns one run on `key`: `amounts`, when given, are the run's actual and estimated cost, learned in dollars (P-44). */
function teach(key: string, sample: number, amounts?: { actual: number; estimated: number }) {
  liveCal = learn(liveCal, key, sample, amounts)
  refreshCal()
  unsaved.push({ key, sample, ...(amounts ? { amounts } : {}) })
}

/**
 * The step exponent was applied or stopped: the calibration ratios were learned against the other basis, so they are
 * rescaled by the typical shrink (steps.ts typicalShrink), and the flip is logged.
 */
async function flipSteps($: EngineInterface, before: StepState, after: StepState) {
  const factor = after.applied ? 1 / typicalShrink(after) : typicalShrink(before)
  // The new state is already stored, so a rebase that fails here is not retried (that would rebase twice): the
  // ratios stay on the old basis and the moving average brings them over.
  try {
    await $.store.set(CAL_STORE, rebaseCal(parseCalibration(await $.store.get(CAL_STORE)), factor))
    liveCal = rebaseCal(liveCal, factor)
    refreshCal()
  } catch {
    // Left on the old basis.
  }
  if (after.applied) {
    const { inc, cand } = medians(after)
    const cut = inc > 0 ? Math.round((1 - cand / inc) * 100) : 0
    await log($, `step estimates applied: they cut estimate error by ${cut}% on your last ${after.scores.length} runs`)
  } else await log($, 'step estimates paused: they stopped beating the plain estimate')
}

async function mergeCal($: EngineInterface) {
  const batch = unsaved
  const runs = unsavedSteps
  if (runs.length) {
    unsavedSteps = []
    try {
      const stored = parseStepState(await $.store.get(STEP_STORE))
      const next = mergeSteps(stored, runs, await $.clock.now())
      // The state is stored before the rebase: a failed save is retried with the same runs and rebases once, when it lands.
      await $.store.set(STEP_STORE, next)
      stepState = next
      if (next.applied !== stored.applied) await flipSteps($, stored, next)
    } catch {
      unsavedSteps = [...runs, ...unsavedSteps]
    }
  }
  if (!batch.length) return
  unsaved = []
  try {
    let stored = parseCalibration(await $.store.get(CAL_STORE))
    for (const s of batch) stored = learn(stored, s.key, s.sample, s.amounts)
    await $.store.set(CAL_STORE, stored)
    await $.store.set(CAL_AT_STORE, new Date(await $.clock.now()).toISOString()).catch(() => undefined)
    // Samples learned while this save ran stay pending, on top of the merged copy.
    liveCal = unsaved.reduce((c, s) => learn(c, s.key, s.sample, s.amounts), stored)
    refreshCal()
  } catch {
    unsaved = [...batch, ...unsaved]
  }
}

// One save at a time, so two saves in this session never read the same stored copy.
function saveCal($: EngineInterface) {
  saving = saving.then(() => mergeCal($))
  return saving
}

const isBilling = (v: unknown): v is Billing => v === 'api' || v === 'subscription'

async function usageNow($: EngineInterface) {
  return $.session.usage().catch(() => undefined)
}

// A subscription's responses carry its five-hour and seven-day windows; a Claude
// gateway's carry only a spend limit, billed per token. None: no window shown, or no
// response read yet, so it can't tell.
export function billingOf(limits: readonly { kind: string }[]): Billing | undefined {
  if (limits.some(l => l.kind === 'five_hour' || l.kind === 'seven_day')) return 'subscription'
  if (limits.some(l => l.kind === 'spend_limit')) return 'api'
  return undefined
}

async function saveBilling($: EngineInterface, v: Billing, by: 'detected' | 'answered') {
  billing = v
  billingBy = by
  await $.store.set('billing', { value: v, by }).catch(() => undefined)
  await refreshTtl($)
}

/** True when a subscription window reads 100% or more: the session is drawing on usage credits, and Claude Code drops the main conversation to the 5-minute cache. */
const onCredits = (limits: readonly { kind: string; percentUsed: number }[] | undefined) => (limits ?? []).some(l => (l.kind === 'five_hour' || l.kind === 'seven_day') && l.percentUsed >= 100)

// Works out the cache life of the main conversation and of helpers from what Claude Code reads (its environment variables
// and settings), the billing the rate limits showed, and prices.json, then prices both at their life. Runs at start, when
// the billing is learned or answered, after each main turn (a usage window can pass 100% mid-session) and after a price
// check. A change is logged once.
async function refreshTtl($: EngineInterface) {
  const force5m = await $.env.get('FORCE_PROMPT_CACHING_5M').catch(() => undefined)
  const enable1h = await $.env.get('ENABLE_PROMPT_CACHING_1H').catch(() => undefined)
  const mainEnv = await $.env.get('CLAUDE_CODE_PROMPT_CACHE_TTL').catch(() => undefined)
  const subEnv = await $.env.get('CLAUDE_CODE_SUBAGENT_PROMPT_CACHE_TTL').catch(() => undefined)
  const mainSetting = await $.settings.read({ key: 'promptCacheTtl' }).catch(() => undefined)
  const subSetting = await $.settings.read({ key: 'subagentPromptCacheTtl' }).catch(() => undefined)
  const u = await usageNow($)
  // The rate limits are the fact; the person's own Reports answer stands in for them until they show.
  const seen = detectedBilling ?? (billingYours() ? billing : undefined)
  const main = resolveTtl({ force5m, env: mainEnv, setting: mainSetting, enable1h, file: fileTtl(priceFile), billing: seen, onCredits: onCredits(u?.rateLimits), cloud: (await providerNow($)) !== 'anthropic' })
  const helper = resolveHelperTtl({ force5m, env: subEnv, setting: subSetting, enable1h })
  const changed = TTL_MS[main.ttl] !== cacheTtl || TTL_MS[helper.ttl] !== helperTtl || main.by !== ttlBy || helper.by !== helperTtlBy
  cacheTtl = TTL_MS[main.ttl]
  ttlBy = main.by
  helperTtl = TTL_MS[helper.ttl]
  helperTtlBy = helper.by
  rawPrices = parsePrices(priceFile, main.ttl)
  prices = forModel(rawPrices, mainModel, fast.on)
  helperPrices = parsePrices(priceFile, helper.ttl)
  if (changed) await log($, `cache life: ${ttlText(cacheTtl)} (${main.by}); helpers and forks ${ttlText(helperTtl)} (${helper.by})`)
}

/** Reports is yours: set in /config, or answered. Rate limits never change it. */
const billingYours = () => yours.has('billing') || billingBy === 'answered'

/** The person's answer to the billing question: it is Reports in /config too. */
async function answerBilling($: EngineInterface, v: Billing) {
  await saveBilling($, v, 'answered')
  await putConfig($, 'billing', v)
}

// Reads the billing off the last response's rate limits, unless Reports is yours: then
// they change nothing (/rightsize notes when they disagree). When they say nothing after
// a response, it keeps the earlier reading, or (`mayAsk`) asks once a session.
async function knowBilling($: EngineInterface, mayAsk: boolean) {
  if (billingBy === 'detected' || (billingYours() && detectedBilling)) return
  const u = await usageNow($)
  const seen = billingOf(u?.rateLimits ?? [])
  if (seen) detectedBilling = seen
  if (billingYours()) return
  if (seen) return saveBilling($, seen, 'detected')
  if (!mayAsk || billingAsked || lastContext === 0) return
  billingAsked = true
  // It changes only the reports, so it waits on the band and the prompt goes on. Not answered: not saved, and asked again next session.
  if (await bandCanAsk($)) return askBand($, withNextPrompt(qBilling, 'reports use API prices for now'), 'prompt', false, { kind: 'billing' })
  const v = await askWithin($, withWait(qBilling, 'reports use API prices for now'), late => answerBilling($, late))
  if (v === TIMED_OUT) {
    billing = 'api'
    await logTimeout($, 'Billing', 'reports use API prices for this session; not saved')
  } else if (v !== undefined) await answerBilling($, v)
}

// ---- Questions -------------------------------------------------------------

// Asks in the engine's dialog. Dismissed, typed under Other, or no one to ask: undefined.
async function pick<V>($: EngineInterface, q: Question<V>): Promise<V | undefined> {
  try {
    const answer = await $.ui.ask(q.question, { options: q.options.map(o => o[0]), header: q.header })
    return q.options.find(o => o[0] === answer)?.[1]
  } catch {
    return undefined
  }
}

/** $.ui.ask takes at most this many options. */
const ASK_MAX = 4

// Like pick(), for a list of any length: past ASK_MAX options it shows the first ones and "More…", which asks for the rest.
async function pickFrom<V>($: EngineInterface, q: Question<V>, header = q.header, moreHeader = 'More cache'): Promise<V | undefined> {
  if (q.options.length <= ASK_MAX) return pick($, { ...q, header })
  const more = Symbol('more')
  const asking: Question<V | typeof more> = { ...q, header, options: [...q.options.slice(0, ASK_MAX - 1), ['More…', more]] }
  const v = await pick($, asking)
  return v === more ? pickFrom($, { ...q, options: q.options.slice(ASK_MAX - 1) }, moreHeader, moreHeader) : v
}

/** Question wait in /config: how long a question waits before rightsize takes the choice that changes nothing and costs nothing. */
const QUESTION_WAITS = { '30 seconds': 30_000, '1 minute': 60_000, '2 minutes': 120_000 } as const
type QuestionWait = keyof typeof QUESTION_WAITS
const isQuestionWait = (v: unknown): v is QuestionWait => typeof v === 'string' && Object.hasOwn(QUESTION_WAITS, v)
let questionWait: QuestionWait = '30 seconds'
const TIMED_OUT: unique symbol = Symbol('timed out')

/** A band question's text with the sentence that says what happens when nobody answers before the next prompt. */
const withNextPrompt = <V,>(q: Question<V>, what: string): Question<V> => ({ ...q, ifNone: what })
/** A dialog question's text with the sentence that says what happens when nobody answers. */
const withWait = <V,>(q: Question<V>, what: string): Question<V> => ({ ...q, question: `${q.question} No answer in ${questionWait}: ${what}.` })

// Asks in the engine's dialog, and waits Question wait for the answer. Past that it returns TIMED_OUT, so the caller
// takes its safe default; the dialog, which nothing can close, stays, and an answer that comes later goes to `onLate`
// (without one, a toast says it came too late). A dismissed question stays undefined, as with pick().
// For the questions that must be answered before the work goes on: the band cannot draw while the hook waits.
async function askWithin<V>($: EngineInterface, q: Question<V>, onLate?: (v: V) => void | Promise<void>): Promise<V | undefined | typeof TIMED_OUT> {
  let late = false
  const asked = pick($, q).then(v => {
    if (late && v !== undefined) {
      void Promise.resolve(onLate ? onLate(v) : $.ui.toast('rightsize: that answer came too late; nothing changed.')).catch(() => undefined)
    }
    return v
  })
  const waited = $.clock.sleep(QUESTION_WAITS[questionWait]).then((): typeof TIMED_OUT => TIMED_OUT, (): typeof TIMED_OUT => TIMED_OUT)
  const a = await Promise.race([asked, waited])
  if (a === TIMED_OUT) late = true
  return a
}

// ---- Questions on the band ----------------------------------------------------

// A question that need not stop the work is a row on the band, under what rightsize did, and nobody waits for it:
// the work goes on with the question's safe default, and the answer is applied when it comes. Nothing has a hook
// open then, so the band can draw it and its buttons answer it. A question lasts until the main chat's turn ends
// (`turn`: Stuck, a stuck helper) or until the next prompt (`prompt`: Reports, Workflow).
// Unanswered by then, its `gone` applies the default. Without the band (Band "Never", or a surface that does not
// draw it, such as the mobile app) the caller asks in the engine's dialog, as before.

const QUESTION = { plugin: 'rightsize', key: 'question' } as const

/** What a band question is about, with what its answer needs. */
type BandWhy =
  | { kind: 'billing' }
  | { kind: 'workflow' }
  | { kind: 'output' }
  | { kind: 'cacheLife'; to: Ttl; from: Ttl; provider: Provider }
  | { kind: 'watchTrial' }
  | { kind: 'watchSummary' }
  | { kind: 'optimize' }
  | { kind: 'learn' }
  | { kind: 'learned' }
  | { kind: 'stuck'; run: Run; cur: Level; to: Level; sign: Struggle; step: number; /** The third button this question carries (ADR 0094, rule 4): the answer it offers to make permanent. */ offer?: Said }
  | { kind: 'keepWarm'; turn: ColdTurn; id: string; /** The Always do this button this question carries. */ offer?: Said }
  | { kind: 'limitCompact' }
  | { kind: 'helper'; id: string; w: Watch; cur: Level; to: Level; sign: Struggle; main: string }
  | { kind: 'spend'; id: string; w: Watch }

type BandAsk = {
  q: BandQuestion
  values: readonly unknown[]
  until: 'turn' | 'prompt'
  /** False until it may show: a question asked while a prompt is sent shows once the turn ends. */
  ready: boolean
  /** True once the band has shown it: a `prompt` question that never showed waits for a later band. */
  shown?: boolean
  why: BandWhy
}

/** The band's questions, oldest first: the band shows the first one that is ready. */
const bandAsks: BandAsk[] = []
let questionIds = 0

/** The band can ask: it is on (not Band "Never") and every surface draws it (the terminal and the desktop app). */
async function bandCanAsk($: EngineInterface) {
  if (bandMode === 'off') return false
  const surfaces = await $.session.surfaces().catch(() => [])
  return surfaces.length > 0 && surfaces.every(x => x === 'terminal' || x === 'desktop')
}

/** Puts a question on the band; `now` false waits for the main chat's turn to end. */
async function askBand<V>($: EngineInterface, q: Question<V>, until: BandAsk['until'], now: boolean, why: BandWhy, blocks = false) {
  bandAsks.push({
    q: { id: ++questionIds, header: q.header, question: q.question, options: q.options.map(o => o[0]), kind: bandKindOf(why.kind), ...(blocks ? { blocks: true } : {}), ...(q.ifNone ? { ifNone: q.ifNone } : {}) },
    values: q.options.map(o => o[1]),
    until,
    ready: now,
    why,
  })
  await showQuestion($)
}

/** What a folded band's marker calls a question: work at risk, costs more, the cache, or a setting (any kind not listed). */
export function bandKindOf(kind: string): NonNullable<BandQuestion['kind']> {
  if (kind === 'stuck' || kind === 'helper' || kind === 'spend') return 'risk'
  if (kind === 'billing' || kind === 'limitCompact') return 'cost'
  if (kind === 'cacheLife' || kind === 'keepWarm') return 'cache'
  return 'setting'
}

/** True when a question with this header waits on the band. */
const onBand = (header: string) => bandAsks.some(x => x.q.header === header)

/** Question `id` answered with option `at` (undefined: ×); the next one shows. A press on one already gone does nothing. */
async function answerBand($: EngineInterface, id: number, at: number | undefined) {
  const i = bandAsks.findIndex(x => x.q.id === id)
  if (i < 0) return
  const [done] = bandAsks.splice(i, 1)
  if (!done) return
  await showQuestion($)
  await bandAnswered($, done.why, at === undefined ? undefined : done.values[at]).catch(() => undefined)
}

/** The main chat's turn ended (`turn`), or a prompt came (`prompt`): those questions go, unanswered. */
async function endBand($: EngineInterface, until: BandAsk['until']) {
  const going = bandAsks.filter(x => x.until === until && (until === 'turn' || (x.ready && x.shown)))
  for (const x of going) bandAsks.splice(bandAsks.indexOf(x), 1)
  if (until === 'turn') for (const x of bandAsks) x.ready = true
  await showQuestion($)
  for (const x of going) await bandUnanswered($, x.why).catch(() => undefined)
}

/** A band question's answer (undefined: ×), applied to things as they stand now. */
async function bandAnswered($: EngineInterface, why: BandWhy, v: unknown) {
  switch (why.kind) {
    case 'billing':
      if (isBilling(v)) await answerBilling($, v)
      return
    case 'workflow':
      await log($, `workflow question: ${v ?? 'dismissed'}`)
      if (isWorkflowMode(v)) await putConfig($, 'workflows', v)
      return
    case 'output':
      return answerOutput($, v)
    case 'cacheLife':
      return answerLife($, why, v)
    case 'watchTrial':
      return answerWatchTrial($, v)
    case 'watchSummary':
      return
    case 'optimize':
      return answerOptimizeRow($, v)
    case 'learn':
      return answerLearnRow($, v)
    case 'learned':
      return
    case 'stuck': {
      const { run, cur, to, sign, step, offer } = why
      // The rule part of the answer (the third button) stands, whether or not the turn still runs. A raise applies only while that turn runs, from its next request.
      const said = await learnAnswer($, 'stuck', offer, v as Offered<StuckAnswer> | undefined, 'yes')
      if (said !== 'yes' || active !== run || run.raisedTo === to) return
      return raiseRun($, run, cur, to, sign, step)
    }
    case 'spend':
      return answerSpend($, why.id, why.w, v)
    case 'keepWarm':
      return answerKeepWarm($, why, v)
    case 'limitCompact':
      return answerLimitCompact($, v)
    case 'helper': {
      const { id, w, cur, to, sign, main } = why
      // Gone back, or done: nothing left to finish or raise.
      if (w.returned || watches.get(id) !== w) return
      if (v === 'finish') return returnHelper($, id, w, sign, `you chose to finish on ${main}`)
      if (v !== 'retry') return log($, `helper ${id} struggling (${sign.why}): kept at ${cur}, as you chose`)
      if (w.raisedTo === to) return
      if (!(await useChance($, w.task, id))) return log($, `helper ${id} not raised: it has no retry left`)
      return raiseHelper($, id, w, cur, to, sign)
    }
  }
}

/** A band question that went unanswered: its default stands. */
async function bandUnanswered($: EngineInterface, why: BandWhy) {
  switch (why.kind) {
    case 'billing':
      // Not saved: asked again next session.
      billing = 'api'
      return logUnanswered($, 'Billing', 'reports use API prices for this session; not saved')
    case 'workflow':
      return logUnanswered($, 'Workflow', 'rightsize paused for this workflow; not saved')
    case 'output':
      return logUnanswered($, 'Output', 'the output style is unchanged')
    case 'cacheLife':
      return logUnanswered($, LIFE_HEADER, 'the cache life is unchanged')
    case 'watchTrial':
      return logUnanswered($, 'Watch only', 'watch only stays on')
    case 'watchSummary':
      return
    case 'optimize':
      return logUnanswered($, OPT_HEADER, 'nothing changes')
    case 'learn':
      return logUnanswered($, LEARN_HEADER, 'nothing is read or rated')
    case 'learned':
      return
    case 'stuck':
      return logUnanswered($, 'Stuck', `kept ${why.cur}`)
    case 'helper':
      return logUnanswered($, 'Stuck', `helper ${why.id} kept at ${why.cur}`)
    case 'keepWarm':
      return logUnanswered($, KEEP_WARM_HEADER, 'nothing changes')
    case 'limitCompact':
      return logUnanswered($, LIMIT_ASK_HEADER, 'nothing is compacted')
    case 'spend':
      return logUnanswered($, 'Long helper', canExtend(why.w, why.w.limit ?? 0) ? `helper ${why.id} goes on while it is making progress, up to ${money(SPEND_AUTO_MAX * (why.w.estimate ?? 0))}` : `helper ${why.id} stops at its ${money(why.w.limit ?? 0)} limit`)
  }
}

/**
 * Shows the first ready question. The band keeps to three rows: while it shows both the prompt's row and the cache
 * row, only a question that ends with the turn (Stuck) shows; the others wait, and do not go at the next prompt unseen.
 */
async function showQuestion($: EngineInterface) {
  const band = (await $.state.get(BAND).catch(() => undefined))?.value
  const mode = (await $.state.get(BAND_MODE).catch(() => undefined))?.value ?? bandMode
  const rows = bandRows(band, mode)
  // The Cache timer row is always there after a turn: it does not fill the band, so a question still shows beside it.
  const full = rows.route && rows.cold && !timerIsOn(band)
  const ask = bandAsks.find(x => x.ready && (!full || x.until === 'turn'))
  if (ask) ask.shown = true
  await $.state.set(QUESTION, ask?.q ?? null).catch(() => undefined)
  await syncBlink($)
}

/** One log line for a band question that went unanswered. */
function logUnanswered($: EngineInterface, header: string, did: string) {
  return log($, `no answer on the band to ${header}: ${did}`)
}

/** One log line for a dialog question nobody answered in time. */
function logTimeout($: EngineInterface, header: string, did: string) {
  return log($, `no answer in ${questionWait} to ${header}: ${did}`)
}

/**
 * Puts `text` in the prompt box for the person to send (a plugin cannot press Enter): an empty box takes it as it is, a draft gets it
 * after a blank line. Never sends it. `refusal` is the engine's reason when the box would not take it.
 */
async function fillPrompt($: EngineInterface, text: string) {
  const draft = (await $.prompt.read().catch(() => undefined))?.text ?? ''
  const empty = draft.trim() === ''
  const filled = await $.prompt.fill({ text: empty ? text : `\n\n${text}`, mode: empty ? 'replace' : 'append' }).catch(() => null)
  return { ok: filled?.isFilled === true, ...(filled?.refusal ? { refusal: filled.refusal } : {}) }
}

const RULE_IDS = Object.keys(RULE_KEYS) as (keyof Choices)[]

// The directory reads a settings write only as { key: 'fixed text', value: ... }, so each row has its own call.
// The return type makes a new row without a case here fail the type check.
function writeSetting($: EngineInterface, key: SettingKey, value: string): Promise<ConfigSetResult> {
  switch (key) {
    case 'mode': return $.config.set({ key: 'rightsize.mode', value: value })
    case 'routing': return $.config.set({ key: 'rightsize.routing', value: value })
    case 'handOffs': return $.config.set({ key: 'rightsize.handOffs', value: value })
    case 'changes': return $.config.set({ key: 'rightsize.changes', value: value })
    case 'promptMode': return $.config.set({ key: 'rightsize.promptMode', value: value })
    case 'cacheMode': return $.config.set({ key: 'rightsize.cacheMode', value: value })
    case 'compactMode': return $.config.set({ key: 'rightsize.compactMode', value: value })
    case 'cache': return $.config.set({ key: 'rightsize.cache', value: value })
    case 'floor': return $.config.set({ key: 'rightsize.floor', value: value })
    case 'ceiling': return $.config.set({ key: 'rightsize.ceiling', value: value })
    case 'lowerRule': return $.config.set({ key: 'rightsize.lowerRule', value: value })
    case 'raiseRule': return $.config.set({ key: 'rightsize.raiseRule', value: value })
    case 'upRule': return $.config.set({ key: 'rightsize.upRule', value: value })
    case 'downRule': return $.config.set({ key: 'rightsize.downRule', value: value })
    case 'useHaiku': return $.config.set({ key: 'rightsize.useHaiku', value: value })
    case 'useFable': return $.config.set({ key: 'rightsize.useFable', value: value })
    case 'subagents': return $.config.set({ key: 'rightsize.subagents', value: value })
    case 'workflows': return $.config.set({ key: 'rightsize.workflows', value: value })
    case 'pacing': return $.config.set({ key: 'rightsize.pacing', value: value })
    case 'escalation': return $.config.set({ key: 'rightsize.escalation', value: value })
    case 'rater': return $.config.set({ key: 'rightsize.rater', value: value })
    case 'startTips': return $.config.set({ key: 'rightsize.startTips', value: value })
    case 'outputAdvice': return $.config.set({ key: 'rightsize.outputAdvice', value: value })
    case 'coldTip': return $.config.set({ key: 'rightsize.coldTip', value: value })
    case 'sizeWarning': return $.config.set({ key: 'rightsize.sizeWarning', value: value })
    case 'contextFill': return $.config.set({ key: 'rightsize.contextFill', value: value })
    case 'optimizeCheck': return $.config.set({ key: 'rightsize.optimizeCheck', value: value })
    case 'taskCost': return $.config.set({ key: 'rightsize.taskCost', value: value })
    case 'limitAdvice': return $.config.set({ key: 'rightsize.limitAdvice', value: value })
    case 'tips': return $.config.set({ key: 'rightsize.tips', value: value })
    case 'idleWarning': return $.config.set({ key: 'rightsize.idleWarning', value: value })
    case 'beforeCold': return $.config.set({ key: 'rightsize.beforeCold', value: value })
    case 'cacheTimer': return $.config.set({ key: 'rightsize.cacheTimer', value: value })
    case 'billing': return $.config.set({ key: 'rightsize.billing', value: value })
    case 'band': return $.config.set({ key: 'rightsize.band', value: value })
    case 'questionWait': return $.config.set({ key: 'rightsize.questionWait', value: value })
    case 'priceCheck': return $.config.set({ key: 'rightsize.priceCheck', value: value })
    case 'longHelpers': return $.config.set({ key: 'rightsize.longHelpers', value: value })
    case 'lowerPause': return $.config.set({ key: 'rightsize.lowerPause', value: value })
    case 'lowerUnsure': return $.config.set({ key: 'rightsize.lowerUnsure', value: value })
  }
}

/**
 * Writes a setting to its /config row, as the person's: an answer to a question they were asked,
 * or a button they pressed. The row then shows what rightsize follows, and next session counts it as theirs.
 * rightsize's own hooks do not see its own `$.config.set`, so the value is applied here.
 */
async function putConfig($: EngineInterface, key: SettingKey, value: string) {
  const unset = value === NOT_SET
  if (cfg[key] === value && yours.has(key) === !unset) return false
  const was = cfg[key]
  cfg = { ...cfg, [key]: value }
  await recordChange($, key, was, value)
  yours = mark(yours, key, !unset)
  if (!unset) await forgetReset($, key)
  applyOption(key)
  if (key === 'mode') await watchTransition($)
  await writeSetting($, key, value).catch(() => undefined)
  return true
}

/**
 * A row the person changes in rightsize's own words (a button, the settings pane): `putConfig`, and then what the
 * config.set hook does after it. `putConfig` runs none of `followRow`, so it runs here, once, and only for a change.
 */
async function changeRow($: EngineInterface, key: SettingKey, value: string) {
  if (await putConfig($, key, value)) await followRow($, key, value)
}

// The four rule rows follow the rules: a rule not answered shows as "not set".
async function mirrorRules($: EngineInterface, c: Choices) {
  for (const rule of RULE_IDS) await putConfig($, RULE_KEYS[rule], ruleLabel(rule, c[rule]))
}

// A Workflow call the person has not been asked about yet, once per call. The answer is Workflows in /config, and the
// person's. Not answered: paused for this workflow, asked at the next. On the band the workflow starts at once,
// paused, and an answer applies from then on; in the dialog it is asked before the workflow starts.
async function askWorkflow($: EngineInterface, id: string | undefined) {
  if (id !== undefined) {
    if (askedWorkflows.has(id)) return
    askedWorkflows.add(id)
  }
  if (await bandCanAsk($)) {
    if (onBand('Workflow')) return
    return askBand($, withNextPrompt(qWorkflow, 'rightsize stays paused for this workflow'), 'prompt', true, { kind: 'workflow' })
  }
  const v = await askWithin($, withWait(qWorkflow, 'rightsize pauses for this workflow'), async late => void (await putConfig($, 'workflows', late)))
  if (v === TIMED_OUT) {
    await logTimeout($, 'Workflow', 'rightsize paused for this workflow; not saved')
    return
  }
  await log($, `workflow question: ${v ?? 'dismissed'}`)
  if (v !== undefined) await putConfig($, 'workflows', v)
}

// The rules the person set on purpose (/rightsize settings): this session's choices, and the four rows, which show them at once.
async function saveChoices($: EngineInterface, next: Choices) {
  await $.state.set({ plugin: 'rightsize', key: 'choices' }, next)
  await mirrorRules($, next)
}

// A rule row changed in /config: the rule follows it at once. "not set" clears the rule, so its question comes back.
async function followRuleRow($: EngineInterface, rule: keyof Choices, label: string) {
  const value = ruleValue(rule, label)
  const change = (c: Choices): Choices => {
    const next: Record<string, string> = { ...c }
    if (value === undefined) delete next[rule]
    else next[rule] = value
    return next as Choices
  }
  await $.state.set({ plugin: 'rightsize', key: 'choices' }, change(await choices($)))
}

/**
 * Once, at the session start: rules an older release kept for every session (the store's `remember` and `choices`, from the retired
 * Remember choices question) move to their /config rows, each only where its row is still "not set". Then both store keys are cleared.
 */
async function moveSavedChoices($: EngineInterface) {
  const remember = await $.store.get('remember').catch(() => undefined)
  const kept = await $.store.get('choices').catch(() => undefined)
  if (remember === true && kept && typeof kept === 'object' && !Array.isArray(kept)) {
    const moved: string[] = []
    for (const rule of RULE_IDS) {
      const label = ruleLabel(rule, (kept as Choices)[rule])
      if (label === NOT_SET || cfg[RULE_KEYS[rule]] !== NOT_SET) continue
      await putConfig($, RULE_KEYS[rule], label)
      moved.push(`${RULE_NAME[rule]}: ${label}`)
    }
    if (moved.length) await log($, `saved rules moved to their /config rows: ${moved.join('; ')}`)
  }
  if (remember !== undefined && remember !== null) await $.store.set('remember', null).catch(() => undefined)
  if (kept !== undefined && kept !== null) await $.store.set('choices', null).catch(() => undefined)
}

/**
 * Once, at the session start: a hide an older release kept in the store (the cold-compact tip, the context-size warning, the
 * usage-limit advice, the whatsnext install hint, and Stop tips) becomes its /config row set to off, and the flag is cleared.
 * The row is the only record from then on, so turning it back on in /config shows the item again.
 */
async function moveHideFlags($: EngineInterface) {
  try {
    const moved: string[] = []
    const move = async (key: SettingKey) => {
      await putConfig($, key, 'off')
      moved.push(plainTitle(SETTINGS[key].title))
    }
    for (const [flag, key] of [[TIP_HIDDEN, 'coldTip'], [SIZE_HIDDEN, 'sizeWarning'], [LIMIT_HIDDEN, 'limitAdvice'], [INSTALL_HINT_HIDDEN, 'tips']] as const) {
      if ((await $.store.get(flag).catch(() => undefined)) !== true) continue
      await move(key)
      await $.store.set(flag, null).catch(() => undefined)
    }
    const state = await loadTips($)
    if (state.tipsOff) {
      if (cfg.tips !== 'off') await move('tips')
      await saveTips($, { ...state, tipsOff: false })
    }
    if (moved.length) await log($, `hide flags moved to their /config rows, now off: ${[...new Set(moved)].join('; ')}`)
  } catch {
    // The flags stay where they were; the next start tries again.
  }
}

/** Sets a rule's /config row as the person's own and has the session follow it at once. `putConfig` runs none of the row's follow-up, so the rule follows here, even when the row already held the value. */
async function alwaysRule($: EngineInterface, rule: keyof Choices, value: NonNullable<Choices[keyof Choices]>) {
  const label = ruleLabel(rule, value)
  await putConfig($, RULE_KEYS[rule], label)
  await followRuleRow($, rule, label)
}

// ---- Always do this and Stop asking (ADR 0094, general rule 4) ---------------------------------------------------------
// On the third same answer in a row to a question, the next time it shows it has a small third button: Always do this after three
// changes, Stop asking after three noes. Pressing it answers the question that way and writes the setting that decides that case, as
// the person's own. Offered once per case: any answer on the normal buttons while it was offered is a decline, and it never comes
// back; a different answer only breaks the run. The counts are kept in the store, so they last across sessions. Not answered (the
// wait ran out, the row was closed): not counted. Keep warm offers Always do this only, which sets Cache changes to Auto; three noes
// there offer nothing and close nothing. A stuck helper and the Compact question offer nothing (no row can hold them), nor does a
// Haiku-start switch, which always asks whatever the rule says.

const ASK_RUNS_STORE = 'askRuns'
const ALWAYS_BUTTON = 'Always do this'
const STOP_BUTTON = 'Stop asking'
/** The same answer this many times in a row earns the offer. */
const OFFER_AFTER = 3

/** The questions that can offer it. Both stronger-model questions (a helper, a review switch) write the Stronger model rule. */
type AskCase = 'lower' | 'raise' | 'up' | 'down' | 'switch' | 'stuck' | 'keepWarm'
type Said = 'yes' | 'no'
/** One case's run of the same answer: the answer, how many in a row, and `closed` once the offer was taken or declined. */
type AskRun = { last?: Said; n: number; closed?: true }
type AskRuns = Partial<Record<AskCase, AskRun>>
/** What the third button answers with: the value that stands in for the option beside a question's own. */
type Offered<V> = V | 'always' | 'stop'

const RULE_OF_CASE: Record<Exclude<AskCase, 'stuck' | 'keepWarm'>, keyof Choices> = { lower: 'lower', raise: 'raise', up: 'up', down: 'down', switch: 'up' }

async function askRuns($: EngineInterface): Promise<AskRuns> {
  const v = await $.store.get(ASK_RUNS_STORE).catch(() => undefined)
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: AskRuns = {}
  for (const c of Object.keys(RULE_OF_CASE).concat('stuck', 'keepWarm') as AskCase[]) {
    const r = (v as Record<string, unknown>)[c] as Partial<AskRun> | undefined
    if (r && typeof r.n === 'number' && r.n >= 0) out[c] = { ...(r.last === 'yes' || r.last === 'no' ? { last: r.last } : {}), n: r.n, ...(r.closed === true ? { closed: true } : {}) }
  }
  return out
}

/** The answer this case has been given three times in a row and not yet offered a button for; undefined when none. */
async function offerOf($: EngineInterface, c: AskCase): Promise<Said | undefined> {
  const r = (await askRuns($))[c]
  return r && !r.closed && r.last && r.n >= OFFER_AFTER ? r.last : undefined
}

/** The question with the third button, when one is due. */
function withOffer<V>(q: Question<V>, offer: Said | undefined): Question<Offered<V>> {
  if (!offer) return q
  return { ...q, options: [...q.options, offer === 'yes' ? ([ALWAYS_BUTTON, 'always'] as const) : ([STOP_BUTTON, 'stop'] as const)] }
}

async function saveRun($: EngineInterface, c: AskCase, next: AskRun) {
  await $.store.set(ASK_RUNS_STORE, { ...(await askRuns($)), [c]: next }).catch(() => undefined)
}

/** The third button was pressed: the setting that decides the case becomes the person's, and a toast says which and where to change it. */
async function takeOffer($: EngineInterface, c: AskCase, button: 'always' | 'stop') {
  let name: string
  let label: string
  if (c === 'keepWarm') {
    // Only Always do this is offered for Keep warm. Cache changes Auto keeps warm by itself while it pays.
    name = plainTitle(SETTINGS.cacheMode.title)
    label = 'Auto'
    await changeRow($, 'cacheMode', label)
    await log($, `${name}: set to Auto by ${ALWAYS_BUTTON} (Keep warm three times in a row)`)
    $.ui.toast(`Rightsize: ${name} set to Auto. /config changes it.`)
    return
  }
  if (c === 'stuck') {
    name = plainTitle(SETTINGS.escalation.title)
    label = button === 'always' ? 'raise automatically' : 'off'
    await changeRow($, 'escalation', label)
  } else {
    const rule = RULE_OF_CASE[c]
    const value = button === 'always' ? 'auto' : rule === 'lower' || rule === 'raise' ? 'never' : 'stay'
    name = RULE_NAME[rule]
    label = ruleLabel(rule, value)
    await alwaysRule($, rule, value)
  }
  await log($, `${name}: set to "${label}" by ${button === 'always' ? ALWAYS_BUTTON : STOP_BUTTON} (the same answer three times in a row)`)
  $.ui.toast(`Rightsize: ${name} set to "${label}". /config changes it.`)
}

/**
 * A question was answered `a` (its own value, `always` or `stop`; undefined or a timeout: not answered). The third button's answer
 * sets its rule and counts as the change (Always do this) or the no (Stop asking). Any other answer is counted, and it declines
 * the offer when one was shown (`offered`). Returns what the answer was, for the caller to act on: yes (the change), no, or undefined.
 */
async function learnAnswer<V>($: EngineInterface, c: AskCase, offered: Said | undefined, a: Offered<V> | undefined | typeof TIMED_OUT, yes: V): Promise<Said | undefined> {
  if (a === undefined || a === TIMED_OUT) return undefined
  const was = (await askRuns($))[c] ?? { n: 0 }
  if (a === 'always' || a === 'stop') {
    if (!offered) return undefined
    const button = a as 'always' | 'stop'
    await takeOffer($, c, button)
    await saveRun($, c, { ...was, closed: true })
    return button === 'always' ? 'yes' : 'no'
  }
  const said: Said = a === yes ? 'yes' : 'no'
  await saveRun($, c, { last: said, n: was.last === said ? was.n + 1 : 1, ...(was.closed || offered ? { closed: true as const } : {}) })
  return said
}

/** The rater's reason, or any fragment ("the same tool call ran 3 times"), as one sentence. */
const sentence = (text: string) => {
  const t = text.trim().replace(/[.\s]+$/, '')
  return t ? `${t[0]!.toUpperCase()}${t.slice(1)}.` : ''
}


// The answer for one situation: a rule you set, or the saved answer, else the default (act, or ask while the Prompt area asks:
// Changes is Ask). Nothing is saved: a rule row left at "not set" means the default decides, and the band says so the first time each case comes up
// in a session, with the other rules in its ⋯ menu. The question itself (`q`) is kept for /rightsize settings.
async function choice<K extends keyof Choices>($: EngineInterface, key: K, _q: Question<NonNullable<Choices[K]>>) {
  const have = (await choices($))[key]
  if (have) return have
  const v = answers[key] as NonNullable<Choices[K]>
  if (!profileChose.includes(key)) profileChose.push(key)
  await log($, `${RULE_NAME[key]}: no rule set, ${askFirst ? 'Changes: Ask' : 'the default'} decides (${ruleLabel(key, v)})`)
  return v
}

// ---- Deciding --------------------------------------------------------------

async function situation($: EngineInterface): Promise<Situation> {
  // The model in use now comes first: a session started with --model or /model has run no step yet, so seenModel is empty.
  const live = await $.session.model().catch(() => undefined)
  const seen = (await $.state.get({ plugin: 'rightsize', key: 'seenModel' }).catch(() => undefined))?.value
  let tier = tierOf(typeof live === 'string' ? live : undefined) ?? tierOf(typeof seen === 'string' ? seen : undefined)
  if (!tier) tier = tierOf(String((await $.settings.read({ key: 'model' }).catch(() => '')) ?? ''))
  if (!tier) {
    // No source names a known tier: plan as Opus, the model a session starts on, but say so in the log.
    tier = 'opus'
    await log($, `session model unknown (live ${JSON.stringify(live ?? null)}, seen ${JSON.stringify(seen ?? null)}, no usable model setting): planned as Opus`)
  }
  let level = (await sessionEffortInUse($)) ?? (await seenEffort($))
  if (!level) {
    const set = await $.settings.read({ key: 'effortLevel' }).catch(() => undefined)
    const named = [live, seen].find((m): m is string => typeof m === 'string' && tierOf(m) !== undefined)
    level = isLevel(set) ? set : defaultLevel(tier, named)
  }
  const kept = (await $.state.get({ plugin: 'rightsize', key: 'context' }).catch(() => undefined))?.value
  // Nothing kept yet (the first prompt, or a resumed session): the live window's fill, as the engine reports it.
  const have = typeof kept === 'number' && kept > 0
  const usage = await usageNow($)
  const reported = have ? undefined : usage?.context?.tokens
  const reportedWindow = typeof usage?.context?.window === 'number' && usage.context.window > 0 ? usage.context.window : undefined
  const context = have ? kept : typeof reported === 'number' && reported > 0 ? reported : DEFAULT_CONTEXT
  return { tier, level, context, ...(reportedWindow !== undefined ? { reportedWindow } : {}), prices, helperPrices, cal, rules: DEFAULT_RULES, misses, paused: pausedNow(capPauses(pauses, pausePrompts), missTable, missBlock, versions), missBlock, minTasks, counts, ceiling, reviewCeiling, without, stepExp: actingExp(stepState), ...(effortRebuilds(mainModel) ? { rebuilds: true } : {}) }
}

// `unsure` says why the rater may have seen too little: the request was cut, or a task is in progress and its last reply could not be read.
async function rate($: EngineInterface, text: string, s: Situation): Promise<{ rating?: Rating; overhead: number; ratingMs: number; prompt: string; by: Rater; failed?: string; task: Awaited<ReturnType<typeof currentTask>>; unsure?: Unsure }> {
  const task = await currentTask($)
  let lastReply = ''
  try {
    const rows = await $.session.messages()
    for (let i = rows.length - 1; i >= 0; i--) {
      const row = rows[i]
      if (row?.role === 'assistant' && row.text.trim()) {
        lastReply = row.text
        break
      }
    }
  } catch {
    // Rated on the prompt alone.
  }
  const prompt = ratingPrompt(text, lastReply, task)
  const unsure: Unsure | undefined = cutRequest(text).cut ? 'cut' : task && !lastReply.trim() ? 'missing' : undefined
  return { ...(await rateWithFallback($, s.tier, s.level, prompt)), prompt, task, ...(unsure ? { unsure } : {}) }
}

// A rating must never hold the prompt long. One budget covers every rating attempt of one prompt: Sonnet gets at most
// SONNET_RATING_MS of it, and a fallback or retry gets what is left, or is skipped when under MIN_ATTEMPT_MS is left.
// No rating means no change (the safe route), so running out of time costs a saving, never a wrong route.
const RATING_BUDGET_MS = 12_000
const SONNET_RATING_MS = 9_000
const MIN_ATTEMPT_MS = 2_000
const BUDGET_USED_UP = 'rating budget used up'

/**
 * Rates a prompt: the chosen rater first. Sonnet (the default) that times out, is refused or answers
 * something unreadable is followed by one Haiku attempt, and no more: two attempts at most, never a
 * retry of each. Haiku chosen in Rater keeps its one retry after a timeout or an unreadable answer.
 * All attempts fit in RATING_BUDGET_MS; an attempt with under MIN_ATTEMPT_MS left is not made, and the prompt is unrated.
 * `by` is the model whose call ended the rating: the one that rated, or the last that failed.
 * `ratingMs` is the wall time of all the attempts: measured, never used to choose a route.
 */
async function rateWithFallback($: EngineInterface, tier: Tier, level: Level, prompt: string): Promise<{ rating?: Rating; overhead: number; ratingMs: number; by: Rater; failed?: string }> {
  const started = await $.clock.now()
  const spent = async () => Math.max(0, (await $.clock.now()) - started)
  const left = async () => Math.floor(RATING_BUDGET_MS - (await spent()))
  if (rater === 'sonnet') {
    const first = await askRater($, 'sonnet', tier, level, prompt, SONNET_RATING_MS).catch((err): Awaited<ReturnType<typeof askRater>> => ({ overhead: 0, failed: `rating call threw: ${err instanceof Error ? err.message : String(err)}`, retry: false }))
    if (first.rating) return { rating: first.rating, overhead: first.overhead, ratingMs: await spent(), by: 'sonnet' }
    const remaining = await left()
    if (remaining < MIN_ATTEMPT_MS) {
      await log($, `rating by sonnet failed (${first.failed ?? 'no rating'}); ${BUDGET_USED_UP}: not rated`)
      return { overhead: first.overhead, ratingMs: await spent(), by: 'sonnet', failed: BUDGET_USED_UP }
    }
    await log($, `rating by sonnet failed (${first.failed ?? 'no rating'}): trying ${FALLBACK_RATER}`)
    const second = await askRater($, FALLBACK_RATER, tier, level, prompt, remaining)
    return { rating: second.rating, overhead: first.overhead + second.overhead, ratingMs: await spent(), by: FALLBACK_RATER, ...(second.rating ? {} : { failed: second.failed ?? first.failed ?? 'no rating' }) }
  }
  // A timeout or an answer that cannot be read may pass on a second try; a rater that is not there will not.
  // The first try leaves room for the retry, so a timeout does not use up the whole budget.
  let first = await askRater($, 'haiku', tier, level, prompt, RATING_BUDGET_MS - MIN_ATTEMPT_MS)
  let overhead = first.overhead
  if (!first.rating && first.retry) {
    const remaining = await left()
    if (remaining < MIN_ATTEMPT_MS) {
      await log($, `rating by haiku failed (${first.failed ?? 'no rating'}); ${BUDGET_USED_UP}: not rated`)
      return { overhead, ratingMs: await spent(), by: 'haiku', failed: BUDGET_USED_UP }
    }
    await log($, `rating retried once: ${first.failed ?? 'no rating'}`)
    first = await askRater($, 'haiku', tier, level, prompt, remaining)
    overhead += first.overhead
  }
  return { rating: first.rating, overhead, ratingMs: await spent(), by: 'haiku', ...(first.rating ? {} : { failed: first.failed ?? 'no rating' }) }
}

// ---- Rater check -------------------------------------------------------------

// Every 20th Haiku rating (Rater check sets it; only when Haiku rated: the Rater row picked it, or Sonnet failed), Sonnet rates the same prompt in the background. Where it says a
// model would struggle that Haiku said does the work, Haiku missed (misses.ts). The
// check never holds up the prompt, and its cost is logged as overhead.

const SPOT_STORE = 'spotChecks'

/** Counts one rating; true when it is every Rater check'th one (every 20th Haiku rating: FIXED.raterEvery). */
async function dueCheck($: EngineInterface) {
  const v = await $.store.get(SPOT_STORE).catch(() => undefined)
  const n = (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : 0) + 1
  await $.store.set(SPOT_STORE, n).catch(() => undefined)
  return n % FIXED.raterEvery === 0
}

async function spotCheck($: EngineInterface, session: string, task: string, tier: Tier, level: Level, prompt: string, first: Rating) {
  try {
    const r = await $.model.complete({
      model: SPOT_CHECKER,
      system: ratingSystem(tier, level),
      prompt,
      maxTokens: 300,
      effort: 'low',
      timeoutMs: 15_000,
    })
    const usage = (r as { usage?: Usage }).usage
    otherSpend += 1
    const overhead = usage ? usageCost(prices, SPOT_CHECKER, usage) : 0
    // The check ran beside a turn, so the ledger counts it in that turn: take it out of the turn's cost.
    if (active) active.sideCost += overhead
    const second = r.isAnswered ? parseRating(r.text, tier) : undefined
    if (!second) {
      await log($, r.isAnswered ? 'rater check unreadable' : `rater check failed: ${r.reason}`)
      if (overhead > 0) {
        const line: RunLine = { at: new Date().toISOString(), kind: 'overhead', session, task, overhead: round(overhead) }
        await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
      }
      return
    }
    const line: RunLine = { at: new Date().toISOString(), kind: 'check', session, task, type: first.type, fit: first.fit, check: { by: SPOT_CHECKER, fit: second.fit }, versions: Object.fromEntries(TIERS.map(t => [t, currentVersion(versions, t)])), overhead: round(overhead) }
    await appendRun($, line)
    const fit = (f: Rating['fit']) => TIERS.map(t => `${t[0]}:${f[t] ?? (f[t] === null ? 'no' : '?')}`).join(' ')
    await log($, `rater check on ${first.type}: haiku ${fit(first.fit)}; sonnet ${fit(second.fit)}`)
  } catch (err) {
    await log($, `rater check threw: ${err instanceof Error ? err.message : String(err)}`)
  }
}

/** Why a rating did not come, and whether a second try may help (a timeout or an unreadable answer; not a rater that is unavailable). */
type RaterFailure = { failed: string; retry: boolean }

async function askRater($: EngineInterface, model: Rater, tier: Tier, level: Level, prompt: string, timeoutMs: number): Promise<{ rating?: Rating; overhead: number } & Partial<RaterFailure>> {
  const r = await $.model.complete({
    model,
    system: ratingSystem(tier, level),
    prompt,
    maxTokens: 300,
    effort: 'low',
    timeoutMs,
  })
  const usage = (r as { usage?: Usage }).usage
  otherSpend += 1
  const overhead = usage ? usageCost(prices, model, usage) : 0
  if (!r.isAnswered) {
    await log($, `rating by ${model} failed: ${r.reason}`)
    // 'aborted' is the timeout; an API error with no status is a dropped connection or provider timeout. Any other
    // API error (a refusal, an unavailable account, a limit) says the rater is not available now.
    const timedOut = r.reason === 'aborted' || (r.reason === 'api-error' && r.status === null)
    return { overhead, failed: r.reason === 'api-error' ? `rating call failed (${r.status === null ? 'no response' : `status ${r.status}`})` : r.reason === 'aborted' ? 'rating call timed out' : 'rating call came back empty', retry: timedOut || r.reason === 'empty-reply' }
  }
  const rating = parseRating(r.text, tier)
  if (!rating) {
    await log($, `rating by ${model} unreadable: ${JSON.stringify(r.text.slice(0, 80))}`)
    return { overhead, failed: 'rating unreadable', retry: true }
  }
  return { rating, overhead }
}

// A general-purpose subagent the main chat starts with no model named runs on the
// main chat's model. Other types may set their own model, which a spawn does not show,
// so they are left as they are; so are forks, resumes and teammates, and workflow agents
// unless Workflows says to right-size every agent.
async function sizeSpawn($: EngineInterface, e: AgentSpawnInput, run: Run | null) {
  if (off || manualPause || !handOffs || subagentMode === 'off') return undefined
  if (e.parentAgentId !== undefined || e.fork || e.isTeammate || e.resume) return undefined
  if (e.workflow && workflows !== 'right-size every agent') return undefined
  if (e.subagentType !== 'general-purpose' || (e.model !== undefined && e.model !== 'inherit')) return undefined
  const s = await situation($)
  const parent = tierOf(e.parentModel) ?? s.tier
  if (parent === TIERS[0]) return undefined
  const { rating: r, overhead } = await rateWithFallback($, parent, s.level, ratingPrompt(`${e.description}\n\n${e.prompt}`, ''))
  if (run) run.overhead += overhead
  if (!r) return undefined
  const size = sizeSubagent(r, { ...s, tier: parent }, parent, floor)
  const fit = TIERS.map(t => `${t[0]}:${r.fit[t] ?? (r.fit[t] === null ? 'no' : '?')}`).join(' ')
  await log($, `subagent "${e.description}" on ${parent}: rated ${fit}, ${size ? `sent to ${size.tier}/${size.level}${size.tie ? `, tie ${size.tie.by} over ${size.tie.over}` : ''}` : 'kept'}`)
  return size
    ? { from: parent, tier: size.tier, level: size.level, type: r.type, steps: r.steps, raw: size.raw, parentRaw: size.parentRaw, ...(size.tie ? { tie: size.tie } : {}), ...(e.workflow ? { inWorkflow: true } : {}) }
    : undefined
}

const costLine = (d: number, stay: number, cur: string) =>
  billing === 'api'
    ? `About ${money(d)} that way vs ${money(stay)} staying on ${cur} (estimated).`
    : `That uses ${share(d, stay)} the usage vs staying on ${cur} (estimated).`

/** The band's short form of `costLine`: "~28% of Opus usage." on a subscription, "$0.45 vs ~$1.61 on Opus." on the API. */
const bandCost = (d: number, stay: number, cur: string) =>
  billing === 'api' ? `${money(d)} vs ~${money(stay)} on ${cur}.` : `${usageVs(d, stay, cur)}.`

/** The cost in a helper question: "$0.45 vs ~$1.61 on Opus" on the API, "~26% of the usage" on a subscription. Nothing when the estimate is missing. */
const askCost = (d: number, stay: number, cur: string) => {
  if (billing === 'api') return `${money(d)} vs ~${money(stay)} on ${cur}`
  if (stay <= 0) return ''
  const x = d / stay
  return x < 1 ? `~${Math.max(1, Math.round(x * 100))}% of the usage` : `~${x.toFixed(1)}x the usage`
}

type Decision = { level?: Level; auto?: boolean; delegate?: Run['delegate']; model?: Run['switchTo'] }

/** The effort-only plan a hand-off falls back to (Workflows, Hand-offs off, a declined question): nothing while Routing is off. */
const effortOnly = (r: Rating, s: Situation): Plan => (routing ? effortPlan(r, s, floor) : { kind: 'none', why: ROUTING_OFF })

/**
 * A plan after the feature switches. Routing off: an effort change and a review switch become no change. Hand-offs off: a hand-off
 * becomes the effort-only plan (no change while Routing is off). `dropped` is the log line for a plan that was dropped, else undefined.
 * Pure but for the switches themselves: the learning note runs it too, so only the real plan logs.
 */
function gate(p: Plan, r: Rating, s: Situation): { plan: Plan; dropped?: string } {
  if (p.kind === 'delegate' && !handOffs) return { plan: effortOnly(r, s), dropped: 'hand-off skipped: Hand-offs is off' }
  if (!routing && p.kind === 'switch') return { plan: { kind: 'none', why: ROUTING_OFF }, dropped: `${p.rule === 'review' ? 'review' : 'Sonnet'} switch skipped: Routing is off` }
  if (!routing && p.kind === 'effort') return { plan: { kind: 'none', why: ROUTING_OFF }, dropped: 'effort change skipped: Routing is off' }
  return { plan: p }
}

async function resolveEffort($: EngineInterface, p: Plan, r: Rating, s: Situation): Promise<Decision> {
  if (p.kind !== 'effort') return {}
  // A window nearly used up skips a raise, unless Raising is yours: then it follows your rule.
  if (p.dir === 'raise' && paceNow.mode === 'max' && (await choices($)).raise === undefined) return {}
  const c = p.dir === 'lower' ? await choice($, 'lower', qLower()) : await choice($, 'raise', qRaise())
  if (c === 'auto') return { level: p.level, auto: p.dir === 'lower' }
  if (c !== 'ask') return {}
  const verb = p.dir === 'lower' ? 'Lower' : 'Raise'
  // One question, the recommended answer first (ADR 0094). A lowering is routine work; a raise says why from the rater's reason.
  const lead = p.dir === 'lower' ? 'Routine work.' : sentence(r.reason) || 'This needs more thought.'
  const kase: AskCase = p.dir === 'lower' ? 'lower' : 'raise'
  const offer = await offerOf($, kase)
  const a = await askWithin($, withWait(withOffer({
    header: 'Effort',
    question: `${lead} ${verb} effort to ${p.level}?`,
    options: [
      [`${verb} effort`, 'yes'],
      ['Keep as is', 'keep'],
    ],
  }, offer), 'it stays as it is'))
  if (a === TIMED_OUT) await logTimeout($, 'Effort', `kept ${s.level}`)
  // Dismissed or no answer: it runs as typed.
  return (await learnAnswer($, kase, offer, a, 'yes')) === 'yes' ? { level: p.level } : {}
}

async function resolve($: EngineInterface, p: Plan, r: Rating, s: Situation): Promise<Decision> {
  if (p.kind === 'none') return {}
  if (p.kind === 'effort') return resolveEffort($, p, r, s)
  const cur = TIER_NAME[s.tier]
  const to = TIER_NAME[p.tier]
  if (p.kind === 'switch') {
    const rule = await choice($, 'up', qUp(cur, to))
    // The Haiku-start switch always asks (ADR 0027): Haiku alone usually manages this work, so "always send" is read as "ask" for it.
    // Stay and the other answers keep their meaning; a review's switch is unchanged.
    const asks = rule === 'auto' && p.rule === 'haiku'
    if (asks) await log($, `Stronger model: always send, but the Haiku-start switch to ${to} always asks`)
    const c = asks ? 'ask' : rule
    const send: Decision = { model: { tier: p.tier, level: p.level } }
    const stay = () => resolveEffort($, effortOnly(r, s), r, s)
    if (c === 'auto') return send
    if (c === 'stay') return stay()
    if (c !== 'ask' && c !== 'each') return {}
    // One question, the recommended answer first (ADR 0094). Stay changes nothing: no second question about effort.
    const what = p.rule === 'review' ? 'review' : `${r.type} work`
    // The Haiku-start switch always asks, whatever the rule says, so a rule from the third button could not change it: no offer for it.
    const offer = c === 'each' || p.rule !== 'review' ? undefined : await offerOf($, 'switch')
    const a = await askWithin($, withWait(withOffer({
      header: 'Stronger',
      question: `Run this ${what} on ${to} for one turn?`,
      options: [
        [`Use ${to}`, 'send'],
        [`Stay on ${cur}`, 'stay'],
      ],
    }, offer), 'it stays as it is'))
    if (a === TIMED_OUT) await logTimeout($, 'Stronger', `stayed on ${cur}`)
    const said = p.rule === 'review' ? await learnAnswer($, 'switch', offer, a, 'send') : a === 'send' ? 'yes' : undefined
    return said === 'yes' ? send : {}
  }
  const c = p.dir === 'up' ? await choice($, 'up', qUp(cur, to)) : await choice($, 'down', qDown(cur, to))
  const send: Decision = { delegate: { tier: p.tier, level: p.level, dir: p.dir } }
  const stay = () => resolveEffort($, effortOnly(r, s), r, s)
  if (c === 'auto') return send
  if (c === 'stay') return stay()
  if (c !== 'ask' && c !== 'each') return {}
  // One question, the recommended answer first (ADR 0094): the helper, or the session's model with the effort change, if there is one.
  const ep = effortOnly(r, s)
  const lead = p.dir === 'up' ? `${sentence(r.reason) || 'This needs a stronger model.'} ` : ''
  const kase: AskCase = p.dir === 'up' ? 'up' : 'down'
  const offer = c === 'each' ? undefined : await offerOf($, kase)
  const a = await askWithin($, withWait(withOffer({
    header: 'Subagent',
    // The cost ends the sentence, so the wait line after it reads on.
    question: `${lead}Send to a ${to} helper? ${askCost(p.delegateCost, p.mainCost, cur)}`.trim().replace(/([^.?!])$/, '$1.'),
    options: [
      [`Send to ${to}`, 'send'],
      [`Keep on ${cur}${ep.kind === 'effort' ? ` (${ep.dir === 'lower' ? 'lower' : 'raise'} effort)` : ''}`, 'keep'],
    ],
  }, offer), 'it stays as it is'))
  if (a === TIMED_OUT) await logTimeout($, 'Subagent', `stayed on ${cur}`)
  const said = await learnAnswer($, kase, offer, a, 'send')
  if (said === 'yes') return send
  return said === 'no' && ep.kind === 'effort' ? { level: ep.level } : {}
}

/** Three rules a Haiku helper's brief carries (P-70, ADR 0086): Haiku miscounts, fills gaps and leaves drafts in its answer. */
export const HAIKU_BRIEF_RULES: readonly string[] = [
  '   The helper is Haiku, so add these three rules to the brief:',
  '   a. Count words, characters or items with a tool (wc or a short script) and report the tool\'s number. Never estimate a count.',
  '   b. Use only facts in the input. If something needed is missing, say so instead of filling it in.',
  '   c. Give the final answer only: no drafts and no self-corrections.',
]

/** The hidden note that hands the request to a subagent and has the main chat check it. */
export function delegateNote(d: NonNullable<Run['delegate']>, rounds = FIXED.chances) {
  // The task's chances are its rework rounds: a fixed count.
  const n = rounds === 1 ? '1 rework' : `${rounds} reworks`
  const name = TIER_NAME[d.tier]
  const why = d.dir === 'up' ? 'it needs a stronger model' : 'a cheaper model can do it for less'
  return [
    `[rightsize] The person has chosen to hand this request to a ${name} subagent, because ${why}. Do it this way:`,
    `1. Start one subagent with the Agent tool, model "${d.tier}", effort "${d.level}". Give it a complete brief: the goal, the files, facts and decisions it needs from this conversation, what is out of scope, and a "Done means" list of 3 to 6 items that can be checked. Point to code as file:line ranges or short excerpts. Never paste whole files into the brief.`,
    '   Tell the subagent: if it meets a choice the brief does not settle, or something that contradicts the brief, it stops and reports the question with its options. It does not guess. You decide, then continue it.',
    ...(d.tier === 'haiku' ? HAIKU_BRIEF_RULES : []),
    '   If the request includes steps only the person can approve (pushing, publishing, releasing, deploying, sending messages, acting in their accounts), the subagent prepares everything (edits, tests, notes) and stops before those steps. It cannot see the person\'s approval, so it would refuse them. You do those steps yourself after step 2.',
    '2. When it reports back, check its result against every Done-means item yourself. Use real proof where you can (run the tests, read the changed files), not its summary.',
    `3. If an item fails, send that subagent a specific fix-up note (continue it with SendMessage where you can; otherwise start it again with the note and its last result). At most ${rounds === 1 ? '1 rework round' : `${rounds} rework rounds`}.`,
    '   A helper that rightsize stopped (its spend limit, or no retry left) cannot be resumed with SendMessage: its next call is refused. Start a new subagent on the same model with the "what is left" list from its report as the brief. That uses one rework.',
    d.dir === 'down'
      ? `4. If an item still fails after ${n}, finish the task yourself.`
      : `4. If an item still fails after ${n}, stop and say where it stands.`,
    `5. Answer the person with the result and one line on how it went: "Done in 1 round", "Passed after N rework(s) (what was missed)", or ${
      d.dir === 'down' ? `"Finished it myself after ${n} (what was missed)"` : `"Still failing <item> after ${n}"`
    }.`,
  ].join('\n')
}

const planChange = (p: Plan): Change => (p.kind === 'none' ? 'none' : p.kind === 'effort' ? p.dir : p.kind === 'switch' ? 'switch-up' : `delegate-${p.dir}`)

/** What the plan's route is estimated to cost, for watch-only mode: what rightsize would have taken. */
function wouldCost(p: Plan, r: Rating, s: Situation) {
  if (p.kind === 'delegate') return p.delegateCost
  if (p.kind === 'switch') return p.cost
  if (p.kind === 'effort') return mainCost(r, s, p.level, p.dir === 'lower' ? lowerSwitches(r, s) : 2)
  return mainCost(r, s, s.level, 0)
}

/** The band in watch-only mode: what rightsize would have done, and what that would have used. */
export function watchBand(run: Pick<Run, 'tier' | 'normal' | 'stay' | 'rating'>, p: Plan, s: Situation): Band {
  const cur = TIER_NAME[run.tier]
  const off = 'Mode in /config turns it on.'
  if (p.kind === 'none') return { text: `Watching: ${run.normal} on ${cur} fits this prompt; nothing to change. ${off}`, acted: false }
  if (p.kind === 'delegate') return { text: `Watching: would send this to a ${TIER_NAME[p.tier]} subagent at ${p.level} effort. ${bandCost(p.delegateCost, p.mainCost, cur)} ${off}`, acted: true }
  if (p.kind === 'switch') return { text: `Watching: would run this ${p.rule === 'review' ? 'review' : run.rating.type} on ${TIER_NAME[p.tier]} at ${p.level} effort, then go back to ${cur}. ${bandCost(p.cost, p.mainCost, cur)} ${off}`, acted: true }
  const what = p.dir === 'lower' ? `lower effort to ${p.level}` : `raise effort to ${p.level}`
  const cost = p.dir === 'lower' ? ` ${bandCost(mainCost(run.rating, s, p.level, lowerSwitches(run.rating, s)), run.stay, cur)}` : ''
  return { text: `Watching: would ${what} on ${cur}.${cost} ${off}`, acted: true }
}

/** The person's prompt says the last reply was wrong: one `corrected` line for the task's last run on a cheaper route, once. */
async function noteCorrection($: EngineInterface, task: string) {
  const last = [...runLog].reverse().find(l => (l.kind ?? 'run') === 'run' && l.task === task && (l.change === 'lower' || l.change === 'delegate-down'))
  if (!last?.id || runLog.some(l => l.kind === 'corrected' && l.ref === last.id)) return
  await appendRun($, { at: new Date().toISOString(), kind: 'corrected', session: sessionId, task, ref: last.id })
  await log($, `the prompt corrects the last reply: counted as a miss for run ${last.id} (${last.change})`)
}

/** `base` is the person's own level, before any session switch rightsize made: the level savings are counted against. */
function startRun(r: Rating, s: Situation, d: Decision, p: Plan, base: Level, overhead: number, entered: { text: string; at: number; during?: string }): Run {
  const sw = d.model
  const level = sw?.level ?? d.level ?? s.level
  const change: Change = d.delegate
    ? `delegate-${d.delegate.dir}`
    : sw
      ? 'switch-up'
      : level === base
        ? 'none'
        : levelRank(level) < levelRank(base)
          ? 'lower'
          : 'raise'
  // The turn on another model: its work at that level, plus writing the conversation to that model's cache once.
  const swOn: Situation | undefined = sw ? { ...s, tier: sw.tier } : undefined
  const swCost = sw && swOn ? mainCost(r, swOn, sw.level, 0) + (s.context * atPrompt(s.prices[sw.tier], s.context).cacheWrite) / 1e6 : 0
  // A per-prompt switch goes and comes back.
  const switches = d.level && d.level !== s.level ? (levelRank(d.level) < levelRank(s.level) ? lowerSwitches(r, s) : 2) : 0
  const id = `${sessionId}:${Date.now()}-${++runSeq}`
  return {
    id,
    // A run starts a task of its own until the prompt is found to continue one.
    task: id,
    text: entered.text,
    submittedAt: entered.at,
    ...(entered.during !== undefined ? { during: entered.during } : {}),
    rating: r,
    tier: s.tier,
    normal: s.level,
    level: d.level,
    ranAt: level,
    context: s.context,
    workflows: 0,
    auto: d.auto === true,
    delegate: d.delegate,
    ...(sw ? { switchTo: sw } : {}),
    stepExp: s.stepExp ?? 0,
    rawMain: rawMainCost(r, swOn ?? s, level),
    rawDelegate: d.delegate ? rawDelegateCost(r, s, d.delegate.tier, d.delegate.level) : undefined,
    stay: mainCost(r, s, base, 0),
    rawStay: rawMainCost(r, s, base),
    change,
    offered: planChange(p),
    takenMain: sw ? swCost : mainCost(r, s, level, switches),
    takenDelegate: d.delegate ? delegateCost(r, s, d.delegate.tier, d.delegate.level) : undefined,
    overhead,
    agentCalls: 0,
    approvalSteps: 0,
    subAgents: [],
    resized: [],
    mainCost: 0,
    subCost: 0,
    out: { tokens: 0, thinking: 0, code: 0, cost: 0, thinkingCost: 0, codeCost: 0, requestCost: 0 },
    missCost: 0,
    sideCost: 0,
    errors: 0,
    blocked: 0,
    steppedUp: false,
    delegated: false,
    pace: paceNow,
    signals: noSignals(),
    escalations: [],
    requests: 0,
    ...('rule' in p && p.rule ? { rule: p.rule } : {}),
    start: { s, d, p },
  }
}

/**
 * One main request's cache rebuild (P-35, ADR 0083): with Claude Code's miss rule, the tokens the cache held that this request
 * wrote again; the likely cause from what rightsize knows; and what writing them again cost over reading them (dollars,
 * API-equivalent on a subscription). Helpers never come here: Claude Code leaves them out of its own counts too.
 */
async function noteRebuild($: EngineInterface, u: Usage & { model: string }, now: { compacted: boolean; effort?: string; ours: boolean }) {
  const held = lastContext
  const tokens = rebuildTokens(held, u.cache_read_input_tokens)
  const fromModel = lastReqModel
  const fromEffort = lastReqEffort
  const before = lastReqOurs
  lastReqModel = u.model
  lastReqEffort = now.effort
  lastReqOurs = now.ours
  if (!tokens || !lastRequestAt) return
  const at = await $.clock.now()
  const gapMs = Math.max(0, at - Math.max(lastRequestAt, lastWarmAt))
  const cause = rebuildCause({ compacted: now.compacted, fromModel, toModel: u.model, fromEffort, toEffort: now.effort, gapMs, ttlMs: cacheTtl })
  const t = tierOf(u.model)
  const p = t ? atPrompt(prices[t], contextOf(u)) : undefined
  const cost = p ? (tokens * Math.max(0, p.cacheWrite - p.cacheRead)) / 1e6 : 0
  // Rightsize's own doing: its model or effort switch on this request or the one before it.
  const ours = (cause === 'model' || cause === 'effort') && (now.ours || before)
  const line: RunLine = { at: new Date(at).toISOString(), kind: 'rebuild', session: sessionId, cause, tokens, rebuildCost: round(cost), ...(t ? { tier: t } : {}), context: held, gapMs, ttl: cacheTtl, ...(ours ? { ours: true } : {}) }
  await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
  runLog.push(line)
}

// ---- Reporting -------------------------------------------------------------

async function showStatus($: EngineInterface) {
  if (olderPause || manualPause) return $.ui.status('rightsize paused')
  const run = active ?? pending[0] ?? null
  if (run?.delegate) return $.ui.status(`${TIER_NAME[run.delegate.tier]} helper`)
  const live = tierOf(await $.session.model().catch(() => undefined))
  let model: string | undefined
  if (run?.switchTo) model = modelTag(run.switchTo.tier, effortTag(run.switchTo.level))
  else if (run?.raisedTo) model = modelTag(live, effortTag(run.raisedTo, 'raised'))
  else if (run?.steppedUp) model = modelTag(live, effortTag(run.normal, 'raised'))
  else if (run?.level) model = modelTag(live, effortTag(run.level, run.auto ? 'auto' : undefined))
  else {
    // No change this turn: the session switch, else the person's own effort as the last turn carried it.
    const session = (await sessionEffortInUse($)) ?? (await personEffort($)) ?? (await seenEffort($))
    if (session) model = modelTag(live, effortTag(session))
  }
  if (!model) return $.ui.status(undefined)
  const u = await usageNow($)
  const limits = u?.rateLimits ?? []
  // The session's running total lives here, not on the band (P-84); not before the 3rd rated prompt.
  // A prompt being rated now has no run line yet: it counts as one more, as the band's total did.
  const total = ratedInSession(runLog, sessionId) + (run?.rating && !runLog.some(l => l.id === run.id) ? 1 : 0) >= SESSION_TOTAL_FROM ? statusTotal(runLog, sessionId, billing === 'subscription') : undefined
  $.ui.status(statusLine(model, { limits, now: await $.clock.now(), api: billingOf(limits) === 'api', cost: u?.cost?.usd, ...(total ? { total } : {}) }))
}

// ---- Band ------------------------------------------------------------------

const BAND = { plugin: 'rightsize', key: 'band' } as const
const BAND_MODE = { plugin: 'rightsize', key: 'bandMode' } as const

const BAND_FOLDED = { plugin: 'rightsize', key: 'bandFolded' } as const
/** The store key that remembers the fold across sessions. */
const BAND_FOLDED_STORE = 'bandFolded'
const BLINK_MS = 500
/** The longest summary a folded band shows from the route row. */
const FOLD_MAX = 60
/** A folded band's marker: its word and theme color, by the question's kind. */
const KIND_LOOK = {
  risk: { word: 'Work at risk', color: 'error' },
  cost: { word: 'Costs more', color: 'warning' },
  cache: { word: 'Cache', color: 'suggestion' },
  setting: { word: 'Setting', color: 'subtle' },
} as const
const BLINK_FOR_MS = 10_000

/** Folds or unfolds the band: remembered in the store, mirrored in state for the render. */
async function setFolded($: EngineInterface, folded: boolean) {
  await $.state.set(BAND_FOLDED, folded).catch(() => undefined)
  await $.store.set(BAND_FOLDED_STORE, folded).catch(() => undefined)
  await syncBlink($)
}

// The dot of a question that shows on a folded band blinks for 10 seconds from when the question first shows, then stays lit.
// One 500 ms timer, only while that question waits on a folded band: answered, gone, unfolded or 10 seconds old, it is cancelled.
let blink: { timer: Timer; id: number; since: number } | null = null
/** The last question that blinked: it does not blink again when the band is folded a second time. */
let blinked = 0
/** The dot is drawn lit (true) or hidden (false) now. */
let dotLit = true

function stopBlink($: EngineInterface) {
  const was = blink
  blink?.timer.cancel()
  blink = null
  dotLit = true
  if (was) $.ui.invalidate('ui.render')
}

/** Starts or stops the blinking to match the band: a question waits, it does not block, the band is folded. */
async function syncBlink($: EngineInterface) {
  const folded = (await $.state.get(BAND_FOLDED).catch(() => undefined))?.value === true
  const q = (await $.state.get(QUESTION).catch(() => undefined))?.value
  if (!folded || !q || q.blocks) return stopBlink($)
  if (blink?.id === q.id) return
  if (blink) stopBlink($)
  if (q.id === blinked) return
  blinked = q.id
  dotLit = true
  const since = await $.clock.now()
  const mine = { id: q.id, since, timer: $.clock.every(BLINK_MS, () => void tickBlink($, q.id)) }
  blink = mine
}

async function tickBlink($: EngineInterface, id: number) {
  if (blink?.id !== id) return
  const now = await $.clock.now()
  if (blink?.id !== id) return
  if (now - blink.since >= BLINK_FOR_MS) return stopBlink($)
  dotLit = !dotLit
  $.ui.invalidate('ui.render')
}

const isBandMode = (v: unknown): v is BandMode => v === 'when it acts' || v === 'always' || v === 'off'

/** Which of the band's rows show: the prompt's row (also when there is nothing else to show) and the cache row. */
function bandRows(band: Band | null | undefined, mode: BandMode) {
  const shows = !!band && mode !== 'off' && (mode === 'when it acts' ? band.acted || !!band.skipped : true)
  return { route: shows && (band.text !== '' || !band.coldText), cold: shows && !!band.coldText }
}

/** Adds a note after the row's text: line 1 has no final period (`Effort high → low: one function lookup`), so a sentence follows after one. */
const withNote = (text: string, note: string) => (text ? `${text}${/[.!?)]$/.test(text) ? '' : '.'} ${note}` : note)

/** `low` → `Low`: the band's line starts with the level. */
const cap = (t: string) => (t ? t[0]!.toUpperCase() + t.slice(1) : t)

/** A line every band of this turn carries, so a later band (a hand-off's result) does not hide it: a miss just forgiven. */
let bandNote: string | null = null

/** `rating` is true for the band of a prompt being rated now: its run line is not in the log yet, so it counts as one more rated prompt toward SESSION_TOTAL_FROM. */
function setBand($: EngineInterface, from: Band | null, rating = false) {
  if (!from) return $.state.set(BAND, null).catch(() => undefined).then(() => showQuestion($))
  const band: Band = from
  // A band built from an earlier band's text already carries a total: drop it, and add the current one last.
  let text = band.text.replace(SESSION_TOTAL, '')
  // The undo stays until the next prompt (ADR 0094): a band with no Prompt row of its own (the cache row alone) keeps the line the undo is on.
  const keepUndo = lastAuto !== null && text === '' && bandMode !== 'off'
  if (keepUndo && lastAuto) text = lastAuto.line
  const coldText = band.coldText?.replace(SESSION_TOTAL, '')
  if (bandNote && !text.includes(bandNote)) text = withNote(text, bandNote)
  // The pause row stays on the band of the prompt it began on, with its Resume button, when a later band of the turn is set.
  const row = pauseRow
  const held = row !== null && manualPause !== null
  if (held && !text.includes(row)) text = `${row} ${text}`.trim()
  // The session's running total is on the status line (P-84), not the band. `rating` is kept for callers.
  void rating
  const { coldText: droppedCold, ...rest } = band
  return $.state.set(BAND, { ...rest, text, ...(keepUndo ? { acted: true } : {}), ...(coldText ? { coldText } : {}), ...(held ? { acted: true, canResume: true } : {}) }).catch(() => undefined).then(() => showQuestion($))
}

/**
 * The one undo button of an Auto row (ADR 0094), named for where it goes back to: "Redo at high" after a lowering from high, "Redo on
 * Opus" after a hand-off or a review switch from Opus. Pressing it is the old Retry or Run on press (retry, runOnCurrent). The first one a person sees says
 * it runs the prompt again. It lives as long as `lastAuto`: until the next prompt, whatever band rows come between.
 */
function autoUndo(): { key: 'retry' | 'stay'; label: string } | null {
  if (!lastAuto) return null
  const note = undoFirst ? ' (runs again)' : ''
  return lastAuto.kind === 'lower'
    ? { key: 'retry', label: `Redo at ${lastAuto.normal}${note}` }
    : { key: 'stay', label: `Redo on ${lastAuto.model}${note}` }
}

async function setBandMode($: EngineInterface, v: BandMode) {
  bandMode = v
  await $.state.set(BAND_MODE, v).catch(() => undefined)
  await showQuestion($)
}

const RULE_NAME: Record<keyof Choices, string> = { lower: 'Lowering', raise: 'Raising', up: 'Stronger model', down: 'Cheaper model' }

// Short labels for the band's rule buttons. "Ask me each time" for a model
// change stays in /rightsize settings, to keep the band to one row.
const RULES: Record<keyof Choices, readonly (readonly [string, string])[]> = {
  lower: [['auto', 'Lower automatically'], ['ask', 'Ask me each time'], ['never', 'Never lower']],
  raise: [['auto', 'Raise automatically'], ['ask', 'Ask me each time'], ['never', 'Never raise']],
  up: [['auto', 'Always send'], ['ask', 'Ask first'], ['stay', 'Stay, raise effort only']],
  down: [['auto', 'Always send'], ['ask', 'Ask first'], ['stay', 'Stay, lower effort only']],
}

/** The rater's reason as a sentence for the band: "Why: Simple lookup in one file."; nothing when it gave none. */
const whyText = (reason: string) => {
  const r = reason.trim().replace(/[.\s]+$/, '')
  return r ? `Why: ${r[0]!.toUpperCase()}${r.slice(1)}.` : ''
}

/** The rater's reason for the row's first line: lowercase first letter (an acronym stays), no final period, empty when it gave none. */
export const whyFull = (reason: string) => {
  const r = reason.trim().replace(/[.\s]+$/, '')
  return r && !/^[A-Z]{2}/.test(r) ? `${r[0]!.toLowerCase()}${r.slice(1)}` : r
}
/** The longest reason the row shows. */
export const WHY_MAX = 40
/** `whyFull` cut to 40 characters at a word boundary, with "…" when it was cut. */
export const whyShort = (reason: string) => {
  const r = whyFull(reason)
  if (r.length <= WHY_MAX) return r
  const cut = r.slice(0, WHY_MAX - 1)
  const whole = r[WHY_MAX - 1] === ' ' ? cut : cut.includes(' ') ? cut.slice(0, cut.lastIndexOf(' ')) : cut
  return `${whole.trimEnd().replace(/[,;:\s]+$/, '')}…`
}

/** What the band shows for a rated prompt: what was done, or what was suggested and not done. */
const ROUTING_OFF = 'Routing is off'

export function bandFor(run: Pick<Run, 'id' | 'tier' | 'normal' | 'auto' | 'delegate' | 'stay' | 'takenDelegate'> & Partial<Pick<Run, 'switchTo' | 'takenMain'>> & { rating?: Pick<Rating, 'reason' | 'type'> }, d: Decision, p: Plan): Band {
  const cur = TIER_NAME[run.tier]
  // Why this route: a changed row says it on its first line, cut short (`Effort high → low: one function lookup`); the ⋯ menu gives it in full with the confidence and the rule.
  const reason = run.rating?.reason ?? ''
  const why = run.rating ? whyText(reason) : ''
  const lead = (action: string) => {
    const short = whyShort(reason)
    return short ? `${action}: ${short}` : action
  }
  const conf = (tier: Tier) => (run.rating ? confidence(run.rating.type, tier, ownCounts, misses, versions) : undefined)
  const sureDetail = (tier: Tier | undefined) => {
    const c = tier ? conf(tier) : undefined
    return c ? { sure: `confidence ${c.level}, ${c.detail}` } : {}
  }
  const full = whyFull(reason)
  const menu = full ? { why: full } : {}
  const more = (...parts: string[]) => parts.filter(Boolean).map(x => ` ${x}`).join('')
  // The Prompt area is Auto (ADR 0094, Group 1): the line says what was done; the undo is the band's (autoUndo). The estimate is in the ⋯ menu (`detail`).
  if (run.switchTo) {
    const what = run.rating?.type === 'review' ? 'Review' : 'This prompt'
    return { text: lead(`${what} ran on ${TIER_NAME[run.switchTo.tier]}`), acted: true, rule: 'up', detail: bandCost(run.takenMain ?? 0, run.stay, cur), ...menu }
  }
  if (run.delegate) {
    return { text: lead(`Sent to ${TIER_NAME[run.delegate.tier]}`), acted: true, rule: run.delegate.dir, detail: bandCost(run.takenDelegate ?? 0, run.stay, cur), ...menu, ...sureDetail(run.delegate.dir === 'down' ? run.delegate.tier : undefined) }
  }
  const level = d.level
  if (level) {
    const lower = levelRank(level) < levelRank(run.normal)
    return {
      text: lead(`Effort ${run.normal} → ${level}`),
      acted: true,
      rule: lower ? 'lower' : 'raise',
      ...menu,
      ...sureDetail(lower ? run.tier : undefined),
      // A lowering can be marked right or wrong: it was a bet on the rating.
      ...(lower ? { rate: run.id } : {}),
    }
  }
  if (p.kind === 'none') {
    // Nothing held back, or held back by the person's own setting (Routing off, the Lowest effort floor): the plain row, hidden under "when it acts".
    if (p.why === NONE_FITS || p.why === ROUTING_OFF || p.why.endsWith(LOWEST_EFFORT)) return { text: `${cap(run.normal)} on ${cur} fits.`, acted: false }
    // A change was rated to fit and rightsize's own checks kept it: say which check.
    const again = run.rating && p.why.endsWith(MISS_PAUSED) ? `${run.rating.type}:${run.tier}` : undefined
    return { text: `No change: kept ${run.normal} on ${cur}. ${p.why[0]!.toUpperCase()}${p.why.slice(1)}.${more(why)}`, acted: false, skipped: true, ...menu, ...sureDetail(run.tier), ...(again ? { retryRoute: again } : {}) }
  }
  const what = p.kind === 'effort' ? `${p.level} effort` : p.kind === 'switch' ? `${TIER_NAME[p.tier]} at ${p.level}` : `a ${TIER_NAME[p.tier]} subagent at ${p.level}`
  const rule = p.kind === 'effort' ? (p.dir === 'lower' ? 'lower' : 'raise') : p.kind === 'switch' ? 'up' : p.dir
  const down = p.kind === 'effort' ? (p.dir === 'lower' ? run.tier : undefined) : p.kind === 'delegate' && p.dir === 'down' ? p.tier : undefined
  return { text: `No change: ${what} would fit, kept ${run.normal} on ${cur}.${more(why)}`, acted: false, rule, ...menu, ...sureDetail(down) }
}

async function setRule($: EngineInterface, key: keyof Choices, value: string) {
  // The one row, as the settings pane writes it: the other rules stay as they are (a rule held for this session only is not saved by it).
  const row = ruleLabel(key, value)
  await putConfig($, RULE_KEYS[key], row)
  await followRuleRow($, key, row)
  const label = RULES[key].find(r => r[0] === value)?.[1] ?? value
  $.ui.toast(`Rightsize: ${RULE_NAME[key]} is now "${label}".`)
}

/**
 * Puts the last prompt back in the box and lets it run once as it would have without rightsize: not rated, not
 * changed. Retry at original effort does it for a lowering, "Run on <model>" for a hand-off or a switch-run.
 * Either one logs an `undone` line naming the run.
 */
async function runAsIs($: EngineInterface, kind: 'lower' | 'route', none: string) {
  if (lastAuto?.kind !== kind) return none
  const { id, text, back } = lastAuto
  lastAuto = null
  skipOnce = text.trim()
  // The Saving check leaves this run out: the person undid the change. The id is kept on lastAuto, so this works while the turn still runs.
  await appendRun($, { at: new Date().toISOString(), kind: 'undone', session: sessionId, ref: id, undone: kind })
  const filled = await $.prompt.fill({ text, mode: 'replace' }).catch(() => null)
  await setBand($, null)
  await showStatus($)
  return filled?.isFilled
    ? `The prompt is back in the box. Press Enter to run it ${back}.`
    : `Could not fill the prompt box. Send the prompt again and it runs ${back}.`
}

function retry($: EngineInterface) {
  return runAsIs($, 'lower', 'Nothing to retry: the last prompt was not lowered automatically.')
}
function runOnCurrent($: EngineInterface) {
  return runAsIs($, 'route', 'Nothing to run again: the last prompt was not handed off or run on another model.')
}

async function clearSession($: EngineInterface) {
  const level = await sessionEffort($)
  await $.state.set({ plugin: 'rightsize', key: 'sessionEffort' }, null)
  await setBand($, null)
  await showStatus($)
  return level ? `Cleared the session switch to ${level}.` : 'No session switch was set.'
}

// 👍 or 👎 on a hand-off or a lowering: one line in the run log, read back on this machine only.
async function giveFeedback($: EngineInterface, ref: string, value: 'up' | 'down') {
  if (ratedRuns.has(ref)) return
  ratedRuns.add(ref)
  await appendRun($, { at: new Date().toISOString(), kind: 'feedback', session: sessionId, ref, value })
  const band = (await $.state.get(BAND).catch(() => undefined))?.value
  if (band?.rate === ref) {
    const { rate: droppedRate, ...rest } = band
    await setBand($, rest)
  }
  $.ui.toast('Rightsize: thanks — this tunes its choices on this machine.')
}

// 👍 and 👎 are for the result in front of the person: their next prompt takes them off the band.
async function dropRate($: EngineInterface) {
  const band = (await $.state.get(BAND).catch(() => undefined))?.value
  if (!band?.rate) return
  const { rate: droppedRate, ...rest } = band
  await setBand($, rest)
}

async function chooseBandMode($: EngineInterface) {
  const v = await pick($, qBand)
  if (v === undefined) return
  await setBandMode($, v)
  await putConfig($, 'band', v)
}

type MenuChoice = { rule: string } | { cold: string } | { tip: string } | { cache: true } | { mode: true } | { rate: 'up' | 'down' }

/**
 * The cache row cut to `room` cells, as the terminal narrows: the cost of replying now goes first, then the bar. The minutes,
 * the cold time and the cold cost always stay. Rows of other shapes are left as they are.
 */
export function fitCacheRow(text: string, room: number) {
  const len = (t: string) => [...t].length
  let t = text
  if (len(t) > room) t = t.replace(/now \S+ · /, '')
  if (len(t) > room) t = t.replace(/^[▰▱]+ /, '')
  return t
}

/** A cache choice's label in the ⋯ menu: under a Why? header, the cache's own Why? says what it explains. */
export const menuLabel = (label: string, whyHeader: boolean) => (whyHeader && label === 'Why?' ? 'Why this cache tip?' : label)

/** The ⋯ menu's first line, text and not an action: `Why: one function lookup (confidence low, 12 of your tasks, 4% missed; Lowering rule; the default decided). `. Empty when the band has no reason or confidence. */
export function menuWhy(band: Pick<Band, 'why' | 'sure' | 'rule' | 'decidedBy'>) {
  if (!band.why && !band.sure && !band.decidedBy) return ''
  const why = (band.why ?? 'no reason given').trim().replace(/[.\s]+$/, '')
  // "confidence low, 12 of your tasks, 4% missed" → "Low confidence · 12 tasks · 4% missed"
  const sure = band.sure?.match(/^confidence (\w+)(?:, (.*))?$/)
  const sureParts = sure ? [`${sure[1]![0]!.toUpperCase()}${sure[1]!.slice(1)} confidence`, ...(sure[2] ?? '').split(', ').filter(Boolean).map(x => x.replace(/ of your tasks$/, ' tasks'))] : band.sure ? [band.sure] : []
  const decided = band.decidedBy?.replace(/^the default decided$/, 'default').replace(/ decided$/, '')
  const parts = [...sureParts, band.rule ? `${RULE_NAME[band.rule]} rule` : '', decided ?? ''].filter(Boolean)
  return `${why[0]!.toUpperCase()}${why.slice(1)}.\n${parts.length ? `${parts.join(' · ')}\n` : ''}`
}

const MENU_NOTE = 'Dollar amounts on a subscription are API-equivalent: what the same use would cost on the API.'

// The ⋯ menu: this band's rule options, the tip's Stop suggesting, the offer's other cache choices, and the band setting.
// Dismissed: nothing changes. $.ui.ask takes 4 options at most, so when the list is longer the cache choices go one level down.
async function bandMenu($: EngineInterface, band: Band) {
  const rule = band.rule
  const have = rule ? (await choices($))[rule] : undefined
  // The marks come first on a result band (they are what the band is for), then the rules, the cache choices and the band setting.
  const own: (readonly [string, MenuChoice])[] = []
  if (band.rate) own.push(['👍 Right call', { rate: 'up' }], ['👎 Wrong call', { rate: 'down' }])
  if (rule) for (const [value, label] of RULES[rule]) if (value !== have) own.push([label, { rule: value }])
  if (band.tip) own.push(['Stop suggesting', { tip: band.tip }])
  const whyHeader = menuWhy(band) !== ''
  const cache: (readonly [string, MenuChoice])[] = (band.coldMore ?? []).map(c => [menuLabel(c.label, whyHeader), { cold: c.id }])
  const mode: readonly [string, MenuChoice] = ['When the band shows…', { mode: true }]
  const all = [...own, ...cache, mode]
  const why = menuWhy(band)
  const header = why ? 'Why?' : 'Options'
  const question = `${why}${band.detail ? `${band.detail} ` : ''}${why ? '' : 'Options for this band. '}${billing === 'api' ? '' : MENU_NOTE}`
  // $.ui.ask takes 4 options at most: a longer list is paged, three at a time with More….
  const v = await pickFrom($, { header, question, options: all }, header, 'More options')
  if (!v) return
  if ('rule' in v && rule) await setRule($, rule, v.rule)
  else if ('rate' in v && band.rate) await giveFeedback($, band.rate, v.rate)
  else if ('tip' in v) await stopStartTips($)
  else if ('cold' in v) await pressCold($, v.cold)
  else if ('mode' in v) await chooseBandMode($)
}

/** "Ran 2 of Claude's subagents on Haiku (low) instead of Opus." */
export function resizedText(xs: readonly Resized[]) {
  const to = [...new Set(xs.map(x => `${TIER_NAME[x.tier]} (${x.level})`))].join(' and ')
  const from = [...new Set(xs.map(x => TIER_NAME[x.from]))].join(' and ')
  const n = xs.length === 1 ? "Claude's subagent" : `${xs.length} of Claude's subagents`
  return `Ran ${n} on ${to} instead of ${from}.`
}

/** The hand-off's result line. `short`, for the band: on a subscription the share only, as the ⋯ menu gives the dollars. */
export function report(run: Pick<Run, 'tier' | 'stay'> & { delegate: NonNullable<Run['delegate']> }, actual: number, mode: 'api' | 'subscription', short = false) {
  const to = TIER_NAME[run.delegate.tier]
  const cur = TIER_NAME[run.tier]
  if (mode === 'subscription') return `rightsize: Sent to ${to}. ${usageVs(actual, run.stay, cur)}${short ? '' : ` (${money(actual)} vs ${money(run.stay)})`}.`
  const x = actual / Math.max(run.stay, 1e-9)
  const diff = actual <= run.stay ? `~${Math.round((1 - x) * 100)}% saved` : `~${x.toFixed(1)}x the cost`
  return `rightsize: Sent to ${to}. ${money(actual)} vs ~${money(run.stay)} on ${cur} (${diff}).`
}

const round = (n: number) => Number(n.toFixed(5))

function windows(limits: readonly { kind: string; percentUsed: number }[] | undefined): Windows | undefined {
  if (!limits?.length) return undefined
  return Object.fromEntries(limits.map(l => [l.kind, l.percentUsed]))
}

/** The smallest memory file the fixed-context log names. */
const FILE_MIN = 500

/** What every request carries that the person can trim and rightsize can't: MCP tools, memory files, agents, skills and commands, and what SessionStart hooks added. */
async function fixedContext($: EngineInterface) {
  const b = (await $.session.usage({ breakdown: 'summary' }).catch(() => undefined))?.context.breakdown
  if (!b) return undefined
  const sum = (xs: readonly { tokens: number }[]) => xs.reduce((n, x) => n + x.tokens, 0)
  const loaded = b.mcpTools.filter(t => t.isLoaded)
  const byServer = new Map<string, number>()
  for (const t of loaded) byServer.set(t.serverName, (byServer.get(t.serverName) ?? 0) + t.tokens)
  const mcp = sum(loaded)
  const memory = sum(b.memoryFiles)
  const agents = sum(b.agents)
  const skills = (b.skills?.tokens ?? 0) + (b.slashCommands?.tokens ?? 0)
  const hooks = await startHookTokens($)
  const servers = Object.fromEntries([...byServer.entries()].sort((a, c) => c[1] - a[1]).slice(0, 3))
  // The memory files worth naming, largest first. Two with the same name are told apart by their type (Project, User).
  const big = b.memoryFiles.filter(f => f.tokens >= FILE_MIN).sort((x, y) => y.tokens - x.tokens).slice(0, 3)
  const base = (f: { path: string }) => f.path.split('/').pop() || f.path
  const files = Object.fromEntries(big.map(f => [big.filter(o => base(o) === base(f)).length > 1 ? `${base(f)} (${f.type})` : base(f), f.tokens]))
  // `startHooks`, not the older `hooks`: that key was always 0 (its hook never ran), so a line with only `hooks` was not measured.
  return { tokens: mcp + memory + agents + skills + (hooks ?? 0), mcp, memory, agents, skills, ...(hooks === undefined ? {} : { startHooks: hooks }), ...(big.length ? { files } : {}), servers }
}

/** A turn's output, summed over its responses (see `splitOutput`); text is what is left of the tokens and the cost. */
type OutputTotals = { tokens: number; thinking: number; code: number; cost: number; thinkingCost: number; codeCost: number; requestCost: number }

/** The run line's output fields: tokens as whole numbers, costs and the share to 5 places. */
function outputFields(o: OutputTotals) {
  return {
    outputTokens: Math.round(o.tokens),
    thinkingTokens: Math.round(o.thinking),
    toolInputTokens: Math.round(o.code),
    outputCost: round(o.cost),
    thinkingCost: round(o.thinkingCost),
    toolInputCost: round(o.codeCost),
    requestCost: round(o.requestCost),
    outputShare: round(o.cost / o.requestCost),
  }
}

function addOutput(run: Run, split: OutputSplit, requestCost: number) {
  const o = run.out
  o.tokens += split.tokens
  o.thinking += split.thinking
  o.code += split.code
  o.cost += split.cost
  o.thinkingCost += split.thinkingCost
  o.codeCost += split.codeCost
  o.requestCost += requestCost
}

/** The 'auto' line of a turn the person did not type: its prompt origin (and, for a scheduled trigger, the hook's source), its size and cost. */
async function finishAuto($: EngineInterface, turnId: string, aborted: boolean) {
  const a = autoTurns.get(turnId)
  if (!a) return
  autoTurns.delete(turnId)
  const end = (await usageNow($))?.cost?.usd
  const cost = end === undefined || a.ledgerStart === undefined ? 0 : end - a.ledgerStart
  const source = a.origin === 'scheduled-trigger' ? [...promptSources].reverse().find(x => x.text === a.text)?.source : undefined
  await appendRun($, {
    at: new Date().toISOString(),
    kind: 'auto',
    session: sessionId,
    turnId,
    origin: a.origin,
    ...(source ? { source } : {}),
    context: lastContext,
    ...(cost > 0 ? { cost: round(cost) } : {}),
    aborted,
  } as RunLine).catch(err => log($, `auto line failed: ${err instanceof Error ? err.message : String(err)}`))
}

async function finish($: EngineInterface, run: Run, aborted: boolean, durationMs: number) {
  const r = run.rating
  const delegated = run.delegate !== undefined && run.delegated
  const tests = testsOutcome(run.signals) ?? run.subAgents.map(id => watches.get(id)).map(w => (w ? testsOutcome(w.signals) : undefined)).find(t => t !== undefined)
  await noteTests($, run.task, tests)
  const tokens = run.mainCost + run.subCost
  // The ledger prices each response as /cost does, with the cache TTL it was really
  // written at; a background agent from an earlier turn finishing now counts in it too.
  const u = await usageNow($)
  const end = run.ledgerStart === undefined ? undefined : u?.cost?.usd
  const ledger = end === undefined || run.ledgerStart === undefined ? 0 : end - run.ledgerStart - run.sideCost
  const actual = ledger > 0 ? ledger : tokens
  // A workflow's agents say nothing about one route's estimate, in this turn or the ones after it.
  if (!aborted && actual > 0 && !workflowSeen) {
    if (delegated && run.delegate && run.rawDelegate) {
      const sample = ratioSample(actual, run.rawDelegate)
      for (const key of delegateKeys(r.type, run.delegate.tier, run.delegate.level)) teach(key, sample, { actual, estimated: run.rawDelegate })
      // A hand-off the learned exponent would have stopped is scored against its real cost. It teaches g nothing.
      if (run.handedOff) unsavedSteps.push({ steps: r.steps, actual, taken: run.takenDelegate ?? 0, stepExpUsed: run.stepExp, g: run.learnG ?? stepState.g, handedOff: run.handedOff })
    }
    // A turn that stepped back up, or was raised mid-turn, ran at more than one
    // level, so its cost says nothing about one level's estimate: it teaches nothing.
    else if (!run.delegate && !run.steppedUp && !run.escalations.length) {
      // A switched turn teaches the switched model's keys, with the one cache write the switch costs taken out.
      const written = run.switchTo ? (run.context * atPrompt(prices[run.switchTo.tier], run.context).cacheWrite) / 1e6 : 0
      const spent = Math.max(0, actual - run.missCost - written)
      const sample = ratioSample(spent, run.rawMain)
      const keys = mainKeys(r.type, run.switchTo?.tier ?? run.tier, run.ranAt)
      // The step exponent learns from what the estimate would have been with no shrink: calibrated, then the shrink taken back out.
      // Scored with the same run: what the estimate was, and how close it would have been with the learned exponent.
      unsavedSteps.push({
        steps: r.steps,
        actual: spent,
        taken: run.takenMain,
        stepExpUsed: run.stepExp,
        g: run.learnG ?? stepState.g,
        estimated: (run.rawMain * routeFactor(cal, keys)) / Math.max(1, r.steps) ** run.stepExp,
      })
      for (const key of keys) teach(key, sample, { actual: spent, estimated: run.rawMain })
    }
    await saveCal($)
  }
  // Every rated turn is logged, changed or not and stopped or not, for /rightsize report.
  if (actual > 0 || run.overhead > 0) {
    const fixed = await fixedContext($)
    const now = await $.clock.now()
    const helpers = [...watches].filter(([, w]) => w.run === run.id).map(([agent, w]) => ({ agent, kind: w.kind, ...helperLine(w, now) }))
    const stored = await $.state.get(RETRIES).catch(() => undefined)
    const retries = usedOf(stored?.value, run.task)
    const line: RunLine & Record<string, unknown> = {
      at: new Date().toISOString(),
      kind: 'run',
      id: run.id,
      session: sessionId,
      task: run.task,
      ...(run.turnId ? { turnId: run.turnId } : {}),
      // Typed while another turn was running, and waited for its own.
      ...(run.during !== undefined ? { queued: true } : {}),
      type: r.type,
      // The first 40 characters of the prompt, secrets and emails removed (P-92, ADR 0104): the report names tasks by it.
      ...(safeStart(run.text) ? { promptStart: safeStart(run.text) } : {}),
      continues: r.continues === true,
      // What field the request is in, as the rater said it (P-96): logged only, read by no routing, estimate or report.
      ...(r.domain ? { domain: r.domain } : {}),
      ...(run.ratedType ? { ratedType: run.ratedType } : {}),
      ...(run.unsure ? { unsure: run.unsure } : {}),
      ...(run.unsureTry ? { unsureTry: run.unsureTry, ...(run.unsureKey ? { unsureKey: run.unsureKey } : {}) } : {}),
      route: delegated ? `delegate:${run.delegate?.tier}` : 'main',
      tier: run.tier,
      // The model its route ran on (P-77): a hand-down's helper, a switched turn's model, else the main chat's.
      model: (delegated ? run.helperModel : undefined) ?? currentVersion(versions, (delegated ? run.delegate?.tier : undefined) ?? run.switchTo?.tier ?? run.tier),
      level: run.steppedUp ? run.normal : (run.level ?? run.normal),
      // The session's own level and size: what the starting-point check replays from.
      normal: run.normal,
      context: run.context,
      // The conversation's size at the turn's end: with `context`, what the turn added to the cache (the cache-life check, P-16).
      ...(lastContext > 0 ? { contextEnd: lastContext } : {}),
      fit: r.fit,
      // The rater's guesses behind the estimate, to tell a bad guess from a bad cost model.
      read: r.read,
      write: r.write,
      steps: r.steps,
      ...(delegated ? { subLevel: run.subLevel ?? null } : {}),
      ...(run.resized.length ? { resized: run.resized } : {}),
      ...(run.tie ? { tie: run.tie } : {}),
      ...(run.rule ? { rule: run.rule } : {}),
      ...(run.learning ? { learning: run.learning } : {}),
      ...(run.switchTo ? { switched: run.switchTo.tier, switchedLevel: run.switchTo.level } : {}),
      ...(run.pace.mode !== 'normal' ? { pace: { ...run.pace, ...(run.pace.pace === undefined ? {} : { pace: Number(run.pace.pace.toFixed(2)) }) } } : {}),
      auto: run.auto,
      steppedUp: run.steppedUp,
      ...(run.steppedUpBy ? { steppedUpBy: run.steppedUpBy } : {}),
      ...(run.stepUpCause ? { stepUpCause: run.stepUpCause } : {}),
      ...(run.escalations.length ? { escalations: run.escalations } : {}),
      estimate: Number((delegated ? (run.rawDelegate ?? 0) : run.rawMain).toFixed(5)),
      actual: round(actual),
      measured: ledger > 0 ? 'ledger' : 'tokens',
      tokens: round(tokens),
      stay: round(run.stay),
      // Before calibration (P-21): `stay` and `taken` are calibrated, `estimate` is the raw estimate of the route taken.
      stayRaw: round(run.rawStay),
      taken: round(delegated ? (run.takenDelegate ?? run.takenMain) : run.takenMain),
      change: run.change,
      offered: run.offered,
      ...(run.would ? { would: run.would, wouldTaken: round(run.wouldTaken ?? 0) } : {}),
      // The objective outcome: how the last test run ended, in the main chat, else in one of the turn's helpers.
      ...(tests ? { tests } : {}),
      aborted,
      ...(run.rater ? { rater: run.rater } : {}),
      overhead: round(run.overhead),
      ...(run.ratingMs !== undefined ? { ratingMs: Math.round(run.ratingMs) } : {}),
      // When the prompt was submitted (before its rating); `at` is when its turn ended.
      submittedAt: new Date(run.submittedAt).toISOString(),
      missCost: round(run.missCost),
      agentCalls: run.agentCalls,
      ...(run.approvalSteps ? { approvalSteps: run.approvalSteps } : {}),
      ...(run.blocked ? { blocked: run.blocked } : {}),
      ...(helpers.length ? { helpers } : {}),
      ...(retries > 0 ? { retries } : {}),
      requests: run.requests,
      ...(run.reestimate ? { reestimate: run.reestimate } : {}),
      // Fast mode's part of the main chat's cost (P-29): on a subscription, paid from usage credits.
      ...(run.fastCost ? { fast: round(run.fastCost) } : {}),
      // What the output was made of (P-22): only when the turn's responses reported usage, else the line carries no split.
      ...(run.out.requestCost > 0 ? outputFields(run.out) : {}),
      // Each request reads the fixed context from the cache, at least.
      ...(fixed ? { fixed: { ...fixed, cost: round((run.requests * fixed.tokens * atPrompt(prices[run.switchTo?.tier ?? run.tier], run.context).cacheRead) / 1e6) } } : {}),
      ...(run.workflows ? { workflows: run.workflows } : {}),
      ...(workflowSeen ? { afterWorkflow: true } : {}),
      durationMs,
      ...(run.before ? { before: run.before } : {}),
      ...(windows(u?.rateLimits) ? { after: windows(u?.rateLimits) } : {}),
    }
    await appendRun($, line)
  }
  // The task cost line (P-93): at the last turn of a typed prompt, never while another turn runs or waits, never for a stopped turn.
  const costLine = await taskCostLineFor($, run.task, aborted)
  let costJoined = false
  if (run.delegate && (!delegated || !aborted)) {
    const cost = `${money(actual)}${billing === 'subscription' ? ' API-equivalent' : ''}`
    const text = !delegated && run.approvalSteps
      ? `rightsize: Claude kept this in the main chat for steps only you can approve (push, publish, deploy, send); it ran on ${TIER_NAME[run.tier]} (${cost}).`
      : !delegated
      ? `rightsize: Claude did not hand this to a ${TIER_NAME[run.delegate.tier]} subagent; it ran on ${TIER_NAME[run.tier]} (${cost}).`
      : costLine
      ? `rightsize: Sent to ${TIER_NAME[run.delegate.tier]}. ${costLine}`
      : report({ tier: run.tier, stay: run.stay, delegate: run.delegate }, actual, billing, bandMode !== 'off')
    // A hand-off's result row is line 1 as at prompt time, and the cost line under it; the estimate is in the ⋯ menu.
    costJoined = delegated
    // Claude kept the work in the main chat: it ran as typed, so there is nothing to redo on the session's model.
    if (!delegated && lastAuto?.id === run.id) lastAuto = null
    const detail = { detail: billing === 'subscription' ? `${money(actual)} vs ${money(run.stay)} on ${TIER_NAME[run.tier]}, API-equivalent.` : `${money(actual)} vs ~${money(run.stay)} on ${TIER_NAME[run.tier]}.` }
    const said = delegated ? bandFor(run, {}, { kind: 'none', why: '' }) : undefined
    // The band shows the result in place of a transcript line; with the band off, the line stays.
    if (bandMode === 'off') $.ui.log(text)
    else if (said) await setBand($, { ...said, ...(run.decidedBy ? { decidedBy: run.decidedBy } : {}), ...(costLine ? { line2: costLine } : {}), rate: run.id, ...detail })
    else await setBand($, { text: text.replace(/^rightsize: /, ''), acted: true, rule: run.delegate.dir })
  }
  if (run.resized.length && bandMode !== 'off') {
    const text = resizedText(run.resized)
    const band = (await $.state.get(BAND).catch(() => undefined))?.value
    await setBand($, band?.acted ? { ...band, text: withNote(band.text, text) } : { text, acted: true })
  }
  if (costLine && !costJoined) await joinCostLine($, costLine)
  await showStatus($)
}

/** The task cost line for the task of the turn that just ended, or undefined: setting off, Band Never, a stopped turn, another prompt waiting, or no line due. */
async function taskCostLineFor($: EngineInterface, task: string, aborted: boolean) {
  if (!taskCostOn || bandMode === 'off' || aborted || mainBusy || pending.length > 0) return undefined
  return taskCostLine(runLog, task, billing === 'subscription', billing === 'subscription' ? await windowPerDollar($) : undefined)
}

/** Puts the cost line on the Prompt row: after its text when the row shows, else a row of its own (it goes with the next prompt, like the undo). */
async function joinCostLine($: EngineInterface, line: string) {
  const band = (await $.state.get(BAND).catch(() => undefined))?.value
  const shown = !!band && (band.acted || !!band.skipped || bandMode === 'always')
  // A row that says what rightsize did or kept gets the line under it; the plain "fits" row (and no row) says it on one line.
  const under = shown && !!band?.text && (band.acted || !!band.skipped)
  const lead = shown && band?.text && !under ? `${band.text} ` : ''
  await setBand($, under ? { ...band, line2: line, acted: true } : { ...(band ?? {}), text: `${lead}${line}`, acted: true })
}

// The turn is struggling: one level up for the rest of it (never above Highest effort), the way Raise when stuck says:
// follow Raising (the default: the Raising rule decides), ask me, or raise automatically. A rule that is not automatic asks
// mid-turn. Each sign is weighed once, raised or not, so a "Keep" is not asked again for the same sign.
// A window nearly used up skips the raise only while no rule of yours decides it.
async function escalate($: EngineInterface, run: Run, sign: Struggle, from: Level | undefined, step: number) {
  run.signals = { ...run.signals, fired: [...run.signals.fired, sign.kind] }
  const cur = run.raisedTo ?? from
  const to = cur ? oneUp(cur, ceiling) : undefined
  if (!cur || !to) return
  const { rule, set } = await stuckRule($)
  if (paceNow.mode === 'max' && !set) {
    await log($, `mid-turn raise to ${to} skipped (${sign.why}): the usage window is nearly used up`)
    return
  }
  if (rule === 'never') return
  if (rule !== 'auto') {
    const q = qStuck(`Claude looks stuck: ${sign.why.trim().replace(/[.\s]+$/, '')}. Raise effort to ${to}?`)
    // The turn goes on at its effort while the band asks; a Raise applies from its next request, while the turn still runs.
    // A mid-turn question never holds the turn (ADR 0094): where the band cannot draw it (Band off, the mobile app) it is not asked, and the safe default stands.
    if (!(await bandCanAsk($))) {
      await log($, `Stuck not asked (the band cannot show it): the turn goes on at ${cur}`)
      return
    }
    if (onBand('Stuck')) return
    const offer = await offerOf($, 'stuck')
    return askBand($, { ...withOffer(q, offer), ifNone: `the turn goes on at ${cur}` }, 'turn', true, { kind: 'stuck', run, cur, to, sign, step, ...(offer ? { offer } : {}) })
  }
  await raiseRun($, run, cur, to, sign, step)
}

/** A Stuck answer: raise for this turn ('yes') or keep going ('no'). The third button's answers come with it (`Offered`). */
type StuckAnswer = 'yes' | 'no'

/** The Stuck question for the main chat (ADR 0094): the reason, and two answers, the raise first. It never holds the turn. */
const qStuck = (question: string): Question<StuckAnswer> => ({
  header: 'Stuck',
  question,
  options: [
    ['Raise effort', 'yes'],
    ['Keep going', 'no'],
  ],
})

/** A stuck helper's two answers: finish its work on the session's model, or give it one more try (one of its retries, at one level up). */
type HelperAnswer = 'finish' | 'retry'
const qHelperStuck = (w: Watch, main: string, why: string): Question<HelperAnswer> => ({
  header: 'Stuck',
  question: `The ${w.tier ? `${TIER_NAME[w.tier]} ` : ''}helper is stuck: ${why.trim().replace(/[.\s]+$/, '')}. Finish on ${main}?`,
  options: [
    [`Finish on ${main}`, 'finish'],
    ['Give it one more try', 'retry'],
  ],
})

/**
 * The rule that decides a stuck raise now, main chat or helper. Raise when stuck's own rule (ask me, raise automatically) decides when
 * it is set; follow Raising leaves it to the Raising rule, else the default. `set`: a rule of yours decides, so a nearly used usage
 * window does not skip the raise.
 */
async function stuckRule($: EngineInterface): Promise<{ rule: Raise; set: boolean }> {
  if (escalation === 'off') return { rule: 'never', set: true }
  if (escalation === 'ask me') return { rule: 'ask', set: true }
  if (escalation === 'raise automatically') return { rule: 'auto', set: true }
  const raise = (await choices($)).raise
  return { rule: raise ?? answers.raise, set: raise !== undefined }
}

async function raiseRun($: EngineInterface, run: Run, cur: Level, to: Level, sign: Struggle, step: number) {
  run.raisedTo = to
  run.escalations.push({ step, from: cur, to, why: sign.why })
  await setBand($, { text: `Effort raised mid-turn: ${cur} → ${to} (${sign.why}).`, acted: true, rule: 'raise' })
  await showStatus($)
  await log($, `raised mid-turn ${cur} → ${to} at step ${step}: ${sign.why}`)
}

// A helper is struggling: only more effort for struggling helps, and only from the task's retry
// budget. Raising decides as it does for the main chat: automatic raises, Never leaves it alone, and
// otherwise the person is asked. On the band the helper goes on at its effort while it asks, and a Raise applies while
// it still runs; in the dialog no answer within Question wait sends the helper back, so a helper does not wait for ever. When no chance or no level is left, it goes back to the
// main chat. Blocked errors are not struggling; a sign with only blocked errors behind it can't be told apart
// from them, so it neither raises nor counts as a miss. Each sign is weighed once, as in escalate().
async function escalateHelper($: EngineInterface, id: string, w: Watch, sign: Struggle) {
  w.signals = { ...w.signals, fired: [...w.signals.fired, sign.kind] }
  if (w.blocked > 0 && !Object.values(w.signals.calls).some(c => c.errors > 0)) {
    await log($, `helper ${id} looks stuck (${sign.why}) but only the environment failed: can't tell, no raise`)
    return
  }
  const { rule, set } = await stuckRule($)
  if (rule === 'never') return
  if (paceNow.mode === 'max' && !set) {
    await log($, `raise of helper ${id} skipped (${sign.why}): the usage window is nearly used up`)
    return
  }
  const cur = w.raisedTo ?? w.level
  const to = oneUp(cur, ceiling)
  let why = ''
  const stored = to ? await $.state.get(RETRIES).catch(() => undefined) : undefined
  const usedNow = usedOf(stored?.value, w.task, id)
  if (!to) why = `${cur} is as high as it goes`
  // No chance left: nothing to ask about.
  else if (usedNow >= chances) why = 'it has no retry left'
  else if (rule !== 'auto') {
    const main = TIER_NAME[(await situation($)).tier]
    const q = qHelperStuck(w, main, sign.why)
    // Never held (ADR 0094): where the band cannot draw it the question is not asked, and the helper goes on at its effort, as with no answer.
    if (!(await bandCanAsk($))) {
      await log($, `helper ${id} struggling (${sign.why}): Stuck not asked (the band cannot show it), goes on at ${cur}`)
      return
    }
    if (onBand('Stuck')) return
    return askBand($, { ...q, ifNone: `it goes on at ${cur}` }, 'turn', true, { kind: 'helper', id, w, cur, to, sign, main })
  }
  if (to && !why && !(await useChance($, w.task, id))) why = 'it has no retry left'
  if (to && !why) return raiseHelper($, id, w, cur, to, sign)
  return returnHelper($, id, w, sign, why)
}

/** The helper stops and its work goes back to the main chat: its next tool calls are refused. */
async function returnHelper($: EngineInterface, id: string, w: Watch, sign: Struggle, why: string) {
  w.returned = true
  w.stall = 'struggling'
  await setBand($, { text: `Helper stopped and sent back to the main chat: ${sign.why}, and ${why}.`, acted: true })
  await log($, `returned helper ${id} to the main chat at step ${w.steps}: ${sign.why}, and ${why}`)
}

async function raiseHelper($: EngineInterface, id: string, w: Watch, cur: Level, to: Level, sign: Struggle) {
  w.raisedTo = to
  w.raises.push({ step: w.steps, from: cur, to, why: sign.why })
  w.stall = 'struggling'
  await setBand($, { text: `Helper effort raised: ${cur} → ${to} (${sign.why}).`, acted: true, rule: 'raise' })
  await log($, `raised helper ${id} ${cur} → ${to} at step ${w.steps}: ${sign.why}`)
}

// ---- Idle resume -------------------------------------------------------------

/** Each recent session's last turn, so a resume days later knows how long it sat. */
const LAST_TURNS = 'lastTurns'
type LastTurn = { at: number; context: number; /** The main chat's model tier when the turn ended: a reopened chat may not report its model at its start. */ tier?: Tier }

async function lastTurns($: EngineInterface): Promise<Record<string, LastTurn>> {
  const v = await $.store.get(LAST_TURNS).catch(() => undefined)
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, LastTurn>) : {}
}

/** True while the band shows rightsize's compact advice: the size warning, the usage-limit advice or the keep-warm offer. The plain Cache timer row (always Compact Now) does not count. */
async function compactAdvised($: EngineInterface): Promise<boolean> {
  if (coldTurn?.offer) return true
  const band = (await $.state.get(BAND).catch(() => undefined))?.value
  return !!band?.cold?.some(b => b.id === SIZE_COMPACT || b.id === LIMIT_COMPACT)
}

/** A compact ran (P-85): close the one before it, and start measuring this one. Its cost is what the session's ledger grew by. */
async function trackCompact($: EngineInterface, trigger: string, tokensBefore: number | undefined, ledgerBefore: number | undefined) {
  if (compactTrack) await logCompact($, compactTrack, 'next compact')
  const ledgerAfter = (await usageNow($))?.cost?.usd
  const cost = typeof ledgerBefore === 'number' && typeof ledgerAfter === 'number' && ledgerAfter > ledgerBefore ? ledgerAfter - ledgerBefore : undefined
  // rightsize's own compact may run as a /compact command (trigger 'manual'): the source its button set still wins. The person's own /compact is 'manual', or 'tip' while the cold tip walks them through it.
  const source: CompactSource = trigger === 'auto' ? 'auto' : (nextCompactSource ?? (trigger === 'manual' ? (coldTip ? 'tip' : (await compactAdvised($)) ? 'advised' : 'manual') : 'button'))
  nextCompactSource = null
  const now = await $.clock.now()
  const tier = tierOf(lastReqModel ?? mainModel) ?? 'opus'
  compactTrack = startCompact({ id: `${sessionId || 'session'}-${now}-${++compactSeq}`, at: now, source, tier, before: tokensBefore ?? lastContext, ...(cost !== undefined ? { cost } : {}), limit: await autoPoint($) })
  await logCompact($, compactTrack)
}

/** When rightsize's own compact last began measuring (P-85), and how many tracks the session.compact hook has started: whichever ran first for one compact wins. */
let pluginCompactAt = 0
let hookCompactStarts = 0
const COMPACT_DEDUP_MS = 10_000

/**
 * Runs one of rightsize's own compacts and, when it went through (no skip, no throw), starts measuring it from here: on Team
 * logins the session.compact hook never runs, and a /compact command never reaches it in every kit. The hook may also fire for the
 * same compact (during the run, or a moment after): the one that started a track first is the only one.
 */
async function measuredCompact($: EngineInterface, run: () => Promise<string | undefined>): Promise<string | undefined> {
  const measure = !off
  const hookStarts = hookCompactStarts
  const tokensBefore = lastContext
  const ledgerBefore = measure ? (await usageNow($))?.cost?.usd : undefined
  const skip = await run()
  if (!measure || off || skip !== undefined) return skip
  try {
    // The hook already started this compact's track while `run` ran: it stands.
    if (hookCompactStarts !== hookStarts) return skip
    pluginCompactAt = await $.clock.now()
    await trackCompact($, 'plugin', tokensBefore, ledgerBefore)
  } catch (err) {
    await log($, `compact measure failed: ${err instanceof Error ? err.message : String(err)}`)
  }
  return skip
}

/** The summary size the estimates use: the median of this machine's logged compacts (P-85), the default until there are 3. */
const summaryNow = () => learnedSummary(loggedSummaries(runLog))

/** Writes the compact's line as it stands (`stop`: counting ends here). The report reads the latest line per compact. */
async function logCompact($: EngineInterface, t: CompactTrack, stop?: CompactStop) {
  const f = finishCompact(t, stop)
  const line: RunLine = {
    at: new Date(await $.clock.now()).toISOString(),
    kind: 'compactSaved',
    session: sessionId,
    compactId: f.id,
    compactSource: f.source,
    tier: f.tier,
    ctxBefore: f.before,
    ...(f.after !== undefined ? { ctxAfter: f.after } : {}),
    cut: f.cut,
    ...(f.cost !== undefined ? { compactCost: round(f.cost) } : {}),
    saved: round(f.saved),
    requests: f.requests,
    ...(f.stop ? { stop: f.stop, startedFresh: f.startedFresh } : {}),
  }
  await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
  runLog.push(line)
}

/** The auto-compact point in tokens: Claude Code's own threshold when the session reports it, else 83.5% of the window. */
async function autoPoint($: EngineInterface) {
  const ctx = (await $.session.usage({ breakdown: 'summary' }).catch(() => undefined))?.context
  const at = ctx?.breakdown?.autoCompactThreshold
  if (typeof at === 'number' && at > 0) return at
  return typeof ctx?.window === 'number' && ctx.window > 0 ? 0.835 * ctx.window : Infinity
}

async function rememberTurn($: EngineInterface) {
  lastTurnAt = await $.clock.now()
  // P-85: the compact's line as it stands at each turn end, so a session that dies keeps its figure.
  if (compactTrack) await logCompact($, compactTrack).catch(() => undefined)
  if (!sessionId) return
  const tier = tierOf(mainModel)
  const all = { ...(await lastTurns($)), [sessionId]: { at: lastTurnAt, context: lastContext, ...(tier ? { tier } : {}) } }
  const recent = Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, 20)
  await $.store.set(LAST_TURNS, Object.fromEntries(recent)).catch(() => undefined)
}

/** The idle gaps of each project (ms from a turn's end to the person's next prompt, at least IDLE_GAP_MIN), the latest 20 per project. */
const IDLE_GAPS = 'idleGaps'

async function idleGaps($: EngineInterface): Promise<number[]> {
  const all = await $.store.get(IDLE_GAPS).catch(() => undefined)
  const v = all && typeof all === 'object' && !Array.isArray(all) ? (all as Record<string, unknown>)[await projectFolder($)] : undefined
  return Array.isArray(v) ? v.filter((n): n is number => typeof n === 'number') : []
}

/** The person's prompt arrived: the time since this session's last turn ended, when it is long enough to be an absence, joins the project's gaps. */
async function recordGap($: EngineInterface) {
  try {
    const last = lastTurnAt || (await lastTurns($))[sessionId]?.at
    if (!last) return
    const gaps = addGap(await idleGaps($), (await $.clock.now()) - last)
    const project = await projectFolder($)
    const all = await $.store.get(IDLE_GAPS).catch(() => undefined)
    const rest = all && typeof all === 'object' && !Array.isArray(all) ? (all as Record<string, unknown>) : {}
    await $.store.set(IDLE_GAPS, { ...rest, [project]: gaps }).catch(() => undefined)
  } catch {
    // A missing gap only makes the estimate rougher.
  }
}

// ---- Idle stretches (P-40, ADR 0072) -------------------------------------------------------------------------------
//
// Every idle stretch is logged as one `idle` run line: opened when a main turn ends, closed by the person's next prompt (kept when
// the gap is at least IDLE_GAP_MIN), by the session's end (`never`), or at a later session's start when the session that
// opened it died (`never`, once it is older than IDLE_CAP). Keep warm's "while it pays" rule reads these lines.

/** Each session's open stretch, in the store: `{ [sessionId]: OpenIdle }`. */
const OPEN_IDLE = 'openIdle'
type OpenIdle = { endedAt: number; hour: number; weekday: number; billing: Billing; ttl: number; context: number; cold: number }

async function openIdle($: EngineInterface): Promise<Record<string, OpenIdle>> {
  const v = await $.store.get(OPEN_IDLE).catch(() => undefined)
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: Record<string, OpenIdle> = {}
  for (const [id, e] of Object.entries(v as Record<string, unknown>)) {
    const o = e as Partial<OpenIdle> | null
    if (o && typeof o === 'object' && typeof o.endedAt === 'number' && Number.isFinite(o.endedAt)) out[id] = o as OpenIdle
  }
  return out
}

/** Opens this session's stretch at a main turn's end (replacing one a turn the person did not type left open). */
async function openStretch($: EngineInterface, context: number, cold: number) {
  if (!sessionId) return
  const endedAt = lastTurnAt || (await $.clock.now())
  const d = new Date(endedAt)
  const entry: OpenIdle = { endedAt, hour: d.getHours(), weekday: d.getDay(), billing, ttl: cacheTtl, context, cold: round(cold) }
  await $.store.set(OPEN_IDLE, { ...(await openIdle($)), [sessionId]: entry }).catch(() => undefined)
}

async function writeStretch($: EngineInterface, session: string, e: OpenIdle, gapMs: number, ended: 'warm' | 'cold' | 'never') {
  const line: RunLine = { at: new Date(await $.clock.now()).toISOString(), kind: 'idle', session, gapMs, ended, hour: e.hour, weekday: e.weekday, billing: e.billing, ttl: e.ttl, context: e.context, cold: e.cold }
  await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
  runLog.push(line)
}

/**
 * Closes this session's open stretch. `return`: the person's prompt came; a gap under IDLE_GAP_MIN is a pause and is dropped;
 * longer, it is `warm` when the cache was refreshed (the turn's end, or the last answered keep-warm request) within its life
 * before the prompt, else `cold`. `end`: the session ended with no return, `never`.
 */
async function closeStretch($: EngineInterface, how: 'return' | 'end') {
  if (how === 'return') returnHint = null
  try {
    if (!sessionId) return
    const all = await openIdle($)
    const e = all[sessionId]
    if (!e) return
    delete all[sessionId]
    await $.store.set(OPEN_IDLE, all).catch(() => undefined)
    const now = await $.clock.now()
    const gap = now - e.endedAt
    if (how === 'end') return await writeStretch($, sessionId, e, gap, 'never')
    if (gap < IDLE_GAP_MIN) return
    const ended = now - Math.max(e.endedAt, lastWarmAt) <= e.ttl ? 'warm' : 'cold'
    await writeStretch($, sessionId, e, gap, ended)
    if (ended === 'cold') await noteColdReturn($, e)
  } catch {
    // A missing line only makes the record thinner.
  }
}

/** A compaction ran since the last turn ended: the return is not to a big cold conversation, so no install hint for it. */
let compactedSince = false
/** The install hint a cold return earned: what a handoff note would have saved. It shows when that turn ends (hintCheck). */
let returnHint: { saved: number } | null = null

/** The person came back to a cold cache (an idle stretch closed as `cold`): remembers what a handoff note would have saved, for the install hint. */
async function noteColdReturn($: EngineInterface, e: OpenIdle) {
  if (off || compactedSince || bandMode === 'off' || !e.context) return
  if ((await whatsnextInstalled($)) !== false) return
  const tier = (await situation($)).tier
  const saved = idleCost(prices[tier], e.context).resend - noteCost(prices[tier], e.context)
  if (saved > 0) returnHint = { saved }
}

/** At a session's start: another session's stretch older than IDLE_CAP belongs to a session that died; it never returned. This session's own entry stays: a resume may still come back to it. */
async function closeDeadStretches($: EngineInterface) {
  try {
    const all = await openIdle($)
    const now = await $.clock.now()
    const dead = Object.entries(all).filter(([id, e]) => id !== sessionId && now - e.endedAt > IDLE_CAP)
    if (!dead.length) return
    for (const [id] of dead) delete all[id]
    await $.store.set(OPEN_IDLE, all).catch(() => undefined)
    for (const [id, e] of dead) await writeStretch($, id, e, now - e.endedAt, 'never')
  } catch {
    // The same.
  }
}

const idleFor = (ms: number) => {
  const m = Math.round(ms / 60_000)
  const n = (v: number, unit: string) => `${v} ${unit}${v === 1 ? '' : 's'}`
  return m < 120 ? n(m, 'minute') : m < 48 * 60 ? n(Math.round(m / 60), 'hour') : n(Math.round(m / 1440), 'day')
}

/** A subscriber's 5-hour window used per API-equivalent dollar over the last 30 days of runs, as a range; undefined until runs show it. */
async function windowPerDollar($: EngineInterface) {
  const now = await $.clock.now()
  const lines = await readRuns($)
  return windowRates(lines.filter(l => now - Date.parse(l.at) <= 30 * 24 * 60 * 60_000 && Date.parse(l.at) >= measureFrom), 'five_hour')
}

/** "about $0.16" on the API; on a subscription, "~0.8–1.6% of your 5-hour window ($0.16 API-equivalent)" once runs show the rate. */
function usageCostText(d: number, rates: Awaited<ReturnType<typeof windowPerDollar>>) {
  return billing === 'api' ? `about ${money(d)}` : windowCostText(d, rates)
}

/** What coming back cold costs, for the band's offer: "about $1.10" on the API; on a subscription "~2%" once runs show the rate, else the dollars, labelled. */
/** What replying now, on a warm cache, costs: one read of the conversation, in the cold cost's words. */
const warmCostText = (c: Pick<ColdTurn, 'tier' | 'context'>, rates: Awaited<ReturnType<typeof windowPerDollar>>) => coldCostText(pingCost(prices[c.tier], c.context), rates).replace(/^~under /, '<').replace(/ API-eq\.$/, '')  // the cold cost beside it carries the label

function coldCostText(d: number, rates: Awaited<ReturnType<typeof windowPerDollar>>) {
  if (billing === 'api') return `~${money(d)}`
  return rates === undefined ? `~${money(d)} API-eq.` : bandShareShort(shareOf(d, rates))
}

// After the cache expired, the next request writes the whole conversation again. Past
// 200K tokens Claude Code compacts an idle session before the cache expires, so this is
// for sessions under that. The prompt is never held: the band notes the cost (as a share of
// the 5-hour window on a subscription) beside what rightsize did with the prompt, and what
// /compact would have cost, so the person knows for next time.
async function noteIdle($: EngineInterface) {
  idleNote = ''
  if (cacheOn && !compactedAway) await detectCompact($)
  // Claude compacted the session while it was idle: the cache did not simply go cold, the conversation is small now.
  if (compactedAway) {
    idleNote = compactedAway.after === undefined ? '' : compactedText({ before: compactedAway.before, after: compactedAway.after, ...(compactedAway.handoff ? { handoff: compactedAway.handoff } : {}) })
    compactedAway.shown = idleNote !== ''
    idleWarnedFor = lastTurnAt
    return
  }
  if (!cacheOn || idleWarning === null || billingBy === null) return
  const last: LastTurn | undefined = lastTurnAt ? { at: lastTurnAt, context: lastContext } : (await lastTurns($))[sessionId]
  if (!last || last.at === idleWarnedFor) return
  // Keep-warm requests refreshed the cache after the turn ended: it went cold an hour after the last of them.
  const idle = (await $.clock.now()) - Math.max(last.at, lastWarmAt)
  const context = lastContext || last.context
  if (idle < cacheTtl || !context) return
  const s = await situation($)
  const c = idleCost(prices[s.tier], context, summaryNow())
  if (c.resend < idleWarning) return
  idleWarnedFor = last.at
  const rates = billing === 'subscription' ? await windowPerDollar($) : undefined
  // One figure only (P-84): the share on a subscription once runs show the rate, else dollars. The /compact hindsight is in the log.
  idleNote = `Cache was cold: this prompt cost ${billing !== 'api' && rates ? oneShareText(shareOf(c.resend, rates)) : `~${money(c.resend)}`} more.`
  await log($, `idle ${idleFor(idle)} with ${context} tokens: noted on the band (${money(c.resend)} to write again; /compact first would have cost ${money(c.compact)})`)
}

// ---- Claude Code's idle auto-compact (ADR 0019) -------------------------------------------------------------------
//
// With idleCompaction on (the default), Claude Code compacts a session 54 minutes after its last request when the context is
// at or above CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS. Keep-warm pings do not reset that timer and, after the compact, each pays
// for the uncached summary. So above the threshold on a 1-hour cache rightsize sends no pings, makes no offer and compacts
// nothing itself (coldCheck), and it notices the compact when it has happened (the signals below).

const IDLE_COMPACT = { plugin: 'rightsize', key: 'idleCompact' } as const

/** True when Claude Code will compact this session by itself while it sits idle. The result, with the context it was read at, is kept in $.state. */
async function idleCompactNow($: EngineInterface, context: number): Promise<boolean> {
  const idleCompaction = await $.settings.read({ key: 'idleCompaction' }).catch(() => undefined)
  const autoCompactEnabled = await $.settings.read({ key: 'autoCompactEnabled' }).catch(() => undefined)
  const disableAutoCompact = await $.env.get('DISABLE_AUTO_COMPACT').catch(() => undefined)
  const minTokens = await $.env.get('CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS').catch(() => undefined)
  const idle = idleCompactState({ idleCompaction, autoCompactEnabled, disableAutoCompact: typeof disableAutoCompact === 'string' ? disableAutoCompact : undefined, ttl: cacheTtl, context, minTokens: typeof minTokens === 'string' ? minTokens : undefined })
  await $.state.set(IDLE_COMPACT, { on: idle, context, at: await $.clock.now() }).catch(() => undefined)
  return idle
}

/** The conversation is `tokens` now (a compact): the stored size, in memory, in $.state and in the session's last-turn record. */
async function replaceContext($: EngineInterface, tokens: number) {
  lastContext = tokens
  await $.state.set({ plugin: 'rightsize', key: 'context' }, tokens).catch(() => undefined)
  const all = await lastTurns($)
  const had = all[sessionId]
  if (had) await $.store.set(LAST_TURNS, { ...all, [sessionId]: { ...had, context: tokens } }).catch(() => undefined)
}

/** The handoff whatsnext says this session has, as it shows the path; undefined when whatsnext is not there, has none, or the one it has is another session's. */
async function reportedHandoff($: EngineInterface): Promise<string | undefined> {
  if ((await whatsnextInstalled($)) !== true || !/^[A-Za-z0-9_-]+$/.test(sessionId)) return undefined
  const got = await whatsnextRun($, ['compact-instructions', '--session', sessionId, '--json'])
  if ('why' in got || got.run.exitCode !== 0) return undefined
  try {
    const out = JSON.parse(got.run.stdout) as { handoff?: unknown; handoff_exists?: unknown; handoff_foreign?: unknown }
    return out.handoff_exists === true && out.handoff_foreign !== true && typeof out.handoff === 'string' && out.handoff ? out.handoff : undefined
  } catch {
    return undefined
  }
}

/**
 * A compact boundary was seen: Claude compacted the session while it was idle. Pings stop, the cache path is dropped, the stored
 * size is replaced (when the new size is known), and the return is remembered so that it is never counted as a cache miss.
 */
async function noteCompacted($: EngineInterface, before: number, after?: number) {
  await dropCache($, 'Claude compacted the session')
  const handoff = await reportedHandoff($)
  compactedAway = { before, ...(after ? { after } : {}), ...(handoff ? { handoff } : {}), shown: false }
  if (after) await replaceContext($, after)
  await log($, `idle compact: Claude compacted this session while it was idle (${before} to ${after ?? 'an unknown number of'} tokens): keep warm stopped, and the return is not counted as a cache miss${handoff ? `; handoff ${handoff}` : ''}`)
}

/** At the person's prompt: the live context, against the size when the turn ended. A drop after an idle gap of 50 minutes or more, with no /compact, is Claude's idle compact. */
async function detectCompact($: EngineInterface) {
  const last: LastTurn | undefined = lastTurnAt ? { at: lastTurnAt, context: lastContext } : (await lastTurns($))[sessionId]
  if (!last || last.context <= 0) return
  const tokens = (await usageNow($))?.context?.tokens
  if (typeof tokens !== 'number') return
  if (compactBoundary({ gap: (await $.clock.now()) - last.at, before: last.context, after: tokens, manual: manualCompact })) await noteCompacted($, last.context, tokens)
}

/** True when whatsnext's commands or skills are listed (so it is installed and on); false when they are not; undefined when the list cannot be read. */
async function whatsnextInstalled($: EngineInterface): Promise<boolean | undefined> {
  try {
    return (await $.command.list()).some(c => isWhatsnext(c.plugin))
  } catch {
    return undefined
  }
}

// ---- whatsnext's interfaces ---------------------------------------------------------------------------------------
//
// Two, all through whatsnext's own script (`python3 <plugin folder>/skills/whatsnext/scripts/whatsnext.py`):
//  1. Wrap up: submit exactly `wrap up`. Its hook answers it only in a project that went through `whatsnext init`.
//  2. Compaction in an OPEN session (rightsize's): `compact-instructions --session <id> --json` gives `compact_prompt`
//     (`/compact <instructions>`) and `wrap_up_first`. When that is true, submit `wrap up`, wait for the end of its turn,
//     ask again, then submit `compact_prompt` (run through `$.command.run`: a prompt that begins with `/` is refused). Once: the second answer is followed whatever `wrap_up_first` says.

/** whatsnext's script, below its plugin folder. */
const WHATSNEXT_SCRIPT = 'skills/whatsnext/scripts/whatsnext.py'

/** Claude Code's own folder: `CLAUDE_CONFIG_DIR`, else `~/.claude`. */
async function claudeDir($: EngineInterface) {
  return (await $.env.get('CLAUDE_CONFIG_DIR').catch(() => undefined)) || `${home}/.claude`
}

/** The folder whatsnext treats as the project: git's top level from the session's folder, else that folder. Empty when the session's folder is unknown. */
async function projectFolder($: EngineInterface): Promise<string> {
  const cwd = await $.session.cwd().catch(() => '')
  if (!cwd) return ''
  const top = await $.process.run(['git', 'rev-parse', '--show-toplevel'], { cwd }).catch(() => undefined)
  return (top && top.exitCode === 0 ? top.stdout.trim() : '') || cwd
}

/**
 * True when whatsnext says this folder is one of its projects (`project` in `compact-instructions --json`): the owner of
 * `wrap up` says whether `wrap up` will work here. rightsize looks at no whatsnext file itself.
 */
async function whatsnextInitialized($: EngineInterface): Promise<boolean> {
  const got = await whatsnextSteps($)
  return 'steps' in got && got.steps.project
}

/** One whatsnext command: `python3 <plugin folder>/skills/whatsnext/scripts/whatsnext.py <args>` in the project folder. Never throws. */
async function whatsnextRun($: EngineInterface, args: string[]): Promise<{ run: { exitCode: number; stdout: string; stderr: string } } | { why: string }> {
  try {
    const project = await projectFolder($)
    if (!project) return { why: 'the session\'s folder is unknown' }
    const root = await whatsnextRoot($, project)
    if (!root) return { why: 'whatsnext\'s plugin folder was not found in the list of installed plugins' }
    return { run: await $.process.run(['python3', `${root}/${WHATSNEXT_SCRIPT}`, ...args], { cwd: project, timeoutMs: 60_000 }) }
  } catch (err) {
    return { why: `whatsnext could not run (${err instanceof Error ? err.message : String(err)})` }
  }
}

/**
 * whatsnext's plugin folder, from Claude Code's list of installed plugins (`<config>/plugins/installed_plugins.json`: each
 * `name@marketplace` has entries with an `installPath`). The newest entry that has the script wins; an entry installed for
 * another project is passed over. Undefined when there is none: a plugin loaded by `--plugin-dir` is not in the list.
 */
async function whatsnextRoot($: EngineInterface, project: string): Promise<string | undefined> {
  let plugins: unknown
  try {
    plugins = (JSON.parse(await readText($, `${await claudeDir($)}/plugins/installed_plugins.json`)) as { plugins?: unknown }).plugins
  } catch {
    return undefined
  }
  if (!plugins || typeof plugins !== 'object') return undefined
  const found: { path: string; at: number }[] = []
  for (const [key, list] of Object.entries(plugins as Record<string, unknown>)) {
    if (!isWhatsnext(key) || !Array.isArray(list)) continue
    for (const x of list as { installPath?: unknown; projectPath?: unknown; lastUpdated?: unknown }[]) {
      if (typeof x?.installPath !== 'string' || !x.installPath) continue
      if (typeof x.projectPath === 'string' && x.projectPath !== project) continue
      found.push({ path: x.installPath, at: typeof x.lastUpdated === 'string' ? Date.parse(x.lastUpdated) || 0 : 0 })
    }
  }
  for (const f of found.sort((a, b) => b.at - a.at)) if ((await $.fs.exists(`${f.path}/${WHATSNEXT_SCRIPT}`).catch(() => false)) === true) return f.path
  return undefined
}

/** What `compact-instructions --json` says: the prompt that compacts, whether a wrap-up has to come first, and whether this folder is a whatsnext project. */
type WhatsnextSteps = { prompt: string; wrapUpFirst: boolean; project: boolean }

/** Asks whatsnext how to compact this open session: its steps, or why it cannot (not found, an error, an answer that is not JSON). Never throws. */
async function whatsnextSteps($: EngineInterface): Promise<{ steps: WhatsnextSteps } | { why: string }> {
  if (!/^[A-Za-z0-9_-]+$/.test(sessionId)) return { why: 'the session has no usable id' }
  const got = await whatsnextRun($, ['compact-instructions', '--session', sessionId, '--json'])
  if ('why' in got) return got
  const { run } = got
  if (run.exitCode !== 0) return { why: `compact-instructions exited ${run.exitCode}${run.stderr.trim() ? `: ${run.stderr.trim().split('\n')[0]}` : ''}` }
  let out: { compact_prompt?: unknown; wrap_up_first?: unknown; project?: unknown }
  try {
    out = JSON.parse(run.stdout) as typeof out
  } catch {
    return { why: 'compact-instructions did not answer in JSON' }
  }
  if (typeof out?.compact_prompt !== 'string' || !out.compact_prompt.startsWith('/compact ') || typeof out.wrap_up_first !== 'boolean' || typeof out.project !== 'boolean') {
    return { why: 'compact-instructions answered without compact_prompt, wrap_up_first or project' }
  }
  return { steps: { prompt: out.compact_prompt, wrapUpFirst: out.wrap_up_first, project: out.project } }
}

/**
 * What `fresh-instructions --json` says (whatsnext ADR 0025): whether this folder is a whatsnext project, whether a wrap-up has to
 * come first, and every text rightsize uses to start a fresh chat. rightsize holds none of these texts itself.
 */
type WhatsnextFresh = {
  project: boolean
  wrapUpFirst: boolean
  wrapUpPrompt: string
  continuePrompt: string
  terminalCommand: string
  /** `wrap_up_state` (`written` once the note is saved); undefined when whatsnext does not say. */
  wrapUpState?: string
}

/** Asks whatsnext how to start a fresh chat from this open session: its texts, or why it cannot (not installed, an unknown command, an error, an answer that is not JSON). Never throws. */
async function whatsnextFresh($: EngineInterface): Promise<{ fresh: WhatsnextFresh } | { why: string }> {
  if (!/^[A-Za-z0-9_-]+$/.test(sessionId)) return { why: 'the session has no usable id' }
  const got = await whatsnextRun($, ['fresh-instructions', '--session', sessionId, '--json'])
  if ('why' in got) return got
  const { run } = got
  if (run.exitCode !== 0) return { why: `fresh-instructions exited ${run.exitCode}${run.stderr.trim() ? `: ${run.stderr.trim().split('\n')[0]}` : ''}` }
  let out: Record<string, unknown>
  try {
    out = JSON.parse(run.stdout) as typeof out
  } catch {
    return { why: 'fresh-instructions did not answer in JSON' }
  }
  const text = (k: string) => (typeof out?.[k] === 'string' && (out[k] as string).trim() ? (out[k] as string) : undefined)
  const wrapUpPrompt = text('wrap_up_prompt')
  const continuePrompt = text('continue_prompt')
  const terminalCommand = text('terminal_command')
  if (typeof out?.project !== 'boolean' || typeof out.wrap_up_first !== 'boolean' || !wrapUpPrompt || !continuePrompt || !terminalCommand) {
    return { why: 'fresh-instructions answered without every field rightsize needs' }
  }
  return { fresh: { project: out.project, wrapUpFirst: out.wrap_up_first, wrapUpPrompt, continuePrompt, terminalCommand, ...(text('wrap_up_state') ? { wrapUpState: text('wrap_up_state') } : {}) } }
}

/**
 * A compaction that goes through whatsnext: how it ends well (`compacted`; `noFresh` is true when it went ahead without a new
 * handoff), and what compacts instead when whatsnext cannot (`fallback`). `label` starts its log lines.
 */
type WhatsnextCompact = { label: string; compacted: (noFresh?: boolean) => Promise<void>; fallback: () => Promise<void> }
/** whatsnext asked for a wrap-up first and it was submitted: the compaction follows the end of that turn. At most one per compaction. */
let wrapThenCompact: WhatsnextCompact | null = null
/** Main-turn ends since `wrap up` was submitted at which whatsnext still said the handoff was missing. */
let wrapTurns = 0

/** rightsize's own compaction, for when whatsnext is not there or cannot compact: one text for every path. Resolves to the reason when it was skipped. */
async function ownCompact($: EngineInterface): Promise<string | undefined> {
  return measuredCompact($, () => ownCompactRun($))
}

async function ownCompactRun($: EngineInterface): Promise<string | undefined> {
  // In the desktop app and other SDK sessions `$.session.compact` is not available ("not available in a headless (-p / SDK)
  // session yet"): run /compact with the same text the way the person's own would (ADR 0077). Seen as an error or as a skip;
  // any other error or skip stands.
  let refused: string | undefined
  try {
    const skip = (await $.session.compact({ instructions: COMPACT_TEXT })).skip
    if (skip === undefined || !UNAVAILABLE.test(skip)) return skip
    refused = skip
  } catch (err) {
    refused = err instanceof Error ? err.message : String(err)
    if (!UNAVAILABLE.test(refused)) throw err
  }
  await log($, `compact: $.session.compact is not available here (${refused}); running /compact with rightsize's own text instead`)
  await $.command.run({ command: 'compact', args: COMPACT_TEXT })
  return undefined
}

/** How the engine says `$.session.compact` cannot run in this kind of session. */
const UNAVAILABLE = /not available in a headless/i

/** `text` with " no fresh handoff" said when the compaction went ahead without one. */
const withHandoffNote = (text: string, noFresh: boolean | undefined) => (noFresh ? `${text.replace(/\.$/, '')}; ${NO_FRESH_HANDOFF}.` : text)

/** Submits rightsize's own prompt, which its hook lets through unrated. Resolves to the reason when it is refused. */
async function submitOwn($: EngineInterface, text: string): Promise<string | undefined> {
  coldPrompt = text.trim()
  try {
    return (await $.prompt.submit({ text })).drop
  } catch (err) {
    return `error: ${err instanceof Error ? err.message : String(err)}`
  } finally {
    coldPrompt = null
  }
}

async function whatsnextFallback($: EngineInterface, w: WhatsnextCompact, why: string) {
  await log($, `${w.label}: whatsnext could not compact (${why}); compacting with rightsize's own instructions`)
  await w.fallback()
}

/**
 * Submits whatsnext's `compact_prompt` (`/compact <instructions>`). A prompt that begins with `/` is refused by `$.prompt.submit`,
 * so the slash command runs through `$.command.run`, the way the person's own `/compact` would; a failure falls back.
 */
async function submitWhatsnextCompact($: EngineInterface, w: WhatsnextCompact, prompt: string, noFresh?: boolean) {
  try {
    await measuredCompact($, async () => {
      await $.command.run({ command: 'compact', args: prompt.slice('/compact '.length) })
      return undefined
    })
  } catch (err) {
    return whatsnextFallback($, w, `"/compact" could not run: ${err instanceof Error ? err.message : String(err)}`)
  }
  await w.compacted(noFresh)
}

/**
 * Compacts the open session the way whatsnext says. When it wants a handoff first, `wrap up` goes now and the compaction
 * follows a main-turn end at which whatsnext no longer wants one (resumeCompact); otherwise `compact_prompt` goes now. With
 * less than WRAP_HEADROOM tokens left in the window a wrap-up turn could overflow it: no `wrap up`, the compaction goes
 * ahead with the handoff there is, and the band says so. Any failure falls back, and says why.
 */
async function compactWithWhatsnext($: EngineInterface, w: WhatsnextCompact) {
  const got = await whatsnextSteps($)
  if ('why' in got) return whatsnextFallback($, w, got.why)
  if (!got.steps.project) return whatsnextFallback($, w, 'this project has not been through "whatsnext init"')
  if (!got.steps.wrapUpFirst) return submitWhatsnextCompact($, w, got.steps.prompt)
  const ctx = (await usageNow($))?.context
  if (typeof ctx?.window === 'number' && typeof ctx.tokens === 'number' && ctx.window - ctx.tokens < WRAP_HEADROOM) {
    await log($, `${w.label}: ${Math.round(ctx.window - ctx.tokens)} tokens left in the window, under ${WRAP_HEADROOM}: no "${WRAP_UP}"; compacting with the existing handoff`)
    return submitWhatsnextCompact($, w, got.steps.prompt, true)
  }
  wrapThenCompact = w
  wrapTurns = 0
  const drop = await submitOwn($, WRAP_UP)
  if (drop !== undefined) {
    wrapThenCompact = null
    return whatsnextFallback($, w, `"${WRAP_UP}" was refused: ${drop}`)
  }
  await log($, `${w.label}: whatsnext wants a handoff first; submitted "${WRAP_UP}", the compaction follows once whatsnext no longer asks for one`)
  await showCold($, 'Saving a handoff with whatsnext, then compacting.')
}

/**
 * A main turn ended after `wrap up` was submitted (the turn may be a prompt queued ahead of it): ask whatsnext again. Compact
 * only when `wrap_up_first` is false; otherwise wait for the next turn's end, and after WRAP_TURNS of them give up with a band note.
 */
async function resumeCompact($: EngineInterface, w: WhatsnextCompact) {
  const got = await whatsnextSteps($)
  if ('why' in got) return whatsnextFallback($, w, got.why)
  if (got.steps.wrapUpFirst) {
    wrapTurns += 1
    if (wrapTurns < WRAP_TURNS) {
      wrapThenCompact = w
      await log($, `${w.label}: the handoff is not written yet (turn ${wrapTurns} of ${WRAP_TURNS}); waiting for the next turn`)
      return
    }
    wrapTurns = 0
    await log($, `${w.label}: no handoff after ${WRAP_TURNS} turns; not compacting`)
    await showCold($, `whatsnext's handoff was not written after ${WRAP_TURNS} turns, so nothing was compacted.`)
    return
  }
  wrapTurns = 0
  await submitWhatsnextCompact($, w, got.steps.prompt)
}

// ---- Before the usage limit ----------------------------------------------------------------------------------------

// Near the 5-hour limit with a big conversation, when the reset is further off than the cache lives, the whole
// conversation is read again at full price after the reset. A compaction now, while the cache is warm, leaves a short
// summary instead. rightsize only advises: the row shows at the end of a main turn, once per 5-hour window, and the
// compaction runs when the person presses "Compact now" and never otherwise. Its figures are limit.ts and cost.ts (limitSaving).

/** The store key an older release kept the hide in; the Usage-limit advice row replaced it (moveHideFlags). */
const LIMIT_HIDDEN = 'limitAdviceHidden'

// ---- The cold-compact tip (P-47, ADR 0081) -------------------------------------
// After keep warm let the cache go cold on a big Opus or Fable conversation, the band offers to walk the person through a
// compaction on Sonnet: each step puts the next command in the prompt box, and the tip moves on when the person sends it.

/** The store key an older release kept the hide in; the Cold-compact tip row replaced it (moveHideFlags). */
const TIP_HIDDEN = 'coldTipHidden'
type ColdTip = { step: TipStep; tier: Tier; context: number; cost: string; saving: number; /** The model last logged while step 3 waits. */ seen?: string }
let coldTip: ColdTip | null = null

/** Shows the offer when it is due: the band is on, the tip is not hidden, and compacting on Sonnet saves at least the Idle warning amount. */
async function showColdTip($: EngineInterface, c: { tier: Tier; context: number }) {
  if (bandMode === 'off' || mainBusy || !coldTipOn || compactOff()) return
  const saving = tipDue(prices, c.tier, c.context, idleWarning ?? COLD_MIN, summaryNow())
  if (saving === undefined) {
    await log($, `cold-compact tip: not due (${TIER_NAME[c.tier]}, ${Math.round(c.context / 1000)}K tokens)`)
    return
  }
  const rates = billing === 'subscription' ? await windowPerDollar($) : undefined
  const cost = coldCostText(saving, rates).replace(/^about /, '~')
  coldTip = { step: 0, tier: c.tier, context: c.context, cost, saving }
  await log($, `cold-compact tip: offered, compacting on Sonnet would save ${money(saving)} (${Math.round(c.context / 1000)}K tokens on ${TIER_NAME[c.tier]})`)
  await drawColdTip($)
}

async function drawColdTip($: EngineInterface) {
  const t = coldTip
  if (!t) return
  // Steps 1 and 3 move on by themselves (the model is seen); a compaction is not, so step 2 has Next.
  const fill = t.step >= 1 && t.step <= 3 ? [{ id: TIP_FILL, label: 'Put it in the box again' }] : []
  const more = [...fill, { id: TIP_WHY_ID, label: 'Why?' }, { id: TIP_HIDE, label: "Don't show again" }]
  const button = t.step === 0 ? [{ id: TIP_START, label: 'Start' }] : t.step === 2 ? [{ id: TIP_NEXT, label: 'Next' }] : []
  await showCold($, tipText(t.step, t.cost), button, true, t.step < 4 ? more : undefined)
}

/** Puts the command for `coldTip.step` in the prompt box (replacing a draft would lose the person's words: a draft keeps it after a blank line). */
async function fillColdTip($: EngineInterface) {
  const t = coldTip
  if (!t || t.step < 1 || t.step > 3) return
  const filled = await fillPrompt($, TIP_STEPS[t.step - 1]!)
  if (!filled.ok) await log($, `cold-compact tip: the prompt box could not be filled${filled.refusal ? ` (${filled.refusal})` : ''}`)
}

async function pressColdTip($: EngineInterface, id: string): Promise<void> {
  try {
    const t = coldTip
    if (id === TIP_WHY_ID) {
      if (t) $.ui.log(TIP_WHY(t.context, t.tier))
      return
    }
    if (id === TIP_HIDE) {
      await changeRow($, 'coldTip', 'off')
      coldTip = null
      await clearColdRow($)
      $.ui.toast('Rightsize: the cold-compact tip is hidden. Turn it back on with Cold-compact tip in /config.')
      await log($, 'cold-compact tip: hidden ("Don\'t show again"); the Cold-compact tip row is off')
      return
    }
    if (!t) return
    if (id === TIP_START && t.step === 0) {
      t.step = 1
      await log($, 'cold-compact tip: Start pressed')
    } else if (id === TIP_NEXT && t.step === 2) {
      t.step = 3
      await log($, 'cold-compact tip: Next pressed after /compact')
    }
    await fillColdTip($)
    await drawColdTip($)
  } catch (err) {
    await log($, `cold-compact tip failed: ${err instanceof Error ? err.message : String(err)}`)
  }
}

/** A prompt the person typed while the tip is on ends it (a step's own command is left alone), with a reminder when it left them on Sonnet. */
async function coldTipSubmitted($: EngineInterface, text: string) {
  const t = coldTip
  if (!t || tipCommandAt(text) !== undefined) return
  const onSonnet = t.step === 2 || t.step === 3
  coldTip = null
  await clearColdRow($)
  await log($, `cold-compact tip: ended by a prompt at step ${t.step}`)
  if (onSonnet) $.ui.toast(`Rightsize: ${TIP_STILL_SONNET}`)
}

let tipTicking = false
/**
 * Every 3 seconds while the tip walks the person through it: built-in commands do not reach the prompt hook, so each step is
 * seen in the session itself. Step 1 is done when the model is Sonnet, step 3 when it is no longer Sonnet. A compaction is not
 * seen by a mod (neither the token count nor the message list moves at once), so step 2 waits for Next.
 */
async function tickColdTip($: EngineInterface) {
  const t = coldTip
  if (!t || t.step < 1 || t.step > 3 || tipTicking) return
  tipTicking = true
  try {
    const raw = await $.session.model().catch(() => undefined)
    const model = tierOf(raw)
    let done = false
    if (t.step === 1) done = model === 'sonnet'
    else if (t.step === 2) return
    // After /model default the session may report a name that is not a model family ("default"): any model that is not Sonnet counts.
    else done = typeof raw === 'string' && raw !== '' && model !== 'sonnet'
    if (t.step === 3 && !done && t.seen !== raw) {
      t.seen = typeof raw === 'string' ? raw : String(raw)
      await log($, `cold-compact tip: step 3 waiting, the session reports the model as ${JSON.stringify(raw ?? null)}`)
    }
    if (!done || coldTip !== t) return
    await log($, `cold-compact tip: step ${t.step} done (${TIP_STEPS[t.step - 1]})`)
    t.step = (t.step + 1) as TipStep
    if (t.step <= 3) await fillColdTip($)
    else await log($, `cold-compact tip: done, saved about ${money(t.saving)}`)
    await drawColdTip($)
    // The status line names the model: it changed with step 1 and step 3.
    await showStatus($)
  } finally {
    tipTicking = false
  }
}
const LIMIT_WINDOW = 'limitAdviceWindow'

/** The turn ended: shows the advice when it is due. Skipped while rightsize or Cache is off. Watch-only mode logs it. Never throws. */
async function limitCheck($: EngineInterface) {
  try {
    if (off || !cacheOn || !limitAdviceOn || compactOff()) return
    const u = await usageNow($)
    const context = lastContext || u?.context?.tokens
    const now = await $.clock.now()
    const due = limitDue(u?.rateLimits ?? [], context, now, cacheTtl)
    if (!due || typeof context !== 'number') return
    if ((await $.store.get(LIMIT_WINDOW).catch(() => undefined)) === due.resetsAt) return
    const tier = (await situation($)).tier
    const saving = limitSaving(prices, tier, context, summaryNow())
    if (saving <= 0) return
    const subscription = billing === 'subscription'
    // Compact asks (ADR 0094): one band question, never held: Compact now, or Not now. No answer compacts nothing.
    if (modeOf('compact') === 'ask' && !watching && (await bandCanAsk($))) {
      const question = limitAskText(saving, subscription, subscription ? await windowPerDollar($) : undefined)
      if (!question) return
      await $.store.set(LIMIT_WINDOW, due.resetsAt).catch(() => undefined)
      await askBand($, { header: LIMIT_ASK_HEADER, question, options: [['Compact now', 'compact'], ['Not now', 'no']], ifNone: 'nothing is compacted' }, 'prompt', true, { kind: 'limitCompact' })
      await log($, `usage-limit advice: asked, compacting now saves ${money(saving)} after the reset (${Math.round(context / 1000)}K tokens on ${TIER_NAME[tier]}, resets ${clockText(due.resetAt)})`)
      return
    }
    // An offer up owns the cache row; a keep-warm run takes the advice beside its own line (showAdvice).
    if (coldTurn?.offer || pays?.row === 'countdown' || warming?.note) {
      await log($, 'usage-limit advice: not shown, the cache row is in use')
      return
    }
    const text = limitText(due.resetAt, saving, subscription, subscription ? await windowPerDollar($) : undefined)
    if (!text) return
    if (watching) {
      await $.store.set(LIMIT_WINDOW, due.resetsAt).catch(() => undefined)
      await log($, `watch only: would advise compacting before the 5-hour limit (${money(saving)} saved after the reset, ${Math.round(context / 1000)}K tokens on ${TIER_NAME[tier]}, resets ${clockText(due.resetAt)})`)
      return
    }
    if (bandMode === 'off') return
    await $.store.set(LIMIT_WINDOW, due.resetsAt).catch(() => undefined)
    await showAdvice($, { text, button: LIMIT_BUTTON, more: LIMIT_MORE })
    await log($, `usage-limit advice: shown, compacting now saves ${money(saving)} after the reset (${Math.round(context / 1000)}K tokens on ${TIER_NAME[tier]}, resets ${clockText(due.resetAt)})`)
  } catch {
    // Advice must never hold up a turn.
  }
}

const LIMIT_ASK_HEADER = 'Compact'

/** The Compact question's answer: Compact now compacts, as the advice's button did; anything else compacts nothing. */
async function answerLimitCompact($: EngineInterface, v: unknown) {
  if (v !== 'compact') return
  if (mainBusy) {
    $.ui.toast('Rightsize: a turn is running. Ask again when it ends.')
    return
  }
  nextCompactSource = 'limit'
  await compactForLimit($)
}

// ---- Output advice -------------------------------------------------------------------------------------------------

// ADR 0050. At the end of a main turn, when output is at least 25% of this session's cost at list prices, after 20 main-chat
// requests and $1.00, rightsize asks once whether to use Claude Code's built-in Concise output style. It sets that style's
// /config row (outputStyle), which writes the project's local settings, the same as /output-style; it never rewrites a prompt.
// "This session" keeps the earlier value in the store and sets it back when the session ends (or at the next start, after a crash).

/** The store key: what "This session" must put back (`previous`), and the project it was set in (`root`). */
const OUTPUT_RESTORE = 'outputRestore'
const CONCISE = 'Concise'

type OutputAnswer = 'session' | 'project' | 'no'
const qOutput = (spent: SessionSpend): Question<OutputAnswer> => ({
  header: 'Output',
  question: `${outputShareText(spent)} To use it in every project, set Output style to Concise in your Claude settings. Use the Concise output style?`,
  options: [
    ['This session', 'session'],
    ['This project', 'project'],
    ['Not now', 'no'],
  ],
})

/** Claude Code's Output style row, as /config lists it now. */
async function outputRow($: EngineInterface) {
  const rows = await $.config.list().catch(() => [])
  return rows.find(r => r.key === 'outputStyle')
}

/** The row can be set to Concise: it exists, is a picker with a Concise option, is not locked and does not read Concise already. */
function mayUseConcise(row: Awaited<ReturnType<typeof outputRow>>): row is NonNullable<typeof row> {
  return row !== undefined && row.kind === 'choice' && !row.isLocked && row.options?.includes(CONCISE) === true && row.value !== CONCISE
}

/** Sets the Output style row, then reads it back: a policy or flag setting can override the write. True when the row holds `value`. */
async function setOutputStyle($: EngineInterface, value: string): Promise<boolean> {
  const r = await $.config.set({ key: 'outputStyle', value }).catch((err: unknown) => ({ deny: err instanceof Error ? err.message : String(err) }))
  if (r.deny !== undefined) {
    await log($, `output style: Claude Code refused to write it: ${r.deny}`)
    return false
  }
  if ((await outputRow($))?.value !== value) {
    await log($, `output style ${value}: not applied (another source sets it)`)
    return false
  }
  return true
}

/** The turn ended: asks when the three bars are met. At most once a session. Never throws. */
async function outputCheck($: EngineInterface) {
  try {
    if (off || !outputAdvice || outputAsked || !outputAdviceDue(spend)) return
    if (!mayUseConcise(await outputRow($))) return
    outputAsked = true
    const q = qOutput(spend)
    if (watching) {
      await log($, `watch only: would suggest the Concise output style (${outputShareText(spend)})`)
      return
    }
    await log($, `output suggestion: asked (${Math.round((spend.output / spend.total) * 100)}% output, ${spend.requests} requests, ${money(spend.total)})`)
    if (await bandCanAsk($)) return askBand($, withNextPrompt(q, 'the output style is unchanged'), 'prompt', true, { kind: 'output' })
    const a = await askWithin($, withWait(q, 'the output style is unchanged'), late => answerOutput($, late))
    if (a === TIMED_OUT) await logTimeout($, 'Output', 'the output style is unchanged')
    else await answerOutput($, a)
  } catch (err) {
    await log($, `output suggestion failed: ${err instanceof Error ? err.message : String(err)}`).catch(() => undefined)
  }
}

/** An Output answer: "This session" sets Concise and keeps the earlier value to put back; "This project" sets it and leaves it; anything else writes nothing. */
async function answerOutput($: EngineInterface, a: unknown) {
  if (a !== 'session' && a !== 'project') return log($, `output suggestion: ${a === 'no' ? 'not now' : 'no answer'}; the output style is unchanged`)
  const row = await outputRow($)
  if (!mayUseConcise(row)) return log($, 'output suggestion: the Output style row cannot be set to Concise now; nothing written')
  const previous = String(row.value)
  if (a === 'session') {
    const root = await $.session.root().catch(() => '')
    // Kept before the write: a crash after it still leaves the way back.
    await $.store.set(OUTPUT_RESTORE, { previous, root }).catch(() => undefined)
    if (!(await setOutputStyle($, CONCISE))) {
      await $.store.set(OUTPUT_RESTORE, null).catch(() => undefined)
      return
    }
    await log($, `output style: Concise for this session (was ${previous})`)
    return
  }
  if (await setOutputStyle($, CONCISE)) await log($, `output style: Concise for this project (was ${previous})`)
}

/**
 * Puts the Output style back to what "This session" replaced, when it still reads Concise: a style changed meanwhile is never overwritten.
 * At a session start (`start`) it runs only in the project the style was set in. The note is cleared once the style is back or was changed
 * meanwhile; a refused write keeps it for the next start. Never throws.
 */
async function restoreOutput($: EngineInterface, why: string, start: boolean) {
  try {
    const held = (await $.store.get(OUTPUT_RESTORE).catch(() => undefined)) as { previous?: unknown; root?: unknown } | null | undefined
    if (!held || typeof held.previous !== 'string') return
    if (start && held.root !== (await $.session.root().catch(() => ''))) return
    const row = await outputRow($)
    if (row?.value !== CONCISE) {
      await log($, `output style: not put back (${why}); it no longer reads ${CONCISE}`)
    } else if (await setOutputStyle($, held.previous)) {
      await log($, `output style: put back to ${held.previous} (${why})`)
    } else return
    await $.store.set(OUTPUT_RESTORE, null).catch(() => undefined)
  } catch (err) {
    await log($, `output style restore failed: ${err instanceof Error ? err.message : String(err)}`).catch(() => undefined)
  }
}

// ---- Cache-life advice (P-16, ADR 0063) -------------------------------------------------------------------------------

// Once a month (the store's `cacheLifeCheckedAt`), at a main turn's end, the last 30 days are priced on a 5-minute cache with keep
// warm and on a 1-hour cache (cachelife.ts). When the cheaper one is not the life Claude Code reads now, one band question asks
// whether to set Claude Code's `promptCacheTtl` to it. It never holds a prompt: with no band to ask on, nothing is asked and the
// check is tried again next session. The setting is written on the answer only, and recorded in changes.jsonl so Did it work?
// measures it. On Bedrock, Vertex or a gateway a switch to 1 hour is then checked against the next responses' cache writes.

const LIFE_CHECKED = 'cacheLifeCheckedAt'
const LIFE_PROBE = 'cacheLifeProbe'
const LIFE_DAY = 24 * 60 * 60 * 1000

/** Where the requests go, from the environment variables Claude Code reads (cachelife.ts `providerOf`). */
async function providerNow($: EngineInterface): Promise<Provider> {
  // Each name is a literal at its call: the directory lists the variables a module reads from them.
  const bedrock = await $.env.get('CLAUDE_CODE_USE_BEDROCK').catch(() => undefined)
  const vertex = await $.env.get('CLAUDE_CODE_USE_VERTEX').catch(() => undefined)
  const baseUrl = await $.env.get('ANTHROPIC_BASE_URL').catch(() => undefined)
  return providerOf({ bedrock, vertex, baseUrl })
}

/** The main chat's cache life as rightsize reads it now. */
const lifeNow = (): Ttl => (cacheTtl >= TTL_MS['1h'] ? '1h' : '5m')

/** Writes promptCacheTtl, then reads it back: a policy or flag setting can override the write. True when the setting holds `value`. */
async function setCacheLife($: EngineInterface, value: Ttl): Promise<boolean> {
  const r = await $.config.set({ key: CACHE_LIFE_KEY, value }).catch((err: unknown) => ({ deny: err instanceof Error ? err.message : String(err) }))
  if (r.deny !== undefined) {
    await log($, `cache life: Claude Code refused to write ${CACHE_LIFE_KEY}: ${r.deny}`)
    return false
  }
  if ((await $.settings.read({ key: CACHE_LIFE_KEY }).catch(() => undefined)) !== value) {
    await log($, `cache life ${value}: not applied (another source sets it)`)
    return false
  }
  return true
}

/** The turn ended: asks when the month's check is due, the billing is one that pays per token, and the lives differ in price. Never throws. */
async function lifeCheck($: EngineInterface) {
  try {
    if (off || lifeTried || lifeProbe) return
    const now = await $.clock.now()
    const last = await $.store.get(LIFE_CHECKED).catch(() => undefined)
    if (typeof last === 'number' && now - last < LIFE_DAYS * LIFE_DAY) return
    // The setting is not what decides the life while FORCE_PROMPT_CACHING_5M or CLAUDE_CODE_PROMPT_CACHE_TTL is set: a write would change nothing.
    if (!settingDecides(ttlBy)) return
    const provider = await providerNow($)
    const u = await usageNow($)
    const seen = detectedBilling ?? (billingYours() ? billing : undefined)
    if (!lifeEligible({ provider, billing: seen, onCredits: onCredits(u?.rateLimits) })) return
    if (!(await bandCanAsk($))) return
    lifeTried = true
    if (watching) return void (await log($, 'watch only: would check the cache life'))
    const advice = adviseLife(await readRuns($), now, forModel(parsePrices(priceFile, '5m'), mainModel), forModel(parsePrices(priceFile, '1h'), mainModel))
    if (!advice.ok) return void (await log($, `cache-life check: not enough turns yet (${advice.turns} turns in ${advice.days} days)`))
    await $.store.set(LIFE_CHECKED, now).catch(() => undefined)
    const current = lifeNow()
    const to = lifeOffer(advice, current)
    const c = advice.cost
    await log($, `cache-life check: 5 minutes with keep warm ${money(c.fiveMin)}, 1 hour ${money(c.oneHour)} over ${c.turns} turns in ${c.days} days (${provider}); reads ${current}; ${to ? `asked about ${to}` : advice.cheaper ? 'already the cheaper one' : 'a tie, nothing asked'}`)
    if (!to) return
    const q: Question<string> = { header: LIFE_HEADER, question: lifeQuestion(to, advice), options: [[lifeYes(to), LIFE_YES], ['Not now', LIFE_NO]] }
    await askBand($, withNextPrompt(q, 'the cache life is unchanged'), 'prompt', true, { kind: 'cacheLife', to, from: current, provider })
  } catch (err) {
    await log($, `cache-life check failed: ${err instanceof Error ? err.message : String(err)}`).catch(() => undefined)
  }
}

/** The answer to the Cache life question: Yes writes the setting, records the change and, behind a cloud provider or gateway, starts checking the writes; anything else writes nothing. */
async function answerLife($: EngineInterface, why: Extract<BandWhy, { kind: 'cacheLife' }>, v: unknown) {
  if (v !== LIFE_YES) return log($, `cache life: ${v === LIFE_NO ? 'not now' : 'no answer'}; the cache life is unchanged`)
  const { to, from, provider } = why
  if (!(await setCacheLife($, to))) return setBand($, { text: lifeRefusedText(to), acted: true })
  await recordChange($, CACHE_LIFE_KEY, from, to)
  await refreshTtl($)
  await log($, `cache life: set to ${to} (was ${from})`)
  if (to === '1h' && provider !== 'anthropic') {
    lifeProbe = { from, provider, seen: 0 }
    await $.store.set(LIFE_PROBE, lifeProbe).catch(() => undefined)
    await log($, `cache life: checking that the next ${PROBE_RESPONSES} responses with cache writes write 1-hour entries (${provider})`)
  }
  await setBand($, { text: lifeSetText(to), acted: true })
}

/** A main response came in while a switch to 1 hour is being checked: one that wrote 1-hour entries ends the check; PROBE_RESPONSES that did not set the setting back. */
async function lifeProbeStep($: EngineInterface, u: { cache_creation_input_tokens: number }) {
  const probe = lifeProbe
  if (!probe || !(u.cache_creation_input_tokens > 0)) return
  try {
    const read = probeRead(u)
    if (read !== 'short' || ++probe.seen >= PROBE_RESPONSES) {
      lifeProbe = null
      await $.store.set(LIFE_PROBE, null).catch(() => undefined)
    } else {
      await $.store.set(LIFE_PROBE, probe).catch(() => undefined)
      return
    }
    if (read === 'one-hour') return void (await log($, 'cache life: the cache writes are 1-hour writes; the setting stays'))
    // The usage says nothing of the writes' life: nothing shows that the setting failed, so it stays and the person is told in the log only.
    if (read === 'unknown') return void (await log($, 'cache life: the usage has no 1-hour field, so the writes cannot be checked; the setting stays'))
    await log($, `cache life: ${PROBE_RESPONSES} responses with cache writes wrote no 1-hour entries (${probe.provider}); setting it back to ${probe.from}`)
    if (await setCacheLife($, probe.from)) {
      await recordChange($, CACHE_LIFE_KEY, '1h', probe.from)
      await refreshTtl($)
      await setBand($, { text: lifeRevertedText(probe.provider, probe.from), acted: true })
    } else await setBand($, { text: lifeStuckText(probe.from), acted: true })
  } catch (err) {
    await log($, `cache life check of the writes failed: ${err instanceof Error ? err.message : String(err)}`).catch(() => undefined)
  }
}

/** At a session start: a switch to 1 hour that was still being checked goes on, when the setting still reads 1 hour. */
async function restoreLifeProbe($: EngineInterface) {
  try {
    const held = (await $.store.get(LIFE_PROBE).catch(() => undefined)) as { from?: unknown; provider?: unknown; seen?: unknown } | null | undefined
    if (!held) return
    const ok = (held.from === '5m' || held.from === '1h') && typeof held.provider === 'string' && held.provider !== 'anthropic' && typeof held.seen === 'number'
    if (ok && (await $.settings.read({ key: CACHE_LIFE_KEY }).catch(() => undefined)) === '1h') lifeProbe = { from: held.from as Ttl, provider: held.provider as Provider, seen: held.seen as number }
    else await $.store.set(LIFE_PROBE, null).catch(() => undefined)
  } catch {
    // Not checked this session.
  }
}

// ---- Context fill ----------------------------------------------------------------------------------------------------
// A gray layer rises from the bottom of the window as the context fills (desktop and mobile apps; the terminal draws no
// backdrop). After each main turn the fill percent is stored in an atom, which redraws the Backdrop hook below. `$.theme.set`
// names the whole theme, so rightsize sets only the backdrop, and in auto never sets it over another plugin's backdrop.

/** Who set the backdrop, as the Backdrop hook last saw it; undefined while none was drawn. */
let backdropOwner: string | undefined
/** True when a surface said it draws no theme (the terminal): not asked again this session. */
let fillUnavailable = false

async function fillCheck($: EngineInterface): Promise<void> {
  try {
    if (fillMode === 'off') {
      if (backdropOwner === 'rightsize') {
        await $.theme.clear()
        backdropOwner = undefined
      }
      return
    }
    if (fillUnavailable) return
    const ctx = (await $.session.usage({ breakdown: 'summary' }).catch(() => undefined))?.context
    const percent = fillPercent(ctx?.tokens, contextBase(ctx?.window, ctx?.breakdown?.autoCompactThreshold)) ?? 0
    await $.state.set({ plugin: 'rightsize', key: 'contextFill' } as const, percent).catch(() => undefined)
    if (backdropOwner === 'rightsize' || !fillWanted(fillMode, backdropOwner)) return
    const set = await $.theme.set({ backdrop: { scene: FILL_SCENE } })
    if (set.isDrawn) {
      backdropOwner = 'rightsize'
      await log($, `context fill: backdrop set at ${percent}%`)
    } else {
      fillUnavailable = true
      await log($, `context fill: not drawn (${set.reason})`)
    }
  } catch (err) {
    // A backdrop must never hold up a turn.
    await log($, `context fill failed: ${err instanceof Error ? err.message : String(err)}`).catch(() => undefined)
  }
}

// ---- Context-size warning ------------------------------------------------------------------------------------------

// ADR 0013, decision 1. At the end of a main turn, when the conversation first reaches 40, 50, 60, 70, 80 or 90% of the window
// (a step that Claude Code's own auto-compaction would reach first is skipped), the cache row says so, with Compact now. It
// advises: the compaction runs on the button and never otherwise. Once per step per conversation; a compaction starts it over.

/** The store key an older release kept the hide in; the Context-size warning row replaced it (moveHideFlags). */
const SIZE_HIDDEN = 'sizeWarningHidden'
/** The highest step already said in this conversation (0: none). */
let sizeShown = 0
/** True when the warning on the row offers Start fresh (Why? then says what it does). */
let sizeFreshShown = false

async function sizeCheck($: EngineInterface) {
  try {
    if (off || !sizeWarningOn || compactOff()) return
    const ctx = (await $.session.usage({ breakdown: 'summary' }).catch(() => undefined))?.context
    const tokens = ctx?.tokens
    const window = ctx?.window
    const base = contextBase(window, ctx?.breakdown?.autoCompactThreshold)
    if (typeof tokens === 'number' && base !== undefined && (tokens / base) * 100 < sizeShown) sizeShown = 0 // compacted: start over
    const step = sizeStep(tokens, window, ctx?.breakdown?.autoCompactThreshold, sizeShown)
    if (step === undefined || typeof tokens !== 'number' || base === undefined) return
    // An offer, or advice with its own button (the usage-limit advice, alone or on a keep-warm row), owns the cache row: this
    // step is said at a later turn's end. A keep-warm run takes the warning beside its own line (showAdvice).
    const had = (await $.state.get(BAND).catch(() => undefined))?.value
    if (coldTurn?.offer || warming?.note || (!warming && had?.cold?.length && !timerIsOn(had))) {
      await log($, `context warning: ${step}% not shown, the cache row is in use`)
      return
    }
    sizeShown = step
    const text = sizeText(step, tokens, base)
    if (watching) {
      await log($, `watch only: would warn that the context is ${step}% full (${Math.round(tokens / 1000)}K of ${Math.round(base / 1000)}K tokens)`)
      return
    }
    if (bandMode === 'off') return
    // Start fresh: only when whatsnext can do it and the window has room for a wrap-up turn. Anything else leaves Compact now alone.
    const fresh = await freshOffered($, base - tokens)
    sizeFreshShown = fresh
    await showAdvice($, { text, button: SIZE_BUTTON, more: SIZE_MORE, withTimer: true, ...(fresh ? { extra: SIZE_FRESH_BUTTON } : {}) })
    await log($, `context warning: shown at ${step}% (${Math.round(tokens / 1000)}K of ${Math.round(base / 1000)}K tokens)`)
  } catch {
    // A warning must never hold up a turn.
  }
}

/** The warning's button and ⋯ entries. */
async function pressSize($: EngineInterface, id: string): Promise<void> {
  try {
    if (id === SIZE_WHY_ID) {
      $.ui.log(sizeFreshShown ? SIZE_WHY + SIZE_WHY_FRESH : SIZE_WHY)
      return
    }
    if (id === SIZE_HIDE) {
      await changeRow($, 'sizeWarning', 'off')
      await clearAdvice($)
      $.ui.toast('Rightsize: the context-size warning is hidden. Turn it back on with Context-size warning in /config.')
      await log($, 'context warning: hidden ("Don\'t show again"); the Context-size warning row is off')
      return
    }
    if (id === SIZE_FRESH) {
      if (mainBusy) {
        $.ui.toast('Rightsize: a turn is running. Press Start fresh again when it ends.')
        return
      }
      return await startFresh($)
    }
    if (id === SIZE_FRESH_COPY || id === SIZE_FRESH_NOT_NOW) return await answerFresh($, id)
    if (id === SIZE_FRESH_COMPACT) {
      if (mainBusy) {
        $.ui.toast('Rightsize: a turn is running. Press Compact Now again when it ends.')
        return
      }
      freshHeld = null
      await log($, 'context warning: Start fresh: Compact now')
      return await compactForSize($)
    }
    if (id !== SIZE_COMPACT) return
    if (mainBusy) {
      $.ui.toast('Rightsize: a turn is running. Press Compact Now again when it ends.')
      return
    }
    await compactForSize($)
  } catch (err) {
    await log($, `context warning failed: ${err instanceof Error ? err.message : String(err)}`)
  }
}

// ---- Start fresh (ADR 0051, revised 2026-11-11; whatsnext ADR 0025) -----------------------------------------------------
//
// The warning's second button. rightsize decides when; whatsnext (`fresh-instructions --json`) says how and gives every text.
// rightsize starts no session itself: the desktop app counts a plugin's prompt as the plugin's, so a session started from one
// is refused and becomes a card. The person starts the new session and pastes whatsnext's `continue_prompt`.
//  - Not a whatsnext project, or less than WRAP_HEADROOM tokens of room left: the button is not offered; Compact now stays.
//  - `wrap_up_first` true: submit `wrap_up_prompt` (whatsnext hides its own band for it). At the end of that turn ask again:
//    when `wrap_up_state` is `written` the row shows the paste text; else it says the note was not written, and stops.
//  - `wrap_up_first` false: the note is fresh, no wrap-up turn runs: the row shows the paste text at once.
//  - The paste row: `continue_prompt` with Copy and Not now (desktop), or `terminal_command` to run in a new terminal window
//    (terminal). The person's next prompt takes the row away, as it does every row.

/** What the paste row copies, held from the moment it shows until it goes. */
let freshHeld: { prompt: string } | null = null
/** True from the wrap-up's submit until the end of its turn (or the person's own prompt): the paste row follows. */
let wrapThenFresh = false
/** Main-turn ends since the wrap-up was submitted at which the note was still not written. */
let wrapFreshTurns = 0

/** True when the warning offers Start fresh: whatsnext is installed, says this is its project, and `room` tokens fit a wrap-up turn. Never throws. */
async function freshOffered($: EngineInterface, room: number): Promise<boolean> {
  try {
    if (room < WRAP_HEADROOM) return false
    if ((await whatsnextInstalled($)) !== true) return false
    const got = await whatsnextFresh($)
    if ('why' in got) {
      await log($, `context warning: Start fresh not offered (${got.why})`)
      return false
    }
    return got.fresh.project
  } catch {
    return false
  }
}

/** True when whatsnext says the handoff note is written (`wrap_up_state`; without it, when no wrap-up is wanted). */
const noteWritten = (f: WhatsnextFresh) => (f.wrapUpState !== undefined ? f.wrapUpState === 'written' : !f.wrapUpFirst)

/** The paste row: the text for a new session (Copy, Not now) on the desktop, the command to run in a new window on the terminal. `failed`: the last copy did not work. */
async function showPaste($: EngineInterface, f: WhatsnextFresh, failed = false) {
  const surfaces = await $.session.surfaces().catch(() => [])
  const desktop = surfaces.length > 0 && surfaces.every(x => x === 'desktop')
  if (!desktop) {
    freshHeld = null
    await showCold($, sizeFreshNotice(f.terminalCommand), SIZE_FRESH_PASTE_BUTTONS.filter(b => b.id === SIZE_FRESH_NOT_NOW || b.id === SIZE_FRESH_COMPACT), true)
    return
  }
  freshHeld = { prompt: f.continuePrompt }
  await showCold($, `${sizeFreshPaste(f.continuePrompt)}${failed ? `\n${SIZE_FRESH_COPY_FAILED}` : ''}`, [...SIZE_FRESH_PASTE_BUTTONS], true)
}

/** The person pressed Start fresh: ask whatsnext again (the note may have changed since the warning), then follow ADR 0025 item 3. */
async function startFresh($: EngineInterface) {
  cancelCold($, 'Start fresh pressed')
  coldDone = true
  const refuse = async (why: string, said: string) => {
    await log($, `context warning: Start fresh stopped (${why})`)
    $.ui.toast(`Rightsize: ${said} Compact now still works.`)
  }
  const got = await whatsnextFresh($)
  if ('why' in got) return refuse(got.why, 'whatsnext could not start a fresh chat.')
  const f = got.fresh
  if (!f.project) return refuse('this project has not been through "whatsnext init"', 'this project has not been through "whatsnext init".')
  const ctx = (await usageNow($))?.context
  if (typeof ctx?.window === 'number' && typeof ctx.tokens === 'number' && ctx.window - ctx.tokens < WRAP_HEADROOM) {
    return refuse(`${Math.round(ctx.window - ctx.tokens)} tokens left in the window, under ${WRAP_HEADROOM}`, 'there is not enough room left for a wrap-up.')
  }
  if (f.wrapUpFirst) {
    wrapThenFresh = true
    wrapFreshTurns = 0
    const drop = await submitOwn($, f.wrapUpPrompt)
    if (drop !== undefined) {
      wrapThenFresh = false
      return refuse(`"${f.wrapUpPrompt}" was refused: ${drop}`, 'the wrap-up was refused.')
    }
    await showCold($, SIZE_FRESH_SAVING)
    await log($, `context warning: Start fresh: submitted "${f.wrapUpPrompt}"; the paste text shows once the note is written`)
    return
  }
  await showPaste($, f)
  await log($, 'context warning: Start fresh: the handoff note is fresh; showed the paste text')
}

/**
 * A main turn ended after the wrap-up was submitted (the turn may be a prompt queued ahead of it): ask whatsnext again. Show
 * the paste row once the note is written; otherwise wait for the next turn's end, and after WRAP_TURNS of them say so and stop.
 */
async function resumeFresh($: EngineInterface) {
  const got = await whatsnextFresh($)
  if ('why' in got) {
    await log($, `context warning: Start fresh stopped (${got.why})`)
    await showCold($, `whatsnext could not say whether the handoff was written (${got.why}).`)
    return
  }
  if (noteWritten(got.fresh)) {
    wrapFreshTurns = 0
    await showPaste($, got.fresh)
    await log($, 'context warning: Start fresh: the note is written; showed the paste text')
    return
  }
  wrapFreshTurns += 1
  if (wrapFreshTurns < WRAP_TURNS) {
    wrapThenFresh = true
    await log($, `context warning: Start fresh: the handoff is not written yet (turn ${wrapFreshTurns} of ${WRAP_TURNS}); waiting for the next turn`)
    return
  }
  wrapFreshTurns = 0
  await log($, `context warning: Start fresh: no handoff after ${WRAP_TURNS} turns`)
  await showCold($, sizeFreshNotWritten(WRAP_TURNS))
}

/** An answer on the paste row: Copy or Not now. */
async function answerFresh($: EngineInterface, id: string) {
  if (id === SIZE_FRESH_NOT_NOW) {
    freshHeld = null
    await clearColdRow($)
    await log($, 'context warning: Start fresh: Not now')
    return
  }
  const held = freshHeld
  if (!held) {
    $.ui.toast('Rightsize: that choice is gone. Press Start fresh again.')
    return
  }
  const surface = (await $.session.surfaces().catch(() => []))[0]
  const copied = await $.ui.copy({ text: held.prompt, ...(surface ? { surface } : {}) }).then(r => r.isCopied, () => false)
  if (copied) {
    $.ui.toast('Copied. Open a new session in this project and paste it.')
    await log($, 'context warning: Start fresh: copied the paste text')
    return
  }
  await showCold($, `${sizeFreshPaste(held.prompt)}\n${SIZE_FRESH_COPY_FAILED}`, [...SIZE_FRESH_PASTE_BUTTONS], true)
  await log($, 'context warning: Start fresh: copy did not work')
}

/** Runs the compaction the person asked for with "Compact now" on the warning: whatsnext's way when it is installed, else rightsize's own. */
async function compactForSize($: EngineInterface) {
  cancelCold($, 'Compact now pressed')
  coldDone = true
  const done = (noFresh?: boolean) => async () => {
    sizeShown = 0
    idleWarnedFor = lastTurnAt
    await log($, `context warning: compacted on the person's button${noFresh ? ` (${NO_FRESH_HANDOFF})` : ''}`)
    await showCold($, withHandoffNote('Compacted. Each turn now costs less.', noFresh))
  }
  const own = async () => {
    const skip = await ownCompact($)
    if (skip !== undefined) {
      await log($, `context warning: compact skipped: ${skip}`)
      await clearColdRow($)
      $.ui.toast(`Rightsize: the conversation was not compacted (${skip}).`)
      return
    }
    await done()()
  }
  if ((await whatsnextInstalled($)) !== true) return own()
  await compactWithWhatsnext($, { label: 'context warning', compacted: async noFresh => done(noFresh)(), fallback: own })
}

/** The advice's button and ⋯ entries: "Compact now" compacts, "Why?" explains, "Don't show again" hides this row for good. */
async function pressLimit($: EngineInterface, id: string): Promise<void> {
  try {
    if (id === LIMIT_WHY_ID) {
      $.ui.log(LIMIT_WHY)
      return
    }
    if (id === LIMIT_HIDE) {
      await changeRow($, 'limitAdvice', 'off')
      await clearAdvice($)
      $.ui.toast('Rightsize: the usage-limit advice is hidden. Turn it back on with Usage-limit advice in /config.')
      await log($, 'usage-limit advice: hidden ("Don\'t show again"); the Usage-limit advice row is off')
      return
    }
    if (id !== LIMIT_COMPACT) return
    if (mainBusy) {
      $.ui.toast('Rightsize: a turn is running. Press Compact Now again when it ends.')
      return
    }
    nextCompactSource = 'limit'
    await compactForLimit($)
  } catch (err) {
    await log($, `usage-limit advice failed: ${err instanceof Error ? err.message : String(err)}`)
  }
}

/** Runs the compaction the person asked for with "Compact now" on the advice. Only the button calls it. */
async function compactForLimit($: EngineInterface) {
  cancelCold($, 'Compact now pressed')
  coldDone = true
  const own = async () => {
    const skip = await ownCompact($)
    if (skip !== undefined) {
      await log($, `usage-limit advice: compact skipped: ${skip}`)
      await clearColdRow($)
      $.ui.toast(`Rightsize: the conversation was not compacted (${skip}).`)
      return
    }
    // The conversation is small now: the idle question would quote the old size.
    idleWarnedFor = lastTurnAt
    await log($, 'usage-limit advice: compacted before the reset, on the person\'s button')
    await showCold($, 'Compacted. After the reset a short summary is read, not the whole conversation.')
  }
  if ((await whatsnextInstalled($)) !== true) return own()
  await compactWithWhatsnext($, {
    label: 'usage-limit advice',
    compacted: async noFresh => {
      idleWarnedFor = lastTurnAt
      await log($, `usage-limit advice: compacted with whatsnext before the reset, on the person's button${noFresh ? ` (${NO_FRESH_HANDOFF})` : ''}`)
      await showCold($, withHandoffNote('Compacted. After the reset a short summary is read, not the whole conversation.', noFresh))
    },
    fallback: own,
  })
}

// ---- Before the cache goes cold ----------------------------------------------

// A session whose action saves something (its own cost taken off what coming back after the cache
// expired would cost, API-equivalent dollars on a subscription too) gets one of these at the end of a main-chat turn, by the row:
// an offer in the band (ask), keep-warm requests until a chosen time, a whatsnext handoff, a compaction, or nothing.
// The offer is a row of its own under the band's route line, with one button; the other choices are in the ⋯ menu. On a
// cache of 1 hour or more it shows OFFER_AFTER_MS after the turn ended, not at its end (the timer below); on a shorter
// cache it shows at once.
// It is rightsize's own: the prices and the cache's life are cost.ts and prices.json, the cost the report counts as
// overhead (a `warm` line), the words the band's. A session has one timer, a `$.clock.after` that waits for the next
// thing to do (the expiry action, or the next ping, which schedules the one after it). A newer turn's end replaces it,
// and a prompt from the person, Stop, turning rightsize off or the row changing cancels it; `coldGen` is the second
// guard, for a callback already on its way. Nothing fires during a turn. rightsize never writes whatsnext's files: it
// sends the prompt its skill answers.

/** Every cancel and every new turn bumps this: a callback that wakes up under an older number does nothing. */
let coldGen = 0
/** The one pending timer: the expiry action, or the next ping. Cancelled with `cancelCold`. */
let coldTimer: Timer | null = null
/** The big turn the offer or the keep-warm run is about: what its buttons act on. */
type ColdTurn = {
  endedAt: number
  context: number
  tier: Tier
  /** What coming back cold would cost: the conversation written to the cache again, less a read. */
  cold: number
  /** whatsnext is installed and this project went through `whatsnext init`: it can write the handoff. */
  whatsnext: boolean
  /** The task in progress when the turn ended: the keep-warm requests are counted in its total. */
  task?: string
  /** Where each offered keep-warm choice ends, by its id. */
  ends: Record<string, number>
  /** Keep warm "while it pays" runs for this turn: its keep-warm lines carry `pays`, for the self-check. */
  pays?: true
  /** The offer as it shows without a question: its line, its one button and the choices of the ⋯ menu. `args` are what the line is made of, so a minute tick can redraw it. */
  offer?: { text: string; first: ColdButton; more: ColdButton[]; args: Omit<Parameters<typeof offerText>[0], 'now'> }
  /** The question the cache row asks instead, until it is answered. */
  ask?: ColdAsk
  /** The Keep warm question (Cache asks) was answered: its no-answer default no longer applies. */
  answered?: true
}
type ColdButton = { id: string; label: string }
/** "Always …?" for a choice that has a row value, or whether to stop offering. */
type ColdAsk = { kind: 'always'; choice: string } | { kind: 'stop' }
let coldTurn: ColdTurn | null = null
/** An offer is on the band and nobody has answered it: its outcome goes in the run log when it is. */
let offerOpen = false
type Warming = { until: number; pings: number; spent: number; rates: Awaited<ReturnType<typeof windowPerDollar>>; note?: CacheNote; /** Keep warm while it pays: the row has the Extend button beside Stop. */ extend?: true }
/** Advice said on the keep-warm row while it runs (the usage-limit advice or the context warning): its text goes first, its button beside Stop. */
type CacheNote = { text: string; button: { id: string; label: string }; more: readonly { id: string; label: string }[]; extra?: { id: string; label: string }; /** The context warning: on the Cache timer row it joins that row's line instead of replacing the row (ADR 0094). */ withTimer?: true }
let warming: Warming | null = null
/** A handoff or a compaction ran since the person's last prompt: the turn it caused does not start another round. */
let coldDone = false
/** The prompt rightsize itself is submitting: its own prompt.submit hook lets it through unrated. */
let coldPrompt: string | null = null
/** A main-chat turn is running: nothing here fires meanwhile. */
let mainBusy = false
/** When the last keep-warm request was answered: the cache is warm from then, whatever the last turn's end says. */
let lastWarmAt = 0
/** The keep-warm run's turn, while the person's returning prompt waits for its first request: that request shows whether the cache held (settleWarm). */
let warmReturn: ColdTurn | null = null

const pingsText = (n: number) => `${n} ping${n === 1 ? '' : 's'}`

/** Cancels the pending timer. */
function stopColdTimer() {
  coldTimer?.cancel()
  coldTimer = null
}

/** Cancels what waits or pings: the pending timer, and a callback already on its way (`coldGen`). */
function cancelCold($: EngineInterface, why: string) {
  coldGen += 1
  stopColdTimer()
  pays = null
  const w = warming
  warming = null
  if (w) void log($, `keep warm stopped (${why}): ${pingsText(w.pings)}, ${money(w.spent)}`)
}

/** Takes the Cache row off the band, and leaves the prompt's row as it was. */
async function clearColdRow($: EngineInterface) {
  const band = (await $.state.get(BAND).catch(() => undefined))?.value
  if (!band || (!band.coldText && !band.cold && !band.coldMore && !band.coldLink)) return
  const { coldText: _t, cold: _c, coldMore: _m, coldLink: _l, coldTone: _o, ...route } = band
  await setBand($, route.text ? route : null)
}

/** Everything of the cache path stops: the pending timer or keep-warm run, the offer (closed with no outcome: nobody answered it) and its row. */
async function dropCache($: EngineInterface, why: string) {
  cancelCold($, why)
  cancelTip()
  timerRow = null
  coldTurn = null
  offerOpen = false
  warmReturn = null
  wrapThenCompact = null
  wrapThenFresh = false
  idleNote = ''
  await clearColdRow($)
}

/**
 * The band for this turn's offer or keep-warm line: `text` goes on the cache row, with `cold` as its button and `more`
 * as the offer's other choices (the ⋯ menu lists them). With `join`, the row sits under what the band said before (a
 * lowering's Retry and 👍 👎 stay); without it, it is the only row.
 */
async function showCold($: EngineInterface, text: string, cold?: { id: string; label: string }[], join = false, more?: { id: string; label: string }[], link?: { label: string; href: string }, tone?: Band['coldTone']) {
  if (bandMode === 'off') return
  const had = join ? (await $.state.get(BAND).catch(() => undefined))?.value : undefined
  const { coldText: _t, cold: _c, coldMore: _m, coldLink: _l, coldTone: _o, ...route } = had ?? { text: '', acted: false }
  const lead = had && (had.acted || bandMode === 'always') ? route : { text: '' }
  await setBand($, { ...lead, acted: true, coldText: text, ...(cold?.length ? { cold } : {}), ...(more?.length ? { coldMore: more } : {}), ...(link ? { coldLink: link } : {}), ...(tone ? { coldTone: tone } : {}) })
}

/**
 * The other plugin that matters: whatsnext writes the handoff, but only in a project that went through `whatsnext init`
 * (its hook answers `wrap up` there alone). A listing that fails says it is not installed.
 */
async function neighbours($: EngineInterface) {
  const installed = await whatsnextInstalled($)
  if (installed === undefined) {
    await log($, 'before the cache goes cold: could not list the commands; whatsnext taken as not installed')
    return { whatsnext: false }
  }
  if (!installed) return { whatsnext: false }
  // whatsnext answers whether this is its project; the answer is kept for 10 minutes so a session's turn ends do not each start it.
  const now = await $.clock.now()
  if (!projectFlag || now - projectFlag.at > 10 * 60_000) projectFlag = { at: now, value: await whatsnextInitialized($) }
  const ready = projectFlag.value
  if (!ready && coldMode === 'save a handoff') await log($, 'before the cache goes cold: whatsnext is installed but this project has not been through "whatsnext init"; compacting instead of saving a handoff')
  return { whatsnext: ready }
}

// ---- The Cache timer, and the cold-compact tip on every path (P-80, ADR 0094 group 3) ---------------------------------
//
// After every main-chat turn the Cache row says when the cache goes cold, what coming back then costs and how full the conversation
// is, with Compact now and (when whatsnext can write it) Save handoff note. An offer or a keep-warm row takes the row over from the
// timer line; a context warning joins it. The Cache timer row hides only this line. When the cache has expired on an Opus or Fable
// chat, the cold-compact tip shows, whichever path ran before (keep warm, an offer, a handoff, nothing), and for a reopened chat at
// the session's start. The tip has its own timer, apart from the session's one before-cold timer (armCold).

/** The timer row as drawn: its line, the line without the context part (the context warning goes after it) and its buttons. Cleared when another row takes the cache row. */
let timerRow: { text: string; lead: string; buttons: ColdButton[] } | null = null
const TIMER_COMPACT: ColdButton = { id: 'compact', label: 'Compact Now' }
const TIMER_HANDOFF: ColdButton = { id: 'handoff', label: 'Save Handoff' }
/** On the cold row (Clear chat): puts /clear in the prompt box, so the next prompt reads nothing old. */
const COLD_FRESH: ColdButton = { id: 'fresh', label: 'Clear chat' }

/** What the timer row's bar is drawn from, so the 3-second timer can redraw it as the cache life runs down (P-84). Null on the idle-compact line. */
let timerArgs: { coldAt: number; cost: string; warm?: string; percent?: number } | null = null

/** The idle-compact row as drawn, so the 3-second timer can turn it to the past tense once `at` has passed. Null on every other row. */
let idleArgs: { at: number; percent?: number } | null = null

/** From the 3-second timer: once the idle-compact time has passed, redraws that row in the past tense, without Compact Now (Save Handoff stays). */
async function tickIdleCompact($: EngineInterface) {
  const a = idleArgs
  const row = timerRow
  if (!a || !row) return
  if ((await $.clock.now()) < a.at) return
  if (!timerIsOn((await $.state.get(BAND).catch(() => undefined))?.value)) return
  idleArgs = null
  const text = idleCompactDoneText(a)
  const buttons = row.buttons.filter(b => b !== TIMER_COMPACT)
  timerRow = { text, lead: `${idleCompactDoneText({ at: a.at })}.`, buttons }
  await showCold($, text, buttons, true)
  await log($, `cache timer: ${text}`)
}

/** From the 3-second timer: redraws the timer row's bar when a cell changes, while the row is still on the band as drawn. The clock time beside it stays right if a redraw is missed. */
async function tickTimer($: EngineInterface) {
  const a = timerArgs
  const row = timerRow
  if (!a || !row) return
  const now = await $.clock.now()
  if (now >= a.coldAt) return
  const b = coldBar(a.coldAt, now, cacheTtl)
  const text = timerText({ ...a, bar: b.bar })
  if (text === row.text) return
  if (!timerIsOn((await $.state.get(BAND).catch(() => undefined))?.value)) return
  timerRow = { ...row, text, lead: `${timerText({ coldAt: a.coldAt, cost: a.cost, warm: a.warm, bar: b.bar })}.` }
  await showCold($, text, row.buttons, true, undefined, undefined, { text: b.bar, color: b.tone })
}

/** True when the cache row on `band` is the timer row, still as drawn. */
const timerIsOn = (band: Band | null | undefined) => timerRow !== null && !!band?.cold?.length && band.coldText === timerRow.text

/** How full the conversation is, in whole percent of the window; undefined when the window or the size is not known. */
async function contextPercent($: EngineInterface): Promise<number | undefined> {
  const ctx = (await usageNow($))?.context
  const base = contextBase(ctx?.window, ctx?.breakdown?.autoCompactThreshold)
  return base !== undefined && lastContext > 0 ? Math.round((lastContext / base) * 100) : undefined
}

/** Draws the timer row for `turn`. Not with Cache timer off or the band off; any later row (an offer, a keep-warm run) replaces it. */
async function showTimer($: EngineInterface, turn: ColdTurn, idleCompact: boolean) {
  if (!cacheTimer || bandMode === 'off') return
  const percent = await contextPercent($)
  const pctPart = percent === undefined ? {} : { percent }
  let lead: string
  let text: string
  let tone: Band['coldTone'] | undefined
  timerArgs = null
  idleArgs = null
  if (idleCompact) {
    const at = (lastRequestAt || turn.endedAt) + IDLE_COMPACT_AFTER
    idleArgs = { at, ...pctPart }
    text = idleCompactTimerText({ at, ...pctPart })
    lead = idleCompactTimerText({ at })
  } else {
    const rates = billing === 'subscription' ? await windowPerDollar($) : undefined
    const cost = coldCostText(turn.cold, rates).replace(/^about /, '~')
    const coldAt = turn.endedAt + cacheTtl
    const b = coldBar(coldAt, await $.clock.now(), cacheTtl)
    tone = { text: b.bar, color: b.tone }
    const warm = warmCostText(turn, rates).replace(/^about /, '~')
    text = timerText({ coldAt, cost, warm, bar: b.bar, ...pctPart })
    lead = timerText({ coldAt, cost, warm, bar: b.bar })
    timerArgs = { coldAt, cost, warm, ...pctPart }
  }
  lead = `${lead}.`
  const buttons = [...(compactOff() ? [] : [TIMER_COMPACT]), ...(turn.whatsnext ? [TIMER_HANDOFF] : [])]
  timerRow = { text, lead, buttons }
  await showCold($, text, buttons, true, undefined, undefined, tone)
  await log($, `cache timer: ${text}`)
}

/**
 * When the cache has gone cold on a chat too small for the cold-compact tip: the timer row in the past tense, with Clear chat alone.
 * Compact now and Save handoff note are left off: after cold, each costs the same full reload as the next prompt.
 */
async function showColdRow($: EngineInterface, c: { tier: Tier; context: number; coldAt: number }) {
  if (!cacheTimer || bandMode === 'off' || mainBusy) return
  // It replaces only the stale timer row, or an empty row: a keep-warm result or an offer stays as it is.
  const band = (await $.state.get(BAND).catch(() => undefined))?.value
  if (band?.coldText && !timerIsOn(band)) return
  const rates = billing === 'subscription' ? await windowPerDollar($) : undefined
  const cost = coldCostText(idleCost(prices[c.tier], c.context).resend, rates).replace(/^about /, '~')
  // whatsnext knows whether this session's note is written (any source: rightsize, a typed wrap up, its own idle wrap-up).
  // An older whatsnext that cannot say gets the offer.
  let handoff: 'offer' | 'saved' | 'none' = 'none'
  if ((await neighbours($)).whatsnext) {
    const got = await whatsnextFresh($)
    handoff = 'fresh' in got && !got.fresh.wrapUpFirst ? 'saved' : 'offer'
  }
  const text = coldRowText({ coldAt: c.coldAt, cost, handoff })
  const buttons = handoff === 'offer' ? [COLD_FRESH, TIMER_HANDOFF] : [COLD_FRESH]
  timerRow = { text, lead: text, buttons }
  coldRowOn = true
  await showCold($, text, buttons, true)
  await log($, `cache timer: ${text}`)
}
/** True while the cold row is on the band: its Save handoff note says so when done, and keeps Clear chat. */
let coldRowOn = false

/** Save handoff note on the cold row: whatsnext's wrap-up, sent now; the row then offers Clear chat. */
async function pressColdHandoff($: EngineInterface) {
  coldRowOn = false
  timerRow = null
  coldDone = true
  coldPrompt = WRAP_UP
  try {
    const sent = await $.prompt.submit({ text: WRAP_UP })
    if (sent.drop !== undefined) {
      await log($, `cold row: "${WRAP_UP}" was refused (${sent.drop})`)
      return
    }
    await showCold($, 'Saved a handoff note. New topic? Clear chat.', [COLD_FRESH])
    await log($, `cold row: submitted "${WRAP_UP}" to whatsnext after the cache went cold`)
  } catch (err) {
    await log($, `cold row handoff failed: ${err instanceof Error ? err.message : String(err)}`)
  } finally {
    coldPrompt = null
  }
}

async function pressFresh($: EngineInterface) {
  await setBand($, null)
  timerRow = null
  coldRowOn = false
  const filled = await $.prompt.fill({ text: '/clear', mode: 'replace' }).catch(() => null)
  await log($, filled?.isFilled === true ? 'cold row: Clear chat put /clear in the prompt box' : 'cold row: Clear chat could not fill the prompt box')
}

let tipTimer: Timer | null = null
/** Every cancel and every new turn bumps this: a tip callback that wakes up under an older number does nothing. */
let tipGen = 0

function cancelTip() {
  tipGen += 1
  tipTimer?.cancel()
  tipTimer = null
}

/**
 * At a main turn's end: the cold-compact tip waits for the cache to expire. It is armed only when it would be due (an Opus or Fable
 * chat, big enough to save the Idle warning amount), and not while Claude Code's idle compact will shrink the conversation first.
 * The cache's life counts from the last request that refreshed it, so a keep-warm run moves the tip along with each request.
 */
async function armTip($: EngineInterface, tier: Tier, context: number, idleCompact: boolean) {
  cancelTip()
  if (off || !cacheOn || bandMode === 'off' || idleCompact) return
  const due = !compactOff() && tipDue(prices, tier, context, idleWarning ?? COLD_MIN, summaryNow()) !== undefined
  // Not due: the cold row takes the timer row's place instead, so it waits only when the timer row is on.
  if (!due && !cacheTimer) return
  const gen = tipGen
  const arm = async (at: number) => {
    const wait = Math.max(0, at - (await $.clock.now()))
    if (gen !== tipGen) return
    tipTimer?.cancel()
    tipTimer = $.clock.after(wait, () => {
      tipTimer = null
      if (gen !== tipGen || off) return
      void tipFire().catch(err => log($, `cold-compact tip failed: ${err instanceof Error ? err.message : String(err)}`))
    })
  }
  const tipFire = async () => {
    const coldAt = Math.max(lastTurnAt, lastWarmAt) + cacheTtl
    if ((await $.clock.now()) < coldAt) return arm(coldAt)
    if (coldTip || mainBusy) return
    if (due) await showColdTip($, { tier, context })
    else await showColdRow($, { tier, context, coldAt })
  }
  await arm(Math.max(lastTurnAt, lastWarmAt) + cacheTtl)
}

/**
 * At a session's start: a reopened chat whose last turn ended more than one cache life ago is cold, so the tip shows before the
 * person types, when it is due for its size. The turn's time and size are the store's last-turn record; the model is the one the
 * session reports, else the one the last turn ran on. With any of them missing, nothing shows.
 */
async function reopenedTip($: EngineInterface) {
  try {
    if (off || !cacheOn || !interactive || bandMode === 'off' || !sessionId) return
    const last = (await lastTurns($))[sessionId]
    if (!last || !(last.at > 0) || !(last.context > 0)) return
    const live = tierOf(await $.session.model().catch(() => undefined))
    const tier = live ?? (TIERS.includes(last.tier as Tier) ? last.tier : undefined)
    if (!tier) {
      await log($, 'cold-compact tip: a reopened chat, but its model is not known at the start')
      return
    }
    if ((await $.clock.now()) - last.at <= cacheTtl) return
    if (!compactOff() && tipDue(prices, tier, last.context, idleWarning ?? COLD_MIN, summaryNow()) !== undefined) await showColdTip($, { tier, context: last.context })
    else await showColdRow($, { tier, context: last.context, coldAt: last.at + cacheTtl })
  } catch (err) {
    await log($, `cold-compact tip (reopened chat) failed: ${err instanceof Error ? err.message : String(err)}`)
  }
}

// Arms the session's one timer for `at` (ms): `fn` runs then, unless the timer was cancelled, a newer round began or
// rightsize is off. `$.clock.after` is the engine's API for a long wait: its callback is kept in the plugin's
// environment, so it does not hang on the budget of the hook that scheduled it. An earlier timer is replaced.
async function armCold($: EngineInterface, gen: number, at: number, fn: () => Promise<void>) {
  const wait = Math.max(0, at - (await $.clock.now()))
  if (gen !== coldGen) return
  stopColdTimer()
  coldTimer = $.clock.after(wait, () => {
    coldTimer = null
    if (gen !== coldGen || off) return
    void fn().catch(err => log($, `before the cache goes cold failed: ${err instanceof Error ? err.message : String(err)}`))
  })
}

// At a main turn's end, in the session's own model's prices. Every turn gets the Cache timer row (showTimer) and the
// cold-compact tip's timer (armTip). Skipped for the rest: rightsize off, Cache or the row off, no conversation, one whose action
// would not save anything (netSaving), one that Claude Code compacts itself, and a round already done after the person's last prompt.
async function coldCheck($: EngineInterface) {
  // The cold-compact tip is walking the person through its steps: a turn that ends on the way (a /compact) leaves it alone.
  if (coldTip && coldTip.step >= 1 && coldTip.step <= 3) return
  coldTip = null
  cancelTip()
  await closeOffer($, 'ignored')
  cancelCold($, 'a newer turn ended')
  coldTurn = null
  timerRow = null
  coldRowOn = false
  // An offer for an earlier turn is stale now: this turn gets its own, or none.
  if ((await $.state.get(BAND).catch(() => undefined))?.value?.cold) await setBand($, null)
  if (off || !cacheOn) return
  const context = lastContext
  if (!context) return
  const tier = (await situation($)).tier
  const idle = idleCost(prices[tier], context, summaryNow())
  const cold = idle.resend
  // Claude Code compacts this session by itself while it sits idle: no pings (they do not reset its timer and would pay for the
  // uncached summary after it), no offer, no rightsize compact. The row says when it compacts; a handoff note is saved before.
  const idleCompact = await idleCompactNow($, context)
  // The cold-compact tip, whichever path runs below (or none): it waits for the cache to expire (P-80).
  await armTip($, tier, context, idleCompact)
  // A handoff or a compaction ran since the person's last prompt: the turn it caused starts no round, and the row says what was done.
  if (coldDone) return
  const { whatsnext } = await neighbours($)
  const task = (await currentTask($))?.id
  const turn: ColdTurn = { endedAt: lastTurnAt || (await $.clock.now()), context, tier, cold, whatsnext, ...(task ? { task } : {}), ends: {} }
  coldTurn = turn
  await showTimer($, turn, idleCompact)
  if (coldMode === 'off') return
  // Cache Off (ADR 0094): no keep warm, no offer, no handoff note before the cache goes cold. The timer line above follows Cache timer.
  if (modeOf('cache') === 'off') {
    await log($, 'before the cache goes cold: nothing to do, the Cache area is Off')
    return
  }
  // Every stretch of idle time is logged, whatever the row does with it (P-40).
  await openStretch($, context, cold)
  if (idleCompact) {
    await log($, `before the cache goes cold: nothing to do, Claude Code compacts this session by itself 54 minutes after the last request (${context} tokens, at or above its idle-compact threshold)`)
    // whatsnext saves a handoff note before Claude Code compacts, so the compact has something to keep (its PreCompact text points to the note).
    // When whatsnext does it itself (wrapup.autoIdle, at 45 minutes), rightsize adds none: one note, not two.
    if (whatsnext) {
      const at = (lastRequestAt || turn.endedAt) + IDLE_COMPACT_AFTER - leadMs(cacheTtl)
      await log($, `before the cache goes cold: handoff note ${Math.round(leadMs(cacheTtl) / 60_000)} min before Claude Code's idle compact, unless whatsnext saves one itself`)
      await armCold($, coldGen, at, () => idleHandoff($, turn))
    }
    return
  }
  const plan = coldPlan(coldMode, whatsnext)
  // The row acts only on a conversation big enough to matter, by the Idle warning amount (COLD_MIN while that is off), and
  // when its action saves something: its own cost taken off coming back cold.
  if (cold < (idleWarning ?? COLD_MIN)) return
  // Cache asks, and Before the cache goes cold is not the person's own: one question where keep warm would run by itself.
  if (plan.action === 'pays' && !coldYours && modeOf('cache') === 'ask') return askKeepWarm($, turn)
  const net = netSaving(plan.action, { cold, ping: pingCost(prices[tier], context), compact: idle.compact })
  if (plan.action !== 'off' && net <= 0) {
    await log($, `before the cache goes cold: ${plan.action} skipped, it would cost ${money(cold - net)} against ${money(cold)} cold`)
    return
  }
  const gen = coldGen
  if (plan.action === 'pays') {
    await startPays($, turn)
  } else if (plan.action === 'warm') {
    await startWarm($, turn, planLength(plan, turn.endedAt, usualStart(runLog, await $.clock.now()).minutes), coldMode)
  } else if (plan.action === 'handoff' || plan.action === 'compact') {
    await log($, `before the cache goes cold: ${plan.action} ${Math.round(leadMs(cacheTtl) / 60_000)} min before it expires (${money(cold)} cold, ${Math.round(context / 1000)}K tokens on ${TIER_NAME[tier]})`)
    await armCold($, gen, turn.endedAt + cacheTtl - leadMs(cacheTtl), () => atCold($, turn, plan.action as 'handoff' | 'compact'))
  } else if (plan.action === 'ask') {
    // A cache of 1 hour or more has time: the offer waits, so it does not sit on the band while the person reads the answer.
    if (cacheTtl >= 60 * 60_000) await armCold($, gen, offerAt(turn.endedAt, cacheTtl), () => offerCold($, turn))
    else await offerCold($, turn)
  }
}

// ---- Keep warm, when the Cache area asks (ADR 0094, group 3) --------------------------------------------------------
//
// With Cache set to Ask (and Before the cache goes cold not the person's own), where keep warm would pay the band asks one
// question: "Keep warm until 1:00 AM? ~$0.10", with Keep warm and Save handoff note. It is a band question: it never holds
// anything. Without an answer by the time the cache goes cold, whatsnext saves a handoff note; without whatsnext, nothing happens.
// Where keeping warm would not pay there is no question: the Cache timer row stays alone.

const KEEP_WARM_HEADER = 'Keep warm'
const KEEP_WARM_NOTE = 'Save handoff note'

async function askKeepWarm($: EngineInterface, turn: ColdTurn) {
  const now = await $.clock.now()
  const rates = billing === 'subscription' ? await windowPerDollar($) : undefined
  const tag = (d: number) => (billing === 'subscription' && rates ? bandShareText(shareOf(d, rates)) : costTag(d, billing === 'subscription', rates))
  const offered = keepWarmChoices({ ttl: cacheTtl, endedAt: turn.endedAt, cold: turn.cold, ping: pingCost(prices[turn.tier], turn.context), startMinutes: usualStart(runLog, now).minutes, tag })
  const picked = offered.find(c => c.endsAt !== undefined && c.cost !== undefined)
  if (!picked || picked.endsAt === undefined || picked.cost === undefined) {
    await log($, `before the cache goes cold: no question, keeping warm would not pay (${money(turn.cold)} cold)`)
    return
  }
  turn.ends[picked.id] = picked.endsAt
  const day = (ms: number) => new Date(ms).toDateString()
  const until = `${clock12(picked.endsAt)}${day(picked.endsAt) === day(turn.endedAt) ? '' : ' tomorrow'}`
  const cost = billing === 'subscription' ? tag(picked.cost) : `~${tag(picked.cost)}`
  const second: ColdButton = turn.whatsnext ? { id: 'handoff', label: KEEP_WARM_NOTE } : { id: 'let-go', label: 'Let it go cold' }
  const q: Question<string> = { header: KEEP_WARM_HEADER, question: `Keep warm until ${until}? ${cost}`, options: [['Keep warm', picked.id], [second.label, second.id]] }
  // Always do this only: after three Keep warms in a row. Three noes offer nothing, and the case stays open.
  const offer = (await offerOf($, 'keepWarm')) === 'yes' ? ('yes' as const) : undefined
  const gen = coldGen
  const deadline = turn.endedAt + cacheTtl - leadMs(cacheTtl)
  const show = async () => {
    if (coldTurn !== turn || mainBusy || turn.endedAt + cacheTtl <= (await $.clock.now())) return
    const sure = turn.whatsnext ? 'a handoff note is saved before the cache goes cold' : 'nothing changes'
    if (await bandCanAsk($)) await askBand($, { ...withOffer(q, offer), ifNone: sure }, 'prompt', true, { kind: 'keepWarm', turn, id: picked.id, ...(offer ? { offer } : {}) })
    await log($, `before the cache goes cold: asked to keep warm until ${until} (${cost}); no answer: ${sure}`)
    await armCold($, gen, deadline, () => keepWarmUnanswered($, turn))
  }
  // A cache of 1 hour or more has time: the question waits, as an offer does, so it is not on the band while the answer is read.
  if (cacheTtl >= 60 * 60_000) await armCold($, gen, offerAt(turn.endedAt, cacheTtl), show)
  else await show()
}

/** The cache is about to go cold and the Keep warm question has no answer: its question goes, and with whatsnext a handoff note is saved. */
async function keepWarmUnanswered($: EngineInterface, turn: ColdTurn) {
  const at = bandAsks.findIndex(x => x.why.kind === 'keepWarm' && x.why.turn === turn)
  if (at >= 0) bandAsks.splice(at, 1)
  await showQuestion($)
  if (turn.answered) return
  await logUnanswered($, KEEP_WARM_HEADER, turn.whatsnext ? 'a handoff note is saved' : 'nothing changes')
  if (turn.whatsnext) await idleHandoff($, turn)
}

/** The Keep warm answer: keep warm until the time asked, or save the handoff note. Gone stale (a newer turn): nothing. */
async function answerKeepWarm($: EngineInterface, why: Extract<BandWhy, { kind: 'keepWarm' }>, v: unknown) {
  const turn = why.turn
  // The answer counts, and the third button's setting stands, even when the question has gone stale.
  const said = await learnAnswer($, 'keepWarm', why.offer, v as Offered<string> | undefined, why.id)
  if (coldTurn !== turn || mainBusy) return
  if (said === 'yes') {
    turn.answered = true
    return runCold($, turn, why.id)
  }
  if (v === 'handoff' && turn.whatsnext) {
    turn.answered = true
    return runCold($, turn, 'handoff')
  }
  if (v === 'let-go') {
    turn.answered = true
    cancelCold($, 'let it go cold')
    await log($, 'before the cache goes cold: let it go cold')
  }
}

// The offer: the cache row shows when the cache goes cold and what coming back cold costs, with one button: the choice
// the person picked most often in their last 10 answered offers, else the first priced keep-warm choice (or the handoff
// or the compaction). The other choices are in the ⋯ menu, in a fixed order. After 3 of the same answer the row asks
// whether to make it a standing rule; after 5 offers with no answer, whether to stop offering. Nobody presses a button:
// nothing happens, and the cache goes cold.
async function offerCold($: EngineInterface, turn: ColdTurn) {
  if (bandMode === 'off') {
    await log($, 'before the cache goes cold: no offer, the band is off')
    return
  }
  const now = await $.clock.now()
  if (mainBusy) {
    await log($, 'before the cache goes cold: no offer, a turn is running')
    return
  }
  // The usage-limit advice is on the cache row: it says more about this session's cache than the offer would.
  if (((await $.state.get(BAND).catch(() => undefined))?.value?.coldMore ?? []).some(m => m.id === LIMIT_WHY_ID)) {
    await log($, 'before the cache goes cold: no offer, the usage-limit advice is on the band')
    return
  }
  if (turn.endedAt + cacheTtl <= now) {
    await log($, 'before the cache goes cold: no offer, the cache already went cold')
    return
  }
  const rates = billing === 'subscription' ? await windowPerDollar($) : undefined
  const ping = pingCost(prices[turn.tier], turn.context)
  const usual = usualStart(runLog, now)
  const warmChoices = keepWarmChoices({ ttl: cacheTtl, endedAt: turn.endedAt, cold: turn.cold, ping, startMinutes: usual.minutes, tag: d => (billing === 'subscription' && rates ? bandShareText(shareOf(d, rates)) : costTag(d, billing === 'subscription', rates)) })
  for (const c of warmChoices) if (c.endsAt !== undefined) turn.ends[c.id] = c.endsAt
  const args = { ttl: cacheTtl, endedAt: turn.endedAt, cost: coldCostText(turn.cold, rates), warm: warmCostText(turn, rates), breakEven: breakEvenMs(turn.cold, ping, cacheTtl) }
  const text = offerText({ ...args, now })
  const all: ColdButton[] = [
    ...warmChoices.map(c => ({ id: c.id, label: c.label })),
    ...(turn.whatsnext ? [{ id: 'handoff', label: 'Save a handoff' }] : compactOff() ? [] : [{ id: 'compact', label: 'Compact now' }]),
    { id: 'let-go', label: 'Let it go cold' },
    { id: 'off', label: "Don't offer again" },
  ]
  const ids = all.map(c => c.id)
  const learned = learnedChoice(runLog, ids)
  const first = all.find(c => c.id === learned) ?? (all[0] as ColdButton)
  turn.offer = { text, first, more: all.filter(c => c !== first), args }
  // At most one question, each at most once: the back-off first, as a person who ignores the offer has no standing rule to make.
  const asked = await coldAsked($)
  const standing = standingChoice(runLog, ids, asked)
  if (ignoredLately(runLog) && !asked.includes(STOP_ASKED)) {
    turn.ask = { kind: 'stop' }
    await markAsked($, STOP_ASKED)
  } else if (standing) {
    turn.ask = { kind: 'always', choice: standing }
    await markAsked($, standing)
  }
  offerOpen = true
  await showOffer($, turn)
  // The cache goes cold with the offer unanswered: that is its outcome.
  await armCold($, coldGen, turn.endedAt + cacheTtl, () => closeOffer($, 'ignored'))
  await log($, `before the cache goes cold: offered ${warmChoices.map(c => c.id).join(', ') || 'no keep-warm time'}, button ${first.id}${learned ? ' (the one picked most)' : ''}${turn.ask ? `, asked ${turn.ask.kind === 'stop' ? 'whether to stop offering' : alwaysText(turn.ask.choice)}` : ''} (${money(turn.cold)} cold, ${Math.round(turn.context / 1000)}K tokens on ${TIER_NAME[turn.tier]}${usual.fallback ? `, usual start 9:00 by default, ${usual.days} days of runs` : ''})`)
}

/** Once a minute, from the 3-second timer: redraws the offer's line when its minute has changed. Not while a question is on the row. */
async function tickOffer($: EngineInterface) {
  const turn = coldTurn
  if (!offerOpen || !turn?.offer || turn.ask) return
  const text = offerText({ ...turn.offer.args, now: await $.clock.now() })
  if (text === turn.offer.text) return
  turn.offer.text = text
  await showOffer($, turn)
}

/** Puts the turn's offer on the cache row: its line and one button, or the question it asks instead. */
async function showOffer($: EngineInterface, turn: ColdTurn) {
  const o = turn.offer
  if (!o) return
  const yesNo: ColdButton[] = [{ id: 'ask-yes', label: 'Yes' }, { id: 'ask-no', label: 'No' }]
  if (turn.ask?.kind === 'always') await showCold($, alwaysText(turn.ask.choice), [...yesNo, o.first], true, o.more)
  else if (turn.ask?.kind === 'stop') await showCold($, 'Stop offering to keep the cache warm?', yesNo, true, [o.first, ...o.more])
  else await showCold($, o.text, [o.first], true, o.more, undefined, offerCountdown({ ...o.args, now: await $.clock.now() }))
}

/** The offers a question was already asked about, in the store: a choice's id, or `stop`. Each is asked once, whatever the answer. */
const COLD_ASKED = 'coldAsked'
const STOP_ASKED = 'stop'

async function coldAsked($: EngineInterface): Promise<string[]> {
  const v = await $.store.get(COLD_ASKED).catch(() => undefined)
  return Array.isArray(v) && v.every(x => typeof x === 'string') ? v : []
}

async function markAsked($: EngineInterface, key: string) {
  await $.store.set(COLD_ASKED, [...new Set([...(await coldAsked($)), key])]).catch(() => undefined)
}

/** The offer's outcome goes in the run log, once: the choice pressed, or `ignored`. After that the offer has none to give. */
async function closeOffer($: EngineInterface, picked: string) {
  if (!offerOpen) return
  offerOpen = false
  const line: RunLine = { at: new Date(await $.clock.now()).toISOString(), kind: 'cold', session: sessionId, choice: picked }
  await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
  runLog.push(line)
}

/** What the run has used, in the band's one unit; undefined before the first request. */
const usedText = (w: Warming) => (w.pings === 0 && w.spent === 0 ? undefined : usedTag(w.spent, billing === 'subscription', w.rates))

/** The keep-warm status row: one Stop button; "Don't keep warm again" (the row set to off) waits in the ⋯ menu. Before the first request it shows the zero text in the band's unit. */
function showWarming($: EngineInterface, w: Warming) {
  const text = warmingText({ until: w.until, used: usedText(w) ?? (billing === 'subscription' ? '~0% used' : '$0.00') })
  const stop = { id: 'stop', label: 'Stop' }
  const off = { id: 'off', label: "Don't keep warm again" }
  const n = w.note
  return n ? showCold($, `${n.text} ${text}`, [n.button, ...(n.extra ? [n.extra] : []), stop], true, [...n.more, off]) : showCold($, text, w.extend ? [EXTEND, WRAP, stop] : [stop], true, [off])
}

/**
 * Puts advice on the cache row. While keep warm runs it joins that row (keep warm goes on, and Stop stays); a run that already
 * carries advice, or an offer up, keeps the row, and the advice waits for a later turn's end. False when it was not shown.
 */
async function showAdvice($: EngineInterface, note: CacheNote): Promise<boolean> {
  if (coldTurn?.offer || pays?.row === 'countdown') return false
  // The Cache timer row takes the context warning into its own line: one Cache row. With Start fresh offered, it already saves the note.
  const timer = timerRow
  if (note.withTimer && timer && timerIsOn((await $.state.get(BAND).catch(() => undefined))?.value)) {
    timerRow = null
    const handoff = timer.buttons.filter(b => b.id === TIMER_HANDOFF.id && !note.extra)
    await showCold($, `${timer.lead} ${note.text}`, [note.button, ...(note.extra ? [note.extra] : []), ...handoff], true, [...note.more])
    return true
  }
  if (warming) {
    if (warming.note) return false
    warming.note = note
    await showWarming($, warming)
    return true
  }
  await showCold($, note.text, [note.button, ...(note.extra ? [note.extra] : [])], true, [...note.more])
  return true
}

/** Takes advice off the cache row: off the keep-warm row while it runs, else the whole row. */
async function clearAdvice($: EngineInterface) {
  if (warming?.note) {
    warming.note = undefined
    await showWarming($, warming)
    return
  }
  await clearColdRow($)
}

/** The keep-warm run ends: `what` is the band's last word on it, without a full stop. */
async function endWarm($: EngineInterface, w: Warming, what: string) {
  if (warming === w) {
    warming = null
    stopColdTimer()
  }
  await showCold($, warmEndText(what, usedText(w)))
}

/** Writes one `warm` line to the run log: the report counts its cost as rightsize's own, so it lowers Total saved. It carries the task the cache belongs to, whose total counts it. */
async function logWarm($: EngineInterface, c: ColdTurn, cost: number) {
  const line: RunLine = { at: new Date().toISOString(), kind: 'warm', session: sessionId, ...(c.task ? { task: c.task } : {}), warmRun: new Date(c.endedAt).toISOString(), tier: c.tier, context: c.context, overhead: round(cost), ...(c.pays ? { pays: true } : {}) }
  await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
  runLog.push(line)
}

/**
 * The person's returning prompt arrived at `now`: when keep warm earned it (warm.ts warmReturned), the prompt's first request
 * is checked next (settleWarm). Any other prompt clears the check. Called before the run is cancelled.
 */
async function noteReturn($: EngineInterface) {
  const c = coldTurn
  warmReturn = c && warmReturned({ now: await $.clock.now(), endedAt: c.endedAt, lastWarmAt, ttl: cacheTtl }) ? c : null
}

/**
 * The first request of a prompt that came back to a kept-warm cache: it must have read at least ~80% of the kept conversation
 * from the cache. Then one `warmSaved` line records what coming back cold would have cost (the requests stay their own cost
 * lines); otherwise the log says the cache missed and nothing is saved.
 */
async function settleWarm($: EngineInterface, c: ColdTurn, u: Usage) {
  if (!cacheHeld(u.cache_read_input_tokens, c.context)) {
    await log($, `keep warm: the cache missed on return (the first request read ${u.cache_read_input_tokens} of ${c.context} tokens), so no saving is counted`)
    return
  }
  const line: RunLine = { at: new Date().toISOString(), kind: 'warmSaved', session: sessionId, ...(c.task ? { task: c.task } : {}), tier: c.tier, context: c.context, saved: round(c.cold), ...(c.pays ? { pays: true } : {}) }
  await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
  runLog.push(line)
  await log($, `keep warm: the cache held on return (read ${u.cache_read_input_tokens} of ${c.context} tokens); coming back cold would have cost ${money(c.cold)}`)
  // The band's session total counts it now.
  const band = (await $.state.get(BAND).catch(() => undefined))?.value
  if (band) await setBand($, band)
}

// Keeps the cache warm for `ms` after the turn ended: one request through $.model.fork each (cache life - lead), which
// re-reads the conversation from the cache and so refreshes it. Never past the point where the requests cost more than
// coming back cold.
async function startWarm($: EngineInterface, c: ColdTurn, ms: number, how: string) {
  const ping = pingCost(prices[c.tier], c.context)
  const plan = warmPlan({ ms, ttl: cacheTtl, cold: c.cold, ping, endedAt: c.endedAt })
  if (plan.capped) await log($, `keep warm capped at ${plan.pings} ping${plan.pings === 1 ? '' : 's'}: more would cost more than coming back cold (${money(c.cold)})`)
  if (plan.pings < 1) {
    await log($, `keep warm not started: one request costs more than coming back cold (${money(ping)} against ${money(c.cold)})`)
    return
  }
  const gen = ++coldGen
  const w: Warming = { until: plan.endsAt, pings: 0, spent: 0, rates: billing === 'subscription' ? await windowPerDollar($) : undefined }
  warming = w
  await log($, `keeping warm until ${clockText(plan.endsAt)} (${how}): ${plan.pings} request${plan.pings === 1 ? '' : 's'} planned, about ${money(plan.cost)}, one every ${Math.round(pingEvery(cacheTtl) / 60_000)} min`)
  await showWarming($, w)
  await armPing($, gen, c, w, 1, plan.pings)
}

/** Arms the timer for ping `k` of `count`: the first is one cache life less the lead after the turn ended, and each one arms the next. */
function armPing($: EngineInterface, gen: number, c: ColdTurn, w: Warming, k: number, count: number) {
  return armCold($, gen, c.endedAt + k * pingEvery(cacheTtl), () => sendPing($, gen, c, w, k, count))
}

/**
 * One keep-warm request of a run: the fork, its cost on the run and in the log, and the two stops every run has: a failed
 * request and a cache miss (the request read under 80% of the conversation, so more would pay full price again). `go` when the
 * run may go on; `stop` when it ended (the band says so), or a newer round began.
 */
async function pingOnce($: EngineInterface, gen: number, c: ColdTurn, w: Warming): Promise<'go' | 'stop'> {
  const r = await $.model.fork({ prompt: PING_PROMPT }).catch((err: unknown) => ({ isAnswered: false as const, reason: `error: ${err instanceof Error ? err.message : String(err)}`, usage: undefined }))
  const usage = 'usage' in r ? r.usage : undefined
  otherSpend += 1
  // A request that came back with no usage still read the conversation from the cache.
  const cost = r.isAnswered || usage ? pingCost(prices[c.tier], c.context, usage) : 0
  w.pings += r.isAnswered ? 1 : 0
  w.spent += cost
  if (r.isAnswered || cost > 0) await logWarm($, c, cost)
  if (r.isAnswered) lastWarmAt = await $.clock.now()
  if (gen !== coldGen) return 'stop'
  if (!r.isAnswered) {
    const why = 'status' in r ? `${r.reason}${r.status === null ? '' : ` ${r.status}`}, ${r.error}` : r.reason
    await log($, `keep warm stopped: the request failed (${why})`)
    await endWarm($, w, 'Stopped keeping warm: a request failed')
    return 'stop'
  }
  if (usage && !cacheHeld(usage.cache_read_input_tokens, c.context)) {
    await log($, `keep warm stopped: the cache missed (the request read ${usage.cache_read_input_tokens} of ${c.context} tokens)`)
    await endWarm($, w, 'Stopped keeping warm: the cache missed')
    return 'stop'
  }
  return 'go'
}

// Ping `k` of `count`, when its timer fires. A turn running keeps the cache warm itself, and its end starts the next round. The run stops at a failed request and at a cache miss.
async function sendPing($: EngineInterface, gen: number, c: ColdTurn, w: Warming, k: number, count: number) {
  try {
    if (mainBusy) {
      await log($, 'keep warm skipped: a turn is running')
      if (warming === w) warming = null
      return
    }
    if ((await pingOnce($, gen, c, w)) === 'stop') return
    // The planned last request may end a little over: it is the end anyway. Before it, a run that costs more than planned stops.
    if (k < count && w.spent >= c.cold) {
      await log($, `keep warm stopped: ${money(w.spent)} spent, as much as coming back cold`)
      await endWarm($, w, 'Stopped keeping warm: it cost as much as coming back cold')
      return
    }
    if (k < count) {
      await showWarming($, w)
      await armPing($, gen, c, w, k + 1, count)
      return
    }
    await log($, `keep warm ended at ${clockText(w.until)}: ${pingsText(w.pings)}, ${money(w.spent)}`)
    await endWarm($, w, `Kept the cache warm until ${clockText(w.until)}`)
  } catch (err) {
    await log($, `keep warm failed: ${err instanceof Error ? err.message : String(err)}`)
    if (gen === coldGen && warming === w) warming = null
  }
}

// ---- Keep warm while it pays (P-40, ADR 0072) ---------------------------------------------------------------------
//
// The default of Before the cache goes cold. Decision point k is the time a keep-warm request is due: k x pingEvery after the
// turn ended, which is also the lead time before the cache's expiry. There, a request goes out when the person's own return
// chance pays for it (warm.ts paysSend), at most PAYS_MAX times (the Extend button goes beyond that), and never past
// break-even. When none goes out, the compaction gate runs at once: compact when that pays, else save a whatsnext handoff
// note, else nothing. On a cache of 1 hour or more the cache row shows the countdown with an Extend 1 hour button from
// OFFER_AFTER_MS after the turn. A prompt cancels all of it (cancelCold).

const EXTEND = { id: 'extend', label: 'Extend 1hr' }

/** The run for one turn's stretch. `row`: what the cache row shows: the countdown with Extend, "Warm until" (after an Extend press), or nothing. */
type Pays = {
  c: ColdTurn
  w: Warming
  gen: number
  /** The next decision point's number, from 1. */
  k: number
  /** Requests the rule sent; Extend presses not yet used. */
  rule: number
  extra: number
  /** When the cache was last refreshed: the turn's end, then each answered request. */
  refreshed: number
  row: 'none' | 'countdown' | 'warm'
  /** The stretches this run decides from, and whether the self-check paused its requests. */
  stretches: Stretch[]
  paused: boolean
  /** What the countdown row is made of, and the text it last showed. */
  args?: { ttl: number; cost: string; warm?: string; breakEven: number }
  text?: string
}
let pays: Pays | null = null
/** The band said once this session that keep warm is paused (the self-check). */
let pausedSaid = false

const pct = (p: number) => `${Math.round(p * 100)}%`

/** At a main turn's end: plan the stretch. Arms the timer for the countdown row (a cache of 1 hour or more) or for the first decision point. */
async function startPays($: EngineInterface, turn: ColdTurn) {
  const now = await $.clock.now()
  const stretches = stretchesOf(runLog, billing, now)
  const check = paysCheck(runLog, now)
  turn.pays = true
  const gen = coldGen
  const p: Pays = { c: turn, w: { until: turn.endedAt + cacheTtl, pings: 0, spent: 0, rates: undefined }, gen, k: 1, rule: 0, extra: 0, refreshed: turn.endedAt, row: 'none', stretches, paused: check.paused }
  pays = p
  await log($, `keep warm while it pays: ${stretches.length} idle stretches on record (${billing})${stretches.length < PAYS_MIN_STRETCHES ? ', too few for a chance: one request at the first expiry on a cache of 1 hour or more, none on a shorter one' : ''} (${money(turn.cold)} cold, ${Math.round(turn.context / 1000)}K tokens on ${TIER_NAME[turn.tier]})`)
  if (check.paused) {
    await log($, `keep warm while it pays: paused, its last ${check.runs} runs cost ${money(-check.net)} more than they saved; the compaction check still runs`)
    if (!pausedSaid) {
      pausedSaid = true
      await showCold($, `Keep warm is paused: it cost more than it saved over its last ${check.runs} runs. In-turn keep warm still runs.`, undefined, true)
    }
  }
  if (cacheTtl >= 60 * 60_000 && !check.paused) await armCold($, gen, offerAt(turn.endedAt, cacheTtl), () => showPaysRow($, p))
  else await armPays($, p)
}

/** Arms the timer for decision point `p.k`. */
function armPays($: EngineInterface, p: Pays) {
  return armCold($, p.gen, p.c.endedAt + p.k * pingEvery(cacheTtl), () => payDecide($, p))
}

/** The cache row's text and button, from what it is made of; the minute it shows moves on with `now`. */
function paysLine(p: Pays, now: number) {
  const a = p.args as NonNullable<Pays['args']>
  return offerText({ ttl: a.ttl, endedAt: p.refreshed, cost: a.cost, warm: a.warm, breakEven: a.breakEven, now })
}

/** Puts the stretch's row on the band: the countdown with Extend, or "Warm until …" once Extend was pressed. */
async function showPays($: EngineInterface, p: Pays) {
  if (p.row === 'none' || !p.args) return
  const now = await $.clock.now()
  if (p.row === 'warm') {
    p.w.until = p.refreshed + cacheTtl + p.extra * pingEvery(cacheTtl)
    await showWarming($, p.w)
    return
  }
  p.text = paysLine(p, now)
  await showCold($, p.text, [EXTEND, WRAP], true, [{ id: 'off', label: "Don't keep warm again" }], undefined, offerCountdown({ ttl: p.args.ttl, endedAt: p.refreshed, now }))
}

/** From OFFER_AFTER_MS after the turn, on a cache of 1 hour or more: the countdown row. Then the first decision point. */
async function showPaysRow($: EngineInterface, p: Pays) {
  const now = await $.clock.now()
  const had = (await $.state.get(BAND).catch(() => undefined))?.value
  if (bandMode === 'off' || mainBusy || (had?.coldMore ?? []).some(m => m.id === LIMIT_WHY_ID) || p.c.endedAt + cacheTtl <= now) {
    await log($, 'keep warm while it pays: no countdown row (the band is off, a turn is running, the usage-limit advice is on the band, or the cache went cold)')
  } else {
    const rates = billing === 'subscription' ? await windowPerDollar($) : undefined
    p.w.rates = rates
    p.args = { ttl: cacheTtl, cost: coldCostText(p.c.cold, rates), warm: warmCostText(p.c, rates), breakEven: 0 }
    p.row = 'countdown'
    await showPays($, p)
  }
  await armPays($, p)
}

/** Once a minute, from the 3-second timer: redraws the countdown when its minute has changed, unless something else took the cache row. */
async function tickPays($: EngineInterface) {
  const p = pays
  if (!p || p.row !== 'countdown' || !p.args) return
  const text = paysLine(p, await $.clock.now())
  if (text === p.text) return
  const shown = (await $.state.get(BAND).catch(() => undefined))?.value?.coldText
  if (shown !== p.text) return
  await showPays($, p)
}

/** Extend 1 hour: one more request at the next decision point the rule does not cover. The row then reads like keep warm. */
async function pressExtend($: EngineInterface) {
  const p = pays
  if (!p || p.paused) return
  p.extra += 1
  if (p.row !== 'warm') {
    p.row = 'warm'
    p.w.extend = true
    warming = p.w
  }
  await log($, `keep warm while it pays: Extend 1 hour pressed, ${p.extra} extra request${p.extra === 1 ? '' : 's'} waiting for a decision point the rule does not cover`)
  await showPays($, p)
}

/** Decision point `p.k`: one request when the rule pays or an Extend press waits; otherwise the compaction gate. */
async function payDecide($: EngineInterface, p: Pays) {
  const gen = p.gen
  try {
    if (mainBusy) {
      await log($, 'keep warm while it pays skipped: a turn is running')
      if (pays === p) pays = null
      if (warming === p.w) warming = null
      return
    }
    const c = p.c
    const now = await $.clock.now()
    if (now >= p.refreshed + cacheTtl) {
      await log($, 'keep warm while it pays: the cache already went cold, nothing to keep')
      await endPays($, p)
      return
    }
    const ping = pingCost(prices[c.tier], c.context)
    const most = breakEvenPings(c.cold, ping)
    const d = paysSend({ stretches: p.stretches, k: p.k, ttl: cacheTtl, cold: c.cold, ping })
    const ruleOk = !p.paused && p.rule < PAYS_MAX && d.send
    const extraOk = !p.paused && !ruleOk && p.extra > 0
    const numbers = d.early ? `${p.stretches.length} stretches on record, fewer than ${PAYS_MIN_STRETCHES}` : `${pct(d.p ?? 0)} of ${d.n} stretches still going came back within the next cache life, ${money((d.p ?? 0) * c.cold)} expected against ${money(ping)} a request`
    if ((ruleOk || extraOk) && p.w.pings >= most) {
      await log($, `keep warm while it pays: no request at point ${p.k}, ${p.w.pings} requests are as many as pay against ${money(c.cold)} cold`)
    } else if (ruleOk || extraOk) {
      if (ruleOk) p.rule += 1
      else p.extra -= 1
      await log($, `keep warm while it pays: request ${p.w.pings + 1} at point ${p.k} (${ruleOk ? `rule: ${numbers}` : 'Extend 1 hour'})`)
      if ((await pingOnce($, gen, c, p.w)) === 'stop') {
        if (pays === p) pays = null
        return
      }
      p.refreshed = lastWarmAt
      p.k += 1
      await showPays($, p)
      await armPays($, p)
      return
    } else {
      await log($, `keep warm while it pays: no request at point ${p.k} (${p.paused ? 'paused by the self-check' : p.rule >= PAYS_MAX && d.send ? `the rule's ${PAYS_MAX} requests are used` : numbers})`)
    }
    await payGate($, p)
  } catch (err) {
    await log($, `keep warm while it pays failed: ${err instanceof Error ? err.message : String(err)}`)
    if (gen === coldGen && pays === p) pays = null
  }
}

/** The stretch is over with nothing more to do: the timer and the run's state go, and the countdown row with them. */
async function endPays($: EngineInterface, p: Pays) {
  if (pays === p) pays = null
  if (warming === p.w) warming = null
  if (p.row !== 'none') await clearColdRow($)
  p.row = 'none'
}

/**
 * No request covers the next expiry: compact when the chance the person comes back after it, times what a compaction saves on
 * that return, is more than the compaction costs (a prior stands in for the chance until the record is long enough). When it
 * does not pay: with whatsnext, a handoff note (no compaction); without, nothing. Logged with the numbers.
 */
async function payGate($: EngineInterface, p: Pays) {
  const c = p.c
  const price = prices[c.tier]
  const summaryTokens = summaryNow()
  const compact = idleCost(price, c.context, summaryTokens).compact
  const summaryCold = coldCost(prices, c.tier, summaryTokens)
  const expiry = (p.k - 1) * pingEvery(cacheTtl) + cacheTtl
  const g = compactGate({ stretches: p.stretches, atMs: expiry, cold: c.cold, summaryCold, compact })
  const chance = g.early ? `chance of a later return ${pct(g.p)} (starting value, ${p.stretches.length} stretches on record)` : `${pct(g.p)} of ${g.n} stretches still going at the expiry came back later`
  const numbers = `${chance}; it would save ${money(g.gain)} on average against ${money(compact)} to compact`
  await endPays($, p)
  if (g.pays) {
    await log($, `keep warm while it pays: compacting ${Math.round(leadMs(cacheTtl) / 60_000)} min before the expiry: ${numbers}`)
    await atCold($, c, 'compact')
  } else if (c.whatsnext) {
    await log($, `keep warm while it pays: not compacting, a handoff note instead: ${numbers}`)
    await atCold($, c, 'handoff')
  } else {
    await log($, `keep warm while it pays: nothing to do before the expiry, compacting does not pay and whatsnext is not here: ${numbers}`)
  }
}

// ---- In-turn keep warm (ADR 0029) ----------------------------------------------
//
// A main-chat tool call that runs longer than the cache lives (a test run, CI, a subagent's work, a question left open)
// lets the conversation go cold inside the turn: the request after it writes the whole conversation again. On a cache
// under 1 hour, rightsize sends its keep-warm request while the call runs, counted from the main chat's last request.
// Only when that request's last user message is a tool result: after the person's own text the engine changes that
// block for a fork, the fork misses the cache and may try to run the waiting tool.

/** A wait in progress: its requests, what they cost, and the turn-like record the run log and the saving line use. */
type ToolWait = { c: ColdTurn; pings: number; spent: number; most: number }
let toolWait: ToolWait | null = null
let waitGen = 0
let waitTimer: Timer | null = null
/** Main-chat tool calls running now. */
let toolsOpen = 0
/** Main-chat requests in this turn so far: the first one's last user message is the person's text. */
let turnRequests = 0
/** The person typed a prompt into this turn: its text may sit last in a request from here on, so no in-turn request for the rest of the turn. */
let midPrompt = false
/** When the main chat's last request, or the last answered in-turn request, came back: the cache lives from then. */
let lastRequestAt = 0

/** Ends the wait: the timer, a request on its way (`waitGen`), and the record. With requests sent, the next main request shows whether the cache held. */
async function stopWait($: EngineInterface, why: string) {
  waitGen += 1
  waitTimer?.cancel()
  waitTimer = null
  const w = toolWait
  toolWait = null
  if (!w?.pings) return
  await log($, `in-turn keep warm ended (${why}): ${pingsText(w.pings)}, ${money(w.spent)}`)
  // A call that ended inside the cache's first life would have come back warm anyway: nothing was saved.
  if (why === 'the tool call ended' && (await $.clock.now()) - w.c.endedAt >= cacheTtl) warmReturn = w.c
}

/** The first main-chat tool call of a wait started: plan the requests, when the conversation is worth it and a fork is safe. */
async function startWait($: EngineInterface) {
  const gen = ++waitGen
  if (off || !cacheOn || coldMode === 'off' || cacheTtl >= 60 * 60_000 || turnRequests < 2 || midPrompt || !lastRequestAt) return
  const context = lastContext
  if (!context) return
  const tier = (await situation($)).tier
  const cold = idleCost(prices[tier], context).resend
  if (cold < (idleWarning ?? COLD_MIN)) return
  const most = breakEvenPings(cold, pingCost(prices[tier], context))
  if (most < 1) return
  const task = (await currentTask($))?.id
  if (gen !== waitGen || !toolsOpen) return
  const w: ToolWait = { c: { endedAt: lastRequestAt, context, tier, cold, whatsnext: false, ...(task ? { task } : {}), ends: {} }, pings: 0, spent: 0, most }
  toolWait = w
  await armWait($, gen, w)
}

/** Arms the next in-turn request: one cache life less the lead after the last request. A cache already past its life is left cold. */
async function armWait($: EngineInterface, gen: number, w: ToolWait) {
  const now = await $.clock.now()
  if (gen !== waitGen) return
  if (now - lastRequestAt >= cacheTtl) {
    await log($, 'in-turn keep warm not started: the cache had already gone cold')
    toolWait = null
    return
  }
  waitTimer = $.clock.after(Math.max(0, lastRequestAt + pingEvery(cacheTtl) - now), () => {
    waitTimer = null
    if (gen !== waitGen || off) return
    void pingWait($, gen, w).catch(err => log($, `in-turn keep warm failed: ${err instanceof Error ? err.message : String(err)}`))
  })
}

// One in-turn request. It stops at a failed request, at a cache miss, and where the requests have cost as much as the cold request they avoid.
async function pingWait($: EngineInterface, gen: number, w: ToolWait) {
  const r = await $.model.fork({ prompt: PING_PROMPT }).catch((err: unknown) => ({ isAnswered: false as const, reason: `error: ${err instanceof Error ? err.message : String(err)}`, usage: undefined }))
  const usage = 'usage' in r ? r.usage : undefined
  otherSpend += 1
  const cost = r.isAnswered || usage ? pingCost(prices[w.c.tier], w.c.context, usage) : 0
  w.pings += r.isAnswered ? 1 : 0
  w.spent += cost
  if (r.isAnswered || cost > 0) await logWarm($, w.c, cost)
  if (r.isAnswered) lastRequestAt = await $.clock.now()
  if (gen !== waitGen) return
  if (!r.isAnswered) {
    const why = 'status' in r ? `${r.reason}${r.status === null ? '' : ` ${r.status}`}, ${r.error}` : r.reason
    await log($, `in-turn keep warm stopped: the request failed (${why})`)
    return
  }
  if (usage && !cacheHeld(usage.cache_read_input_tokens, w.c.context)) {
    await log($, `in-turn keep warm stopped: the cache missed (the request read ${usage.cache_read_input_tokens} of ${w.c.context} tokens)`)
    return
  }
  if (w.pings === 1) await log($, `in-turn keep warm: a tool call has run ${Math.round(pingEvery(cacheTtl) / 60_000)} min; keeping ${Math.round(w.c.context / 1000)}K tokens warm, at most ${pingsText(w.most)} (${money(w.c.cold)} cold)`)
  if (w.pings >= w.most || w.spent >= w.c.cold) {
    await log($, `in-turn keep warm stopped: ${money(w.spent)} spent, as much as the cold request it avoids`)
    return
  }
  await armWait($, gen, w)
}

/**
 * True when whatsnext says its own idle wrap-up is on (`wrapup.autoIdle` in `config show --json`: it sends `wrap up` 45 minutes
 * after the last turn, before Claude Code's idle compact). One local command, asked only when the 51-minute mark comes, never
 * at a turn's end. False when it is off, when whatsnext is not found or too old to answer, and for any answer rightsize cannot read.
 */
async function whatsnextAutoIdle($: EngineInterface): Promise<boolean> {
  const got = await whatsnextRun($, ['config', 'show', '--json'])
  if ('why' in got || got.run.exitCode !== 0) return false
  try {
    return (JSON.parse(got.run.stdout) as Record<string, { value?: unknown } | undefined>)['wrapup.autoIdle']?.value === true
  } catch {
    return false
  }
}

// The handoff note before Claude Code's idle compact, at the 51-minute mark: whatsnext's own idle wrap-up (45 minutes) covers it when it is on.
async function idleHandoff($: EngineInterface, c: ColdTurn) {
  if (await whatsnextAutoIdle($)) {
    await log($, 'handoff note: whatsnext saves the handoff note itself (wrapup.autoIdle is on); none from rightsize')
    return
  }
  await atCold($, c, 'handoff')
}

// Before expiry: the handoff or the compaction, once. Not while a turn runs.
async function atCold($: EngineInterface, c: ColdTurn, action: 'handoff' | 'compact') {
  try {
    if (mainBusy) {
      await log($, `${action} skipped: a turn is running`)
      return
    }
    await (action === 'handoff' ? saveHandoff($, c) : compactNow($, c))
  } catch (err) {
    await log($, `${action} failed: ${err instanceof Error ? err.message : String(err)}`)
  }
}

// whatsnext's skill answers "wrap up" with its wrap-up flow. The prompt is rightsize's own: rated by nobody, and its
// hook lets it through. Without whatsnext (or in a project it was not started in) it is a compaction.
async function saveHandoff($: EngineInterface, c: ColdTurn) {
  if (!c.whatsnext) return compactNow($)
  coldDone = true
  coldPrompt = WRAP_UP
  try {
    const sent = await $.prompt.submit({ text: WRAP_UP })
    if (sent.drop !== undefined) {
      await log($, `handoff: "${WRAP_UP}" was refused (${sent.drop})`)
      return
    }
    await log($, `handoff: submitted "${WRAP_UP}" to whatsnext before the cache went cold`)
    await showCold($, 'Saved a handoff with whatsnext before the cache went cold.')
  } catch (err) {
    await log($, `handoff failed: ${err instanceof Error ? err.message : String(err)}`)
  } finally {
    coldPrompt = null
  }
}

async function compactNow($: EngineInterface, c?: ColdTurn, source: CompactSource = 'keepwarm') {
  if (compactOff()) {
    await log($, 'compact skipped: the Compact area is Off')
    return
  }
  coldDone = true
  // Keep warm's own compact (the gate, a stored row) is 'keepwarm'; a press of Compact Now on the Cache row is 'button'.
  nextCompactSource = source
  try {
    const base = await hintBase($, c)
    const own = async () => {
      const skip = await ownCompact($)
      if (skip !== undefined) {
        nextCompactSource = null
        await log($, `compact skipped: ${skip}`)
        return
      }
      // The conversation is small now: the idle question would quote the old size.
      idleWarnedFor = lastTurnAt
      await log($, 'compact: compacted before the cache went cold')
      const hint = await compactHint($, base)
      await showCold($, hint ? `Compacted while the cache was warm. ${hint.text}` : 'Compacted while the cache was warm.', undefined, false, hint?.more)
    }
    if ((await whatsnextInstalled($)) !== true) return await own()
    await compactWithWhatsnext($, {
      label: 'compact',
      compacted: async noFresh => {
        idleWarnedFor = lastTurnAt
        await log($, `compact: compacted with whatsnext before the cache went cold${noFresh ? ` (${NO_FRESH_HANDOFF})` : ''}`)
        await showCold($, withHandoffNote('Compacted while the cache was warm.', noFresh))
      },
      fallback: own,
    })
  } catch (err) {
    await log($, `compact failed: ${err instanceof Error ? err.message : String(err)}`)
  }
}

// ---- Wrap up, and the hints about whatsnext (P-42, ADR 0073) --------------------------------------------------------
//
// Wrap up ends a session's work on purpose: with whatsnext, a handoff note; without it (or in a project it was not started in),
// a compaction with rightsize's own handoff-style text. The button is on the countdown row of keep warm "while it pays"; a typed
// `wrap up` does the same when whatsnext would not answer it. When rightsize compacts where a note would have done, a hint
// says how to get notes: install whatsnext, or run `whatsnext init` in this project. Each hint is rare and each is logged.

const WRAP = { id: 'wrap', label: 'Wrap up' }
const INSTALL_HIDE = { id: 'install-hide', label: "Don't show again" }
/** The store keys: when the install hint last showed (ms), whether the person hid it for good, and the projects the init hint showed in. */
const INSTALL_HINT_AT = 'installHintAt'
/** An older release kept the hide here too; the Tips row replaced it (moveHideFlags). */
const INSTALL_HINT_HIDDEN = 'installHintHidden'
const INIT_HINTED = 'initHinted'

/** The model and the conversation's size a compaction is priced at, read before it runs: the turn's own when it is known, else the session's. */
async function hintBase($: EngineInterface, c?: ColdTurn): Promise<{ tier: Tier; context: number } | undefined> {
  try {
    const context = c?.context ?? lastContext
    if (!context) return undefined
    return { tier: c?.tier ?? (await situation($)).tier, context }
  } catch {
    return undefined
  }
}

/**
 * rightsize just compacted with its own text. The hint that fits, or none: without whatsnext, the install hint (a note would have
 * saved the difference between the compaction and the note); with it but not set up in this project, the init hint. `more`: the
 * hint's ⋯ entries.
 */
async function compactHint($: EngineInterface, base: { tier: Tier; context: number } | undefined): Promise<{ text: string; more?: { id: string; label: string }[] } | undefined> {
  try {
    if (off || bandMode === 'off' || !base) return undefined
    const saved = idleCost(prices[base.tier], base.context, summaryNow()).compact - noteCost(prices[base.tier], base.context)
    const installed = await whatsnextInstalled($)
    if (installed === false) {
      const text = await installHint($, saved)
      return text ? { text, more: [INSTALL_HIDE] } : undefined
    }
    if (installed === true) {
      const text = await initHint($, saved)
      return text ? { text } : undefined
    }
  } catch {
    // A hint must never hold up the compaction.
  }
  return undefined
}

/** The install hint's text when it may show now (enough saved, not hidden, not within 30 days of the last); the time is kept as it is returned. */
async function installHint($: EngineInterface, saved: number): Promise<string | undefined> {
  const now = await $.clock.now()
  const last = await $.store.get(INSTALL_HINT_AT).catch(() => undefined)
  if (!installHintDue({ saved, hidden: !tipsOn, last, now })) return undefined
  await $.store.set(INSTALL_HINT_AT, now).catch(() => undefined)
  await log($, `install hint: shown; a whatsnext handoff note would have saved ${money(saved)}`)
  return installHintText(saved, billing === 'subscription')
}

/** The init hint's text when it may show now: whatsnext is installed but not set up here, the folder is a git repository, and it has not shown in this project. */
async function initHint($: EngineInterface, extra: number): Promise<string | undefined> {
  if (!tipsOn || extra < INIT_HINT_MIN) return undefined
  const cwd = await $.session.cwd().catch(() => '')
  if (!cwd) return undefined
  const inside = await $.process.run(['git', 'rev-parse', '--is-inside-work-tree'], { cwd }).catch(() => undefined)
  if (!inside || inside.exitCode !== 0 || inside.stdout.trim() !== 'true') return undefined
  const project = await projectFolder($)
  if (!project) return undefined
  const was = await $.store.get(INIT_HINTED).catch(() => undefined)
  const seen = Array.isArray(was) ? was.filter((x): x is string => typeof x === 'string') : []
  if (seen.includes(project) || (await neighbours($)).whatsnext) return undefined
  await $.store.set(INIT_HINTED, [...seen, project]).catch(() => undefined)
  await log($, `init hint: shown for ${project}; a note would have saved ${money(extra)}`)
  return initHintText(extra, billing === 'subscription')
}

/** "Don't show again" on the install hint: the Tips row goes off, so it (and the other tips) stop showing. */
async function hideInstallHint($: EngineInterface) {
  await changeRow($, 'tips', 'off')
  await clearColdRow($)
  $.ui.toast('Rightsize: the whatsnext hint is hidden. Turn it back on with Tips in /config.')
  await log($, 'install hint: hidden ("Don\'t show again"); the Tips row is off')
}

/** A turn ended after a return to a cold cache: the install hint, when nothing else is on the cache row. */
async function hintCheck($: EngineInterface) {
  const h = returnHint
  if (!h) return
  returnHint = null
  try {
    if (off || bandMode === 'off') return
    const had = (await $.state.get(BAND).catch(() => undefined))?.value
    if ((had?.coldText && !timerIsOn(had)) || warming) {
      await log($, 'install hint: not shown, the cache row is in use')
      return
    }
    const text = await installHint($, h.saved)
    if (text) await showCold($, text, undefined, true, [INSTALL_HIDE])
  } catch {
    // A hint must never hold up a turn.
  }
}

/** Wrap up: the person pressed it on the countdown row. Ends the keep-warm run, then saves a handoff note (whatsnext) or compacts. */
async function pressWrap($: EngineInterface) {
  try {
    const p = pays
    if (!p) {
      $.ui.toast('Rightsize: that choice is gone.')
      return
    }
    if (mainBusy) {
      $.ui.toast('Rightsize: a turn is running. Press Wrap up again when it ends.')
      return
    }
    if ((await $.clock.now()) >= p.refreshed + cacheTtl) {
      await endPays($, p)
      $.ui.toast('Rightsize: the cache already went cold, so there is nothing to wrap up before it.')
      await log($, 'wrap up: the cache had already gone cold when Wrap up was pressed')
      return
    }
    // whatsnext's answer is asked again: the person may have run `whatsnext init` since the turn ended.
    projectFlag = null
    const { whatsnext } = await neighbours($)
    const base = await hintBase($, p.c)
    cancelCold($, 'Wrap up pressed')
    coldDone = true
    await clearColdRow($)
    if (whatsnext) {
      const drop = await submitOwn($, WRAP_UP)
      if (drop !== undefined) {
        await log($, `wrap up: "${WRAP_UP}" was refused (${drop})`)
        $.ui.toast(`Rightsize: the wrap-up was refused (${drop}).`)
        return
      }
      await log($, `wrap up: Wrap up pressed; submitted "${WRAP_UP}" to whatsnext before the cache went cold; keep warm ended`)
      await showCold($, 'Wrapped up: saved a handoff note with whatsnext.')
      return
    }
    await log($, 'wrap up: Wrap up pressed; whatsnext cannot write a note here; compacting with rightsize\'s own text; keep warm ended')
    await wrapCompact($, base)
  } catch (err) {
    await log($, `wrap up failed: ${err instanceof Error ? err.message : String(err)}`)
  }
}

/** Wrap up without whatsnext: rightsize's own compaction, then the row says so, with a hint when one fits. */
async function wrapCompact($: EngineInterface, base: { tier: Tier; context: number } | undefined) {
  const skip = await ownCompact($)
  if (skip !== undefined) {
    await log($, `wrap up: compact skipped: ${skip}`)
    $.ui.toast(`Rightsize: the conversation was not compacted (${skip}).`)
    return
  }
  idleWarnedFor = lastTurnAt
  await log($, 'wrap up: compacted')
  const hint = await compactHint($, base)
  await showCold($, `Wrapped up: compacted the conversation.${hint ? ` ${hint.text}` : ''}`, undefined, false, hint?.more)
}

/**
 * The person typed exactly `wrap up`. When whatsnext would answer it (installed and set up in this project), the prompt goes
 * through unchanged. Otherwise it is dropped and rightsize compacts with its own text, on any cache life. Resolves to the reason
 * the prompt is dropped, or undefined when it goes through. A turn running, or a command list that cannot be read, lets it through.
 */
async function typedWrapUp($: EngineInterface): Promise<string | undefined> {
  try {
    if (mainBusy) {
      await log($, `wrap up: typed while a turn is running; left for whatsnext or the model`)
      return undefined
    }
    const installed = await whatsnextInstalled($)
    if (installed === undefined) {
      await log($, `wrap up: typed, but the commands could not be listed; the prompt goes through`)
      return undefined
    }
    // Asked again: the person may have run `whatsnext init` since the turn ended.
    projectFlag = null
    if (installed && (await neighbours($)).whatsnext) return undefined
    const base = await hintBase($)
    cancelCold($, 'wrap up typed')
    coldDone = true
    await clearColdRow($)
    await log($, `wrap up: typed; whatsnext ${installed ? 'is not set up in this project' : 'is not installed'}; dropped the prompt and compacting with rightsize's own text`)
    // The compaction takes a while: it runs from a timer, after the hook has answered.
    $.clock.after(0, () => {
      void wrapCompact($, base).catch(async err => {
        // The prompt was dropped before the compaction could run: give the words back, so a failure loses nothing.
        const why = err instanceof Error ? err.message : String(err)
        await log($, `wrap up failed: ${why}`)
        const filled = await $.prompt.fill({ text: WRAP_UP, mode: 'replace' }).catch(() => null)
        $.ui.toast(`Rightsize: the wrap-up compact failed (${why}).${filled?.isFilled ? ' "wrap up" is back in the prompt box.' : ''}`)
      })
    })
    return 'rightsize: wrapped up with a compact, because whatsnext is not set up here'
  } catch (err) {
    await log($, `wrap up failed: ${err instanceof Error ? err.message : String(err)}`)
    return undefined
  }
}

/** At a session's start, once per install: the idle stretches the run log's earlier runs imply, so keep warm's record is not empty. */
async function backfillStretches($: EngineInterface) {
  try {
    if ((await $.store.get(BACKFILLED).catch(() => undefined)) === true) return
    // Claimed before the write: a second session starting at the same moment finds it done.
    await $.store.set(BACKFILLED, true)
    const lines = backfillLines(runLog, await $.clock.now())
    if (!lines.length) return
    await append($, 'runs.jsonl', lines.map(l => JSON.stringify(l)).join('\n'), RUNS_LOG_MAX)
    runLog.push(...lines)
    await log($, `idle stretches: ${lines.length} made from earlier runs (${lines.filter(l => l.ended === 'never').length} never returned)`)
  } catch {
    // The record only starts thinner.
  }
}
const BACKFILLED = 'backfilled'

// A band button. Offer buttons act on the turn that ended; the cache is still warm, so a handoff or a compaction runs
// right away, and a keep-warm time counts from the turn's end. Each answer to an offer goes in the run log.
async function pressCold($: EngineInterface, id: string): Promise<void> {
  if (isLimitId(id)) return pressLimit($, id)
  if (isTipId(id)) return pressColdTip($, id)
  if (isSizeId(id)) return pressSize($, id)
  if (id === 'stop') {
    const w = warming
    cancelCold($, 'Stop pressed')
    if (w) await showCold($, warmEndText('Stopped keeping warm', usedText(w)))
    return
  }
  if (id === 'ask-yes' || id === 'ask-no') return answerAsk($, id === 'ask-yes')
  if (id === 'extend') return pressExtend($)
  if (id === WRAP.id) return pressWrap($)
  if (id === INSTALL_HIDE.id) return hideInstallHint($)
  if (id === COLD_FRESH.id) return pressFresh($)
  if (id === TIMER_HANDOFF.id && coldRowOn) return pressColdHandoff($)
  await closeOffer($, id)
  if (id === 'off') {
    cancelCold($, 'turned off')
    await putConfig($, 'beforeCold', 'off')
    await setBand($, null)
    $.ui.toast('Rightsize: Before the cache goes cold is now "off". It is the row in /config; set it back any time.')
    await log($, 'before the cache goes cold: turned off from the band; saved as your setting')
    return
  }
  if (id === 'let-go') {
    cancelCold($, 'let it go cold')
    await setBand($, null)
    await log($, 'before the cache goes cold: let it go cold')
    return
  }
  const c = coldTurn
  if (c) await runCold($, c, id)
}

/** A keep-warm time, the handoff or the compaction, for the offered turn `c`. */
async function runCold($: EngineInterface, c: ColdTurn, id: string) {
  cancelCold($, 'a new choice')
  if (id === 'handoff' || id === 'compact') {
    await setBand($, null)
    await (id === 'handoff' ? saveHandoff($, c) : compactNow($, c, 'button'))
    return
  }
  const end = c.ends[id]
  if (end === undefined) return
  if ((await $.clock.now()) - c.endedAt >= cacheTtl) {
    $.ui.toast('Rightsize: the cache already went cold, so there is nothing to keep warm.')
    await setBand($, null)
    return
  }
  await startWarm($, c, end - c.endedAt, `button ${id}`)
}

// Yes or No to the question on the cache row. Yes to "Always …?" writes the choice to its /config row, with what a
// change in /config does, and does it for this offer too. Yes to stopping is Don't offer again. No drops the question and
// leaves the offer; neither question is asked again.
async function answerAsk($: EngineInterface, yes: boolean): Promise<void> {
  const c = coldTurn
  const ask = c?.ask
  if (!c || !ask) return
  c.ask = undefined
  if (!yes) {
    await log($, `before the cache goes cold: answered No to ${ask.kind === 'stop' ? 'stop offering' : alwaysText(ask.choice)}`)
    await showOffer($, c)
    return
  }
  if (ask.kind === 'stop') return pressCold($, 'off')
  const value = ROW_OF[ask.choice] ?? ''
  await closeOffer($, ask.choice)
  await changeRow($, 'beforeCold', value)
  $.ui.toast(`Rightsize: Before the cache goes cold is now "${value}". It is the row in /config; set it back any time.`)
  await log($, `before the cache goes cold: answered Yes to ${alwaysText(ask.choice)}; saved as your setting`)
  await runCold($, c, ask.choice)
}

const APPROVAL_DENY =
  'rightsize: a hand-off subagent cannot push, publish, release, deploy or send, because a message from the main chat is not the person\'s approval. Stop before this step and report what is ready; the main chat does it.'

// A stopped helper may still make one call: SubagentHandback, the only way its report reaches the main chat.
const HELPER_RETURN =
  'rightsize: stop now. You are stuck, and your retry budget is used up, so more effort or more tries will not help. Your next and only call must be SubagentHandback with what you tried, what failed, and where you are stuck; any other call is refused. The main chat takes it from here.'
const limitReturn = (limit: number) =>
  `rightsize: stop now. This helper reached its spend limit (${money(limit)}). Your next and only call must be SubagentHandback with what you found, what is left and where you stopped; any other call is refused. The main chat takes it from here.`
const capReturn = (cap: number) =>
  `rightsize: stop now. You have made ${cap} tool calls and are no longer making progress. Your next and only call must be SubagentHandback with what you found, what is left and where you stopped; any other call is refused. The main chat takes it from here.`
// A helper's cache cannot be kept warm from outside, so a foreground wait longer than it lives is refused (ADR 0030).
// 270 s is 30 s under the 5-minute life. Claude Code's Bash default of 120 s is allowed.
const HELPER_WAIT_CAP_MS = 270_000
const WAIT_DENY =
  'rightsize: a foreground wait over 4.5 minutes lets this helper\'s 5-minute prompt cache expire, and the next request pays to rewrite it. Run the command with run_in_background and check on it, or use a timeout of 270000 ms or less.'
const REWORK_DENY =
  'rightsize: this helper\'s retry budget is used up, so it gets no more rework rounds. Finish the task yourself in the main chat, from what the helper did.'

// A subagent's step whose id no spawn has answered yet: the engine started it before
// next(e) settled. Match it to the spawn by what $.agent.list() shows of it.
async function claim($: EngineInterface, id: string) {
  if (!spawning.length || resizedRuns.has(id) || active?.subAgents.includes(id)) return
  const row = (await $.agent.list().catch(() => [])).find(a => a.id === id)
  if (!row || row.parentId !== undefined) return
  const w = spawning.find(x => !x.id && x.description === row.description && x.type === row.type)
  if (!w) return
  w.id = id
  if (w.run && !w.run.subAgents.includes(id)) w.run.subAgents.push(id)
  if (w.size) resizedRuns.set(id, { ...w.size, spend: 0 })
}

const RETRIES = { plugin: 'rightsize', key: 'retries' } as const

/** The stored retries: the task's total (the run line's `retries`), and per helper what it used (P-79). */
type Retries = { task: string; used: number; helpers?: Record<string, number> }

/**
 * Chances used: by one helper when `helper` is given, else the task's total. Each helper has its own `chances` (P-79),
 * so one helper's rework rounds never leave a later helper in the task without a retry. A task with none recorded has used none.
 */
function usedOf(v: Retries | null | undefined, task: string, helper?: string): number {
  if (!v || v.task !== task) return 0
  return helper === undefined ? v.used : (v.helpers?.[helper] ?? 0)
}

/** The helper a rework call is for: the one a message names, else the task's latest helper; undefined when none is watched. */
function reworkHelper(task: string, to: unknown): string | undefined {
  if (typeof to === 'string' && watches.get(to)?.task === task) return to
  let latest: [string, Watch] | undefined
  for (const [id, w] of watches) if (w.task === task && (!latest || w.startedAt >= latest[1].startedAt)) latest = [id, w]
  return latest?.[0]
}

/** Uses one of the helper's chances (the task's, with no helper known); false when none is left. Calls run one after another, so two at once cannot spend the same chance. */
async function useChance($: EngineInterface, task: string, helper?: string): Promise<boolean> {
  const before = spending
  let release: () => void = () => undefined
  spending = new Promise<void>(unlock => {
    release = unlock
  })
  try {
    await before.catch(() => undefined)
    const stored = await $.state.get(RETRIES).catch(() => undefined)
    const v = stored?.value as Retries | undefined
    if (usedOf(v, task, helper) >= chances) return false
    const helpers = v?.task === task ? { ...v.helpers } : {}
    if (helper !== undefined) helpers[helper] = (helpers[helper] ?? 0) + 1
    await $.state.set(RETRIES, { task, used: usedOf(v, task) + 1, ...(Object.keys(helpers).length ? { helpers } : {}) }).catch(() => undefined)
    return true
  } finally {
    release()
  }
}

/** The helper's first spend limit: the multiple for its rated calls times `estimate`. No estimate, or a tier with no call cap: none. */
function setLimit(w: Watch, estimate: number | undefined) {
  if (!w.tier || helperCap(w.tier) === undefined || !(typeof estimate === 'number' && estimate > 0)) return
  const block = spendMultiple(w.rated) * estimate
  w.estimate = estimate
  w.block = block
  w.limit = block
}

// The watch on a helper: the hand-off's subagent, or one rightsize moved to a cheaper
// model. Any other agent is left alone. It starts at the helper's spawn or first step.
async function helperWatch($: EngineInterface, id: string): Promise<Watch | undefined> {
  const had = watches.get(id)
  if (had) return had
  await claim($, id)
  const run = active
  const sized = resizedRuns.get(id)
  const startedAt = await $.clock.now()
  let w: Watch | undefined
  if (run?.delegate && run.subAgents.includes(id)) {
    w = { kind: 'handoff', run: run.id, task: run.task, level: run.delegate.level, rated: run.rating.steps, signals: noSignals(), steps: 0, startedAt, blocked: 0, raises: [], calls: 0, spend: 0, ...(run.delegate.dir === 'down' ? { tier: run.delegate.tier } : {}) }
    setLimit(w, run.stay)
  } else if (sized) {
    const task = sized.task ?? (await currentTask($))?.id ?? sessionId
    w = { kind: 'moved', ...(sized.run ? { run: sized.run } : {}), task, level: sized.level, rated: sized.steps ?? 5, signals: noSignals(), steps: 0, startedAt, blocked: 0, raises: [], calls: 0, spend: 0, tier: sized.tier }
    setLimit(w, sized.parentRaw)
  }
  const raced = watches.get(id)
  if (raced) return raced
  if (w) watches.set(id, w)
  if (w?.limit !== undefined && w.estimate !== undefined) await log($, `helper ${id}: spend limit ${money(w.limit)}, ${Number((w.limit / w.estimate).toFixed(2))}x its ${money(w.estimate)} estimate on the main model (${w.rated} calls rated)`)
  return w
}

// ---- Helper spend limit ------------------------------------------------------

const LONG_HELPER = 'Long helper'
const HINT_SEEN = 'longHelpersHint'
const LONG_HELPER_HINT = 'Default: ask. No answer means the helper goes on while it is making progress, up to 10 times its estimate, then stops and reports. To change it, use Long helpers in /config.'

/** Whether one more block fits under the hard cap: SPEND_AUTO_MAX x the task's estimate. */
const canExtend = (w: Watch, limit: number) => limit + (w.block ?? 0) <= SPEND_AUTO_MAX * (w.estimate ?? 0) + 1e-9

/** The band question for a helper nearing its spend limit while it still finds new things. */
const qSpend = (w: Watch, spend: number, limit: number, hint: boolean): Question<'continue' | 'stop' | 'always'> => {
  const recent = (w.signals.recent ?? []).slice(-LIMITS.window)
  const fresh = recent.filter(r => r.novel).length
  const name = TIER_NAME[w.tier ?? 'sonnet']
  return {
    header: LONG_HELPER,
    question: `${name} helper has spent ${money(spend)} of its ${money(limit)} limit and is still finding new things (${fresh} of its last ${recent.length} calls were new). Let it continue?${hint ? ` ${LONG_HELPER_HINT}` : ''}`,
    options: [
      ['Continue', 'continue'],
      ['Stop and report', 'stop'],
      ["Always while it's making progress", 'always'],
    ],
    // No answer: it goes on while it is making progress, up to the hard cap (SPEND_AUTO_MAX x the estimate), then stops and reports.
    ifNone: canExtend(w, limit) ? `the helper goes on while it is making progress, up to ${money(SPEND_AUTO_MAX * (w.estimate ?? 0))}, then stops and reports` : `the helper stops at its ${money(limit)} limit and reports`,
  }
}

/** One more block on the helper's limit; its question may be asked again at 80% of the new limit. Not a retry: no chance of the task is used. */
function extendLimit($: EngineInterface, id: string, w: Watch, why: string) {
  const from = w.limit ?? 0
  w.limit = from + (w.block ?? 0)
  w.extended = (w.extended ?? 0) + 1
  delete w.asked
  return log($, `extended helper ${id}'s spend limit ${money(from)} → ${money(w.limit)} (${why})`)
}

/** A Long helper answer. A helper that has gone back, or ended, is not extended. */
async function answerSpend($: EngineInterface, id: string, w: Watch, v: unknown) {
  if (v === 'always') await changeRow($, 'longHelpers', 'continue while making progress')
  if (v === 'stop') {
    if (!w.returned) w.stopNow = true
    return log($, `helper ${id}: stop and report, as you chose`)
  }
  if (v !== 'continue' && v !== 'always') return
  if (w.returned || watches.get(id) !== w) return log($, `helper ${id} had already gone back or finished: not extended`)
  return extendLimit($, id, w, 'you chose to continue')
}

/**
 * Before a helper's call: its spend against its limit. At the limit it goes back to the main chat (a returned helper makes only
 * SubagentHandback). At 80% of the limit, while it is not stuck (the stuck detector decides that, unchanged, with no question),
 * Long helpers decides: ask on the band without pausing the helper, extend by itself up to SPEND_AUTO_MAX x the estimate, or never.
 * Returns the refusal when the call is not allowed.
 */
async function spendCheck($: EngineInterface, id: string, w: Watch): Promise<string | undefined> {
  if (w.limit === undefined) return
  // One block is not always enough: a long step can carry the spend past more than one.
  while (w.spend >= w.limit && !w.stopNow && longHelpers !== 'stop at the limit' && canExtend(w, w.limit) && !struggle(w.signals, w.steps, w.rated, LIMITS, Infinity)) {
    // The limit came and nobody said stop: no answer (the question is still open, went with the main chat's turn, never showed, or the
    // band cannot ask) acts as "continue while making progress", so a helper that is still finding new things does not lose its work.
    // The question, if it is still open, is stale: the next one comes at 80% of the new limit.
    const gone = bandAsks.filter(x => x.why.kind === 'spend' && x.why.w === w)
    for (const x of gone) bandAsks.splice(bandAsks.indexOf(x), 1)
    if (gone.length) await showQuestion($)
    await extendLimit($, id, w, longHelpers === 'ask' ? 'no answer, making progress' : 'making progress')
  }
  const limit = w.limit
  if (w.spend >= limit || w.stopNow) {
    w.returned = true
    w.stall = 'struggling'
    w.limited = limit
    const gone = bandAsks.filter(x => x.why.kind === 'spend' && x.why.w === w)
    for (const x of gone) bandAsks.splice(bandAsks.indexOf(x), 1)
    if (gone.length) await showQuestion($)
    await setBand($, { text: `Helper stopped and sent back to the main chat: it ${w.stopNow ? 'was stopped' : 'reached'} its ${money(limit)} spend limit (${money(w.spend)} spent).`, acted: true })
    await log($, `returned helper ${id} to the main chat at step ${w.steps}: ${w.stopNow ? 'you chose stop' : 'it reached'} its ${money(limit)} spend limit, ${money(w.spend)} spent`)
    return limitReturn(limit)
  }
  if (w.spend < SPEND_ASK_AT * limit || w.asked || longHelpers === 'stop at the limit') return
  if (struggle(w.signals, w.steps, w.rated, LIMITS, Infinity)) return
  const next = limit + (w.block ?? 0)
  if (longHelpers === 'continue while making progress' && next <= SPEND_AUTO_MAX * (w.estimate ?? 0) + 1e-9) {
    await extendLimit($, id, w, 'making progress')
    return
  }
  // Nobody to ask on the band (Band "Never", or a surface that does not draw it): no answer, so it goes on at the limit, as above.
  if (!(await bandCanAsk($))) return
  w.asked = true
  const hint = !(await $.store.get(HINT_SEEN).catch(() => undefined))
  if (hint) await $.store.set(HINT_SEEN, true).catch(() => undefined)
  await log($, `helper ${id} has spent ${money(w.spend)} of its ${money(limit)} limit while making progress: asked whether to continue`)
  await askBand($, qSpend(w, w.spend, limit, hint), 'turn', true, { kind: 'spend', id, w })
}

/** What the log keeps of a watched helper. `ms` runs to its answer, or to now while it has not answered. */
const helperLine = (w: Watch, now: number): HelperLine => ({
  steps: w.steps,
  calls: w.calls,
  ms: w.ms ?? Math.max(0, now - w.startedAt),
  errors: Object.values(w.signals.calls).reduce((n, c) => n + c.errors, 0),
  blocked: w.blocked,
  ...(w.stall ? { stall: w.stall } : {}),
  ...(w.raises.length ? { raises: w.raises } : {}),
  ...(w.returned ? { returned: true as const } : {}),
  ...(w.capped ? { capped: w.capped } : {}),
  ...(w.limit !== undefined ? { spend: round(w.spend), limit: round(w.limit) } : {}),
  ...(w.limited ? { limited: round(w.limited) } : {}),
})

// A helper's tool call, after it ran. An error from the environment is a Blocked stall: more effort
// would not fix it, so it is counted apart and is not a sign. A refused call says nothing about the work.
// A grep or diff that found nothing (exit code 1) is a success: the model searched, and that is the answer.
async function noteHelperCall($: EngineInterface, id: string, w: Watch, e: Record<string, unknown>, result: unknown) {
  const r = result as { deny?: string; isError?: boolean }
  if (r.deny) return
  let isError = r.isError === true
  const hookDown = isError && hookFailed(errorText(result))
  if (isError && !hookDown && (refusedByPerson(errorText(result)) || refusedByHook(errorText(result)))) return
  if (isError && (hookDown || blockedError(errorText(result)))) {
    w.blocked += 1
    if (w.stall !== 'struggling') w.stall = 'blocked'
    if (w.blocked === 1) await log($, `helper ${id} blocked by the environment: more effort will not help`)
    return
  }
  const tool = String(e.tool)
  const noMatch = isError && noMatchExit(tool, e, errorText(result))
  if (noMatch) isError = false
  if (isBookkeeping(tool) || isWait(tool, e)) return
  w.signals = noteCall(w.signals, callKey(tool, e), isError, !noMatch && isTestCommand(tool, e), isEditTool(tool), resultMark(errorText(result)))
}

// A moved subagent's answer: what its own requests cost teaches the estimate for its
// model and level, and the log keeps it for the report. A background one often
// answers after the turn that started it ended, so this is its own line. A
// resumed subagent starts counting again.
async function finishSubagent($: EngineInterface, m: Measured, aborted: boolean, w?: Watch) {
  const spend = m.spend
  m.spend = 0
  if (spend <= 0) return
  // A workflow's agents say nothing about one route's estimate: they teach nothing, and the report counts no saving for them.
  if (!aborted && !m.inWorkflow) {
    const sample = ratioSample(spend, m.raw)
    for (const key of subagentKeys(m.type, m.tier, m.level)) teach(key, sample, { actual: spend, estimated: m.raw })
    await saveCal($)
  }
  const line: RunLine = {
    at: new Date().toISOString(),
    kind: 'subagent',
    ...(m.inWorkflow ? { afterWorkflow: true } : {}),
    session: sessionId,
    ...(m.task ? { task: m.task } : {}),
    ...(m.run ? { run: m.run } : {}),
    type: m.type,
    from: m.from,
    tier: m.tier,
    level: m.level,
    estimate: round(m.raw),
    parentEstimate: round(m.parentRaw),
    actual: round(spend),
    aborted,
    ...(w ? helperLine(w, await $.clock.now()) : {}),
  }
  await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
}

/** What the Changes row says now, for the status line's first line: Ask, or Auto (a Quality profile an older release stored reads as Ask). */
const changesNow = () => (areaMode('prompt', { ...cfg, promptMode: 'Same as Changes' }, yours, legacyQuality) === 'ask' ? 'Ask' : 'Auto')

async function summary($: EngineInterface) {
  const c = await choices($)
  const session = await sessionEffort($)
  // One run teaches its type:route key and, for a hand-off, finer keys too: count the first only.
  const runs = Object.entries(liveCal).filter(([k]) => k !== SWITCH_KEY && k.split(':').length === 2).reduce((n, [, e]) => n + e.n, 0)
  const sw = liveCal[SWITCH_KEY]
  const sees = detectedBilling === 'subscription' ? 'a subscription' : 'API billing'
  // Only the settings you set in /config or answered: the rest are defaults, and /config shows them.
  const changed: string[] = []
  const cur = inUse(cfg, yours, askFirst)
  for (const key of PANE_KEYS) {
    const rule = RULE_IDS.find(r => RULE_KEYS[r] === key)
    if (rule) {
      if (c[rule] !== undefined) changed.push(`  ${plainTitle(SETTINGS[key].title)}: ${ruleLabel(rule, c[rule])}`)
    } else if (key === 'billing' ? billingYours() : yours.has(key)) changed.push(`  ${plainTitle(SETTINGS[key].title)}: ${cfg[key]}`)
  }
  const n = changed.length
  return [
    // Claude Code shows the output under "rightsize:", so the line leaves the name out.
    `Changes: ${changesNow()}${legacyQuality && !yours.has('changes') ? ' (from your old Quality profile)' : ''}`,
    off ? 'Off. Turn it on with /mods.' : 'On.',
    '',
    n
      ? `You changed ${n} setting${n === 1 ? '' : 's'}. The other ${PANE_KEYS.length - n} are defaults (list them with claude plugin configure rightsize@archid21).`
      : `All ${PANE_KEYS.length} settings are at their defaults (list them with claude plugin configure rightsize@archid21).`,
    ...changed,
    '',
    'Now',
    `  In use: hand-off threshold ${Math.round(cur.handOff * 100)}%, pause at ${Math.round(cur.maxMiss * 100)}% misses${cur.minTasks ? ` and ${cur.minTasks} logged tasks` : ''}, rater check every ${cur.raterEvery}, ${cur.chances} ${cur.chances === 1 ? 'chance' : 'chances'} per task`,
    `  Session switch: ${session ?? 'none'}`,
    ...(manualPause ? [`  Paused: ${pauseStatus(manualPause).replace(/^Rightsize paused /, '')}`] : []),
    ...(billingYours() ? [] : [`  Reports: ${billing} (${billingBy ?? 'default'})`]),
    ...(billingYours() && detectedBilling && detectedBilling !== billing ? [`  Rate limits look like ${sees}; Reports is set to ${billing} by you.`] : []),
    `  Cache life: ${ttlText(cacheTtl)} (${ttlBy}) · helpers and forks ${ttlText(helperTtl)} (${helperTtlBy})`,
    ...(pacing && paceText(true) ? [`  ${paceText(true)}`] : []),
    `  Measured runs: ${runs}`,
    ...(sw ? [`  Effort switches that missed the cache: ${Math.round(sw.ratio * 100)}% of ${sw.n} (each one in ~/.claude/mods-logs/rightsize/<session>/switches.jsonl)`] : []),
    `  Mode: ${watching ? 'watch only (rates and plans every prompt, changes nothing; Mode in /config turns it on)' : 'act'}`,
    `  Features: Routing ${cfg.routing !== 'off' ? 'on' : 'off'} · Hand-offs ${cfg.handOffs !== 'off' ? 'on' : 'off'} · Cache ${cacheOn ? 'on' : 'off'}${promptOff ? ' · Prompt changes off' : ''}`,
    `  Areas: Prompt ${modeOf('prompt')} · Cache ${modeOf('cache')} · Compact ${modeOf('compact')}`,
    '',
    'Commands: /rightsize help',
  ].join('\n')
}

// ---- Settings pane -------------------------------------------------------------------

// Bare /rightsize opens a pane that lists every row of /config, in the table's order, each a picker. A pick takes effect
// at once, as a change in /config does. Where no pane can be drawn (none placed, or the mobile app, which has no picker
// element), a loop of questions does the same: pick a row, pick its value, back to the rows.

const MENU_ID = 'rightsize-menu'
const MENU = { plugin: 'rightsize', key: 'menu' } as const
let menuTicks = 0

/** The pane draws again: it reads this key while it draws, so a write to it is a redraw. */
async function bumpMenu($: EngineInterface) {
  menuTicks += 1
  await $.state.set(MENU, menuTicks).catch(() => undefined)
}

/** A row is yours when you set it or answered it; Reports also when its question was answered. Every other row is on its default. */
const rowYours = (key: SettingKey) => (key === 'billing' ? billingYours() : yours.has(key))

/** The row's picker in the pane: "Lowest effort (yours)" or "Lowest effort (default)", then its value. */
const rowLabel = (key: SettingKey) => `${plainTitle(SETTINGS[key].title)} (${rowYours(key) ? 'yours' : 'default'})`

/** A change made in the pane or the loop: the row is written as yours and followed, then the pane draws the new values. */
async function setFromMenu($: EngineInterface, key: SettingKey, value: string) {
  if (!inOptions(key, value)) return
  await changeRow($, key, value)
  await bumpMenu($)
}

/**
 * The words of /rightsize: opens the pane, or, with none to open, asks. Every surface is the mobile app, or the pane
 * is not placed: the questions.
 */
async function openSettings($: EngineInterface) {
  const surfaces = await $.session.surfaces().catch(() => [])
  if (surfaces.length === 0 || !surfaces.every(x => x === 'mobile')) {
    const opened = await $.ui.open({ id: MENU_ID, title: 'Rightsize', focus: true, closeOnEscape: true, holdToasts: true }).catch(() => undefined)
    if (opened?.isPlaced) return 'Rightsize settings are open in a pane. A change takes effect at once. Esc closes it.'
    // An unplaced pane stays open and undrawn: close it, so it does not appear later on its own.
    if (opened) await $.ui.close({ id: MENU_ID }).catch(() => undefined)
  }
  return askSettings($)
}

/** The fallback: "Setting: value" rows, then the row's values, until Done or a dismissed question. */
async function askSettings($: EngineInterface) {
  const changed: string[] = []
  for (;;) {
    const asking: Question<SettingKey | 'done'> = { header: 'Setting', question: 'Which setting? A change takes effect at once.', options: [['Done', 'done'], ...PANE_KEYS.map(k => [`${plainTitle(SETTINGS[k].title)}: ${cfg[k]}`, k] as const)] }
    const rows = await pickFrom($, asking, 'Setting', 'More rows')
    if (rows === undefined || rows === 'done') break
    const key = rows
    const title = plainTitle(SETTINGS[key].title)
    const value = await pickFrom(
      $,
      { header: 'Value', question: `${title}: now ${cfg[key]} (${rowYours(key) ? 'yours' : 'default'}).`, options: SETTINGS[key].options.map(o => [o === cfg[key] ? `${o} (current)` : o, o] as const) },
      'Value',
      'More values',
    )
    if (value === undefined || value === cfg[key]) continue
    await setFromMenu($, key, value)
    changed.push(`${title}: ${value}`)
  }
  return changed.length ? `Changed ${changed.join('; ')}.` : 'No setting changed.'
}

// ---- Help --------------------------------------------------------------------------

const COMMANDS: readonly (readonly [string, string])[] = [
  ['', 'open the settings pane: change any setting, and see which you set'],
  ['status', 'show your changed settings and current state'],
  ['settings', 'answer the questions again'],
  ['report', 'what it saved, and what to change'],
  ['report details', 'how it decided, what went wrong, and time'],
  ['optimize', 'suggest setting changes from your last 30 days, and apply the ones you pick'],
  ['learn', `start estimates from your last ${SEED_DAYS} days of chats (about ${SEED_RANGE} at API prices; asks first)`],
  ['retry', 're-run the last auto-lowered prompt at the original effort'],
  ['clear', 'drop the session switch'],
  ['resume', 'start changing the model and effort again, after you stepped up and rightsize paused'],
  ['prices', 'check prices now'],
  ['welcome', 'what rightsize does, as a table'],
  ['tips', 'show the tips again'],
  ['share', 'message you can paste to tell others'],
  ['reset', 'settings back to defaults, or restart cost measurement (reset <setting> resets one)'],
  ['help', 'this list'],
]

function helpText() {
  const width = Math.max(...COMMANDS.map(([c]) => `/${CMD} ${c}`.trim().length))
  return ['rightsize commands', '', ...COMMANDS.map(([c, what]) => `  ${`/${CMD} ${c}`.trim().padEnd(width)}  ${what}`), '', 'All settings are in /config.'].join('\n')
}

// ---- Optimize (P-38, ADR 0084) ------------------------------------------------------
// /rightsize optimize: the settings the last 30 days say should change (optimize.ts), each priced under the current setting
// and the new one, in a checklist pane. Nothing changes until the person presses Apply selected or Apply all.

const OPT_ID = 'rightsize-optimize'
const OPT_STATE = { plugin: 'rightsize', key: 'optimize' } as const
const OPT_SKIPPED = 'optimizeSkipped'
let optList: Suggestion[] = []
let optPicked = new Set<OptId>()
let optTicks = 0

/** The pane draws again: it reads this key while it draws. */
async function bumpOpt($: EngineInterface) {
  optTicks += 1
  await $.state.set(OPT_STATE, optTicks).catch(() => undefined)
}

async function readSkipped($: EngineInterface): Promise<Partial<Record<OptId, number>>> {
  const v = await $.store.get(OPT_SKIPPED).catch(() => undefined)
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Partial<Record<OptId, number>>) : {}
}

/** The cache-life comparison, only where rightsize may set the life (as the monthly check decides it). */
async function lifeInput($: EngineInterface): Promise<OptInput['life']> {
  if (!settingDecides(ttlBy)) return undefined
  const provider = await providerNow($)
  const u = await usageNow($)
  const seen = detectedBilling ?? (billingYours() ? billing : undefined)
  if (!lifeEligible({ provider, billing: seen, onCredits: onCredits(u?.rateLimits) })) return undefined
  const advice = adviseLife(await readRuns($), await $.clock.now(), forModel(parsePrices(priceFile, '5m'), mainModel), forModel(parsePrices(priceFile, '1h'), mainModel))
  return { advice, current: lifeNow() }
}

/** What /rightsize optimize would suggest now. Reads only; /rightsize report shows it too. */
async function optimizeResult($: EngineInterface, lines: readonly RunLine[], now: number) {
  const sub = billing === 'subscription'
  const life = await lifeInput($)
  const tier = tierOf(mainModel)
  return optimize({
    lines,
    now,
    subscription: sub,
    beforeCold: cfg.beforeCold,
    lowerRule: cfg.lowerRule,
    useHaiku: cfg.useHaiku,
    subagents: cfg.subagents,
    downRule: cfg.downRule,
    yours,
    // One keep-warm request on a conversation of this size, on the main model: the price the keep-warm replay uses.
    ...(tier ? { ping: (context: number) => pingCost(prices[tier], context) } : {}),
    ...(life ? { life } : {}),
    skipped: await readSkipped($),
  })
}

async function runOptimize($: EngineInterface) {
  const sub = billing === 'subscription'
  const r = await optimizeResult($, await readRuns($), await $.clock.now())
  optList = r.suggestions
  optPicked = new Set()
  let pane = false
  if (r.suggestions.length) {
    const surfaces = await $.session.surfaces().catch(() => [])
    if (surfaces.length === 0 || !surfaces.every(x => x === 'mobile')) {
      const opened = await $.ui.open({ id: OPT_ID, title: 'rightsize optimize', focus: true, closeOnEscape: true, holdToasts: true }).catch(() => undefined)
      if (opened?.isPlaced) pane = true
      else if (opened) await $.ui.close({ id: OPT_ID }).catch(() => undefined)
    }
    await bumpOpt($)
  }
  await log($, `optimize: ${r.enough ? `${r.suggestions.length} suggestion(s)${r.suggestions.length ? `: ${r.suggestions.map(x => `${x.id} ${x.from} -> ${x.to}`).join(', ')}` : ''}` : `not enough use (${r.prompts} prompts over ${r.days} days)`}`)
  return optimizeText(r, sub, pane)
}

// ---- Automatic optimize check (P-94, ADR 0108) ---------------------------------------------------------------------

// The Optimize check row (daily, weekly, monthly, off): at a main turn's end, when the period has passed since `optimizeCheckedAt`,
// the computation /rightsize optimize uses runs. It changes nothing. The time is recorded whether or not it found anything, and the
// first check waits one full period from the first run. With suggestions left after the skip rule, one band row says how many and
// the most they would save; Review opens the checklist pane, Not now closes the row. The row never holds a prompt, goes at the next
// prompt unanswered, and does not come back before the next check. Band Never: no row, the check still runs.

const OPT_CHECKED = 'optimizeCheckedAt'
const OPT_HEADER = 'Optimize'
const OPT_REVIEW = 'review'

/** The turn ended: runs the check when it is due. Never throws. */
async function optimizeCheck($: EngineInterface) {
  try {
    if (off || optimizeEvery === null || mainBusy || pending.length > 0) return
    const now = await $.clock.now()
    const last = await $.store.get(OPT_CHECKED).catch(() => undefined)
    if (typeof last !== 'number') {
      // The first run: the clock starts here, so the first check is one full period away.
      await $.store.set(OPT_CHECKED, now).catch(() => undefined)
      return void (await log($, `optimize check clock: first run; the first check is in ${optimizeEvery} day${optimizeEvery === 1 ? '' : 's'}`))
    }
    if (now - last < optimizeEvery * DAY_MS) return
    await $.store.set(OPT_CHECKED, now).catch(() => undefined)
    const r = await optimizeResult($, await readRuns($), now)
    const every = (Object.keys(OPT_CHECK_DAYS) as (keyof typeof OPT_CHECK_DAYS)[]).find(k => OPT_CHECK_DAYS[k] === optimizeEvery) ?? 'weekly'
    const sub = billing === 'subscription'
    const rates = sub ? await windowPerDollar($) : undefined
    // The API: ~$0.96; a subscription: ~1% of a 5-hour window once runs show the rate, else the API-equivalent dollars.
    const figure = (usd: number) => (sub ? (rates ? `${oneShareText(shareOf(usd, rates))} of a 5-hour window` : `~${money(usd)} API-equivalent`) : `~${money(usd)}`)
    const text = optimizeRowText(r, every, figure)
    await log($, `optimize check: ${r.enough ? `${r.suggestions.length} suggestion(s)` : `not enough use (${r.prompts} prompts over ${r.days} days)`}${text ? '' : '; nothing shown'}`)
    if (!text || onBand(OPT_HEADER) || !(await bandCanAsk($))) return
    await askBand($, { header: OPT_HEADER, question: text, options: [['Review now', OPT_REVIEW], ['Not now', 'later']] }, 'prompt', true, { kind: 'optimize' })
  } catch (err) {
    await log($, `optimize check failed: ${err instanceof Error ? err.message : String(err)}`).catch(() => undefined)
  }
}

/** Review opens the checklist as /rightsize optimize does; anything else changes nothing. */
async function answerOptimizeRow($: EngineInterface, v: unknown) {
  if (v !== OPT_REVIEW) return log($, `optimize check: ${v === 'later' ? 'not now' : 'dismissed'}; nothing changes`)
  const text = await runOptimize($)
  // A surface with no pane to place: the list goes to a toast instead.
  if (!text.includes('in the pane')) $.ui.toast(text)
}

// ---- Learn from past chats (P-95, ADR 0109) -------------------------------------------------------------------------

// One band row offers it once, at the end of the first main turn after the release: "Learn from your last 30 days of chats? About
// $2–6 at API prices." with Learn and Not now. Not now, no answer, and Learn all end the offer for good (the store's `learnOffered`);
// `/rightsize learn` runs it any time, after a confirm that states the cost. It reads the last 30 days of Claude Code transcripts
// (at most 300 typed prompts, the most recent first), rates each with the live rater (Sonnet at low effort, askRater) in the
// background, three calls at a time, and stops at SEED_CAP_USD counted from the rating calls' real usage. A past prompt's real cost
// is its replies' usage priced as the rest of rightsize prices it (seed.ts). The results go to the plugin's store, not the run log, so
// no report total, saving or task cost reads them; only calibration does (seed.ts withSeed: half weight, ignored for a task type and
// model once it has 10 live runs). The rating calls are logged as overhead lines, so the report counts them as rightsize's cost.
// Prompt text goes only to the rater; nothing of it is stored.

const LEARN_HEADER = 'Learn'
const LEARN_OFFERED = 'learnOffered'
/** The run in progress: each prompt's result as it comes in and what was spent, so an interrupted run does not pay twice. */
const LEARN_STATE = 'learnState'
const LEARN_SEED = 'learnSeed'
/** The time a session last worked on a run: a second session does not start one while this is fresh. */
const LEARN_LOCK = 'learnLock'
const LEARN_LOCK_MS = 2 * 60_000
const LEARN_WORKERS = 3
const LEARN_RATING_MS = 30_000
/** A transcript file bigger than this is not read. */
const LEARN_FILE_MAX = 200_000_000

/** One rated past prompt as it is stored: type, model, level, real cost, estimate. No prompt text. */
type Rated = { t: TaskType; m: Tier; l: Level; a: number; e: number }
/** `rated`: by the prompt's message uuid; 0 is a prompt whose rating failed (not tried again in this run). */
type LearnState = { startedAt: number; spent: number; rated: Record<string, Rated | 0>; done?: true; capped?: true }

const isFiniteNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function parseLearnState(v: unknown): LearnState | undefined {
  if (!v || typeof v !== 'object') return undefined
  const o = v as Record<string, unknown>
  if (!isFiniteNum(o.startedAt) || !isFiniteNum(o.spent) || !o.rated || typeof o.rated !== 'object') return undefined
  const rated: Record<string, Rated | 0> = {}
  for (const [id, r] of Object.entries(o.rated as Record<string, unknown>)) {
    if (r === 0) rated[id] = 0
    else if (r && typeof r === 'object') {
      const x = r as Record<string, unknown>
      if (isTaskType(x.t) && typeof x.m === 'string' && TIERS.includes(x.m as Tier) && isLevel(x.l) && isFiniteNum(x.a) && isFiniteNum(x.e)) rated[id] = { t: x.t, m: x.m as Tier, l: x.l, a: x.a, e: x.e }
    }
  }
  return { startedAt: o.startedAt, spent: o.spent, rated, ...(o.done === true ? { done: true as const } : {}), ...(o.capped === true ? { capped: true as const } : {}) }
}

/** The stored seed: how many past prompts, when, and the calibration keys. */
function parseSeedStore(v: unknown): { n: number; at: string; keys: SeedCal } | undefined {
  if (!v || typeof v !== 'object') return undefined
  const o = v as { n?: unknown; at?: unknown; keys?: unknown }
  if (!o.keys || typeof o.keys !== 'object') return undefined
  const keys: SeedCal = {}
  for (const [k, e] of Object.entries(o.keys as Record<string, unknown>)) {
    const x = (e ?? {}) as { n?: unknown; act?: unknown; est?: unknown }
    if (isFiniteNum(x.n) && x.n > 0 && isFiniteNum(x.act) && x.act >= 0 && isFiniteNum(x.est) && x.est > 0) keys[k] = { n: x.n, act: x.act, est: x.est }
  }
  return Object.keys(keys).length ? { n: isFiniteNum(o.n) ? o.n : seedCount(keys), at: typeof o.at === 'string' ? o.at : '', keys } : undefined
}

/** A run is going in this session. `learnGen` changes when a reset or a newer run ends it: the old one then writes nothing more. */
let learning = false
let learnGen = 0

/** What the offer and the confirm say it costs: dollars on the API; on a subscription a share of the 5-hour window, or API-equivalent dollars until runs show the rate. */
async function learnCostText($: EngineInterface) {
  if (billing !== 'subscription') return `${SEED_RANGE} at API prices`
  const rates = await windowPerDollar($)
  if (!rates) return `${SEED_RANGE} API-equivalent`
  const lo = shareOf(2, rates)
  const hi = shareOf(SEED_CAP_USD, rates)
  return `${bandShareText({ lo: lo.lo, hi: hi.hi })} of a 5-hour window`
}

/** At a main turn's end: the offer, once. Marked when it shows; with Band set to Never, or a question already waiting, it waits for a later turn. Never throws. */
async function learnOffer($: EngineInterface) {
  try {
    if (off || learning || mainBusy || pending.length > 0 || bandAsks.length > 0) return
    if ((await $.store.get(LEARN_OFFERED).catch(() => undefined)) === true) return
    if (!(await bandCanAsk($))) return
    // Someone already ran it by hand: nothing to offer.
    if (parseLearnState(await $.store.get(LEARN_STATE).catch(() => undefined)) || parseSeedStore(await $.store.get(LEARN_SEED).catch(() => undefined))) {
      await $.store.set(LEARN_OFFERED, true).catch(() => undefined)
      return
    }
    await $.store.set(LEARN_OFFERED, true).catch(() => undefined)
    const text = learnQuestion(await learnCostText($))
    await log($, `learn from past chats: offered (${text})`)
    await askBand($, { header: LEARN_HEADER, question: text, options: [['Learn', 'learn'], ['Not now', 'later']] }, 'prompt', true, { kind: 'learn' })
  } catch (err) {
    await log($, `learn offer failed: ${err instanceof Error ? err.message : String(err)}`).catch(() => undefined)
  }
}

/** Learn starts the run; Not now, and no answer, change nothing and are not asked again. */
async function answerLearnRow($: EngineInterface, v: unknown) {
  if (v !== 'learn') return log($, `learn from past chats: ${v === 'later' ? 'not now' : 'dismissed'}; nothing is read or rated, and it is not offered again`)
  await log($, 'learn from past chats: Learn pressed on the row')
  if ((await startLearn($)) === 'busy') $.ui.toast("rightsize is already learning from past chats; the band's top-left label says when it is done.")
}

/** /rightsize learn: states the cost, asks to confirm, then runs in the background. */
async function runLearn($: EngineInterface): Promise<string> {
  const busy = "rightsize is already learning from past chats; the band's top-left label says when it is done."
  if (learning) return busy
  const again = parseSeedStore(await $.store.get(LEARN_SEED).catch(() => undefined)) ? ' It replaces what an earlier run learned.' : ''
  const q: Question<boolean> = {
    header: LEARN_HEADER,
    question: `${learnQuestion(await learnCostText($))} It reads your Claude Code transcripts on this machine and sends each prompt to Sonnet to rate; it stops at ${money(SEED_CAP_USD)}.${again}`,
    options: [['Learn', true], ['Not now', false]],
  }
  if ((await pick($, q)) !== true) return 'Nothing was learned.'
  if ((await startLearn($)) === 'busy') return busy
  return `Learning from your last ${SEED_DAYS} days of chats in the background. It never holds a prompt; the band's top-left label shows Learning... while it runs and Done when it ends.`
}

// The band's top-left label carries a run's progress (no row of its own): 'Learning.' to 'Learning...' as prompts are rated, then how it ended.
const LEARN_PHASE = { plugin: 'rightsize', key: 'learnPhase' } as const
let learnPhase: LearnPhase | null = null
/** The ended label has been drawn: the next prompt clears it. */
let learnPhaseSeen = false
async function setLearnPhase($: EngineInterface, p: LearnPhase | null) {
  learnPhase = p
  learnPhaseSeen = false
  await $.state.set(LEARN_PHASE, p).catch(() => undefined)
}

/** Starts a run unless one is going (here, or in another session that worked on it in the last 2 minutes). */
async function startLearn($: EngineInterface): Promise<'started' | 'busy'> {
  if (learning) return 'busy'
  const now = await $.clock.now()
  const lock = await $.store.get(LEARN_LOCK).catch(() => undefined)
  if (isFiniteNum(lock) && now - lock < LEARN_LOCK_MS) return 'busy'
  learning = true
  const gen = ++learnGen
  await $.store.set(LEARN_LOCK, now).catch(() => undefined)
  await setLearnPhase($, { at: 'running', tick: 0 })
  void learnRun($, gen)
    .catch(async err => {
      await log($, `learn from past chats failed: ${err instanceof Error ? err.message : String(err)}`)
      if (gen === learnGen) await endLearn($, 'stopped', 'Learning stopped; /rightsize learn tries again.')
    })
    .finally(async () => {
      if (gen !== learnGen) return
      learning = false
      await $.store.set(LEARN_LOCK, null).catch(() => undefined)
    })
  return 'started'
}

/** At a start: a run that was interrupted (Claude Code exited before it ended) goes on. Its rated prompts are kept, so none is paid for twice, and its spend still counts toward the cap. */
async function resumeLearn($: EngineInterface) {
  try {
    const state = parseLearnState(await $.store.get(LEARN_STATE).catch(() => undefined))
    if (!state || state.done) return
    if ((await startLearn($)) === 'started') await log($, `learn from past chats: resuming an interrupted run (${Object.keys(state.rated).length} prompts rated, ${money(state.spent)} spent so far)`)
  } catch {
    // Tried again at the next start.
  }
}

/** Reads the files under ~/.claude/projects, newest first, and returns the sessions they make: a transcript joined with its subagents'. Stops once the 300 most recent prompts are certainly in. */
async function learnSessions($: EngineInterface, now: number): Promise<Parsed[]> {
  const root = `${home}/.claude/projects`
  const cutoff = now - SEED_DAYS * DAY_MS
  const files: { dir: string; session: string; mtime: number }[] = []
  for (const d of await $.fs.list(root).catch(() => [])) {
    // Folders of rightsize's own test runs (their cwd is under mods-logs) are not read.
    if (d.kind !== 'dir' || d.name.includes('mods-logs')) continue
    for (const f of await $.fs.list(`${root}/${d.name}`).catch(() => [])) {
      if (f.kind === 'file' && f.name.endsWith('.jsonl') && f.mtimeMs >= cutoff && f.size <= LEARN_FILE_MAX) files.push({ dir: `${root}/${d.name}`, session: f.name.slice(0, -'.jsonl'.length), mtime: f.mtimeMs })
    }
  }
  files.sort((a, b) => b.mtime - a.mtime)
  const sessions: Parsed[] = []
  const times: number[] = []
  for (const f of files) {
    // A file written before the 300th newest prompt has no newer prompt in it.
    if (times.length >= SEED_MAX_PROMPTS && f.mtime < (times.sort((a, b) => b - a)[SEED_MAX_PROMPTS - 1] ?? 0)) break
    const parts: Parsed[] = []
    parts.push(parseTranscript(await readText($, `${f.dir}/${f.session}.jsonl`).catch(() => '')))
    for (const s of await $.fs.list(`${f.dir}/${f.session}/subagents`).catch(() => [])) {
      if (s.kind === 'file' && s.name.endsWith('.jsonl') && s.mtimeMs >= cutoff && s.size <= LEARN_FILE_MAX) parts.push(parseTranscript(await readText($, `${f.dir}/${f.session}/subagents/${s.name}`).catch(() => '')))
    }
    const joined = joinParsed(parts)
    sessions.push(joined)
    if (!joined.ownRun) for (const p of joined.prompts) if (p.at >= cutoff) times.push(p.at)
  }
  return sessions
}

/** The estimate of a past prompt, as a live main-chat prompt on its model and level would have been estimated: before calibration. */
const learnEstimate = (r: Rating, t: SeedTask) => rawMainCost(r, { tier: t.tier, level: t.level, context: t.context, prices: forModel(rawPrices, t.model), cal: {}, stepExp: 0 }, t.level)

/** One run: scan, rate what has no result yet (three at a time, up to the cap), seed calibration, say so. Never holds anything up. */
async function learnRun($: EngineInterface, gen: number) {
  const now = await $.clock.now()
  const stored = parseLearnState(await $.store.get(LEARN_STATE).catch(() => undefined))
  // An unfinished run is taken up where it stopped; a finished one is replaced by this one when it ends.
  const state: LearnState = stored && !stored.done ? stored : { startedAt: now, spent: 0, rated: {} }
  await $.store.set(LEARN_STATE, state).catch(() => undefined)
  const { tasks } = buildTasks(await learnSessions($, now), { now, prices: rawPrices })
  const todo = tasks.filter(t => state.rated[t.id] === undefined)
  await log($, `learn from past chats: ${tasks.length} prompts to learn from, ${todo.length} still to rate`)
  let next = 0
  let worst = 0
  let seen = false
  const running = new Set<Promise<void>>()
  const work = async (t: SeedTask) => {
    const got = await askRater($, 'sonnet', t.tier, t.level, ratingPrompt(t.text, t.lastReply, null), LEARN_RATING_MS).catch((): Awaited<ReturnType<typeof askRater>> => ({ overhead: 0, failed: 'rating call threw', retry: false }))
    state.spent += got.overhead
    worst = Math.max(worst, got.overhead)
    seen = true
    // The call cost what it cost, whatever came of it: it is rightsize's own cost in the report.
    if (got.overhead > 0) await append($, 'runs.jsonl', JSON.stringify({ at: new Date().toISOString(), kind: 'overhead', session: sessionId, overhead: round(got.overhead), seeded: true }), RUNS_LOG_MAX).catch(() => undefined)
    if (gen !== learnGen) return
    if (learnPhase?.at === 'running') await setLearnPhase($, { at: 'running', tick: learnPhase.tick + 1 })
    state.rated[t.id] = got.rating ? { t: got.rating.type, m: t.tier, l: t.level, a: round(t.actual), e: round(learnEstimate(got.rating, t)) } : 0
    await $.store.set(LEARN_STATE, state).catch(() => undefined)
    await $.store.set(LEARN_LOCK, await $.clock.now()).catch(() => undefined)
  }
  for (;;) {
    if (gen !== learnGen) return
    // The first call goes alone: the cap is kept by what a call is seen to cost, so none starts that could take the total over it.
    while (next < todo.length && running.size < LEARN_WORKERS && state.spent < SEED_CAP_USD && (running.size === 0 || (seen && state.spent + (running.size + 1) * worst <= SEED_CAP_USD))) {
      const p: Promise<void> = work(todo[next++] as SeedTask).finally(() => running.delete(p))
      running.add(p)
    }
    if (running.size === 0) break
    await Promise.race(running)
  }
  if (gen !== learnGen) return
  const capped = next < todo.length
  const results: SeedResult[] = tasks.flatMap(t => {
    const r = state.rated[t.id]
    return r ? [{ type: r.t, tier: r.m, level: r.l, actual: r.a, estimated: r.e }] : []
  })
  const seed = seedFrom(results)
  const n = seedCount(seed)
  state.done = true
  if (capped) state.capped = true
  let text: string
  if (n > 0) {
    await $.store.set(LEARN_SEED, { n, at: new Date(now).toISOString(), keys: seed }).catch(() => undefined)
    await $.store.set(CAL_AT_STORE, new Date(now).toISOString()).catch(() => undefined)
    await $.store.set(LEARN_STATE, state).catch(() => undefined)
    seedCal = seed
    refreshCal()
    text = learnedText(n, capped)
  } else {
    // Nothing to seed: an earlier seed stays, and the run's own state goes.
    await $.store.set(LEARN_STATE, null).catch(() => undefined)
    text = tasks.length ? 'Could not rate any past prompt; nothing was learned.' : learnedText(0, false)
  }
  await log($, `learn from past chats: done; ${n} prompts seeded, ${money(state.spent)} spent${capped ? ', stopped at the cost limit' : ''}`)
  await log($, `learn from past chats: ${text}`)
  await endLearn($, n > 0 ? (capped ? 'capped' : 'done') : tasks.length ? 'stopped' : 'none', text)
}

/** Ends a run's label. With the band off the label never shows, so one toast says it instead. */
async function endLearn($: EngineInterface, at: 'done' | 'capped' | 'none' | 'stopped', text: string) {
  await setLearnPhase($, { at })
  if (!(await bandCanAsk($))) $.ui.toast(text)
}

async function toggleOpt($: EngineInterface, id: OptId) {
  if (optPicked.has(id)) optPicked.delete(id)
  else optPicked.add(id)
  await log($, `optimize: ${optPicked.has(id) ? 'ticked' : 'unticked'} ${id}`)
  await bumpOpt($)
}

/**
 * Applies `which`. A rightsize row write makes Claude Code reload the mod (session.start runs again, module state starts over),
 * so everything the person sees (the pane closing, the summary, the hidden suggestions) happens before those writes. The cache
 * life, Claude Code's own setting, is written first, since it can be refused. The rest hide for 30 days.
 */
async function applyOptimize($: EngineInterface, which: readonly Suggestion[]) {
  // Nothing ticked: no change, nothing hidden, and the checklist stays open to tick a row.
  if (!which.length) {
    await log($, 'optimize: Apply selected with nothing ticked')
    $.ui.toast(OPT_NONE_TICKED)
    return
  }
  const done: Suggestion[] = []
  const refused: Suggestion[] = []
  for (const x of which) {
    if (x.id !== 'promptCacheTtl') continue
    const to: Ttl = x.to === ttlText(TTL_MS['5m']) ? '5m' : '1h'
    const from = lifeNow()
    if (await setCacheLife($, to)) {
      await recordChange($, CACHE_LIFE_KEY, from, to)
      await refreshTtl($)
      done.push(x)
    } else refused.push(x)
  }
  const rows = which.filter(x => x.id !== 'promptCacheTtl')
  const now = await $.clock.now()
  const left = optList.filter(x => !which.includes(x))
  if (left.length) await $.store.set(OPT_SKIPPED, { ...(await readSkipped($)), ...Object.fromEntries(left.map(x => [x.id, now])) }).catch(() => undefined)
  optList = []
  optPicked = new Set()
  await $.ui.close({ id: OPT_ID }).catch(() => undefined)
  optTicks = 0
  await $.state.set(OPT_STATE, 0).catch(() => undefined)
  const text = appliedText([...done, ...rows], refused)
  await log($, `optimize: ${text}`)
  $.ui.toast(text)
  for (const x of rows) await changeRow($, x.id as SettingKey, x.to)
  await bumpMenu($)
}

// ---- Reset -------------------------------------------------------------------------

// /rightsize reset: settings back to their defaults, and/or cost measurement started over. Both ask first.

type ResetWhat = 'settings' | 'measurement' | 'both'
const qReset: Question<ResetWhat | 'cancel'> = {
  header: 'Reset',
  question: 'What should I reset?',
  options: [
    ['Settings', 'settings'],
    ['Cost measurement', 'measurement'],
    ['Both', 'both'],
    ['Cancel', 'cancel'],
  ],
}
const qConfirm = (question: string): Question<boolean> => ({
  header: 'Confirm',
  question,
  options: [
    ['Yes', true],
    ['No', false],
  ],
})
const SETTINGS_GO = 'Every rightsize setting in /config goes back to its default, and the rules you set for this session are cleared.'
const MEASURE_GO = 'rightsize goes back to its starting estimates and relearns from your next prompts.'
const UNDONE = "This can't be undone."

function confirmText(what: ResetWhat | SettingKey) {
  if (what === 'settings') return `Reset settings? ${SETTINGS_GO} ${UNDONE}`
  if (what === 'measurement') return `Reset cost measurement? ${MEASURE_GO} ${UNDONE}`
  if (what === 'both') return `Reset settings and cost measurement? ${SETTINGS_GO} ${MEASURE_GO} ${UNDONE}`
  const rule = RULE_IDS.some(r => RULE_KEYS[r] === what) ? ' The default decides that case again.' : ''
  return `Reset ${plainTitle(SETTINGS[what].title)}? It goes back to its default, ${SETTINGS[what].default}.${rule} ${UNDONE}`
}

/** Keeps the list of reset rows (see settings.ts stillReset) in memory and in the store. */
async function keepReset($: EngineInterface, next: ReadonlySet<SettingKey>) {
  resetFields = next
  await $.store.set('resetFields', [...next]).catch(() => undefined)
}

/** The row is yours again (set after a reset): it leaves the list. */
async function forgetReset($: EngineInterface, key: SettingKey) {
  if (resetFields.has(key)) await keepReset($, mark(resetFields, key, false))
}

// Reports back to its default: the answer goes, and the next response's rate limits read the billing again.
async function resetBilling($: EngineInterface) {
  const saved = (await $.store.get('billing').catch(() => undefined)) as { by?: unknown } | undefined
  if (saved?.by === 'answered') await $.store.set('billing', null).catch(() => undefined)
  if (billingBy === 'answered') billingBy = null
  billingAsked = false
}

// Each row goes back to its default through `$.config.set`. A stored value cannot be unset, so the rows reset
// are listed in the store, and count as defaults, not yours, while what is stored is the default.
async function resetSettings($: EngineInterface, keys: readonly SettingKey[], all: boolean) {
  const blocked: SettingKey[] = []
  let listed = resetFields
  for (const key of keys) {
    const dflt = SETTINGS[key].default
    const changes = cfg[key] !== dflt
    if (changes) {
      const r = await writeSetting($, key, dflt).catch((err: unknown) => ({ deny: err instanceof Error ? err.message : String(err) }))
      if (r.deny !== undefined) {
        await log($, `reset ${key}: Claude Code refused to write it: ${r.deny}`)
        blocked.push(key)
        // Listed now, so the row counts as a default once it is set to the default some other way.
        listed = mark(listed, key, true)
        continue
      }
    }
    if (changes || yours.has(key)) listed = mark(listed, key, true)
    cfg = { ...cfg, [key]: dflt }
    yours = mark(yours, key, false)
    applyOption(key)
    if (key === 'mode') await watchTransition($)
    const rule = RULE_IDS.find(r => RULE_KEYS[r] === key)
    if (rule) await followRuleRow($, rule, dflt)
    else if (changes) await followRow($, key, dflt)
    if (key === 'billing') await resetBilling($)
  }
  if (all) {
    await $.state.set({ plugin: 'rightsize', key: 'choices' }, {})
    // A fresh start for Always do this and Stop asking too: the counts and the once-only offers go.
    await $.store.set(ASK_RUNS_STORE, null).catch(() => undefined)
  }
  await keepReset($, listed)
  if (!blocked.length) return all ? 'Every setting is back to its default, and the rules you set for this session are cleared.' : `${plainTitle(SETTINGS[keys[0] ?? 'floor'].title)} is back to its default, ${SETTINGS[keys[0] ?? 'floor'].default}.`
  // Claude Code would not write these here (the desktop app has no /config menu): say how to reset them from a terminal.
  const names = blocked.map(k => plainTitle(SETTINGS[k].title)).join(', ')
  const json = JSON.stringify(Object.fromEntries(blocked.map(k => [k, SETTINGS[k].default])))
  const fix = `To reset ${blocked.length === 1 ? 'it' : 'them'}, run this in a terminal, then restart Claude Code: claude plugin configure rightsize@archid21 --values-stdin <<< '${json}'`
  const done = all && blocked.length < keys.length ? 'The other settings are back to their defaults, and the rules you set for this session are cleared. ' : ''
  return `${done}${names} could not be changed from here. ${fix}`
}

// Cost measurement starts over: the calibration, the close-call and spot-check counts and the start checks go,
// and the run log before now teaches rightsize nothing. The log itself, and the report's history, stay.
async function resetMeasurement($: EngineInterface) {
  await saving.catch(() => undefined)
  liveCal = {}
  seedCal = {}
  cal = {}
  unsaved = []
  // A Learn that is running stops and writes nothing more; the seed and its rated prompts go with the rest.
  learnGen++
  learning = false
  stepState = NO_STEPS
  unsavedSteps = []
  for (const key of [CAL_STORE, CAL_AT_STORE, LEARN_SEED, LEARN_STATE, LEARN_LOCK, STEP_STORE, 'ties', SPOT_STORE, 'startCheckedAt', 'startSnooze', PAUSES_STORE]) await $.store.set(key, null).catch(() => undefined)
  pauses = {}
  measureFrom = await $.clock.now()
  await $.store.set('measureFrom', new Date(measureFrom).toISOString()).catch(() => undefined)
  await refreshMisses($)
  return 'Cost measurement restarted: rightsize is back to its starting estimates and relearns from your next prompts. The run log and the report history are kept.'
}

async function runReset($: EngineInterface, name: string): Promise<string> {
  let what: ResetWhat | SettingKey
  name = name.trim()
  if (name) {
    const key = settingNamed(name)
    if (!key) return `No setting called "${name}". Settings: ${PANE_KEYS.join(', ')}. /rightsize reset with no name resets all settings, the cost measurement, or both.`
    what = key
  } else {
    const a = await pick($, qReset)
    if (a === undefined || a === 'cancel') return 'Nothing was reset.'
    what = a
  }
  if ((await pick($, qConfirm(confirmText(what)))) !== true) return 'Nothing was reset.'
  const out: string[] = []
  if (what === 'settings' || what === 'both') out.push(await resetSettings($, PANE_KEYS, true))
  else if (what !== 'measurement') out.push(await resetSettings($, [what], false))
  if (what === 'measurement' || what === 'both') out.push(await resetMeasurement($))
  return out.join(' ')
}

// ---- Starting point ----------------------------------------------------------

// Once a week at session start, replay the last 30 days of rated prompts from each
// starting model and level; when another start is clearly better, the band says so.
// rightsize never changes the default model itself: the person switches with /model.

const DAY_MS = 24 * 60 * 60_000

async function startContext($: EngineInterface) {
  return { prices, cal, rules: DEFAULT_RULES, floor, choices: await choices($), ceiling, without, from: measureFrom }
}

async function checkStart($: EngineInterface) {
  if (off || startEvery === null) return
  const now = await $.clock.now()
  const last = await $.store.get('startCheckedAt').catch(() => undefined)
  if (typeof last === 'number' && now - last < startEvery * DAY_MS) return
  await $.store.set('startCheckedAt', now).catch(() => undefined)
  const a = adviseStart(await readRuns($), await startContext($), now)
  await log($, `start check: ${a.kind}${a.kind === 'switch' ? ` ${startKey(a.current)} -> ${startKey(a.to)} (${a.why}, ${Math.round(a.saving * 100)}%)` : ''}`)
  if (a.kind !== 'switch') return
  const key = startKey(a.to)
  const snooze = (await $.store.get('startSnooze').catch(() => undefined)) as { key?: unknown; until?: unknown } | undefined
  if (snooze?.key === key && typeof snooze.until === 'number' && now < snooze.until) return
  const text = startTip(a, billing === 'subscription')
  if (bandMode === 'off') $.ui.log(`rightsize: ${text}`)
  else await setBand($, { text, acted: true, tip: key })
}

/** The day-one tip is shown once per install; the store remembers it. */
const DAY_ONE_KEY = 'startDayOne'

// On the first session on an Opus start, before the log can say anything (fewer than START_MIN_PROMPTS rated prompts),
// the band gives the research-backed recommendation once: start on Sonnet at medium. The weekly check (checkStart)
// confirms or reverses it later from the person's own log. rightsize never switches the model itself.
async function dayOneTip($: EngineInterface) {
  if (off || startEvery === null || bandMode === 'off') return
  if ((await $.store.get(DAY_ONE_KEY).catch(() => undefined)) === true) return
  if (runLog.filter(l => (l.kind ?? 'run') === 'run').length >= START_MIN_PROMPTS) return
  const s = await situation($)
  if (s.tier !== 'opus') return
  await $.store.set(DAY_ONE_KEY, true).catch(() => undefined)
  const text = `Starting tip: most work runs as well on Sonnet at medium for well under half the usage of ${TIER_NAME[s.tier]}. Reviews still run on Opus, and work Sonnet would struggle with goes to a stronger helper. Switch with /model sonnet.`
  await log($, 'day-one start tip shown: Sonnet at medium')
  await setBand($, { text, acted: true, tip: 'sonnet:medium', tipSwitch: '/model sonnet' })
}

/** The tip's Switch button: puts the command in the prompt box; the person presses Enter. */
async function fillSwitch($: EngineInterface, cmd: string) {
  const filled = await $.prompt.fill({ text: cmd, mode: 'replace' }).catch(() => null)
  await setBand($, null)
  $.ui.toast(filled?.isFilled ? `Rightsize: press Enter to run ${cmd}.` : `Rightsize: could not fill the prompt box; type ${cmd}.`)
}

async function snoozeStart($: EngineInterface, key: string) {
  await $.store.set('startSnooze', { key, until: (await $.clock.now()) + START_SNOOZE_DAYS * DAY_MS }).catch(() => undefined)
  await setBand($, null)
}

async function stopStartTips($: EngineInterface) {
  await putConfig($, 'startTips', 'off')
  await setBand($, null)
  $.ui.toast('Rightsize: no more starting-model suggestions. Start suggestions in /config turns them back on.')
}

// ---- Watch only: the trial-end row and the turn-off summary (ADR 0058) ---------------------------------------------
//
// Rightsize saves when a watch-only period starts (`$.store`, like measureFrom). Seven days later, at a turn end, one band
// row shows what the Saving check says rightsize would have saved, with three answers. When watch only is turned off, one
// summary row shows the same range at the next turn end, unless the person chose Turn on in the trial-end row. Neither row holds a prompt.

const WATCH_STORE = 'watchPeriod'
const WATCH_HEADER = 'Watch only'
/** Full days of watch only before the trial-end row shows. */
const WATCH_TRIAL_DAYS = 7

type WatchAnswer = 'on' | 'ask' | 'keep'
/** One watch-only period: when it started (ISO, UTC) and ended, whether the trial-end row showed, how it was answered, whether the summary showed. */
type WatchPeriod = { since: string; until?: string; trialShown?: true; answer?: WatchAnswer; summaryShown?: true }

function parseWatchPeriod(v: unknown): WatchPeriod | undefined {
  if (!v || typeof v !== 'object') return undefined
  const o = v as Record<string, unknown>
  const iso = (x: unknown): x is string => typeof x === 'string' && Number.isFinite(Date.parse(x))
  if (!iso(o.since)) return undefined
  return {
    since: o.since,
    ...(iso(o.until) ? { until: o.until } : {}),
    ...(o.trialShown === true ? { trialShown: true as const } : {}),
    ...(o.answer === 'on' || o.answer === 'ask' || o.answer === 'keep' ? { answer: o.answer } : {}),
    ...(o.summaryShown === true ? { summaryShown: true as const } : {}),
  }
}

async function readWatchPeriod($: EngineInterface) {
  return parseWatchPeriod(await $.store.get(WATCH_STORE).catch(() => undefined))
}

async function writeWatchPeriod($: EngineInterface, p: WatchPeriod) {
  await $.store.set(WATCH_STORE, p).catch(() => undefined)
}

/**
 * Brings the stored period in line with Mode: watch only on with no open period starts one now (a new period, or the first load);
 * watch only off ends the open one. Runs wherever Mode can change, at session start and at each turn end. Safe to repeat.
 */
async function watchTransition($: EngineInterface) {
  try {
    const p = await readWatchPeriod($)
    const now = new Date(await $.clock.now()).toISOString()
    if (watching && (!p || p.until)) {
      await writeWatchPeriod($, { since: now })
      await log($, 'watch only: a new period starts')
    } else if (!watching && p && !p.until) {
      await writeWatchPeriod($, { ...p, until: now })
      await log($, 'watch only: the period ended')
    }
  } catch {
    // The period is not tracked this time; the next change tries again.
  }
}

const daysText = (ms: number) => {
  const n = Math.floor(ms / DAY_MS)
  return n < 1 ? 'less than a day' : `${n} day${n === 1 ? '' : 's'}`
}

/** The run lines of one period. */
const inPeriod = (lines: readonly RunLine[], from: number, to: number) => lines.filter(l => Date.parse(l.at) >= from && Date.parse(l.at) <= to)

/** The sentence about the period's saving: the range, or `none` when it rounds to nothing. */
function watchFigure(c: Extract<WatchCheck, { ok: true }>, range: (r: string) => string, none: string) {
  const r = watchRange(c)
  return r ? range(r) : none
}

/** At a main turn end: the trial-end row, or the turn-off summary, when one is due and the band can show it. Never throws. */
async function watchRows($: EngineInterface) {
  try {
    await watchTransition($)
    if (off || onBand(WATCH_HEADER) || !(await bandCanAsk($))) return
    const p = await readWatchPeriod($)
    if (!p) return
    const now = await $.clock.now()
    const from = Date.parse(p.since)
    if (watching && !p.until) {
      if (p.trialShown || now - from < WATCH_TRIAL_DAYS * DAY_MS) return
      const c = watchCheck(inPeriod(await readRuns($), from, now))
      // Shown once: marked before it shows, so a closed or ignored row does not come back.
      await writeWatchPeriod($, { ...p, trialShown: true })
      const figure = c.ok
        ? watchFigure(c, r => `rightsize would have cut your cost by about ${r}.`, 'rightsize would not have saved anything on these prompts.')
        : 'Not enough turns yet to estimate.'
      await log($, `watch only: trial-end row shown after ${daysText(now - from)} (${c.ok ? `range ${watchRange(c) ?? 'none'}, ${c.rated} rated prompts` : `${c.rated} rated prompts, not enough`})`)
      const q: Question<WatchAnswer> = {
        header: WATCH_HEADER,
        question: `Watch only has run for ${daysText(now - from)}. ${figure} Turn rightsize on?`,
        options: [['Turn on', 'on'], ['Turn on (Changes: Ask)', 'ask'], ['Keep watching', 'keep']],
        ifNone: 'watch only stays on',
      }
      await askBand($, q, 'prompt', true, { kind: 'watchTrial' })
      return
    }
    if (!watching && p.until && !p.summaryShown && p.answer !== 'on') {
      const to = Date.parse(p.until)
      const c = watchCheck(inPeriod(await readRuns($), from, to))
      await writeWatchPeriod($, { ...p, summaryShown: true })
      const span = `In ${daysText(to - from)} of watch only`
      const text = c.ok
        ? watchFigure(c, r => `${span}, rightsize would have saved about ${r}.`, `${span}, rightsize would not have saved anything.`)
        : `${span}, rightsize rated ${c.rated} prompt${c.rated === 1 ? '' : 's'}. Not enough turns yet to estimate.`
      await log($, `watch only: turn-off summary shown (${text})`)
      await askBand($, { header: WATCH_HEADER, question: text, options: [['OK', 'ok']] }, 'prompt', true, { kind: 'watchSummary' })
    }
  } catch (err) {
    await log($, `watch only rows failed: ${err instanceof Error ? err.message : String(err)}`).catch(() => undefined)
  }
}

/** The answer on the trial-end row. Turn on and Turn on (Changes: Ask) set Mode to act; Keep watching changes nothing. */
async function answerWatchTrial($: EngineInterface, v: unknown) {
  if (v !== 'on' && v !== 'ask' && v !== 'keep') return
  const p = await readWatchPeriod($)
  if (p && !p.until) await writeWatchPeriod($, { ...p, answer: v })
  await log($, `watch only: trial-end row answered: ${v === 'on' ? 'Turn on' : v === 'ask' ? 'Turn on (Changes: Ask)' : 'Keep watching'}`)
  if (v === 'keep') return
  if (v === 'ask') await changeRow($, 'changes', 'Ask')
  await changeRow($, 'mode', 'act')
  $.ui.toast(v === 'ask' ? 'Rightsize is on, with Changes set to Ask.' : 'Rightsize is on.')
}

// ---- Welcome, tips and the star ask (ADR 0039) ------------------------------------
//
// The welcome table shows once per install. One tip at a time shows on the band's own Tip row, at a turn end, only when
// the band has nothing else to say (no question, no cache offer, no move rightsize made). The star ask is the last tip:
// it shares one ask with whatsnext through ~/.config/archid21/stars.json (./star.ts, a copy of whatsnext's).

/** The tip the band shows: its id, and for the star tip the repos it names. */
const TIP = { plugin: 'rightsize', key: 'tip' } as const
type ShownTip = { id: string; repos?: string[] }

/** `$.store` key: `{ earned: true }` once rightsize has saved something, the milestone the star ask waits for. */
const STAR_KEY = 'star'
/** The star ask's checks run at most once per session. */
let starTried = false
/** A turn was lowered automatically this session: the retry tip applies. */
let loweredThisSession = false

function tipSession() {
  starTried = false
  loweredThisSession = false
}

const WELCOME_ID = 'rightsize-welcome'
/** The one transcript line where no pane can show the welcome: a transcript line is drawn as one paragraph, so no table. */
const WELCOME_LINE = 'rightsize is on: each prompt runs on the cheapest model and effort that does it well. See what it does: /rightsize welcome'

// Once per install: the welcome in a pane (Markdown, so the table draws on every surface); Esc closes it. With no pane to
// show (the mobile app, or a surface that does not place it), one transcript line that names /rightsize welcome.
// A pane opened while the session starts is not placed (Claude Code 2.1.322), so the welcome waits WELCOME_WAIT_MS.
const WELCOME_WAIT_MS = 1500

async function showWelcome($: EngineInterface) {
  if ((await $.store.get(WELCOMED_KEY).catch(() => undefined)) === true) return
  await $.store.set(WELCOMED_KEY, true).catch(() => undefined)
  $.clock.after(WELCOME_WAIT_MS, () => void openWelcome($))
}

async function openWelcome($: EngineInterface) {
  const surfaces = await $.session.surfaces().catch(() => [])
  if (surfaces.length === 0 || !surfaces.every(x => x === 'mobile')) {
    const opened = await $.ui.open({ id: WELCOME_ID, title: 'Welcome to rightsize', focus: true, closeOnEscape: true }).catch(() => undefined)
    if (opened?.isPlaced) return
    await log($, `welcome pane not placed: ${opened ? (opened as { reason?: string }).reason ?? 'no reason given' : 'open failed'}`)
    if (opened) await $.ui.close({ id: WELCOME_ID }).catch(() => undefined)
  }
  $.ui.log(WELCOME_LINE)
}

const sharedFile = () => (home ? `${home}/${SHARED_PATH}` : undefined)

async function readShared($: EngineInterface): Promise<Shared> {
  const path = sharedFile()
  return parseShared(path ? (await readText($, path)) || undefined : undefined)
}

/** False when the file cannot be written: then no ask shows, because its answer could not be kept. */
async function writeShared($: EngineInterface, shared: Shared) {
  const path = sharedFile()
  if (!path) return false
  try {
    await $.fs.write(path, `${JSON.stringify(shared, null, 2)}\n`)
    return true
  } catch {
    return false
  }
}

async function isoNow($: EngineInterface) {
  return new Date(await $.clock.now()).toISOString()
}

async function loadTips($: EngineInterface) {
  return parseState(await $.store.get(TIPS_KEY).catch(() => undefined))
}

async function saveTips($: EngineInterface, state: TipsState) {
  await $.store.set(TIPS_KEY, { tipsOff: state.tipsOff, seen: state.seen }).catch(() => undefined)
  return state
}

async function markSeen($: EngineInterface, id: string) {
  return saveTips($, withSeen(await loadTips($), id))
}

/** Says rightsize is installed, so whatsnext's ask can name it too. */
async function noteInstalled($: EngineInterface) {
  try {
    const shared = await readShared($)
    if (shared.installed[ME]) return
    shared.installed[ME] = await isoNow($)
    await writeShared($, shared)
  } catch {
    // whatsnext's ask names only its own repo
  }
}

async function gh($: EngineInterface, args: string[]) {
  try {
    return await $.process.run(['gh', 'api', ...args], { timeoutMs: 15_000 })
  } catch {
    return undefined
  }
}

/** Tips can show: the band is on and drawn, rightsize is on, and the Tips row is on. */
async function tipsCanShow($: EngineInterface) {
  if (off || !tipsOn) return false
  return bandCanAsk($)
}

async function showTip($: EngineInterface, tip: ShownTip | null) {
  await $.state.set(TIP, tip).catch(() => undefined)
}

async function shownTip($: EngineInterface) {
  return ((await $.state.get(TIP).catch(() => undefined))?.value ?? null) as ShownTip | null
}

/** Shows tip `id` when it was not seen and no tip shows yet. */
async function offerTip($: EngineInterface, id: string, repos?: string[]) {
  if (await shownTip($)) return false
  if ((await loadTips($)).seen.includes(id)) return false
  await showTip($, { id, ...(repos ? { repos } : {}) })
  return true
}

/** rightsize has saved something this session: the session's net is a saving. */
const savedThisSession = () => /saved$/.test(sessionTotal(runLog, sessionId, billing === 'subscription') ?? '')

/**
 * The automatic star ask: the person has not answered, whatsnext has not claimed the ask in the last 7 days, and GitHub
 * says this repo is not starred. An unknown answer from GitHub (no gh, not signed in, no network) skips it for this session.
 */
async function offerStar($: EngineInterface) {
  if ((await loadTips($)).seen.includes('star')) return false
  // Asking GitHub is nonessential traffic: Claude Code's switch for it stops the check (the person can still star from the Next tip walk).
  if (await $.env.get('CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC').catch(() => undefined)) return false
  const shared = await readShared($)
  if (shared.answered || blockedByClaim(shared, await $.clock.now())) return false
  for (const repo of reposToAsk(shared)) {
    const check = readStarCheck(await gh($, [`user/starred/${repo}`]))
    if (check === 'unknown') return false
    if (check === 'starred') shared.starred[repo] = true
  }
  const repos = reposToAsk(shared)
  if (!repos.includes(REPOS[ME]!)) {
    await writeShared($, shared)
    await markSeen($, 'star')
    return false
  }
  shared.claim = { by: ME, at: await isoNow($) }
  if (!(await writeShared($, shared))) return false
  // Both plugins may claim at the same moment: the one whose claim stayed in the file asks.
  if ((await readShared($)).claim?.by !== ME) return false
  return offerTip($, 'star', repos)
}

/** At a main turn end that was not interrupted: one tip, when it applies and nothing else shows. */
async function tipCheck($: EngineInterface) {
  if (lastAuto?.kind === 'lower') loweredThisSession = true
  const saved = savedThisSession()
  if (saved) await $.store.set(STAR_KEY, { earned: true }).catch(() => undefined)
  if (!(await tipsCanShow($)) || (await shownTip($))) return
  const band = (await $.state.get(BAND).catch(() => undefined))?.value
  const question = (await $.state.get(QUESTION).catch(() => undefined))?.value
  if (question || (band?.coldText && !timerIsOn(band)) || band?.acted) return
  if (saved && (await offerTip($, 'report'))) return
  if (loweredThisSession && (await offerTip($, 'retry'))) return
  const earned = ((await $.store.get(STAR_KEY).catch(() => undefined)) as { earned?: unknown } | undefined)?.earned === true
  if (!earned || starTried) return
  starTried = true
  await offerStar($).catch(() => undefined)
}

/** /rightsize tips: tips on again, and the first tip shows. */
async function showTipsAgain($: EngineInterface) {
  await changeRow($, 'tips', 'on')
  const state = await saveTips($, { tipsOff: false, seen: [] })
  const shared = await readShared($).catch(() => undefined)
  const tip = nextTip(state.seen, undefined, shared?.starred[REPOS[ME]!] ? ['star'] : [])
  if (!tip || bandMode === 'off') return 'Tips are on. The band shows them at the end of a turn.'
  await showTip($, { id: tip.id, ...(tip.action === 'star' && shared ? { repos: reposToAsk(shared) } : {}) })
  return 'Tips are on. The first one is on the band.'
}

/** Next tip. The walk skips the star tip once this repo is starred; landing on it, the tip names the repos still to star. */
async function advanceTip($: EngineInterface, tip: Tip) {
  const state = await markSeen($, tip.id)
  const shared = await readShared($).catch(() => undefined)
  const next = nextTip(state.seen, tip.id, shared?.starred[REPOS[ME]!] ? ['star'] : [])
  await showTip($, next ? { id: next.id, ...(next.action === 'star' && shared ? { repos: reposToAsk(shared) } : {}) } : null)
}

async function stopTipsBand($: EngineInterface) {
  await changeRow($, 'tips', 'off')
  await showTip($, null)
  $.ui.toast('Rightsize: tips are off. Turn them back on with Tips in /config, or /rightsize tips.')
}

/** × on a tip: seen, and gone. */
async function closeTip($: EngineInterface, tip: Tip) {
  await markSeen($, tip.id)
  await showTip($, null)
}

/** Opens a page in the person's browser: macOS `open`, then Linux `xdg-open`. */
async function openPage($: EngineInterface, url: string) {
  for (const opener of ['open', 'xdg-open']) {
    try {
      if ((await $.process.run([opener, url], { timeoutMs: 10_000 })).exitCode === 0) return true
    } catch {
      // try the next one
    }
  }
  return false
}

/** Star on GitHub: stars each repo the tip names with the person's own gh sign-in. A repo that could not be starred opens in the browser. */
async function pressStar($: EngineInterface, repos: readonly string[]) {
  const failed: string[] = []
  const shared = await readShared($)
  for (const repo of repos) {
    const ran = await gh($, ['-X', 'PUT', `user/starred/${repo}`])
    if (ran?.exitCode === 0) shared.starred[repo] = true
    else failed.push(repo)
  }
  shared.answered = await isoNow($)
  await writeShared($, shared)
  await markSeen($, 'star')
  await showTip($, null)
  if (failed.length === 0) return $.ui.toast('Rightsize: thanks for the star!')
  const links = failed.map(r => `https://github.com/${r}`)
  await openPage($, links[0]!)
  $.ui.toast(`Rightsize: could not star from here. Star it on GitHub: ${links.join(' ')}`)
}

async function declineStar($: EngineInterface) {
  const shared = await readShared($)
  shared.answered = await isoNow($)
  await writeShared($, shared)
  await markSeen($, 'star')
  await showTip($, null)
}

// ---- Hooks -----------------------------------------------------------------

/** What an area does now: auto, ask or off (settings.ts areaMode). The one place the code reads Changes and the area rows. */
const modeOf = (area: Area): AreaMode => areaMode(area, cfg, yours, legacyQuality)

// A release before the Changes row stored Ask before changing (`askFirst`): its value becomes Changes once, as the person's
// own. Never over a value the person has set (a stored Changes, reset or not), and never again: a Changes set afterwards,
// or reset to Auto, stays while the old value is still in settings.json.
async function migrateChanges($: EngineInterface, configs: unknown) {
  if ((await $.store.get('changesMigrated').catch(() => undefined)) === true) return
  const from = changesFromStored(configs)
  if (from !== undefined && !yours.has('changes') && storedOptions(configs)?.changes === undefined) {
    cfg = { ...cfg, changes: from }
    yours = mark(yours, 'changes', true)
    applyOption('changes')
    await writeSetting($, 'changes', from).catch(() => undefined)
    await log($, `settings: Ask before changing ${from === 'Ask' ? 'on' : 'off'} became Changes ${from}`)
  }
  await $.store.set('changesMigrated', true).catch(() => undefined)
}

/** Routing and Hand-offs as they act now: their rows, and neither while Prompt changes is Off (it covers every prompt change, mid-turn raising included). */
function syncFeatures() {
  routing = cfg.routing !== 'off' && !promptOff
  handOffs = cfg.handOffs !== 'off' && !promptOff
}

// Sets what the fixed values govern, each replaced by its row where the row is yours, and the questions' first
// options from the Prompt area's mode. It runs again whenever one of those rows or `yours` changes, so a change in
// /config applies at once. A Quality profile stored by an older release reads as Changes Ask, until the row is yours.
function applyFixed() {
  askFirst = modeOf('prompt') === 'ask'
  promptOff = modeOf('prompt') === 'off'
  syncFeatures()
  if (promptOff) lastAuto = null
  const u = inUse(cfg, yours, askFirst)
  missBlock = u.maxMiss
  minTasks = u.minTasks
  chances = u.chances
  answers = u.answers
  coldMode = u.beforeCold
  coldYours = yours.has('beforeCold')
  reviewCeiling = u.reviewCeiling
}

// Sets the module's variable for one row from `cfg`: at load, when /config changes it, and when rightsize writes it itself.
function applyOption(key: SettingKey) {
  const v = cfg[key]
  switch (key) {
    case 'floor':
      if (isLevel(v)) floor = v
      return
    case 'ceiling':
      if (isLevel(v)) ceiling = v
      return
    case 'lowerRule':
    case 'raiseRule':
    case 'upRule':
    case 'downRule':
      // The rules follow their rows through the session's choices (session start, followRuleRow).
      return
    case 'mode':
      watching = watchOnly(v)
      return
    case 'routing':
    case 'handOffs':
      syncFeatures()
      return
    case 'cache':
      cacheOn = v !== 'off'
      return
    case 'changes':
    case 'promptMode':
    case 'cacheMode':
    case 'compactMode':
    case 'beforeCold':
      applyFixed()
      return
    case 'useHaiku':
    case 'useFable':
      without = [...(cfg.useHaiku === 'off' ? ['haiku' as const] : []), ...(cfg.useFable === 'off' ? ['fable' as const] : [])]
      return
    case 'subagents':
      subagentMode = v === 'off' ? 'off' : 'cheaper when it fits'
      return
    case 'workflows':
      workflows = v === 'pause rightsize' || v === 'follow my rules' || v === 'right-size every agent' ? v : 'ask'
      return
    case 'pacing':
      pacing = v !== 'off'
      return
    case 'escalation':
      // A stored `on` (before this row had rules) is not one of the options: it reads as the default, follow Raising.
      escalation = v === 'ask me' || v === 'raise automatically' || v === 'off' ? v : 'follow Raising'
      return
    case 'rater':
      rater = v === 'haiku' ? 'haiku' : 'sonnet'
      return
    case 'startTips':
      startEvery = v === 'weekly' || v === 'monthly' ? START_CHECK_DAYS[v] : null
      return
    case 'outputAdvice':
      outputAdvice = v !== 'off'
      return
    case 'coldTip':
      coldTipOn = v !== 'off'
      return
    case 'sizeWarning':
      sizeWarningOn = v !== 'off'
      return
    case 'optimizeCheck':
      optimizeEvery = v === 'daily' || v === 'weekly' || v === 'monthly' ? OPT_CHECK_DAYS[v] : null
      return
    case 'taskCost':
      taskCostOn = v !== 'off'
      return
    case 'contextFill':
      fillMode = v === 'on' || v === 'off' ? v : 'auto'
      return
    case 'limitAdvice':
      limitAdviceOn = v !== 'off'
      return
    case 'tips':
      tipsOn = v !== 'off'
      return
    case 'lowerPause':
      pausePrompts = pauseLength(v)
      return
    case 'lowerUnsure':
      lowerUnsure = v !== 'off'
      return
    case 'longHelpers':
      longHelpers = v === 'continue while making progress' || v === 'stop at the limit' ? v : 'ask'
      return
    case 'idleWarning':
      idleWarning = parseIdleWarning(v)
      return
    case 'cacheTimer':
      cacheTimer = v !== 'off'
      return
    case 'billing':
      billing = v === 'subscription' ? 'subscription' : 'api'
      return
    case 'band':
      if (isBandMode(v)) bandMode = v
      return
    case 'questionWait':
      if (isQuestionWait(v)) questionWait = v
      return
    case 'priceCheck':
      if (v === 'monthly' || v === 'off') priceCheck = v
      return
    default: {
      const unhandled: never = key
      return unhandled
    }
  }
}

// What a row's change does besides setting its variable, once /config has written it.
async function followRow($: EngineInterface, key: SettingKey, value: string) {
  switch (key) {
    case 'band':
      await setBandMode($, bandMode)
      return
    case 'beforeCold':
      // The row changed: what was waiting or pinging under the old value stops. The next big turn's end follows the new one.
      cancelCold($, 'Before the cache goes cold changed')
      coldTurn = null
      return
    case 'tips':
      // Off takes the tip on the band away now (the other tip surfaces only show at their next chance).
      if (value === 'off') await showTip($, null)
      return
    case 'cacheTimer':
      // Off takes the timer line off the band now; on, the next turn's end draws it.
      if (value === 'off' && timerIsOn((await $.state.get(BAND).catch(() => undefined))?.value)) {
        timerRow = null
        await clearColdRow($)
      }
      return
    case 'cache':
      // Cache off: a keep-warm run, a waiting offer and a timed handoff or compaction stop at once, and the Cache row goes. Back on, the next big turn's end follows it.
      if (value === 'off') await dropCache($, 'Cache turned off')
      return
    case 'billing':
      // Reports set in /config by the person counts as the answer to the billing question.
      if (isBilling(value) && yours.has('billing')) await saveBilling($, value, 'answered')
      return
    case 'lowerRule':
      await followRuleRow($, 'lower', value)
      return
    case 'raiseRule':
      await followRuleRow($, 'raise', value)
      return
    case 'upRule':
      await followRuleRow($, 'up', value)
      return
    case 'downRule':
      await followRuleRow($, 'down', value)
      return
    default:
      return
  }
}

// ---- Prompt queue ------------------------------------------------------------

// A rated prompt waits in `pending` until its turn starts. Making it the active run reads the ledger and
// the rate-limit windows then, after the rating call, so the ledger's difference is the turn's own cost.
async function bind($: EngineInterface, run: Run, turnId: string) {
  const u = await usageNow($)
  run.turnId = turnId
  run.ledgerStart = u?.cost?.usd
  run.before = windows(u?.rateLimits)
  active = run
}

// A prompt that gets no turn of its own is logged with what its rating cost, so the report counts that
// as overhead, and it is never given another prompt's turn.
async function unbind($: EngineInterface, run: Run, reason: string) {
  await log($, `prompt got no turn of its own (${reason}): its rating cost counts as overhead`)
  const line: RunLine = { at: new Date().toISOString(), kind: 'unbound', id: run.id, session: sessionId, task: run.task, reason, overhead: round(run.overhead) }
  await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
}

// The session is idle: a prompt still waiting for its turn is not going to get one. A prompt the engine is still
// answering is not waiting, it is entering.
async function releaseStale($: EngineInterface) {
  const stale = pending.filter(r => !r.entering)
  pending = pending.filter(r => r.entering)
  for (const r of stale) await unbind($, r, r.during !== undefined ? 'delivered into the running turn' : 'cancelled before its turn started')
}

// ---- Manual step up: rightsize holds ------------------------------------------

// When the person steps up (a stronger model with /model, or a higher effort with /effort), they have said what this work needs.
// Rightsize then changes neither until they resume: no rating, no plan, no hand-off, no effort change, no review switch, no
// mid-turn raise, and no subagent moved to another model. Cost tracking, the report, keep-warm and the context and usage-limit
// warnings go on. A held prompt claims no saving and teaches no calibration: it has no run.
// A step down never pauses: rightsize plans from the new base.
//
// Order: models by tierRank, effort by levelRank. Two detections:
//  - Model, at prompt.submit before the rating (manualCheck): the model in use now ($.session.model()) against `seenModel`, the model
//    of the last main-chat step that was not rightsize's own review switch. An empty seenModel (a new session, or one started with
//    --model) is no switch, and neither is the review switch itself: it never reaches seenModel and does not change /model.
//  - Effort, on the first main-chat step of a turn (noteEffort): the engine gives a hook no read of the person's effort at prompt time
//    (settings.effortLevel is only the saved default: /effort max, --effort and a model's own default are not in it), and the effort
//    that arrives on a step is the engine's setting before rightsize rewrites it. So the person's effort is read there, against
//    `personEffort` (the first step of the last turn). That prompt has been rated by then: the pause drops its run (logged as
//    dropped, its rating cost counted as overhead), and nothing of it is applied from that step on. The hand-off note a plan may have
//    added to the prompt cannot be taken back. Following prompts are held at prompt.submit, as for a model.
// An effort that moved only because the model changed, to that model's default level, is not the person's step.

const PAUSE = { plugin: 'rightsize', key: 'manualPause' } as const
const HOLD_NOTE = "Rightsize won't change the model or effort until you resume."

function pauseText(p: ManualPause) {
  return p.by === 'model' && p.model ? `Paused: you switched to ${TIER_NAME[p.model]}. ${HOLD_NOTE}` : `Paused: you raised effort to ${p.effort}. ${HOLD_NOTE}`
}

function pauseStatus(p: ManualPause) {
  return `Rightsize paused (${p.by === 'model' && p.model ? `you picked ${TIER_NAME[p.model]}` : `you raised effort to ${p.effort}`}) · /${CMD} resume`
}

/** The person is back at the model and the effort they had before the pause, or below them (what is not known counts as back). */
function backDown(p: ManualPause, model: Tier | undefined, effort: Level | undefined) {
  const modelOk = !p.fromModel || !model || tierRank(model) <= tierRank(p.fromModel)
  const effortOk = !p.fromEffort || !effort || levelRank(effort) <= levelRank(p.fromEffort)
  return modelOk && effortOk
}

async function seenTier($: EngineInterface) {
  const v = (await $.state.get({ plugin: 'rightsize', key: 'seenModel' }).catch(() => undefined))?.value
  return tierOf(typeof v === 'string' ? v : undefined)
}

/** Starts the pause, or moves a running one up to what the person stepped to now (the model and effort before the first step stay). */
async function holdFor($: EngineInterface, now: ManualPause, why: string) {
  manualPause = now
  pauseRow = pauseText(now)
  await $.state.set(PAUSE, now).catch(() => undefined)
  await log($, `paused: ${why}; no rating, plan, effort change, switch or subagent move until the person resumes`)
}

/** Rightsize takes over again, from the person's model and effort now: the last seen model and effort are set to them, so the resume does not read as a step. */
async function resumeRightsize($: EngineInterface, how: 'asked' | 'back') {
  const was = manualPause
  if (!was) return 'Rightsize is not paused.'
  manualPause = null
  pauseRow = null
  await $.state.set(PAUSE, null).catch(() => undefined)
  const live = await $.session.model().catch(() => undefined)
  if (typeof live === 'string' && live) await $.state.set({ plugin: 'rightsize', key: 'seenModel' }, live).catch(() => undefined)
  // A session switch from before the pause would stand over the person's effort as the base.
  await $.state.set({ plugin: 'rightsize', key: 'sessionEffort' }, null).catch(() => undefined)
  lastApplied = undefined
  lastSwitched = false
  const band = (await $.state.get(BAND).catch(() => undefined))?.value
  if (band?.canResume) await setBand($, null)
  await showStatus($)
  await log($, how === 'back' ? 'resumed: the person is back at the model and effort they had before the pause' : 'resumed: the person asked')
  if (how === 'back') await $.ui.toast('Rightsize resumed: you switched back.')
  return 'Rightsize resumed.'
}

/** At a prompt, before any rating. Resumes when the person is back down; pauses when the model is stronger than the last step's. Says whether rightsize is held for this prompt, and whether the pause row shows now. */
async function manualCheck($: EngineInterface): Promise<{ held: boolean; row: boolean }> {
  const live = tierOf(await $.session.model().catch(() => undefined))
  const seen = await seenTier($)
  const effort = (await personEffort($)) ?? undefined
  if (manualPause && backDown(manualPause, live, effort)) await resumeRightsize($, 'back')
  if (!live || !seen || tierRank(live) <= tierRank(seen)) return { held: manualPause !== null, row: false }
  const was = manualPause
  const fromEffort = was ? was.fromEffort : effort
  const now: ManualPause = {
    model: live,
    ...(effort ? { effort } : was?.effort ? { effort: was.effort } : {}),
    fromModel: was?.fromModel ?? seen,
    ...(fromEffort ? { fromEffort } : {}),
    at: await $.clock.now(),
    by: 'model',
  }
  await holdFor($, now, `the person switched to ${TIER_NAME[live]} from ${TIER_NAME[was?.fromModel ?? seen]}`)
  return { held: true, row: true }
}

/**
 * Fast mode from Claude Code's settings (P-29, ADR 0069): the guess is taken when nothing measured has overruled it, or when the
 * guess itself changed (the person ran /fast, or switched to a model with or without fast mode). A model with no fast prices runs
 * at standard speed. When fast mode turns on or off between prompts, the next prompt's band says what re-reading the
 * conversation at the new speed costs. Runs where checkOlder runs: at start and before each prompt.
 */
async function refreshFast($: EngineInterface, switchedTo?: string) {
  const setting = await $.settings.read({ key: 'fastMode' }).catch(() => undefined)
  const perSession = await $.settings.read({ key: 'fastModePerSessionOptIn' }).catch(() => undefined)
  const disabled = await $.env.get('CLAUDE_CODE_DISABLE_FAST_MODE').catch(() => undefined)
  const supported = fastSupported(rawPrices, mainModel)
  const guess = fastGuess({ setting, perSession, disabled: typeof disabled === 'string' ? disabled : undefined, supported, onApi: fastOnApi(mainModel), firstParty: (await providerNow($)) === 'anthropic' })
  const was = fast.on
  const first = fastGuessed === undefined
  if (!supported) fast = { on: false, by: 'setting' }
  // A guess that has not changed keeps a reading waiting for its second (ADR 0078).
  else if (guess !== fastGuessed || (fast.by === 'setting' && fast.on !== guess)) fast = { on: guess, by: 'setting' }
  fastGuessed = guess
  if (fast.on === was || first) return
  await log($, `fast mode ${fast.on ? 'on' : 'off'} (${supported ? 'the fastMode setting' : `${mainModel ?? 'this model'} has no fast mode`})`)
  if (!lastContext) return
  const t = tierOf(mainModel)
  if (!t) return
  const p = atPrompt(forModel(rawPrices, mainModel, fast.on)[t], lastContext)
  const to = switchedTo ? (olderModel(switchedTo) ?? TIER_NAME[t]) : undefined
  speedNote = speedSwitchText({ on: fast.on, cost: speedCostText(speedSwitchCost({ context: lastContext, write: p.cacheWrite })), ...(to ? { model: to } : {}) })
}

/**
 * One main-chat request's ledger cost against its standard and fast prices (P-29): a reading that matches one of them updates the
 * fast-mode state (fast.ts nextFast), and a change re-prices the main chat and is logged. A model with no fast mode is not read.
 */
async function measureSpeed($: EngineInterface, u: Usage & { model: string }, before: number) {
  if (!fastSupported(rawPrices, u.model)) return
  const after = (await usageNow($))?.cost?.usd
  if (after === undefined) return
  const reading = speedFromCost({ ledger: after - before, standard: usageCost(rawPrices, u.model, u), fast: usageCost(rawPrices, u.model, u, true) })
  const was = fast.on
  fast = nextFast(fast, reading)
  if (fast.on === was) return
  prices = forModel(rawPrices, mainModel, fast.on)
  await log($, `fast mode ${fast.on ? 'on' : 'off'}: a request cost ${money(after - before)}, the ${fast.on ? 'fast' : 'standard'} price`)
}

/** A fast-mode cost on the band: dollars on the API; on a subscription, fast mode is paid from usage credits, so dollars of those (P-29). */
const speedCostText = (d: number) => (billing === 'subscription' && fast.on ? `about ${money(d)} of usage credits` : billing === 'api' ? `about ${money(d)}` : `about ${money(d)} API-equivalent`)

/**
 * ADR 0032, 0031: on an older main-chat model with no price row of its own in prices.json, rightsize is off, as if the
 * person turned it off. An older version with its own row runs, priced by that row. Sets `off` from the switch and the
 * model; shows the pause line once per model per session.
 */
async function checkOlder($: EngineInterface): Promise<void> {
  const model = await $.session.model().catch(() => undefined)
  const switchedTo = model !== mainModel && mainModel !== undefined ? model : undefined
  if (model !== mainModel) {
    mainModel = model
    await noteVersion($, model)
    const name = olderModel(model)
    if (name && !unpricedOlder(rawPrices, model)) await log($, `${name}: priced by its own row in prices.json`)
  }
  await refreshFast($, switchedTo)
  prices = forModel(rawPrices, mainModel, fast.on)
  const older = unpricedOlder(rawPrices, model) ? (olderModel(model) ?? null) : null
  const was = olderPause
  olderPause = older
  off = switchedOff || older !== null
  if (off && (warming || coldTurn)) {
    cancelCold($, older ? `the main chat moved to ${older}, an older model` : 'rightsize was turned off')
    coldTurn = null
  }
  if (older === was) return
  if (older && !olderShown.has(older)) {
    olderShown.add(older)
    const t = tierOf(older)
    const newest = t ? versionName(t, NEWEST[t]) : 'the newest models'
    await log($, `paused: ${older} is an older model`)
    await setBand($, { text: `rightsize is paused: prices.json has no price for ${older}. Run /rightsize prices to fetch it, or switch with /model ${t ?? 'opus'} (${newest}).`, acted: true })
  } else if (!older && was) await log($, `resumed: the main chat left ${was}`)
  await showStatus($)
}

/**
 * A prompt planned as an automatic lowering from a starting level that turned out to be stale: the first step shows the session's
 * real effort. The run is corrected to it. When the real level is the target, nothing changes: no saving, no Retry, a plain
 * no-change row. Otherwise `normal` is the real level, the costs are priced again from it, and the band and Retry say so.
 */
async function settleStart($: EngineInterface, run: Run, real: Level) {
  const planned = run.normal
  const target = run.level
  if (!target || !run.start) return
  if (real === target) {
    run.normal = real
    run.ranAt = real
    run.level = undefined
    run.auto = false
    run.change = 'none'
    run.offered = 'none'
    delete run.rule
    run.rawMain = run.rawStay
    run.takenMain = run.stay
    if (lastAuto?.id === run.id) lastAuto = null
    await log($, `start level was ${planned}, the session is at ${real}: the prompt is not a lowering, nothing is counted as saved`)
    await setBand($, { text: `${cap(real)} on ${TIER_NAME[run.tier]} fits.`, acted: false })
    await showStatus($)
    return
  }
  const { s, d, p } = run.start
  const at: Situation = { ...s, level: real }
  const lower = levelRank(target) < levelRank(real)
  const r = run.rating
  run.normal = real
  run.change = lower ? 'lower' : 'raise'
  run.auto = lower
  run.stay = mainCost(r, at, real, 0)
  run.rawStay = rawMainCost(r, at, real)
  run.rawMain = rawMainCost(r, at, target)
  run.takenMain = mainCost(r, at, target, lower ? lowerSwitches(r, at) : 2)
  const band = bandFor(run, { ...d, auto: lower }, p)
  if (lastAuto?.id === run.id) lastAuto = lower && lastAuto.kind === 'lower' ? { ...lastAuto, normal: real, back: `at ${real}`, line: band.text } : null
  await log($, `start level was ${planned}, the session is at ${real}: ${lower ? 'lowered' : 'raised'} ${real} → ${target}, priced again from ${real}`)
  await setBand($, band)
  await showStatus($)
}

/** The first main-chat step of a turn: reads the person's effort, and pauses or resumes rightsize by it. */
async function noteEffort($: EngineInterface, now: Level, model: string | undefined): Promise<void> {
  const prev = await personEffort($)
  await $.state.set({ plugin: 'rightsize', key: 'personEffort' }, now).catch(() => undefined)
  if (off || (!routing && !handOffs)) return
  const live = tierOf(await $.session.model().catch(() => undefined))
  const seen = await seenTier($)
  const stepModel = tierOf(model)
  const byDefault = seen !== undefined && stepModel !== undefined && stepModel !== seen && now === defaultLevel(stepModel, model)
  const raised = prev !== null && levelRank(now) > levelRank(prev) && !byDefault
  const was = manualPause
  if (!raised) {
    if (was && backDown(was, live, now)) await resumeRightsize($, 'back')
    return
  }
  const next: ManualPause = {
    effort: now,
    ...(live ? { model: live } : {}),
    ...(was ? (was.fromModel ? { fromModel: was.fromModel } : {}) : live ? { fromModel: live } : {}),
    fromEffort: was?.fromEffort ?? prev,
    at: await $.clock.now(),
    by: 'effort',
  }
  await holdFor($, next, `the person raised effort from ${prev} to ${now}`)
  await setBand($, { text: pauseText(next), acted: true })
  await showStatus($)
}

/** A run rated before the person's step up showed: it is dropped, and nothing of it applies. */
async function dropForPause($: EngineInterface, run: Run) {
  if (active === run) active = null
  pending = pending.filter(r => r !== run)
  if (lastAuto) lastAuto = null
  await log($, `prompt dropped (the person stepped up, rightsize is paused): its rating cost counts as overhead`)
  const line: RunLine = { at: new Date().toISOString(), kind: 'dropped', id: run.id, session: sessionId, task: run.task, reason: 'the person stepped up', overhead: round(run.overhead) }
  await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
}

export const register: Register = (on, options) => {
  declared = (options ?? {}) as Record<string, unknown>
  cfg = valuesOf(declared)
  for (const key of KEYS) applyOption(key)

  // Every setting takes effect the moment /config changes it, not at the next start. A change
  // by the person marks the row as theirs (settings.ts), so rightsize's own behaviour leaves it be.
  // One hook for all rows: it passes on every event that is not one of rightsize's own rows.
  on('config.set', async ($, e, next) => {
    const name = e.key.startsWith('rightsize.') ? e.key.slice('rightsize.'.length) : ''
    const key = PANE_KEYS.find(k => k === name)
    if (key === undefined) return next(e)
    const result = await next(e)
    if (result.deny !== undefined || !inOptions(key, result.value)) return result
    const was = cfg[key]
    cfg = { ...cfg, [key]: result.value }
    if (e.origin?.kind === 'composer' || e.origin?.kind === 'bridge') await recordChange($, key, was, result.value)
    yours = afterSet(yours, e.key, result.value, e.origin)
    if (yours.has(key)) await forgetReset($, key)
    applyOption(key)
    if (key === 'contextFill') await fillCheck($)
    if (key === 'mode') await watchTransition($)
    await followRow($, key, result.value)
    await bumpMenu($)
    return result
  }).catch((_, e, next) => next(e))

  // Claude Code's idle auto-compact: the engine's own compaction (trigger `auto`) after an idle gap of 50 minutes or more, between
  // turns. The person's /compact and a plugin's compact are not it; they only say the drop in context that follows is not one.
  // A compaction told nothing gets rightsize's handoff text from the classic PreCompact hook (hooks/precompact.py, ADR 0077), not
  // here: on Team and Enterprise logins Claude Code's built-in guard runs first and this hook never runs. Where it does run, it only observes.
  on('session.compact', async ($, e, next) => {
    const measure = !off && e.agentId === undefined && e.trigger !== 'precompute'
    const ledgerBefore = measure ? (await usageNow($))?.cost?.usd : undefined
    const result = await next(e)
    if (off || e.agentId !== undefined || result.skip !== undefined) return result
    if (measure && !(pluginCompactAt > 0 && (await $.clock.now()) - pluginCompactAt < COMPACT_DEDUP_MS && (e.trigger === 'plugin' || e.trigger === 'manual'))) {
      hookCompactStarts += 1
      await trackCompact($, e.trigger, result.tokensBefore, ledgerBefore).catch(err => log($, `compact measure failed: ${err instanceof Error ? err.message : String(err)}`))
    }
    if (e.trigger !== 'precompute') compactedSince = true
    if (e.trigger === 'manual' || e.trigger === 'plugin') {
      manualCompact = true
      return result
    }
    if (e.trigger !== 'auto' || mainBusy || !lastTurnAt || manualCompact || (await $.clock.now()) - lastTurnAt < COMPACT_GAP_MIN) return result
    const after = result.tokensAfter ?? (await usageNow($))?.context?.tokens
    await noteCompacted($, result.tokensBefore ?? lastContext, typeof after === 'number' && after > 0 ? after : undefined)
    return result
  }).catch((_, e, next) => next(e))

  on('session.end', async ($, e, next) => {
    await closeStretch($, 'end')
    if (compactTrack) {
      await logCompact($, compactTrack, 'session end').catch(() => undefined)
      compactTrack = null
    }
    // "This session" ends here: the output style goes back to what it was, if it still reads Concise.
    await restoreOutput($, `the session ended (${e.reason})`, false)
    spend = { output: 0, total: 0, requests: 0 }
    outputAsked = false
    return next(e)
  })

  on('session.start', async ($, e, next) => {
    // A checklist left open by the mod before a reload has lost its suggestions: close it. Session state outlives the reload.
    if (Number(await $.state.get(OPT_STATE).catch(() => 0)) > 0) {
      await $.ui.close({ id: OPT_ID }).catch(() => undefined)
      await $.state.set(OPT_STATE, 0).catch(() => undefined)
    }
    const result = await next(e)
    // The plugin can live anywhere (a clone, ~/Projects), so ask for HOME rather than reading it off the path.
    const fromEnv = await $.env.get('HOME').catch(() => undefined)
    const root = $.plugin.root
    pluginRoot = root
    home = fromEnv || (root.split('/.claude/')[0] ?? '')
    sessionId = await $.session.id().catch(() => '')
    pending = []
    active = null
    completed.clear()
    backdropOwner = undefined
    fillUnavailable = false
    await fillCheck($)
    await $.state.set({ plugin: 'rightsize', key: 'task' }, null).catch(() => undefined)
    await $.state.set(RETRIES, null).catch(() => undefined)
    watches.clear()
    lastApplied = undefined
    lastSwitched = false
    lastContext = 0
    lastReqModel = undefined
    lastReqEffort = undefined
    lastReqOurs = false
    workflowSeen = false
    manualPause = null
    pauseRow = null
    effortTurn = undefined
    await $.state.set(PAUSE, null).catch(() => undefined)
    await $.state.set({ plugin: 'rightsize', key: 'personEffort' }, null).catch(() => undefined)
    askedWorkflows.clear()
    // A question an earlier session left on the band goes, unanswered: its default applies.
    await endBand($, 'turn')
    await endBand($, 'prompt')
    resizedRuns.clear()
    spawning.length = 0
    lastTurnAt = 0
    idleWarnedFor = 0
    cancelCold($, 'a session started')
    toolsOpen = 0
    lastRequestAt = 0
    await stopWait($, 'a session started')
    offerOpen = false
    coldTurn = null
    coldDone = false
    cancelTip()
    timerRow = null
    coldPrompt = null
    wrapThenCompact = null
    wrapThenFresh = false
    freshHeld = null
    projectFlag = null
    sizeShown = 0
    mainBusy = false
    lastWarmAt = 0
    warmReturn = null
    pausedSaid = false
    compactedAway = null
    manualCompact = false
    compactedSince = false
    compactTrack = null
    compactSeq = 0
    nextCompactSource = null
    returnHint = null
    boundaryCheck = false
    interactive = e.isInteractive !== false
    await $.command.register({ name: CMD, description: 'Rightsize: welcome, settings, status, report, share, retry or clear' })
    tipSession()
    await noteInstalled($)
    if (e.isInteractive) await showWelcome($)
    // Claude Code hands over every value with its default filled in; only settings.json tells which ones are yours.
    const configs = await $.settings.read({ key: 'pluginConfigs' }).catch(() => undefined)
    const resetBefore = resetKeys(await $.store.get('resetFields').catch(() => undefined))
    yours = fieldsSet(configs, declared, resetBefore)
    // The fixed rows have no pane row. A value settings.json still holds for one is kept and used; none stored, the fixed value.
    for (const key of FIXED_ROWS) {
      cfg = { ...cfg, [key]: fixedValueOf(key, configs) }
      applyOption(key)
    }
    legacyQuality = legacyAskFirst(configs)
    await migrateChanges($, configs)
    // What the fixed values govern depends on which rows are yours, now known.
    applyFixed()
    resetFields = new Set(stillReset(configs, declared, resetBefore))
    if (resetFields.size !== resetBefore.length) await $.store.set('resetFields', [...resetFields]).catch(() => undefined)
    const from = await $.store.get('measureFrom').catch(() => undefined)
    measureFrom = typeof from === 'string' && Number.isFinite(Date.parse(from)) ? Date.parse(from) : 0
    await watchTransition($)
    const gaps = manifestGaps(declared, yours)
    if (gaps.length) await log($, `settings: plugin.json and the settings table disagree: ${gaps.join('; ')}`)
    await setBandMode($, bandMode)
    await setBand($, null)
    // Until this session's first response shows its rate limits, an earlier session's reading stands.
    const saved = (await $.store.get('billing').catch(() => undefined)) as { value?: unknown; by?: unknown } | undefined
    billingAsked = false
    spend = { output: 0, total: 0, requests: 0 }
    outputAsked = false
    lifeTried = false
    lifeProbe = null
    billingBy = null
    detectedBilling = undefined
    billing = cfg.billing === 'subscription' ? 'subscription' : 'api'
    if (isBilling(saved?.value)) {
      billing = saved.value
      billingBy = saved.by === 'answered' ? 'answered' : 'saved'
    }
    // Reports set in /config is the person's answer: it stands over a saved reading and over the rate limits.
    if (yours.has('billing')) {
      billing = cfg.billing === 'subscription' ? 'subscription' : 'api'
      billingBy = 'answered'
    }
    priceFile = await readText($, `${pluginRoot}/prices.json`)
    await refreshTtl($)
    await restoreLifeProbe($)
    if (priceCheck === 'monthly') {
      const lastChecked = await $.store.get('pricesCheckedAt').catch(() => undefined)
      const now = await $.clock.now()
      if (isDue(lastChecked, now)) {
        // Claim the check before fetching: a second session starting at the same
        // moment then finds it done. A failed check gives the claim back.
        await $.store.set('pricesCheckedAt', now).catch(() => undefined)
        void runCheck($, 'monthly', lastChecked)
      }
    }
    // A "This session" Concise style an earlier session never put back (it crashed): put back now.
    await restoreOutput($, 'a session started', true)
    liveCal = parseCalibration(await $.store.get(CAL_STORE).catch(() => undefined))
    seedCal = parseSeedStore(await $.store.get(LEARN_SEED).catch(() => undefined))?.keys ?? {}
    refreshCal()
    stepState = parseStepState(await $.store.get(STEP_STORE).catch(() => undefined))
    // The rules: this session's, then any rule set in /config. A rule lasts a session or, in its /config row, always.
    await moveSavedChoices($)
    await moveHideFlags($)
    const given = await choices($)
    const followed: Choices = { ...given, ...rulesOf(cfg) }
    await $.state.set({ plugin: 'rightsize', key: 'choices' }, followed)
    stopBlink($)
    await $.state.set(BAND_FOLDED, (await $.store.get(BAND_FOLDED_STORE).catch(() => undefined)) === true).catch(() => undefined)
    // Clearing out old sessions never holds up the start.
    void rollUpLifetime($).finally(() => pruneSessions($))
    runLog = await readRuns($)
    await closeDeadStretches($)
    await backfillStretches($)
    ratedRuns.clear()
    await refreshMisses($)
    switchedOff = (await readSwitches($))[NAME] === false
    off = switchedOff
    olderShown.clear()
    olderPause = null
    profileNoted.clear()
    await checkStart($).catch(() => undefined)
    await dayOneTip($).catch(() => undefined)
    void resumeLearn($)
    $.clock.every(3000, () => {
      void readSwitches($).then(json => {
        switchedOff = json[NAME] === false
        void checkOlder($)
      })
      void tickOffer($)
      void tickPays($)
      void tickTimer($).catch(() => undefined)
      void tickIdleCompact($).catch(() => undefined)
      void tickColdTip($).catch(() => undefined)
    })
    // After the band is reset above, so the pause line stays (ADR 0032).
    await checkOlder($)
    await showStatus($)
    // A reopened chat that has gone cold: the tip shows before the person types (P-80).
    await reopenedTip($)
    return result
  })

  on('command.run', { command: CMD }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'retry') return { text: await retry($) }
    if (arg === 'reset' || arg.startsWith('reset ')) return { text: await runReset($, e.args.trim().slice('reset'.length)) }
    if (arg === 'prices') return { text: await runCheck($, 'manual') }
    if (arg === 'report' || arg === 'report details') {
      const runs = await readRuns($)
      const switches = await readSwitchLines($)
      const lifetime = await readLifetime($)
      const now = await $.clock.now()
      const trim = await readTrim($, now)
      const window = (await usageNow($))?.context?.window
      const changes = await readChanges($)
      const calAt = await $.store.get(CAL_AT_STORE).catch(() => undefined)
      const start = startBlock(adviseStart(runs, await startContext($), now), billing === 'subscription', money)
      // The row's text is the plain report (the terminal, -p, the SDK). Every other surface draws the Markdown form, chosen
      // per surface when the row draws (its CommandOutput hook): $.session.surfaces() here can miss the desktop app.
      const opts = { now, session: sessionId, subscription: billing === 'subscription', start, pause: missBlock, watching, details: arg === 'report details', trimInstalled: await trimInstalled($), ...(typeof window === 'number' && window > 0 ? { contextWindow: window } : {}), ...(trim ? { trim } : {}), changes, calibration: { cal, ...(typeof calAt === 'string' ? { at: calAt } : {}), seeded: { runs: seedCount(seedCal), live: liveCal } }, lowering: { misses, pause: missBlock, minTasks, counts }, versions, ...(lifetime ? { lifetime } : {}), ...(measureFrom ? { measureFrom: new Date(measureFrom).toISOString() } : {}) }
      // The suggestions /rightsize optimize would show (P-92): the same function, nothing applied.
      const shown = await optimizeResult($, runs, now).catch(() => undefined)
      const text = buildReport(runs, switches, { ...opts, ...(shown ? { optimize: shown } : {}) })
      reportMarkdown.set(text, buildReport(runs, switches, { ...opts, markdown: true, ...(shown ? { optimize: shown } : {}) }))
      while (reportMarkdown.size > 20) reportMarkdown.delete(reportMarkdown.keys().next().value as string)
      return { text }
    }
    if (arg === 'share') {
      const runs = await readRuns($)
      return { text: shareMessage(runs, { now: await $.clock.now(), subscription: billing === 'subscription', ...(measureFrom ? { measureFrom: new Date(measureFrom).toISOString() } : {}) }) }
    }
    if (arg === 'clear') return { text: await clearSession($) }
    if (arg === 'resume') return { text: await resumeRightsize($, 'asked') }
    if (arg === 'help') return { text: helpText() }
    if (arg === 'welcome') return { text: welcomeText() }
    if (arg === 'tips') return { text: await showTipsAgain($) }
    if (arg === 'status') return { text: await summary($) }
    if (arg === 'optimize') return { text: await runOptimize($) }
    if (arg === 'learn') return { text: await runLearn($) }
    if (arg === '') return { text: await openSettings($) }
    if (arg !== 'settings') return { text: `Unknown command "${arg}".\n\n${helpText()}` }
    const s = await situation($)
    const cur = TIER_NAME[s.tier]
    const up = TIERS.filter(t => tierRank(t) > tierRank(s.tier))
    const down = TIERS.filter(t => tierRank(t) < tierRank(s.tier))
    billingAsked = false
    if (billingYours()) {
      const v = await pick($, qBilling)
      if (v !== undefined) await answerBilling($, v)
    } else await knowBilling($, true)
    const next: Choices = {}
    next.lower = await pick($, qLower())
    next.raise = await pick($, qRaise())
    if (up.length) next.up = await pick($, qUp(cur, names(up)))
    if (down.length) next.down = await pick($, qDown(cur, names(down)))
    for (const k of Object.keys(next) as (keyof Choices)[]) if (next[k] === undefined) delete next[k]
    await saveChoices($, next)
    return { text: await summary($) }
  }).catch((_, e, next) => next(e))

  on('prompt.submit', async ($, e, next) => {
    await checkOlder($)
    // The ended label goes at the first prompt after it was drawn (after a mod reload, at the next prompt).
    const ended = (await $.state.get(LEARN_PHASE).catch(() => undefined))?.value as LearnPhase | null | undefined
    if (ended && ended.at !== 'running' && (learnPhaseSeen || learnPhase === null)) await setLearnPhase($, null)
    if (!off && coldTip && fromPerson(e)) await coldTipSubmitted($, e.text)
    // rightsize's own prompt (the handoff's "wrap up"): not rated, and it does not count as the person coming back.
    if (coldPrompt !== null && e.text.trim() === coldPrompt) {
      coldPrompt = null
      return next(e)
    }
    // A prompt the person did not type, entering as a turn of its own: its origin is logged when its turn ends.
    if (!off && !fromPerson(e) && e.turnId === undefined) autoPending.push({ origin: e.origin.kind, text: e.text.trim() })
    // The person is back: keep-warm requests, a waiting handoff and a waiting offer stop, and the next big turn's end starts afresh.
    if (!off && fromPerson(e) && !e.command && !e.isMeta) {
      coldDone = false
      coldRowOn = false
      cancelTip()
      wrapThenCompact = null
      wrapThenFresh = false
      freshHeld = null
      if (mainBusy) {
        midPrompt = true
        await stopWait($, 'a prompt was typed into the turn')
      }
      await recordGap($)
      await closeStretch($, 'return')
      await closeOffer($, 'ignored')
      await noteReturn($)
      cancelCold($, 'a prompt was submitted')
      // The band's questions that wait for the next prompt go, unanswered.
      await endBand($, 'prompt')
    }
    // The person typed `wrap up` and whatsnext will not answer it here: rightsize compacts instead (P-42).
    if (!off && fromPerson(e) && !e.command && !e.isMeta && isWrapUp(e.text)) {
      const drop = await typedWrapUp($)
      if (drop !== undefined) return { drop }
    }
    // 👍 and 👎 go with the next prompt, whatever it is.
    if (!off && fromPerson(e) && !e.isMeta) await dropRate($)
    if (off || !fromPerson(e) || e.command || e.isMeta) return next(e)
    // A new prompt replaces the last one's band, and takes its undo away.
    bandNote = null
    pauseRow = null
    lastAuto = null
    await setBand($, null)
    // Fast mode turned on or off since the last prompt: every band of this prompt says what the re-read costs (P-29).
    if (speedNote) {
      bandNote = speedNote
      speedNote = ''
      await setBand($, { text: bandNote, acted: true })
    }
    // A model version seen for the first time: its past misses no longer count (P-77). Said once.
    if (versionNote) {
      bandNote = bandNote ? `${bandNote} ${versionNote}` : versionNote
      versionNote = ''
      await setBand($, { text: bandNote, acted: true })
    }
    const text = e.text.trim()
    if (skipOnce !== null && text === skipOnce) {
      skipOnce = null
      return next(e)
    }
    if (text.startsWith('/')) return next(e)
    // When the prompt came in, before any rating or question: the start of the task's time to done.
    const submittedAt = await $.clock.now()
    await noteIdle($).catch(() => undefined)
    profileChose = []
    // The session is idle, so no running turn can still take a prompt that has not started: it never will.
    if (e.turnId === undefined) await releaseStale($)

    // Routing and Hand-offs both off: there is nothing to plan, so the prompt is not rated (no rating call, no run line, no
    // task) and goes through as typed. The cache path does not need a rating: it reads the conversation's size from the
    // main chat's steps (lastContext) and the turn's end (rememberTurn), and the idle note is shown here, on a band of its own.
    if (!routing && !handOffs) {
      if (cacheOn) await knowBilling($, true)
      lastAuto = null
      const idle = idleNote
      idleNote = ''
      if (idle) await setBand($, { text: idle, acted: true })
      await showStatus($)
      return next(e)
    }
    // The person stepped up (or is back down): see manualCheck(). Held, the prompt goes through as typed, like the case above: no
    // rating call, no run line, no task. The pause row shows on the prompt the pause began on, and not again.
    const manual = await manualCheck($).catch(() => ({ held: false, row: false }))
    if (manual.held) {
      if (cacheOn) await knowBilling($, true)
      lastAuto = null
      const idle = idleNote
      idleNote = ''
      if (manual.row) await setBand($, { text: idle ? `${pauseRow ?? ''} ${idle}` : (pauseRow ?? ''), acted: true })
      else if (idle) await setBand($, { text: idle, acted: true })
      await showStatus($)
      return next(e)
    }
    await knowBilling($, true)
    $.ui.status('Rating the prompt...')
    let out = e
    let run: Run | null = null
    /** The Prompt row's line for this prompt, kept with its undo. */
    let routeLine = ''
    // The task as it stood before this prompt changed it, and what this prompt wrote: a dropped prompt puts it back.
    let prevTask: Awaited<ReturnType<typeof currentTask>> | undefined
    let wroteTask: { id: string; prompts: number } | undefined
    try {
      const base = await situation($)
      const usage = pacing ? await usageNow($) : undefined
      const clockNow = pacing ? await $.clock.now() : 0
      paceNow = pacing ? paceOf(usage?.rateLimits ?? [], clockNow) : NORMAL_PACE
      const movedRules = pacedRules(base.rules ?? DEFAULT_RULES, paceNow)
      const s: Situation = { ...base, rules: movedRules }
      const { rating: rated, overhead, ratingMs, prompt, failed, by, task: kept, unsure } = await rate($, text, s)
      // A rating that continues the task is planned as the task's type; any other starts a task of its own type.
      const follows = rated !== undefined && rated.continues === true && kept !== null
      // Except in a review task: a follow-up the rater typed as something else (a lookup, a fix) is planned as what it
      // is. The review rule is for the review, not for the prompts around it, and the switch costs several times the turn.
      const reviewAside = follows && kept.type === 'review' && rated.type !== 'review'
      const retyped = follows && kept.type !== rated.type && !reviewAside
      const ratedType = retyped ? rated.type : undefined
      const r = rated && retyped ? { ...rated, type: kept.type } : rated
      // The prompt says the last reply was wrong: an outcome for the cheaper route that made it, if one did.
      if (rated?.corrects && kept) await noteCorrection($, kept.id).catch(() => undefined)
      if (r) {
        if (reviewAside) await log($, `the prompt continues a review task but is a ${r.type}: planned as that, no review switch`)
        // While Claude fans work out to workflows, a single hand-off would only cut across it. After one,
        // Workflows says whether hand-offs go on (follow my rules, right-size every agent) or wait (the default).
        const planned = plan(r, s, floor)
        await tickPauses($, r.type, s.tier).catch(() => undefined)
        const afterWorkflow = workflowSeen && planned.kind === 'delegate' && (workflows === 'ask' || workflows === 'pause rightsize') ? effortPlan(r, s, floor) : planned
        // A switched-off feature (Routing, Hand-offs) drops its plans: nothing of it is asked, applied or described on the band.
        const gated = gate(afterWorkflow, r, s)
        const fanned = gated.plan
        // A request that was cut, or a task whose last reply the rater could not read, may be harder than it looks:
        // that is no ground to lower effort or hand work to a cheaper model. Raising and stronger models are left alone.
        const downgrade = (fanned.kind === 'effort' && fanned.dir === 'lower') || (fanned.kind === 'delegate' && fanned.dir === 'down')
        const noDowngrade = unsure !== undefined && downgrade
        // The task's last turn ended on a failing test run: the work is harder than it looked, so a prompt that continues it is not lowered or handed down either.
        const afterRed = follows && kept.tests === 'failed' && downgrade
        // The rater said it could not tell how hard the work is (P-30): the prompt is left as it is, whichever way the plan went.
        const ratedUnsure = r.unsure === true && fanned.kind !== 'none'
        // Try lowering when unsure (P-83, ADR 0096): a "lower effort" plan on an unsure rating goes down one level at most, unless a cut request, a
        // missing reply or a failing last test run says no, or the unsure bucket for this work on this model is paused (then the prompt is left as it is).
        const unsureLowers = ratedUnsure && lowerUnsure && fanned.kind === 'effort' && fanned.dir === 'lower' && !noDowngrade && !afterRed
        const bucket = unsureKey(r.type, s.tier)
        const unsureWindow = unsureLowers ? unsurePaused(unsureBy[bucket], missBlock) : undefined
        const unsureHeld = unsureLowers && unsureWindow?.paused === true
        // Left as it is, as before: Try lowering when unsure is off, or the plan was not a lowering, or something else says no.
        const raterUnsure = ratedUnsure && !unsureLowers
        const oneLevel: Plan | undefined = unsureLowers && fanned.kind === 'effort' ? { ...fanned, level: LEVELS[Math.max(levelRank(fanned.level), levelRank(s.level) - 1)] ?? fanned.level } : undefined
        const heldWhy = `the rater was not sure how hard this is, and lowering unsure prompts is paused (${unsureWindow?.misses} of the last ${unsureWindow?.n} went wrong)`
        const unfanned: Plan = unsureHeld ? { kind: 'none', why: heldWhy } : oneLevel ? oneLevel : raterUnsure ? { kind: 'none', why: 'the rater was not sure how hard this is' } : noDowngrade ? { kind: 'none', why: 'the context was cut or missing, so no downgrade' } : afterRed ? { kind: 'none', why: 'the last turn of this task ended with a failing test run, so no downgrade' } : fanned
        // A window nearly used up: nothing that costs more than staying, unless the matching rule
        // (Raising for more effort, Stronger model for a stronger one) is yours: then it follows your rule.
        const costlier = (unfanned.kind === 'effort' && unfanned.dir === 'raise') || unfanned.kind === 'switch' || (unfanned.kind === 'delegate' && unfanned.dir === 'up')
        const mine = await choices($)
        const followsYou = unfanned.kind === 'effort' ? mine.raise !== undefined : mine.up !== undefined
        const skipped = paceNow.mode === 'max' && costlier && !followsYou
        const p: Plan = skipped ? { kind: 'none', why: 'the usage window is nearly used up' } : unfanned
        // Watch only: the plan is made and logged, nothing is applied and nothing is asked.
        const d = watching ? {} : await resolve($, p, r, s)
        if (d.delegate) out = { ...e, context: [...(e.context ?? []), delegateNote(d.delegate, chances)] }
        run = startRun(r, s, d, p, (await seenEffort($)) ?? s.level, overhead, { text, at: submittedAt, ...(e.turnId !== undefined ? { during: e.turnId } : {}) })
        if (watching && p.kind !== 'none') {
          run.would = planChange(p)
          run.wouldTaken = wouldCost(p, r, s)
        }
        // Learning mode: the same plan with the learned step exponent applied, logged beside the real one. Nothing acts on it.
        try {
          const learnG = stepState.g
          run.learnG = learnG
          const learnS = { ...s, stepExp: learnG }
          run.learning = learningNote(gate(planned, r, s).plan, gate(plan(r, learnS, floor), r, learnS).plan, learnG, stepState.applied)
          const note = run.learning
          if (run.change === 'delegate-down' && note.differs && !note.plan.startsWith('delegate-down')) {
            run.handedOff = { actingStay: run.stay / Math.max(1, r.steps) ** run.stepExp, ruleShare: (s.rules ?? DEFAULT_RULES).handOff }
          }
        } catch {
          // A failed learning note is left out; the prompt runs as it would have.
        }
        prevTask = kept
        if (follows) {
          run.task = kept.id
          wroteTask = { id: kept.id, prompts: kept.prompts + 1 }
          await $.state.set({ plugin: 'rightsize', key: 'task' }, { ...kept, prompts: kept.prompts + 1 }).catch(() => undefined)
        } else {
          wroteTask = { id: run.task, prompts: 1 }
          await $.state.set({ plugin: 'rightsize', key: 'task' }, { id: run.task, type: r.type, brief: text.slice(0, BRIEF_MAX), prompts: 1 }).catch(() => undefined)
        }
        if (ratedType) run.ratedType = ratedType
        if (r.unsure) run.unsure = 'rater'
        else if (unsure) run.unsure = unsure
        // Only an unsure prompt that was really lowered, or was left because its bucket was paused, belongs to the bucket's window.
        if (unsureHeld && !watching) run.unsureTry = 'paused'
        else if (unsureLowers && !watching && run.change === 'lower') run.unsureTry = 'lowered'
        if (run.unsureTry) run.unsureKey = bucket
        run.rater = by
        run.ratingMs = ratingMs
        // A close call the guide broke: kept on the run for the log.
        if (handOffs && planned.kind === 'delegate' && planned.tie) run.tie = planned.tie
        const was = base.rules ?? DEFAULT_RULES
        const moved = movedRules.handOff !== was.handOff || movedRules.lower !== was.lower
        const note = paceText(skipped || moved, moved ? { from: was, to: movedRules } : undefined)
        const band = watching
          ? watchBand(run, p, s)
          : unsureHeld
          ? { text: `No change: the rater was not sure how hard this is, and lowering unsure prompts is paused (${unsureWindow?.misses} of the last ${unsureWindow?.n} went wrong), so rightsize left it on ${TIER_NAME[s.tier]} at ${s.level}.`, acted: false, skipped: true }
          : raterUnsure
          ? { text: `No change: the rater was not sure how hard this is, so rightsize left it on ${TIER_NAME[s.tier]} at ${s.level}.`, acted: false, skipped: true }
          : noDowngrade
          ? { text: 'No change: the context was cut or missing, so rightsize did not lower this or hand it to a cheaper model.', acted: false, skipped: true }
          : p !== unfanned
          ? { text: `Kept ${s.level} on ${TIER_NAME[s.tier]} instead of ${unfanned.kind === 'delegate' ? `a ${TIER_NAME[unfanned.tier]} subagent` : unfanned.kind === 'switch' ? `running on ${TIER_NAME[unfanned.tier]}` : `raising to ${unfanned.kind === 'effort' ? unfanned.level : ''}`}.`, acted: true }
          : bandFor(run, d, p)
        // The first time a case comes up in a session with no rule set, the band says what decided it.
        const fresh = profileChose.filter(k => !profileNoted.has(k))
        for (const k of fresh) profileNoted.add(k)
        // Who decided goes in the ⋯ menu's first line, not on the row.
        const decidedBy = fresh.length ? (askFirst ? 'Changes: Ask decided' : 'the default decided') : undefined
        if (decidedBy) run.decidedBy = decidedBy
        const extras = [note, idleNote].filter(Boolean).join(' ')
        const hadIdle = idleNote !== ''
        idleNote = ''
        routeLine = extras ? withNote(band.text, extras) : band.text
        await setBand($, extras || decidedBy ? { ...band, ...(decidedBy ? { decidedBy } : {}), text: routeLine, acted: band.acted || hadIdle } : band, true)
        const did = d.delegate ? `delegate ${d.delegate.tier}` : d.model ? `switch to ${d.model.tier} at ${d.model.level} for the turn` : d.level ? `${d.auto ? 'auto ' : ''}${d.level} for the prompt` : 'no change'
        const fit = TIERS.map(t => `${t[0]}:${r.fit[t] ?? (r.fit[t] === null ? 'no' : '?')}`).join(' ')
        if (unsureHeld) await log($, `rater not sure: prompt left alone, lowering unsure prompts is paused for ${bucket} (${unsureWindow?.misses} of the last ${unsureWindow?.n} went wrong)`)
        else if (run.unsureTry === 'lowered') await log($, `rater not sure: lowered one level to ${p.kind === 'effort' ? p.level : s.level} (${bucket}: ${unsureWindow?.misses ?? 0} of the last ${unsureWindow?.n ?? 0} went wrong)`)
        else if (raterUnsure) await log($, `rater not sure: prompt left alone (the plan was ${fanned.kind}${'dir' in fanned ? ` ${fanned.dir}` : ''})`)
        else if (r.unsure && !unsureLowers) await log($, 'rater not sure: no change was planned anyway')
        if (noDowngrade) await log($, `no downgrade: context ${unsure}`)
        if (afterWorkflow !== planned) await log($, `hand-off to ${planned.kind === 'delegate' ? planned.tier : '?'} skipped: a workflow ran this session`)
        if (gated.dropped) await log($, gated.dropped)
        const paced = paceNow.mode === 'normal' ? '' : `, ${paceNow.mode} pace on ${paceNow.window}${paceNow.pace === undefined ? '' : ` (${paceNow.pace.toFixed(2)})`}`
        await log($, `${r.type}${ratedType ? ` (rated ${ratedType}, continues the ${r.type} task)` : ''} on ${s.tier}/${s.level}${paced}: rated ${fit}, plan ${p.kind}${'dir' in p ? ` ${p.dir}` : ''}${p.kind === 'none' ? ` (${p.why})` : ''}${run.tie ? ` (tie ${run.tie.by} over ${run.tie.over})` : ''}: ${did}`)
        // Every 20th Haiku rating (Rater set to haiku, or Haiku as the fallback when Sonnet fails) gets Sonnet's second opinion, in the background. A Sonnet rating is not checked
        // (Sonnet would only be asked to agree with itself), and does not count toward the 20.
        const spotDue = by === 'haiku' ? await dueCheck($) : false
        if (spotDue) void spotCheck($, sessionId, run.task, s.tier, s.level, prompt, r)
      } else {
        // No rating, even after a second try: the session stays as it is, the safe route. The log line says so, and carries
        // what the rating calls cost; /rightsize report counts the prompt as not counted, and the cost as overhead.
        const reason = failed ?? 'no rating'
        await log($, `prompt not rated (${reason}): kept ${s.level} on ${TIER_NAME[s.tier]}`)
        // An unrated prompt is planned as nothing, but it is still part of the task in progress, and counts as one of its prompts.
        const task = kept?.id
        if (kept) await $.state.set({ plugin: 'rightsize', key: 'task' }, { ...kept, prompts: kept.prompts + 1 }).catch(() => undefined)
        const line: RunLine = { at: new Date().toISOString(), kind: 'unrated', session: sessionId, ...(task ? { task } : {}), reason, rater: by, overhead: round(overhead), ratingMs: Math.round(ratingMs) }
        await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
      }
    } catch (err) {
      await log($, `rating threw: ${err instanceof Error ? err.message : String(err)}`)
    }
    // The run waits for its turn before the prompt goes down: the turn can start before next() answers.
    if (run) {
      run.entering = true
      pending.push(run)
    }
    const auto: typeof lastAuto = !run
      ? null
      : run.auto && run.level
      ? { kind: 'lower', id: run.id, text: e.text, level: run.level, normal: run.normal, back: `at ${run.normal}`, line: routeLine }
      : run.delegate || run.switchTo
      ? { kind: 'route', id: run.id, text: e.text, model: TIER_NAME[run.tier], back: `on ${TIER_NAME[run.tier]} at ${run.normal}`, line: routeLine }
      : null
    lastAuto = auto
    // The first undo a person sees says it runs the prompt again and costs again; after that the label is plain.
    undoFirst = false
    if (auto && bandMode !== 'off') {
      undoFirst = (await $.store.get(UNDO_SEEN).catch(() => undefined)) !== true
      if (undoFirst) await $.store.set(UNDO_SEEN, true).catch(() => undefined)
    }
    await showStatus($)
    const result = await next(out)
    if (!run) return result
    run.entering = false
    if (result.drop !== undefined) {
      // The prompt never entered: nothing is waiting for it, and what it set for itself goes. A session
      // switch it set stays: that was the person's answer.
      pending = pending.filter(r => r !== run)
      if (lastAuto === auto) lastAuto = null
      const now = await currentTask($)
      if (wroteTask && now?.id === wroteTask.id && now.prompts === wroteTask.prompts) await $.state.set({ plugin: 'rightsize', key: 'task' }, prevTask ?? null).catch(() => undefined)
      await setBand($, null)
      await showStatus($)
      await log($, `prompt dropped (${result.drop}): its rating cost counts as overhead`)
      const line: RunLine = { at: new Date().toISOString(), kind: 'dropped', id: run.id, session: sessionId, task: run.task, reason: result.drop, overhead: round(run.overhead) }
      await append($, 'runs.jsonl', JSON.stringify(line), RUNS_LOG_MAX)
    }
    return result
  }).catch((_, e, next) => next(e))

  // A turn starting is how a prompt finds its turn. Prompts typed while a turn runs wait in line, and the turn
  // that starts for one carries its text, so each run is bound to its own turn, not to whichever starts next.
  // The settings hook's `source` says which kind of scheduled trigger a prompt was: only the origin kind is on prompt.submit.
  on('classic.UserPromptSubmit', async ($, e, next) => {
    if (e.source === 'loop_wakeup' || e.source === 'schedule_wakeup') promptSources = [...promptSources.slice(-9), { text: e.prompt.trim(), source: e.source }]
    return next(e)
  }).catch((_, e, next) => next(e))

  on('turn.start', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    mainBusy = true
    turnRequests = 0
    midPrompt = false
    const text = e.text.trim()
    // A plugin beneath may have rewritten the text. The engine starts a prompt's turn before its submit answers,
    // so a turn starting while exactly one prompt from an idle session is still entering is that prompt's.
    const entering = pending.filter(r => r.entering && r.during === undefined)
    const mine = pending.find(r => r.text === text) ?? (entering.length === 1 ? entering[0] : undefined)
    // The line is first in, first out. A prompt typed during a turn that has ended, and passed over by a turn that
    // started for a later prompt or for other text, was read by the turn it was typed in: it has no turn of its own
    // coming. An empty text is a continuation: it says nothing about the line.
    const passed = mine ? pending.slice(0, pending.indexOf(mine)) : text ? pending : []
    const gone = passed.filter(r => r !== mine && r.during !== undefined && completed.has(r.during) && !r.entering)
    pending = pending.filter(r => r !== mine && !gone.includes(r))
    if (mine) await bind($, mine, e.turnId)
    else {
      const a = autoPending.find(x => x.text === text)
      if (a) {
        autoPending = autoPending.filter(x => x !== a)
        a.turnId = e.turnId
        a.ledgerStart = (await usageNow($))?.cost?.usd
        autoTurns.set(e.turnId, a)
      }
    }
    for (const r of gone) await unbind($, r, 'delivered into the running turn')
    return next(e)
  }).catch((_, e, next) => next(e))

  on('turn.step', async function* ($, e, next) {
    if (e.agentId !== undefined) {
      // The hand-off's subagent, and a subagent moved to a cheaper model, run at the
      // level their model needs, whatever Claude asked for.
      await claim($, e.agentId)
      const run = active
      const ours = run?.delegate && run.subAgents.includes(e.agentId) ? run.delegate : undefined
      const sized = resizedRuns.get(e.agentId)
      // A helper that shows the signs of struggling is raised from the task's budget, or sent back.
      const watch = await helperWatch($, e.agentId)
      if (watch) {
        watch.steps += 1
        if (raising() && !off && !manualPause && !watch.returned) {
          const sign = struggle(watch.signals, watch.steps, watch.rated, LIMITS, Infinity)
          if (sign) await escalateHelper($, e.agentId, watch, sign)
        }
      }
      // Held (the person stepped up): a subagent from before runs at the effort Claude asked for.
      const level = manualPause ? undefined : watch?.raisedTo ?? ours?.level ?? sized?.level
      const send = level && e.effort !== undefined ? { ...e, effort: level } : e
      if (run && ours && isLevel(send.effort)) run.subLevel = send.effort
      const out = yield* next(send)
      otherSpend += 1
      if (out.usage) {
        const cost = usageCost(prices, out.usage.model, out.usage)
        if (run) run.subCost += cost
        if (run) addOutput(run, splitOutput(prices, out.usage.model, out.usage, out.answer, out.toolUses), cost)
        if (sized) sized.spend += cost
        if (watch) watch.spend += cost
        if (run && ours) run.helperModel = versionOfModel(out.usage.model, ours.tier) ?? run.helperModel
        await seeRequestModel($, out.usage.model, true)
      }
      return out
    }
    // A host with no turn.start hook (or a turn whose text matched nothing): the one prompt that was
    // submitted while the session was idle is this turn's. With more than one, nothing says which.
    if (active?.turnId !== e.turnId) {
      const idle = pending.filter(r => r.during === undefined)
      const only = idle.length === 1 ? idle[0] : undefined
      if (only) {
        pending = pending.filter(r => r !== only)
        await bind($, only, e.turnId)
      }
    }
    let run = active?.turnId === e.turnId ? active : null
    // The person's effort is read on the first step of a turn: a step up pauses rightsize from here, for this turn too.
    if (isLevel(e.effort) && e.turnId !== effortTurn) {
      effortTurn = e.turnId
      await noteEffort($, e.effort, e.model)
    }
    if (isLevel(e.effort)) await $.state.set({ plugin: 'rightsize', key: 'seenEffort' }, e.effort)
    // The prompt was planned before any request showed the session's real effort (the engine gives a hook no read of it), from a saved
    // or default level that can be stale. When the lowering aims at the level the request already goes out at, nothing changes.
    if (run && !run.startChecked) {
      run.startChecked = true
      if (manualPause === null && run.auto && run.level && !run.steppedUp && !run.switchTo && !run.delegate && isLevel(e.effort) && run.normal !== e.effort) await settleStart($, run, e.effort)
    }
    // Held: the step goes as the engine made it, on the person's model and effort. Nothing below rewrites it. A run rated before
    // the pause (this turn's, or one still running when the person stepped up) is dropped: it claims no saving and teaches nothing.
    const held = manualPause !== null
    if (held && run) {
      await dropForPause($, run)
      run = null
    }
    const session = held ? null : await sessionEffortInUse($)
    const own = session ?? (isLevel(e.effort) ? e.effort : undefined)
    // A switched turn (a review on Opus) runs every step on that model at its level, and only that turn.
    const sw = run?.switchTo
    let level: Level | undefined = sw?.level ?? run?.level ?? session ?? undefined
    // An auto-lowered turn stays lowered for its whole length (ADR 0021: a step count is size, not difficulty). A tool error
    // is a sign the work is harder than rated: the session's level comes back, and the misses log counts it.
    if (run?.auto && run.errors > 0) {
      level = own
      if (!run.steppedUp) {
        run.steppedUp = true
        run.steppedUpBy = 'error'
        if (run.firstError) run.stepUpCause = run.firstError
        await log($, `effort back to ${run.normal} on a lowered ${run.rating.type} turn: ${run.firstError ? `${run.firstError.tool} error (${run.firstError.kind})` : 'a tool error'}`)
        await setBand($, { text: `Effort back to ${run.normal}: the task got harder.`, acted: true, rule: 'lower' })
        await showStatus($)
      }
    }
    // A hand-off's main chat only briefs and checks: its struggle is the subagent's.
    if (run && !run.delegate && raising() && !off) {
      const sign = struggle(run.signals, e.index, run.rating.steps, LIMITS)
      if (sign) await escalate($, run, sign, level ?? own, e.index)
    }
    if (run?.raisedTo && (!level || levelRank(run.raisedTo) > levelRank(level))) level = run.raisedTo
    const send = sw && level ? { ...e, model: sw.tier, effort: level } : level && e.effort !== undefined ? { ...e, effort: level } : e
    const applied = !held && isLevel(send.effort) ? send.effort : undefined
    if (held) lastApplied = undefined
    // The ledger around the request: what it really cost says whether it ran in fast mode (P-29). A switched turn runs another model.
    const ledgerBefore = sw ? undefined : (await usageNow($))?.cost?.usd
    const othersBefore = otherSpend
    const out = yield* next(send)
    const u = out.usage
    if (u && ledgerBefore !== undefined && otherSpend === othersBefore) await measureSpeed($, u, ledgerBefore)
    if (u) await seeRequestModel($, u.model, false)
    if (u) {
      // An effort switch may make this request re-write the conversation: measure it.
      // A model rewritten on this step or the last one makes the cache miss the model's, not an effort switch's: not measured.
      // The first request after a turn ended: a drop in context after an idle gap of 50 minutes or more, with no /compact, is Claude's
      // idle compact. It is never a cache miss: the conversation is small and its summary is not in the cache.
      if (boundaryCheck) {
        boundaryCheck = false
        if (!compactedAway && lastTurnAt && compactBoundary({ gap: (await $.clock.now()) - lastTurnAt, before: lastContext, after: contextOf(u), manual: manualCompact })) await noteCompacted($, lastContext, contextOf(u))
        manualCompact = false
      }
      // A cache rebuild on this request (P-35): one 'rebuild' line with its likely cause and what writing it again cost.
      // P-85: a later main request of the compact being measured adds its cut tokens at the price it paid.
      if (compactTrack) compactTrack = stepCompact(compactTrack, u, prices)
      await noteRebuild($, u, { compacted: compactedAway !== null, effort: isLevel(send.effort) ? send.effort : undefined, ours: sw !== undefined || (!held && applied !== undefined && applied !== own) })
      if (!sw && !lastSwitched && !compactedAway && applied && lastApplied && applied !== lastApplied && lastContext > 5000) {
        const missed = u.cache_read_input_tokens < lastContext * 0.5
        // A model from before 5.5 rebuilds the conversation on every switch, by design (ADR 0031): it would teach the others nothing.
        if (!effortRebuilds(mainModel)) teach(SWITCH_KEY, missed ? 1 : 0)
        // One line per measured switch: the evidence for whether the engine keeps the cache.
        await append(
          $,
          'switches.jsonl',
          JSON.stringify({
            at: new Date().toISOString(),
            model: u.model,
            from: lastApplied,
            to: applied,
            context: lastContext,
            cacheRead: u.cache_read_input_tokens,
            cacheWrite: u.cache_creation_input_tokens,
            kept: !missed,
          }),
          RUNS_LOG_MAX,
        )
        const t = tierOf(u.model)
        if (missed && run && t) run.missCost += (u.cache_creation_input_tokens * (atPrompt(prices[t], contextOf(u)).cacheWrite - atPrompt(prices[t], contextOf(u)).cacheRead)) / 1e6
        void saveCal($)
      }
      if (applied) lastApplied = applied
      lastSwitched = sw !== undefined
      // The first request of a prompt that came back to a kept-warm cache shows whether the cache held.
      if (compactedAway) warmReturn = null
      if (warmReturn) {
        const c = warmReturn
        warmReturn = null
        await settleWarm($, c, u)
      }
      // A compact seen only now, or one the band has not said yet: say it, in the prompt's place.
      if (compactedAway) {
        const gone = compactedAway
        compactedAway = null
        if (!gone.shown) await setBand($, { text: compactedText({ before: gone.before, after: gone.after ?? contextOf(u), ...(gone.handoff ? { handoff: gone.handoff } : {}) }), acted: true })
      }
      lastContext = contextOf(u)
      await lifeProbeStep($, u)
      turnRequests += 1
      lastRequestAt = await $.clock.now()
      await $.state.set({ plugin: 'rightsize', key: 'context' }, lastContext)
      // The session's own model stays the one the next prompt is planned on.
      if (!sw) await $.state.set({ plugin: 'rightsize', key: 'seenModel' }, u.model)
      // The session's own model in fast mode is priced at fast rates (P-29); a switched turn's model is not.
      const fastReq = fast.on && !sw && fastSupported(prices, u.model)
      const requestCost = usageCost(prices, u.model, u, fastReq)
      spend = { output: spend.output + outputCost(prices, u.model, u, fastReq), total: spend.total + requestCost, requests: spend.requests + 1 }
      if (run) {
        run.mainCost += requestCost
        run.requests += 1
        if (run.requests === REESTIMATE_AFTER && !run.reestimate) {
          const spentSoFar = run.mainCost + run.subCost
          const projected = reestimate({ spent: spentSoFar, requests: run.requests, steps: run.rating.steps })
          run.reestimate = { after: REESTIMATE_AFTER, spent: round(spentSoFar), projected: round(projected) }
          await log($, `re-estimate after ${REESTIMATE_AFTER} requests: ${money(spentSoFar)} spent, about ${money(projected)} projected (first estimate ${money(run.delegate ? (run.takenDelegate ?? run.takenMain) : run.takenMain)}, ${run.rating.steps} steps rated)`)
        }
        if (fastReq) run.fastCost = (run.fastCost ?? 0) + requestCost
        addOutput(run, splitOutput(prices, u.model, u, out.answer, out.toolUses, fastReq), requestCost)
      }
    }
    return out
  })

  on('tool.call', async ($, e, next) => {
    // Ultracode's fan-out runs through the Workflow tool, from the main chat or a subagent.
    // Until Workflows is answered, the person is asked: on the band while it runs, paused, or in the dialog before it starts.
    if (String(e.tool) === 'Workflow' && !off) {
      if (askingWorkflow) await askingWorkflow
      // With Routing and Hand-offs both off, rightsize has nothing to pause or follow: no question.
      if (workflows === 'ask' && (routing || handOffs) && !manualPause) {
        const id = (e as { tool_use_id?: unknown }).tool_use_id
        askingWorkflow = askWorkflow($, typeof id === 'string' && id ? id : undefined).finally(() => {
          askingWorkflow = null
        })
        await askingWorkflow
      }
    }
    // The hand-off's subagent never does a step only the person can approve: a message
    // from the main chat is not their approval. The note asks it to stop; this makes sure.
    if (e.agentId !== undefined && active?.delegate && isApprovalStep(String(e.tool), e as Record<string, unknown>)) {
      await claim($, e.agentId)
      if (active.subAgents.includes(e.agentId)) {
        await log($, `blocked ${String(e.tool)} in the hand-off's subagent: only the main chat does steps the person approves`)
        return { deny: APPROVAL_DENY }
      }
    }
    // A helper that was sent back stays stopped, so that it reports instead of trying again.
    const helper = e.agentId === undefined ? undefined : await helperWatch($, e.agentId)
    // Its report is the exception: SubagentHandback ends the run, and refusing it loses the report (ADR 0057).
    const handback = String(e.tool) === HANDBACK
    if (helper?.returned && !handback) return { deny: helper.limited ? limitReturn(helper.limited) : helper.capped ? capReturn(helper.capped) : HELPER_RETURN }
    // A helper's foreground Bash wait over HELPER_WAIT_CAP_MS outlasts its 5-minute cache. A refused call is not counted in helper.calls.
    const timeout = (e as unknown as { timeout?: unknown }).timeout
    const background = (e as unknown as { run_in_background?: unknown }).run_in_background
    const longWait =
      !off && e.agentId !== undefined && String(e.tool) === 'Bash' && background !== true && typeof timeout === 'number' && timeout > HELPER_WAIT_CAP_MS && helperTtl < 60 * 60_000
    // A helper on a cheaper tier with no spend limit (no estimate) has a call count (P-37): past it, it goes back to the main chat
    // only when it is not making progress, or at CAP_HARD_X times the count whatever it does.
    if (helper && e.agentId !== undefined && !off && !handback) {
      // With a spend limit the call cap is not used: it is the fallback for a helper with no estimate.
      const cap = helper.tier && helper.limit === undefined ? helperCap(helper.tier) : undefined
      const stop = helper.limit !== undefined ? await spendCheck($, e.agentId, helper) : undefined
      if (stop) return { deny: stop }
      if (cap !== undefined && capStop({ calls: helper.calls, cap, signals: helper.signals })) {
        const hard = helper.calls >= cap * CAP_HARD_X
        helper.returned = true
        helper.stall = 'struggling'
        helper.capped = helper.calls
        await setBand($, { text: hard ? `Helper stopped and sent back to the main chat: it used ${helper.calls} tool calls, ${CAP_HARD_X} times its ${cap}.` : `Helper stopped and sent back to the main chat: past ${cap} tool calls, its last ${WINDOW} made no progress.`, acted: true })
        await log($, `returned helper ${e.agentId} to the main chat at step ${helper.steps}: ${hard ? `${helper.calls} calls, the hard limit of ${CAP_HARD_X}x its ${cap}-call count for ${helper.tier}` : `past its ${cap}-call count for ${helper.tier}, no progress in its last ${WINDOW} calls`}`)
        return { deny: capReturn(helper.calls) }
      }
      if (!longWait) helper.calls += 1
    }
    if (longWait && typeof timeout === 'number') {
      await log($, `capped a helper's wait: Bash timeout ${Math.round(timeout / 1000)} s is over ${HELPER_WAIT_CAP_MS / 1000} s on a 5-min cache`)
      return { deny: WAIT_DENY }
    }
    // The main chat reworking a hand-off (a message to the subagent, or a second one started on its model) uses a chance of the task's budget.
    if (active?.delegate && e.agentId === undefined) {
      const model = (e as { model?: unknown }).model
      const again = String(e.tool) === 'Agent' && active.delegated && tierOf(typeof model === 'string' ? model : undefined) === active.delegate.tier
      if (String(e.tool) === 'SendMessage' || again) {
        const helper = reworkHelper(active.task, (e as { to?: unknown }).to)
        if (!(await useChance($, active.task, helper))) {
          await log($, `rework refused: the helper's retry budget is used up, so the main chat finishes it`)
          return { deny: REWORK_DENY }
        }
        await log($, `rework round: used one of ${helper ? `helper ${helper}'s` : `the task's`} ${chances} retries`)
      }
    }
    // A main-chat call may outlast the cache: the in-turn keep warm runs while any is open.
    const main = e.agentId === undefined
    if (main && ++toolsOpen === 1) await startWait($).catch(() => undefined)
    let result: Awaited<ReturnType<typeof next>>
    try {
      result = await next(e)
    } finally {
      if (main && --toolsOpen <= 0) {
        toolsOpen = 0
        await stopWait($, 'the tool call ended').catch(() => undefined)
      }
    }
    if (helper && e.agentId !== undefined) await noteHelperCall($, e.agentId, helper, e as Record<string, unknown>, result)
    if (String(e.tool) === 'Workflow') {
      workflowSeen = true
      if (active) active.workflows += 1
    }
    if (active && e.agentId === undefined) {
      const model = (e as { model?: unknown }).model
      if (String(e.tool) === 'Agent' && active.delegate && tierOf(typeof model === 'string' ? model : undefined) === active.delegate.tier) active.delegated = true
      if (String(e.tool) === 'Agent' || String(e.tool) === 'SendMessage') active.agentCalls += 1
      // A call the person said no to at the permission prompt comes back as an error: it is their steering, not a failure.
      // A classic hook's refusal is the same: the setup said no (ADR 0049). One that crashed or timed out is the environment failing.
      const failed = (result as { isError?: boolean }).isError === true
      const hookDown = failed && hookFailed(errorText(result))
      const refused = failed && !hookDown && (refusedByPerson(errorText(result)) || refusedByHook(errorText(result)))
      const isError = failed && !refused
      // An error from the environment (no network, a denied sandbox, a missing program, a hook that crashed) is a Blocked
      // stall: more effort would not fix it, so it is neither an error nor a sign of struggling.
      const blocked = isError && (hookDown || blockedError(errorText(result)))
      // A grep, diff or test that exits 1 found nothing: that is its answer, not a failure (ADR 0026).
      const noMatch = isError && !blocked && noMatchExit(String(e.tool), e as Record<string, unknown>, errorText(result))
      if (blocked) active.blocked += 1
      else if (isError && !noMatch) {
        active.errors += 1
        active.firstError ??= { tool: String(e.tool), kind: errorKind(String(e.tool), e as Record<string, unknown>, errorText(result)) }
      }
      if (!(result as { deny?: string }).deny && !refused && isApprovalStep(String(e.tool), e as Record<string, unknown>)) active.approvalSteps += 1
      // A refused call (a hook's deny, or the person's no) says nothing about the work, and neither does bookkeeping.
      if (!(result as { deny?: string }).deny && !refused && !blocked && !isBookkeeping(String(e.tool)) && !isWait(String(e.tool), e as Record<string, unknown>)) active.signals = noteCall(active.signals, callKey(String(e.tool), e as Record<string, unknown>), isError && !noMatch, !noMatch && isTestCommand(String(e.tool), e as Record<string, unknown>), isEditTool(String(e.tool)), resultMark(errorText(result)))
    }
    return result
  }).catch((_, e, next) => next(e))

  // The main chat starting the hand-off's subagent: the Agent call names its model.
  // Remember its id, so its steps run at the hand-off's level. A subagent Claude
  // starts on its own with no model named goes to the cheapest model that fits.
  on('agent.spawn', async ($, e, next) => {
    const run = active ?? pending[0] ?? null
    const size = await sizeSpawn($, e, run).catch(() => undefined)
    const ours = run?.delegate && e.parentAgentId === undefined && !e.fork && tierOf(e.model) === run.delegate.tier
    const wait: Spawning | undefined = ours || size ? { description: e.description, type: e.subagentType, ...(ours && run ? { run } : {}), ...(size ? { size } : {}) } : undefined
    if (wait) spawning.push(wait)
    let result: Awaited<ReturnType<typeof next>>
    try {
      result = await next(size ? { ...e, model: size.tier } : e)
    } finally {
      if (wait) spawning.splice(spawning.indexOf(wait), 1)
    }
    const id = result.agentId
    if (run && ours && id && !run.subAgents.includes(id)) run.subAgents.push(id)
    if (size && id && tierOf(result.model) === size.tier) {
      if (!resizedRuns.has(id)) resizedRuns.set(id, { ...size, spend: 0, ...(run ? { task: run.task, run: run.id } : {}) })
      run?.resized.push({ from: size.from, tier: size.tier, level: size.level, type: size.type, ...(size.tie ? { tie: size.tie } : {}) })
    } else if (id) resizedRuns.delete(id)
    // Its watch starts at its spawn.
    if (id && (ours || size)) await helperWatch($, id)
    return result
  }).catch((_, e, next) => next(e))

  // Above the prompt, one row per topic: what rightsize did with the prompt, the cache, and a question. Each row
  // is a dim label (Prompt, Cache, the question's header), one line, and that row's buttons. With two rows or
  // more, a header line carries ⋯ and × for all of them; a single row carries them at its end.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // An older-model pause (ADR 0032) still shows its line.
    if (switchedOff || e.props.hasSurvey) return next(e)
    const question = (await $.state.get(QUESTION).catch(() => undefined))?.value
    const mode = (await $.state.get(BAND_MODE).catch(() => undefined))?.value ?? bandMode
    const band = (await $.state.get(BAND).catch(() => undefined))?.value
    const shown = bandRows(band, mode)
    const phase = (await $.state.get(LEARN_PHASE).catch(() => undefined))?.value as LearnPhase | null | undefined
    const name = phase ? `rightsize · ${learnLabel(phase)}` : 'rightsize'
    // Folded: one line. A question that holds the prompt shows unfolded, whatever the stored fold says.
    const folded = (await $.state.get(BAND_FOLDED).catch(() => undefined))?.value === true && !question?.blocks
    // A tip: on its own row, never while a turn runs, and only when the band says nothing else that matters.
    const shownTipNow = (await $.state.get(TIP).catch(() => undefined))?.value as ShownTip | null | undefined
    const tip = shownTipNow && mode !== 'off' && !e.props.isWorking && !question && !(shown.cold && !timerIsOn(band)) && !(shown.route && band?.acted) ? tipById(shownTipNow.id) : undefined
    if (!shown.route && !shown.cold && !question && !tip) return next(e)
    if (phase && phase.at !== 'running') learnPhaseSeen = true
    const { Box, Button, Link, Text } = $.ui.resolve(e)
    type Row = { key: string; label: string; text: string; line2?: string; buttons: ReturnType<typeof Button>[]; note?: string; link?: { label: string; href: string }; tone?: Band['coldTone'] }
    const rows: Row[] = []
    const buttons: { key: string; label: string; press: () => Promise<unknown> }[] = []
    if (band && shown.route) {
      // The one undo (ADR 0094): from the prompt's change until the next prompt, whichever band row shows meanwhile.
      const undo = autoUndo()
      if (undo) {
        buttons.push({
          key: undo.key,
          label: undo.label,
          press: async () => {
            const text = await (undo.key === 'retry' ? retry($) : runOnCurrent($))
            return $.ui.toast(text)
          },
        })
      }
      if (band.canResume) {
        buttons.push({
          key: 'resume',
          label: 'Resume rightsize',
          press: async () => {
            const text = await resumeRightsize($, 'asked')
            return $.ui.toast(text)
          },
        })
      }
      if (band.retryRoute) {
        const key = band.retryRoute
        buttons.push({
          key: 'retry-lowering',
          label: 'Try lowering again',
          press: async () => {
            const text = await retryLowering($, key)
            await setBand($, null)
            return $.ui.toast(text)
          },
        })
      }
      if (band.canClear) {
        buttons.push({
          key: 'clear',
          label: 'Clear',
          press: async () => {
            const text = await clearSession($)
            return $.ui.toast(text)
          },
        })
      }
      if (band.tip) {
        const tip = band.tip
        buttons.push({ key: 'tip-later', label: 'Not now', press: () => snoozeStart($, tip) })
      }
      if (band.tipSwitch) {
        const cmd = band.tipSwitch
        buttons.push({ key: 'tip-switch', label: `Switch: ${cmd}`, press: () => fillSwitch($, cmd) })
      }
      // 👍 and 👎 wait in the ⋯ menu: the outcomes rightsize measures itself (rework, tests, corrections) carry the weight.
    }
    // Number keys 1-9 run down the rows in order.
    let keys = 0
    const numbered = (list: typeof buttons) =>
      list.map(b => {
        const n = ++keys
        return <Button key={b.key} label={b.label} {...(n <= 9 ? { hotkey: String(n) } : {})} onPress={() => void b.press()} />
      })
    // Folded, the rows' own buttons are hidden: the number keys then run down the question's options only.
    if (band && shown.route) rows.push({ key: 'route', label: 'Prompt', text: band.text, ...(band.line2 ? { line2: band.line2 } : {}), buttons: folded ? [] : numbered(buttons) })
    if (band && shown.cold && band.coldText) {
      const cold = (band.cold ?? []).map(c => ({ key: `cold-${c.id}`, label: c.label, press: () => pressCold($, c.id) }))
      // Narrow terminals: room is what the label and the buttons leave (each button about its label plus 4 cells).
      const cols = e.viewport?.columns
      const room = cols ? cols - 10 - (folded ? 0 : cold.reduce((n, c) => n + [...c.label].length + 4, 0)) : Infinity
      rows.push({ key: 'cold', label: 'Cache', text: fitCacheRow(band.coldText, room), buttons: folded ? [] : numbered(cold), ...(band.coldLink ? { link: band.coldLink } : {}), ...(band.coldTone ? { tone: band.coldTone } : {}) })
    }
    if (question) {
      const options = question.options.map((label, i) => ({ key: `q-${i}`, label, press: () => answerBand($, question.id, i) }))
      rows.push({ key: 'question', label: question.header, text: question.question, buttons: numbered(options), ...(question.ifNone ? { note: `No answer: ${question.ifNone}.` } : {}) })
    }
    if (tip) {
      const repos = shownTipNow?.repos?.length ? shownTipNow.repos : [REPOS[ME]!]
      const tipButtons =
        tip.action === 'star'
          ? [
              { key: 'tip-star', label: 'Star on GitHub', press: () => pressStar($, repos) },
              { key: 'tip-no', label: 'No thanks', press: () => declineStar($) },
            ]
          : [
              { key: 'tip-next', label: 'Next tip', press: () => advanceTip($, tip) },
              { key: 'tip-stop', label: 'Stop tips', press: () => stopTipsBand($) },
            ]
      rows.push({ key: 'tip', label: 'Tip', text: tip.action === 'star' ? askText(repos) : tip.text, buttons: folded ? [] : numbered(tipButtons), link: { label: 'More', href: tip.action === 'star' ? `https://github.com/${repos[0]}` : tip.link } })
    }
    // × closes every row: a question closed this way gets its no-answer default. A question alone has no ⋯.
    const close = async () => {
      // × hides the pause row; the pause itself stays (the status line still says it).
      pauseRow = null
      if (band && (shown.route || shown.cold)) await setBand($, null)
      if (question) await answerBand($, question.id, undefined)
      if (tip) await closeTip($, tip)
    }
    const ends = [
      ...(question?.blocks ? [] : [<Button key="fold" label={folded ? '▴' : '▾'} onPress={() => void setFolded($, !folded)} />]),
      ...(band && (shown.route || shown.cold) ? [<Button key="mode" label="⋯" onPress={() => void bandMenu($, band)} />] : []),
      <Button key={(question || tip) && !shown.route && !shown.cold ? (question ? 'q-close' : 'tip-close') : 'close'} label="×" role="dismiss" onPress={() => void close()} />,
    ]
    const single = rows.length === 1
    // The labels line up in one column, as wide as the longest.
    const width = Math.max(...rows.map(r => r.label.length))
    // The toned part (the offer's countdown) in its theme color, the words around it plain; text without it stays one plain Text.
    const toned = (text: string, tone: Row['tone']) => {
      const at = tone ? text.indexOf(tone.text) : -1
      if (!tone || at < 0) return <Text>{text}</Text>
      return (
        <Text>
          {text.slice(0, at)}
          <Text color={tone.color}>{tone.text}</Text>
          {text.slice(at + tone.text.length)}
        </Text>
      )
    }
    if (folded) {
      // The first sentence of what rightsize did, cut to fit; a Tip alone stands in when nothing else shows.
      const short = (t: string) => {
        const one = t.split(/(?<=[.!?])\s/)[0] ?? t
        return one.length > FOLD_MAX ? `${one.slice(0, FOLD_MAX - 1).trimEnd()}…` : one
      }
      const route = rows.find(r => r.key === 'route') ?? (rows.some(r => r.key === 'cold') ? undefined : rows.find(r => r.key === 'tip'))
      const cold = rows.find(r => r.key === 'cold')
      const q = rows.find(r => r.key === 'question')
      const kind = KIND_LOOK[question?.kind ?? 'setting']
      return (
        <Box flexDirection="row" flexWrap="wrap" columnGap={1}>
          <Text dimColor>{`${name} ·`}</Text>
          {question && q ? (
            <Box key="marker" flexDirection="row" flexShrink={0}>
              <Text color={kind.color}>{dotLit ? '●' : ' '}</Text>
              <Text> </Text>
              <Text color={kind.color}>{kind.word}</Text>
              <Text>{`: ${question.header}`}</Text>
            </Box>
          ) : null}
          {route ? <Text>{short(route.text)}</Text> : null}
          {cold ? toned(`${route ? '· ' : ''}Cache ${cold.text.split(' · ')[0]}`, cold.tone) : null}
          {q?.buttons}
          {ends}
        </Box>
      )
    }
    const drawRow = (r: Row) => (
      <Box key={r.key} flexDirection="row" columnGap={1}>
        <Box flexShrink={0} {...(single ? {} : { width })}>
          <Text dimColor>{single ? `${name} · ${r.label}` : r.label}</Text>
        </Box>
        <Box flexDirection="column" flexShrink={1}>
          <Box flexDirection="row" flexWrap="wrap" columnGap={1}>
            {toned(r.text, r.tone)}
            {r.buttons}
            {r.link ? <Text><Link key="link" href={r.link.href} label={r.link.label} /></Text> : null}
          </Box>
          {r.line2 ? <Text key="line2">{r.line2}</Text> : null}
          {r.note ? <Text dimColor>{r.note}</Text> : null}
        </Box>
        {/* The only row: ▾ ⋯ × on line 1, beside the text; inside the wrapping line a long text pushed them to its last line. */}
        {single ? (
          <Box key="ends" flexDirection="row" flexShrink={0} columnGap={1}>
            {ends}
          </Box>
        ) : null}
      </Box>
    )
    return (
      <Box flexDirection="column" rowGap="xs">
        {single ? null : (
          <Box key="head" flexDirection="row" justifyContent="space-between">
            <Text dimColor>{name}</Text>
            <Box flexDirection="row" columnGap={1}>
              {ends}
            </Box>
          </Box>
        )}
        {rows.map(drawRow)}
      </Box>
    )
  })

  // The welcome pane (ADR 0039): the table as Markdown, drawn on each surface as a reply is.
  on('ui.render', { component: 'Pane', requestId: WELCOME_ID }, async ($, e) => {
    const { Box, Markdown, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column">
        <Text dimColor>Esc closes this. /rightsize welcome shows it again.</Text>
        <Markdown key="welcome" text={welcomeMarkdown()} />
      </Box>
    )
  })

  // /rightsize welcome: its output row draws the Markdown table; the row's own text (plain, 71 columns) is what -p and the SDK print.
  on('ui.render', { component: 'CommandOutput' }, async ($, e, next) => {
    if (e.props.command !== CMD || e.props.args.trim().toLowerCase() !== 'welcome' || e.props.isErrored) return next(e)
    const { Markdown } = $.ui.resolve(e)
    return <Markdown key="welcome" text={welcomeMarkdown()} />
  })

  // /rightsize report: off the terminal the row draws Markdown, with the tables in code fences so their columns line up
  // (the desktop app's font is not monospace). A row from before a restart has no Markdown form: it draws as one fence.
  on('ui.render', { component: 'CommandOutput' }, async ($, e, next) => {
    const args = e.props.args.trim().toLowerCase()
    if (e.props.command !== CMD || (args !== 'report' && args !== 'report details') || e.props.isErrored || e.surface === 'terminal') return next(e)
    const { Markdown } = $.ui.resolve(e)
    return <Markdown key="report" text={reportMarkdown.get(e.props.text) ?? `\`\`\`\n${e.props.text}\n\`\`\``} />
  })

  // /rightsize optimize: the checklist. Each suggestion's head is a Button that ticks it; its now / with lines sit under it.
  on('ui.render', { component: 'Pane', requestId: OPT_ID }, async ($, e) => {
    await $.state.get(OPT_STATE).catch(() => undefined)
    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column">
        <Text dimColor>Tab or ↑↓: move · Enter: tick a row or press a button · Esc: close, nothing changes.</Text>
        <Text>{`${OPT_LEAD} ${optPeriod(billing === 'subscription')}`}</Text>
        {optList.length ? null : <Text key="opt-empty">Nothing left to apply. Esc closes this.</Text>}
        {optList.map((x, k) => (
          <Box key={`opt-${x.id}`} flexDirection="column" marginTop={1}>
            <Button key={`pick-${x.id}`} plain {...(k === 0 ? { autoFocus: true as const } : {})} onPress={() => void toggleOpt($, x.id)}>
              {suggestionHead(x, optPicked.has(x.id))}
            </Button>
            {suggestionBody(x).map((b, j) => (
              <Text key={`body-${x.id}-${j}`} dimColor={j === 2}>{`    ${b}`}</Text>
            ))}
          </Box>
        ))}
        {optList.length ? (
        <Box key="opt-actions" flexDirection="row" gap={2} marginTop={1}>
          <Button key="opt-apply" variant="primary" label={`Apply selected (${optPicked.size})`} onPress={() => void applyOptimize($, optList.filter(x => optPicked.has(x.id)))} />
          <Button key="opt-all" label="Apply all" onPress={() => void applyOptimize($, optList)} />
        </Box>
        ) : null}
      </Box>
    )
  })

  // The settings pane (bare /rightsize): every row of /config as a picker, Advanced rows under their own heading. The mobile
  // app has no picker element: it lists the rows and a button that asks.
  on('ui.render', { component: 'Pane', requestId: MENU_ID }, async ($, e) => {
    // Read while drawing: a change in the pane (or in /config) writes it, and the pane draws again.
    await $.state.get(MENU).catch(() => undefined)
    const line = (key: SettingKey) => `${rowLabel(key)}: ${cfg[key]}`
    const plain = PANE_KEYS.filter(k => !SETTINGS[k].title.startsWith(ADVANCED))
    const advanced = PANE_KEYS.filter(k => SETTINGS[k].title.startsWith(ADVANCED))
    if (e.surface === 'mobile') {
      const { Box, Button, Text } = $.ui.resolve(e)
      return (
        <Box flexDirection="column">
          {plain.map(k => <Text key={k}>{line(k)}</Text>)}
          <Text bold>Advanced</Text>
          {advanced.map(k => <Text key={k}>{line(k)}</Text>)}
          <Button key="change" label="Change a setting" onPress={() => void askSettings($)} />
        </Box>
      )
    }
    const { Box, Select, Text } = $.ui.resolve(e)
    // The keys come first: Tab moving between rows is the engine's, and nothing else says so.
    // The first row takes the keys when the pane opens focused.
    const row = (key: SettingKey) => (
      <Select key={`row-${key}`} label={rowLabel(key)} options={SETTINGS[key].options.map(value => ({ value }))} value={cfg[key]} {...(key === PANE_KEYS[0] ? { autoFocus: true as const } : {})} onSelect={value => void setFromMenu($, key, value)} />
    )
    return (
      <Box flexDirection="column">
        <Text dimColor>Tab: next setting · ↑↓: choose a value · Enter: set · Esc: close. A change takes effect at once. (default) is a row you have not set.</Text>
        {plain.map(row)}
        <Text bold>Advanced</Text>
        {advanced.map(row)}
      </Box>
    )
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    backdropOwner = e.props.plugin
    if (e.props.plugin !== 'rightsize' || e.props.scene !== FILL_SCENE) return next(e)
    const { Svg } = $.ui.resolve(e)
    return <Svg source={fillScene((await $.state.get({ plugin: 'rightsize', key: 'contextFill' } as const).catch(() => undefined))?.value ?? 0)} alt="A gray layer rising from the bottom as the context fills" />
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    const sized = e.agentId === undefined ? undefined : resizedRuns.get(e.agentId)
    const watched = e.agentId === undefined ? undefined : watches.get(e.agentId)
    if (watched) watched.ms = Math.max(0, (await $.clock.now()) - watched.startedAt)
    if (sized) await finishSubagent($, sized, e.isAborted, watched)
    if (e.agentId === undefined) {
      mainBusy = false
      toolsOpen = 0
      await stopWait($, 'the turn ended')
      boundaryCheck = true
      manualCompact = false
      compactedSince = false
      completed.add(e.turnId)
      await knowBilling($, false)
      await refreshTtl($)
      await rememberTurn($)
      await finishAuto($, e.turnId, e.isAborted)
    }
    if (e.agentId === undefined && active && active.turnId === e.turnId) {
      const run = active
      active = null
      await finish($, run, e.isAborted, e.durationMs)
    }
    // The turn's own questions go, unanswered; those asked while its prompt was sent show now. So does the whatsnext note.
    if (e.agentId === undefined) await endBand($, 'turn')
    // A person who interrupted is at the keyboard: no offer for an aborted turn.
    if (e.agentId === undefined && !e.isAborted) await coldCheck($).catch(err => log($, `before the cache goes cold failed: ${err instanceof Error ? err.message : String(err)}`))
    if (e.agentId === undefined && !e.isAborted) await limitCheck($)
    if (e.agentId === undefined && !e.isAborted) await sizeCheck($)
    if (e.agentId === undefined) await fillCheck($)
    if (e.agentId === undefined && !e.isAborted) await watchRows($)
    if (e.agentId === undefined && !e.isAborted) await tipCheck($).catch(() => undefined)
    if (e.agentId === undefined && !e.isAborted) await outputCheck($)
    if (e.agentId === undefined && !e.isAborted) await hintCheck($)
    if (e.agentId === undefined && !e.isAborted) await lifeCheck($)
    if (e.agentId === undefined && !e.isAborted) await optimizeCheck($)
    if (e.agentId === undefined && !e.isAborted) await learnOffer($)
    // whatsnext's wrap-up before a compaction ended: the compaction follows (after coldCheck, which cancels timers), from a timer (the hook does not wait for it). An interrupted wrap-up stops it.
    if (e.agentId === undefined && wrapThenCompact) {
      const w = wrapThenCompact
      wrapThenCompact = null
      if (e.isAborted) await log($, `${w.label}: the wrap-up was interrupted; not compacting`)
      else if (!off) await armCold($, coldGen, await $.clock.now(), () => resumeCompact($, w))
    }
    // Start fresh's wrap-up ended: the paste row follows once the note is written (a timer, as above).
    if (e.agentId === undefined && wrapThenFresh) {
      wrapThenFresh = false
      if (e.isAborted) {
        await log($, 'context warning: Start fresh: the wrap-up was interrupted')
      } else if (!off) await armCold($, coldGen, await $.clock.now(), () => resumeFresh($))
    }
    return result
  })
}


