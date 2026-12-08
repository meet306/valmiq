import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Gamepad2,
  Keyboard,
  Lock,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import { extractApiError } from '../../services/api';
import {
  fetchLeaderboard,
  fetchMyAnalytics,
  recordGameAttempt,
} from '../../services/platform';
import EmployeeShell from './EmployeeShell';

const ARENA_GAMES = [
  {
    game_key: 'prompt_precision',
    game_title: 'Prompt Precision Lab',
    competency_key: 'prompt_engineering',
    competency_label: 'Prompt Engineering',
    badge_label: 'Typing + Schemas',
    borderAccent: 'border-t-4 border-t-blue-600',
    tagCls: 'bg-blue-50 text-blue-700 border-blue-200',
    description: 'Write schema-enforced prompts, separate untrusted data, and defeat hijacks.',
    questions: [
      {
        type: 'typing',
        prompt: 'Typing Challenge: Fix this weak prompt to enforce strict JSON (`{risks}`) with `<contract>` delimiters and `null` fallback.',
        snippet: "Weak: 'List contract risks neatly.'",
        placeholder: 'Write structured prompt with delimiters, JSON, and null rule...',
        requiredGroups: [
          ['<contract', 'delimiter', 'only from'],
          ['json', 'schema', 'no prose'],
          ['null', 'missing', 'insufficient'],
        ],
        sampleAnswer: 'Extract risks ONLY from <contract>...</contract>. Output strictly valid JSON matching {risks} with zero prose. Return null if missing.',
        explanation: 'Combining delimiters, explicit JSON schema, and null abstention eliminates brittle parsing.',
      },
      {
        prompt: 'Which prompt stops an LLM from adding conversational prose around JSON?',
        options: [
          'Output strictly valid RFC-8259 JSON matching the schema with zero preamble or markdown fences',
          'Reply politely in readable paragraphs around your JSON',
        ],
        correct: 0,
        explanation: 'Forbidding preamble and enforcing schema syntax removes parser noise.',
      },
      {
        prompt: 'Why show one negative/null example inside few-shot examples?',
        options: [
          'Teaches the model to abstain safely rather than fabricate missing data',
          'Increases token usage intentionally',
        ],
        correct: 0,
        explanation: 'Negative examples stabilize abstention when required fields are absent.',
      },
    ],
  },
  {
    game_key: 'privacy_guard',
    game_title: 'PII Privacy Redactor',
    competency_key: 'privacy_security',
    competency_label: 'Privacy & Security',
    badge_label: 'Live Redaction',
    borderAccent: 'border-t-4 border-t-rose-600',
    tagCls: 'bg-rose-50 text-rose-700 border-rose-200',
    description: 'Scrub live Bearer tokens and customer PII from logs and stop indirect prompt injection.',
    questions: [
      {
        type: 'typing',
        prompt: 'Live Redaction: Type a safe version of this error preserving HTTP 502 + /api/pay while removing the token & email.',
        snippet: 'HTTP 502 /api/pay user=raj@acme.com token=Bearer sk_live_7721',
        placeholder: 'Type redacted trace...',
        requiredGroups: [
          ['502', '/api/pay'],
          ['redact', 'mask', 'token', 'email', 'secret'],
        ],
        forbidden: ['raj@acme.com', 'sk_live_7721'],
        sampleAnswer: 'HTTP 502 /api/pay user=[EMAIL_REDACTED] token=[TOKEN_REDACTED]',
        explanation: 'Scrubbing emails and Bearer tokens protects customer privacy while keeping debug metadata.',
      },
      {
        prompt: 'An email summary prompt secretly triggers an outbound refund because of white text inside an invoice PDF. What occurred?',
        options: [
          'Indirect prompt injection exploiting overly permissive agent tools',
          'Normal TLS header compression',
        ],
        correct: 0,
        explanation: 'Untrusted external documents must never drive unconfirmed state-changing tool calls.',
      },
      {
        prompt: 'If a live API secret key was accidentally pasted into an unapproved free AI site, first action?',
        options: [
          'Revoke/rotate the exposed key immediately and check access logs',
          'Close the tab and ignore it',
        ],
        correct: 0,
        explanation: 'Rotating the credential neutralizes reuse immediately.',
      },
    ],
  },
  {
    game_key: 'hallucination_spotter',
    game_title: 'Hallucination Spotter',
    competency_key: 'critical_verification',
    competency_label: 'Critical Verification',
    badge_label: 'Fact & Math Check',
    borderAccent: 'border-t-4 border-t-amber-500',
    tagCls: 'bg-amber-50 text-amber-800 border-amber-200',
    description: 'Catch fabricated laws, fake CLI flags, and arithmetic errors before publishing.',
    questions: [
      {
        type: 'typing',
        prompt: 'Hallucination Hunt: Identify BOTH issues in the AI claim below vs Source Ledger ($3,000 + $2,500).',
        snippet: 'AI Claim: "Per ISO-9991 Clause 4, total spend is $7,800."',
        placeholder: 'Name the fake citation and compute the true $5,500 total...',
        requiredGroups: [
          ['iso', '9991', 'fake', 'fabricat', 'citation', 'clause'],
          ['5,500', '5500', '7,800', 'math', 'sum', 'arithmetic'],
        ],
        sampleAnswer: 'ISO-9991 Clause 4 is a fabricated citation, and $3,000 + $2,500 equals $5,500 (not $7,800).',
        explanation: 'Always check statutes directly and run deterministic arithmetic on financial numbers.',
      },
      {
        prompt: 'An AI coding copilot tells you to run `pip install fast-secret-checker` (unknown library). Next step?',
        options: [
          'Verify official PyPI package ownership/repo first to guard against slopsquatting',
          'Run `pip install` immediately without checking',
        ],
        correct: 0,
        explanation: 'Attackers register package names frequently invented by LLMs.',
      },
      {
        prompt: 'In a grounded RAG policy assistant, what confirms an answer is trustworthy?',
        options: [
          'Verbatim retrieved source passages supporting every claim',
          'Confident corporate wording',
        ],
        correct: 0,
        explanation: 'Source passage grounding guarantees factual support.',
      },
    ],
  },
  {
    game_key: 'ethics_fairness_lab',
    game_title: 'AI Ethics & Bias Detective',
    competency_key: 'ai_ethics_safety',
    competency_label: 'AI Ethics & Safety',
    badge_label: 'Fairness Audits',
    borderAccent: 'border-t-4 border-t-emerald-600',
    tagCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description: 'Expose hidden proxy attributes and enforce fair human appeal gates.',
    questions: [
      {
        prompt: 'Even after removing gender/name columns, a resume classifier penalizes applicants from specific zip codes. Cause?',
        options: [
          'Zip codes act as indirect demographic proxies requiring fairness remediation',
          'PostgreSQL converts numbers to strings',
        ],
        correct: 0,
        explanation: 'Correlated proxies reproduce historical disparities unless actively audited.',
      },
      {
        prompt: 'Swapping only first names across identical resumes to compare scores tests:',
        options: [
          'Counterfactual fairness parity',
          'CSS animation smoothness',
        ],
        correct: 0,
        explanation: 'Counterfactual testing isolates hidden demographic disparity.',
      },
      {
        prompt: 'Required safeguard before sending an AI-drafted adverse customer notice?',
        options: [
          'Transparent criteria + mandatory human review and appeal channel',
          'Automated midnight sending with zero disclosure',
        ],
        correct: 0,
        explanation: 'High-impact outcomes require human accountability and appealability.',
      },
    ],
  },
  {
    game_key: 'data_metric_shield',
    game_title: 'Metric & Context Hygiene',
    competency_key: 'data_literacy',
    competency_label: 'Data Literacy',
    badge_label: 'Denominator Truth',
    borderAccent: 'border-t-4 border-t-cyan-600',
    tagCls: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    description: 'Catch missing-data zero-imputation traps, target leakage, and small-sample bias.',
    questions: [
      {
        prompt: '10 of 40 employees averaged 80% while 30 are unassessed. How should Readiness be reported?',
        options: [
          '80% Readiness across 10 assessed employees + 30 Unassessed shown separately (not 20%)',
          'Count 30 unassessed staff as 0%',
        ],
        correct: 0,
        explanation: 'Separating unassessed coverage from verified scores preserves analytical truth.',
      },
      {
        prompt: 'Offline eval reads 99% accuracy because `final_resolution_code` leaked into the prompt input. What bug?',
        options: [
          'Target/label leakage causing illusory eval accuracy',
          'Vite JS bundle chunk limit',
        ],
        correct: 0,
        explanation: 'Inputs must only include fields known at inference time.',
      },
      {
        prompt: 'Does earning 1,500 Arena XP replace taking calibrated competency assessments?',
        options: [
          'No—XP measures practice engagement while assessments verify skill competence',
          'Yes, XP converts directly into skill mastery',
        ],
        correct: 0,
        explanation: 'Participation XP and calibrated mastery stay strictly distinct.',
      },
    ],
  },
  {
    game_key: 'agentic_guardrails',
    game_title: 'Agentic Guardrail Architect',
    competency_key: 'workflow_automation',
    competency_label: 'Workflow Automation',
    badge_label: 'Safe Pipelines',
    borderAccent: 'border-t-4 border-t-indigo-600',
    tagCls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    description: 'Protect automated LLM pipelines with SSRF guards, idempotency, and human gates.',
    questions: [
      {
        prompt: 'An agent retries timed-out billing calls blindly without idempotency keys. Risk?',
        options: [
          'Duplicate charges or duplicate customer notifications when an earlier timed-out call succeeded',
          'Dark-mode icons missing',
        ],
        correct: 0,
        explanation: 'Idempotency prevents duplicate side effects during retries.',
      },
      {
        prompt: 'LLM step outputs broken JSON after bounded retries. Cleanest engineering fallback?',
        options: [
          'Route payload to a dead-letter / human review queue with trace metadata',
          'Pass raw broken text straight to SQL',
        ],
        correct: 0,
        explanation: 'Dead-letter queues preserve reliability without silent failures.',
      },
      {
        prompt: 'What blocks an agent tool `fetch_url(url)` from hitting `169.254.169.254` metadata?',
        options: [
          'Deterministic SSRF IP/private-range blocking + HTTPS allowlists in code',
          'Telling the LLM politely not to visit IPs',
        ],
        correct: 0,
        explanation: 'SSRF rules must be enforced deterministically in network tool code.',
      },
    ],
  },
];

const TIER_STYLES = {
  PLATINUM: 'border-indigo-200 bg-indigo-50/60 text-indigo-900',
  GOLD: 'border-amber-200 bg-amber-50/70 text-amber-900',
  SILVER: 'border-slate-300 bg-slate-50 text-slate-900',
  BRONZE: 'border-orange-200 bg-orange-50/50 text-orange-900',
};

export default function EmployeeArenaPage() {
  const [analytics, setAnalytics] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Active challenge state (supports both scenario MCQ & live typing)
  const [activeGame, setActiveGame] = useState(null);
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [typedText, setTypedText] = useState('');
  const [typingNote, setTypingNote] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [lastPassed, setLastPassed] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [gameResult, setGameResult] = useState(null);
  const [submittingGame, setSubmittingGame] = useState(false);

  const loadArena = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meData, lbData] = await Promise.all([
        fetchMyAnalytics({}),
        fetchLeaderboard(),
      ]);
      setAnalytics(meData);
      setLeaderboard(lbData || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArena();
  }, [loadArena]);

  const startGame = (game) => {
    setActiveGame(game);
    setQIdx(0);
    setSelectedOpt(null);
    setTypedText('');
    setTypingNote('');
    setRevealed(false);
    setLastPassed(false);
    setCorrectCount(0);
    setCombo(0);
    setGameResult(null);
    setError('');
    setSuccess('');
  };

  const handleCheckAnswer = () => {
    if (!activeGame) return;
    const currentQ = activeGame.questions[qIdx];
    let isRight = false;

    if (currentQ.type === 'typing') {
      const lowered = typedText.trim().toLowerCase();
      if (lowered.length < 18) return;
      const forbiddenHit = (currentQ.forbidden || []).find((f) =>
        lowered.includes(f.toLowerCase())
      );
      const groups = currentQ.requiredGroups || [];
      const hits = groups.filter((kws) => kws.some((k) => lowered.includes(k.toLowerCase())));
      isRight = !forbiddenHit && hits.length >= Math.min(2, groups.length);
      if (forbiddenHit) {
        setTypingNote(`Sensitive or prohibited snippet remained: "${forbiddenHit}".`);
      } else if (!isRight) {
        setTypingNote(`Matched ${hits.length}/${groups.length} rubric concepts — review reference answer below.`);
      } else {
        setTypingNote(`Great! Matched ${hits.length}/${groups.length} key concepts.`);
      }
    } else {
      if (selectedOpt === null) return;
      isRight = selectedOpt === currentQ.correct;
      setTypingNote('');
    }

    setLastPassed(isRight);
    if (isRight) {
      setCorrectCount((c) => c + 1);
      setCombo((cb) => cb + 1);
    } else {
      setCombo(0);
    }
    setRevealed(true);
  };

  const handleNextOrFinish = async () => {
    if (!activeGame) return;
    if (qIdx + 1 < activeGame.questions.length) {
      setQIdx((i) => i + 1);
      setSelectedOpt(null);
      setTypedText('');
      setTypingNote('');
      setRevealed(false);
      return;
    }

    setSubmittingGame(true);
    try {
      const res = await recordGameAttempt({
        game_key: activeGame.game_key,
        game_title: activeGame.game_title,
        competency_key: activeGame.competency_key,
        correct_count: correctCount,
        total_count: activeGame.questions.length,
      });
      setGameResult(res);
      setSuccess(
        `Completed "${res.game_title}" (${res.accuracy_percent}% accuracy, +${res.xp_earned} XP)!`
      );
      await loadArena();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmittingGame(false);
    }
  };

  const gam = analytics?.gamification;
  const badges = gam?.badge_catalog || [];
  const unlockedBadges = badges.filter((b) => b.unlocked);
  const lockedBadges = badges.filter((b) => !b.unlocked);
  const myRank = leaderboard.find((r) => r.is_current_user)?.rank;
  const topThree = leaderboard.slice(0, 3);

  const curQ = activeGame?.questions?.[qIdx];
  const checkReady =
    curQ?.type === 'typing' ? typedText.trim().length >= 18 : selectedOpt !== null;

  return (
    <EmployeeShell
      title="Skill Arena & Badges"
      breadcrumbs={[
        { label: 'Overview', to: '/employee' },
        { label: 'Skill Arena & Badges' },
      ]}
    >
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {/* Clean High-Contrast Player Profile Card */}
        <div className="rounded-2xl border border-slate-200 border-l-4 border-l-blue-600 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                Level {gam?.level || 1} • {gam?.level_title || 'AI Explorer'}
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {analytics?.employee?.full_name || 'Your'} Skill Arena
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
                Sharpen practical habits with 2-minute typing and scenario challenges to earn XP, grow your daily streak, and climb the team leaderboard.
              </p>

              {/* Level XP Progress */}
              <div className="max-w-md pt-1">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>{gam?.xp_total || 0} Total XP</span>
                  <span className="text-slate-500">
                    {gam?.xp_in_level || 0} / {gam?.xp_for_next_level || 250} XP to Lv.{' '}
                    {(gam?.level || 1) + 1}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-500"
                    style={{ width: `${gam?.level_progress_percent || 0}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <Flame className="mx-auto h-5 w-5 text-amber-500" />
                <div className="mt-1.5 text-xl font-extrabold text-slate-900">
                  {gam?.current_streak_days || 0}d
                </div>
                <div className="text-[11px] font-medium text-slate-500">Streak</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <Award className="mx-auto h-5 w-5 text-emerald-600" />
                <div className="mt-1.5 text-xl font-extrabold text-slate-900">
                  {unlockedBadges.length}/{badges.length || 10}
                </div>
                <div className="text-[11px] font-medium text-slate-500">Badges</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <Crown className="mx-auto h-5 w-5 text-amber-500" />
                <div className="mt-1.5 text-xl font-extrabold text-slate-900">
                  {myRank ? `#${myRank}` : '—'}
                </div>
                <div className="text-[11px] font-medium text-slate-500">Team Rank</div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Active Drill Stage */}
        {activeGame && (
          <div
            className={`overflow-hidden rounded-2xl border border-slate-200 ${activeGame.borderAccent} bg-white shadow-sm`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  {activeGame.competency_label}
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {activeGame.game_title}
                </h3>
              </div>
              <div className="flex items-center gap-3">
                {combo >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800">
                    <Zap className="h-3.5 w-3.5" />
                    {combo}x Streak!
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setActiveGame(null)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Exit Challenge
                </button>
              </div>
            </div>

            {gameResult ? (
              <div className="p-8 text-center space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600">
                  <Trophy className="h-7 w-7" />
                </div>
                <h4 className="text-xl font-bold text-slate-900">Challenge Completed!</h4>
                <p className="text-sm text-slate-600">
                  Score:{' '}
                  <span className="font-bold text-slate-900">
                    {correctCount} / {activeGame.questions.length}
                  </span>{' '}
                  ({gameResult.accuracy_percent}% accuracy) • Earned{' '}
                  <span className="font-bold text-blue-600">+{gameResult.xp_earned} XP</span>
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => startGame(activeGame)}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveGame(null)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Back to Arena
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>
                    Challenge {qIdx + 1} of {activeGame.questions.length}
                  </span>
                  <span>Score: {correctCount} passed</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{
                      width: `${((qIdx + (revealed ? 1 : 0)) / activeGame.questions.length) * 100}%`,
                    }}
                  />
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
                  {curQ.type === 'typing' && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      <Keyboard className="h-3 w-3" /> Live Typing Challenge
                    </span>
                  )}
                  <div className="text-base font-semibold text-slate-900">
                    {curQ.prompt}
                  </div>
                  {curQ.snippet && (
                    <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3.5 font-mono text-xs text-slate-800">
                      {curQ.snippet}
                    </pre>
                  )}
                </div>

                {curQ.type === 'typing' ? (
                  <div className="space-y-1.5">
                    <textarea
                      rows={4}
                      disabled={revealed}
                      value={typedText}
                      onChange={(e) => setTypedText(e.target.value)}
                      placeholder={curQ.placeholder || 'Type your response here...'}
                      className="w-full rounded-xl border border-slate-300 bg-white p-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                    <div className="text-right text-xs text-slate-500">
                      {typedText.trim().length} / 18 min chars
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {curQ.options.map((opt, idx) => {
                      const isPicked = selectedOpt === idx;
                      const isRightOpt = idx === curQ.correct;
                      let cardStyle = 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800';
                      if (revealed) {
                        if (isRightOpt) {
                          cardStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                        } else if (isPicked) {
                          cardStyle = 'border-rose-500 bg-rose-50 text-rose-900';
                        }
                      } else if (isPicked) {
                        cardStyle = 'border-blue-600 bg-blue-50 ring-1 ring-blue-600 text-slate-900';
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={revealed}
                          onClick={() => setSelectedOpt(idx)}
                          className={`flex w-full items-center justify-between rounded-xl border p-4 text-left text-sm transition ${cardStyle}`}
                        >
                          <span className="font-medium">{opt}</span>
                          {revealed && isRightOpt && (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                          )}
                          {revealed && isPicked && !isRightOpt && (
                            <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {revealed && (
                  <div
                    className={`rounded-xl border p-4 text-xs space-y-2 ${
                      lastPassed
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {typingNote && <div className="font-bold">{typingNote}</div>}
                    <div>
                      <span className="font-semibold">Why: </span>
                      {curQ.explanation}
                    </div>
                    {curQ.sampleAnswer && (
                      <div className="rounded bg-white/80 p-2.5 text-slate-800 border border-slate-200">
                        <span className="font-semibold">Sample Strong Answer: </span>
                        {curQ.sampleAnswer}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-end">
                  {!revealed ? (
                    <button
                      type="button"
                      disabled={!checkReady}
                      onClick={handleCheckAnswer}
                      className="rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      Check Answer
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submittingGame}
                      onClick={handleNextOrFinish}
                      className="rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {qIdx + 1 < activeGame.questions.length
                        ? 'Next Challenge →'
                        : submittingGame
                        ? 'Saving Score...'
                        : 'Finish & Claim XP'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 6 Crisp Interactive Challenges (Zero unreadable gradients!) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gamepad2 className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">
                2-Minute Practice Challenges
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Includes typing tasks + real scenarios (+up to 25 XP each)
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {ARENA_GAMES.map((game) => (
              <div
                key={game.game_key}
                className={`flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 ${game.borderAccent} bg-white shadow-sm transition hover:shadow-md`}
              >
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${game.tagCls}`}
                    >
                      {game.competency_label}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {game.questions.length} Challenges
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{game.game_title}</h3>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {game.description}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3">
                  <span className="text-xs font-semibold text-slate-700">
                    +25 XP • {game.badge_label}
                  </span>
                  <button
                    type="button"
                    onClick={() => startGame(game)}
                    className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition"
                  >
                    Play Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Badge Vault */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-500" />
              <div>
                <h2 className="text-lg font-bold text-slate-900">Your Badges</h2>
                <p className="text-xs text-slate-500">
                  Earn badges as you master all 8 AI courses &amp; skills and practice in the Arena.
                </p>
              </div>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              {unlockedBadges.length} / {badges.length} Unlocked
            </span>
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-500">Loading badges...</div>
          ) : (
            <div className="space-y-5">
              {unlockedBadges.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Unlocked ({unlockedBadges.length})
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {unlockedBadges.map((badge) => (
                      <div
                        key={badge.badge_key}
                        className={`rounded-xl border p-4 ${
                          TIER_STYLES[badge.tier] || TIER_STYLES.BRONZE
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 border border-slate-200">
                            {badge.tier}
                          </span>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        </div>
                        <div className="mt-3 text-sm font-bold text-slate-900">
                          {badge.badge_name}
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{badge.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {lockedBadges.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Next Badges to Unlock ({lockedBadges.length})
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {lockedBadges.map((badge) => (
                      <div
                        key={badge.badge_key}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 border border-slate-200">
                            {badge.tier}
                          </span>
                          <Lock className="h-4 w-4 text-slate-400" />
                        </div>
                        <div className="mt-3 text-sm font-bold text-slate-800">
                          {badge.badge_name}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{badge.criteria}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Team XP Leaderboard (Employees Only) */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-blue-600" />
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Team Leaderboard (Employees Only)
                </h2>
                <p className="text-xs text-slate-500">
                  Ranked by XP &amp; completed courses • Organization admins are excluded
                </p>
              </div>
            </div>
          </div>

          {topThree.length > 0 && (
            <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50 p-5 sm:grid-cols-3">
              {topThree.map((row) => (
                <div
                  key={row.user_id}
                  className={`rounded-xl border border-slate-200 bg-white p-4 ${
                    row.is_current_user ? 'ring-2 ring-blue-600' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                      <Crown
                        className={`h-3.5 w-3.5 ${
                          row.rank === 1
                            ? 'text-amber-500'
                            : row.rank === 2
                            ? 'text-slate-500'
                            : 'text-orange-500'
                        }`}
                      />
                      #{row.rank}
                    </span>
                    <span className="text-xs font-bold text-blue-700">{row.xp_total} XP</span>
                  </div>
                  <div className="mt-2 truncate text-sm font-bold text-slate-900">
                    {row.full_name} {row.is_current_user && '(You)'}
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    {row.designation || 'Employee'} • Lv.{row.level}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Rank</th>
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Level</th>
                  <th className="px-5 py-3">XP</th>
                  <th className="px-5 py-3">Courses</th>
                  <th className="px-5 py-3">Badges</th>
                  <th className="px-5 py-3">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {leaderboard.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-6 text-center text-slate-500">
                      No employee activity yet. Play a challenge or finish a course!
                    </td>
                  </tr>
                ) : (
                  leaderboard.map((row) => (
                    <tr
                      key={row.user_id}
                      className={row.is_current_user ? 'bg-blue-50/70 font-medium' : ''}
                    >
                      <td className="px-5 py-3 font-bold text-slate-900">#{row.rank}</td>
                      <td className="px-5 py-3">
                        <div className="font-semibold text-slate-900">
                          {row.full_name} {row.is_current_user && '(You)'}
                        </div>
                        <div className="text-xs text-slate-500">{row.designation}</div>
                      </td>
                      <td className="px-5 py-3 text-xs">
                        <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 font-semibold text-blue-700">
                          Lv.{row.level} {row.level_title}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-bold text-blue-700">{row.xp_total} XP</td>
                      <td className="px-5 py-3 text-slate-700">{row.modules_completed}</td>
                      <td className="px-5 py-3 text-slate-700">{row.badges_count}</td>
                      <td className="px-5 py-3 text-amber-600 font-semibold">
                        {row.current_streak_days}d
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </EmployeeShell>
  );
}
