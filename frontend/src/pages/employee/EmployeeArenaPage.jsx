import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Gamepad2,
  Keyboard,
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
    competency_label: 'Writing Clear Prompts',
    borderAccent: 'border-t-4 border-t-blue-600',
    tagCls: 'bg-blue-50 text-blue-700 border-blue-200',
    description: 'Write structured prompts, keep inputs separated, and enforce clean outputs.',
    questions: [
      {
        type: 'typing',
        prompt:
          'Writing Task: Fix this weak prompt so it asks for strict JSON (`{risks}`), uses `<contract>` tags, and says return `null` if missing.',
        snippet: "Weak: 'List contract risks neatly.'",
        placeholder: 'Write structured prompt with delimiters, JSON, and null rule...',
        requiredGroups: [
          ['<contract', 'delimiter', 'only from'],
          ['json', 'schema', 'no prose'],
          ['null', 'missing', 'insufficient'],
        ],
        sampleAnswer:
          'Extract risks ONLY from <contract>...</contract>. Output valid JSON matching {risks} with no extra text. Return null if missing.',
        explanation:
          'Separating input data, naming exact JSON keys, and stating what to do when missing keeps results reliable.',
      },
      {
        prompt: 'Which instruction stops an AI from adding extra chat around JSON?',
        options: [
          'Output strictly valid JSON matching the schema with zero preamble or extra prose',
          'Reply politely in readable paragraphs around your JSON',
        ],
        correct: 0,
        explanation: 'Explicitly forbidding extra prose avoids broken downstream parsing.',
      },
      {
        prompt: 'Why include one "not found / null" example in few-shot instructions?',
        options: [
          'Teaches the AI to return empty/null instead of guessing missing details',
          'Makes prompts intentionally longer',
        ],
        correct: 0,
        explanation: 'Showing how to abstain stops the model from inventing answers.',
      },
    ],
  },
  {
    game_key: 'privacy_guard',
    game_title: 'Private Data Redactor',
    competency_key: 'privacy_security',
    competency_label: 'Keeping Data Private',
    borderAccent: 'border-t-4 border-t-rose-600',
    tagCls: 'bg-rose-50 text-rose-700 border-rose-200',
    description: 'Strip exposed secrets and customer emails from error logs before using AI.',
    questions: [
      {
        type: 'typing',
        prompt:
          'Live Cleanup: Type a safe version of this error keeping HTTP 502 + /api/pay while removing the email & secret token.',
        snippet: 'HTTP 502 /api/pay user=raj@acme.com token=Bearer sk_live_7721',
        placeholder: 'Type safe redacted line...',
        requiredGroups: [
          ['502', '/api/pay'],
          ['redact', 'mask', 'token', 'email', 'secret'],
        ],
        forbidden: ['raj@acme.com', 'sk_live_7721'],
        sampleAnswer: 'HTTP 502 /api/pay user=[EMAIL_REDACTED] token=[TOKEN_REDACTED]',
        explanation:
          'Hiding emails and secret tokens protects user privacy while keeping helpful debug status codes.',
      },
      {
        prompt:
          'An invoice summary bot sends an unexpected refund because hidden white text inside a PDF told it to. What happened?',
        options: [
          'Indirect prompt injection abusing an AI tool with too many permissions',
          'Normal network compression',
        ],
        correct: 0,
        explanation:
          'Untrusted external documents should never trigger money-moving actions without human review.',
      },
      {
        prompt: 'If someone accidentally pasted a live API key into an external AI tool, first step?',
        options: [
          'Revoke/rotate the exposed key right away and check access logs',
          'Close the browser tab and forget it',
        ],
        correct: 0,
        explanation: 'Rotating compromised credentials prevents unauthorized reuse immediately.',
      },
    ],
  },
  {
    game_key: 'hallucination_spotter',
    game_title: 'Hallucination Spotter',
    competency_key: 'critical_verification',
    competency_label: 'Spotting AI Mistakes',
    borderAccent: 'border-t-4 border-t-amber-500',
    tagCls: 'bg-amber-50 text-amber-800 border-amber-200',
    description: 'Catch made-up rules, fake package names, and wrong totals before shipping.',
    questions: [
      {
        type: 'typing',
        prompt:
          'Fact Check: Spot BOTH errors in the AI summary below compared to Source Ledger ($3,000 + $2,500).',
        snippet: 'AI Claim: "Per ISO-9991 Clause 4, total spend is $7,800."',
        placeholder: 'Name the fake rule citation and compute the true $5,500 sum...',
        requiredGroups: [
          ['iso', '9991', 'fake', 'fabricat', 'citation', 'clause'],
          ['5,500', '5500', '7,800', 'math', 'sum', 'arithmetic'],
        ],
        sampleAnswer:
          'ISO-9991 Clause 4 is made up, and $3,000 + $2,500 equals $5,500 (not $7,800).',
        explanation: 'Always check cited rules directly and double-check financial math yourself.',
      },
      {
        prompt:
          'An AI coding assistant tells you to install an unfamiliar library `fast-secret-checker`. Next step?',
        options: [
          'Check the official package registry and maintainer before installing',
          'Run `pip install` immediately without checking',
        ],
        correct: 0,
        explanation: 'Attackers sometimes register package names that AI models commonly invent.',
      },
      {
        prompt: 'In an internal Q&A assistant, what proves an answer is grounded in company policy?',
        options: [
          'Exact source snippets retrieved from real company docs backing each point',
          'Confident sounding corporate tone',
        ],
        correct: 0,
        explanation: 'Direct source passages let humans verify every claim quickly.',
      },
    ],
  },
  {
    game_key: 'ethics_fairness_lab',
    game_title: 'Fairness & Safety Check',
    competency_key: 'ai_ethics_safety',
    competency_label: 'Fair & Safe AI Use',
    borderAccent: 'border-t-4 border-t-emerald-600',
    tagCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description: 'Find hidden unfair patterns and keep human oversight on big decisions.',
    questions: [
      {
        prompt:
          'Even after removing gender/name columns, a hiring filter scores applicants lower by zip code. Why?',
        options: [
          'Zip codes act as indirect proxies that repeat past bias',
          'The database turned numbers into text',
        ],
        correct: 0,
        explanation: 'Proxy columns can recreate unfair bias unless actively tested.',
      },
      {
        prompt: 'Swapping only first names across identical resumes to compare scores checks for:',
        options: ['Fairness consistency', 'Page loading speed'],
        correct: 0,
        explanation: 'Testing identical inputs confirms the model treats people consistently.',
      },
      {
        prompt: 'What is required before sending an AI-drafted customer rejection notice?',
        options: [
          'Clear reasons plus human review and a way to appeal',
          'Automatic midnight sending with zero review',
        ],
        correct: 0,
        explanation: 'High-impact customer outcomes require human accountability.',
      },
    ],
  },
  {
    game_key: 'data_metric_shield',
    game_title: 'Data & Metric Truth',
    competency_key: 'data_literacy',
    competency_label: 'Reading Data & Numbers',
    borderAccent: 'border-t-4 border-t-cyan-600',
    tagCls: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    description: 'Avoid misleading averages, leaked answers, and unfair denominators.',
    questions: [
      {
        prompt:
          '10 of 40 employees averaged 80% while 30 have not taken the test yet. How should team score be shown?',
        options: [
          '80% average across 10 tested staff + 30 not tested yet shown separately',
          'Count the 30 untested staff as 0% and report 20%',
        ],
        correct: 0,
        explanation: 'Separating untested staff from real exam scores keeps metrics honest.',
      },
      {
        prompt:
          'A test report looks 99% accurate because the final outcome column was accidentally left inside the input.',
        options: [
          'Target leakage giving misleadingly high test scores',
          'Too much CSS styling',
        ],
        correct: 0,
        explanation: 'Evaluation inputs must only contain data available before the decision.',
      },
      {
        prompt: 'Does earning 1,500 Arena practice XP replace passing skill certification exams?',
        options: [
          'No — practice XP tracks daily activity, while exams prove skill mastery',
          'Yes, XP turns directly into certification',
        ],
        correct: 0,
        explanation: 'Practice XP and verified skill scores measure two different things.',
      },
    ],
  },
  {
    game_key: 'agentic_guardrails',
    game_title: 'Safe AI Workflows',
    competency_key: 'workflow_automation',
    competency_label: 'Safe AI Workflows',
    borderAccent: 'border-t-4 border-t-indigo-600',
    tagCls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    description: 'Protect automated workflows with retries, safe fallbacks, and human approvals.',
    questions: [
      {
        prompt: 'An automated workflow retries timed-out billing calls without a unique request key. Risk?',
        options: [
          'Customers can get charged twice if the earlier timed-out call actually succeeded',
          'Dark-mode icons disappear',
        ],
        correct: 0,
        explanation: 'Idempotency keys prevent duplicate charges during retries.',
      },
      {
        prompt: 'An AI step still returns broken JSON after retries. Safest fallback?',
        options: [
          'Send the item to a human review queue with details logged',
          'Send raw broken text straight to the database',
        ],
        correct: 0,
        explanation: 'Human fallback queues keep automated pipelines reliable.',
      },
      {
        prompt: 'What stops a web-fetching tool from opening private internal server IPs?',
        options: [
          'Blocking private IP ranges and checking safe domains in code',
          'Asking the AI politely not to open internal links',
        ],
        correct: 0,
        explanation: 'Network restrictions must be enforced in code, not just prompt wording.',
      },
    ],
  },
];

export default function EmployeeArenaPage() {
  const [analytics, setAnalytics] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Drill runner state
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
        setTypingNote(`Sensitive text remained: "${forbiddenHit}".`);
      } else if (!isRight) {
        setTypingNote(`Matched ${hits.length}/${groups.length} rules — compare with the sample answer below.`);
      } else {
        setTypingNote(`Great! Matched ${hits.length}/${groups.length} rules.`);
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
        `Finished "${res.game_title}" (${res.accuracy_percent}% accuracy, +${res.xp_earned} XP)!`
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
  const myRank = leaderboard.find((r) => r.is_current_user)?.rank;
  const curQ = activeGame?.questions?.[qIdx];
  const checkReady =
    curQ?.type === 'typing' ? typedText.trim().length >= 18 : selectedOpt !== null;

  return (
    <EmployeeShell
      title="Skill Arena"
      breadcrumbs={[
        { label: 'Overview', to: '/employee' },
        { label: 'Skill Arena' },
      ]}
    >
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {/* Player XP Progress Header */}
        <div className="rounded-2xl border border-slate-200 border-l-4 border-l-blue-600 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-7">
              <div className="inline-block rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-xs font-semibold text-blue-700">
                Level {gam?.level || 1} · {gam?.level_title || 'AI Explorer'}
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Quick 2-Minute AI Practice Drills
              </h2>
              <p className="text-sm text-slate-600">
                Practice prompt writing, data cleanup, and mistake spotting anytime to earn XP and build your daily streak.
              </p>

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

            <div className="grid grid-cols-3 gap-3 lg:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <Flame className="mx-auto h-5 w-5 text-amber-500" />
                <div className="mt-1.5 text-xl font-extrabold text-slate-900">
                  {gam?.current_streak_days || 0}d
                </div>
                <div className="text-[11px] font-medium text-slate-500">Streak</div>
              </div>
              <Link
                to="/employee/certificates"
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center transition hover:border-blue-300"
              >
                <Award className="mx-auto h-5 w-5 text-emerald-600" />
                <div className="mt-1.5 text-xl font-extrabold text-slate-900">
                  {unlockedBadges.length}/{badges.length || 10}
                </div>
                <div className="text-[11px] font-medium text-blue-600">Badges →</div>
              </Link>
              <Link
                to="/employee/leaderboard"
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center transition hover:border-blue-300"
              >
                <Crown className="mx-auto h-5 w-5 text-amber-500" />
                <div className="mt-1.5 text-xl font-extrabold text-slate-900">
                  {myRank ? `#${myRank}` : '—'}
                </div>
                <div className="text-[11px] font-medium text-blue-600">Rank →</div>
              </Link>
            </div>
          </div>
        </div>

        {/* Active Practice Drill Stage */}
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
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                    <Zap className="h-3.5 w-3.5" />
                    {combo}x Streak!
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setActiveGame(null)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Exit Drill
                </button>
              </div>
            </div>

            {gameResult ? (
              <div className="space-y-4 p-8 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600">
                  <Trophy className="h-7 w-7" />
                </div>
                <h4 className="text-xl font-bold text-slate-900">Drill Completed!</h4>
                <p className="text-sm text-slate-600">
                  Score:{' '}
                  <span className="font-bold text-slate-900">
                    {correctCount} / {activeGame.questions.length}
                  </span>{' '}
                  ({gameResult.accuracy_percent}% accuracy) · Earned{' '}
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
                    Back to Drills
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5 p-6">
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

                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-5">
                  {curQ.type === 'typing' && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      <Keyboard className="h-3 w-3" /> Writing Practice
                    </span>
                  )}
                  <div className="text-base font-semibold text-slate-900">{curQ.prompt}</div>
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
                      placeholder={curQ.placeholder || 'Type your answer here...'}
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
                      let cardStyle =
                        'border-slate-200 bg-white hover:bg-slate-50 text-slate-800';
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
                    className={`space-y-2 rounded-xl border p-4 text-xs ${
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
                      <div className="rounded border border-slate-200 bg-white/80 p-2.5 text-slate-800">
                        <span className="font-semibold">Example Answer: </span>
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

        {/* 6 Crisp Practice Challenges */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gamepad2 className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">Practice Challenges</h2>
            </div>
            <span className="text-xs text-slate-500">Up to +25 XP each</span>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {ARENA_GAMES.map((game) => (
              <div
                key={game.game_key}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
              >
                <div className="aspect-[16/9] overflow-hidden bg-slate-50">
                  <img
                    src={`/media/photos/${game.competency_key}.jpg`}
                    alt={game.game_title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="space-y-1.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${game.tagCls}`}
                    >
                      {game.competency_label}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">+25 XP</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{game.game_title}</h3>
                  <p className="line-clamp-2 text-xs text-slate-600">{game.description}</p>
                </div>
                <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => startGame(game)}
                    className="w-full rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                  >
                    Play ({game.questions.length} Qs)
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </EmployeeShell>
  );
}
