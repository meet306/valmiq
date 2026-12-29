import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Keyboard,
  XCircle,
} from 'lucide-react';

export const SKILL_TO_CERT_CATEGORY = {
  prompt_engineering: 'TECHNICAL',
  privacy_security: 'SECURITY_GOVERNANCE',
  critical_verification: 'VERIFICATION',
  workflow_automation: 'APPLIED_AUTOMATION',
  data_literacy: 'ANALYTICS',
  ai_ethics_safety: 'GOVERNANCE',
  domain_application: 'DOMAIN_APPLIED',
  collaboration_communication: 'DOMAIN_APPLIED',
};

export function findMatchingCertExam(competencyKey, assessments) {
  const list = assessments || [];
  const exact = list.find(
    (a) => a.target_competency_key && a.target_competency_key === competencyKey && !a.is_universal
  );
  if (exact) return exact;
  const targetCat = SKILL_TO_CERT_CATEGORY[competencyKey];
  if (targetCat) {
    const match = list.find((a) => !a.is_universal && a.category === targetCat);
    if (match) return match;
  }
  return list.find((a) => !a.is_universal) || list[0] || null;
}

export function QuestionTypeBadge({ type }) {
  if (type === 'typing') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
        <Keyboard className="h-3 w-3" />
        Writing Test
      </span>
    );
  }
  if (type === 'multi_select') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
        <CheckSquare className="h-3 w-3" />
        Select Multiple
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
      <ClipboardCheck className="h-3 w-3" />
      Scenario Choice
    </span>
  );
}

export function RubricFeedbackBlock({ feedback, sampleAnswer }) {
  if (!feedback && !sampleAnswer) return null;
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
      {feedback?.forbidden_hits?.length > 0 && (
        <div className="space-y-1 text-rose-700">
          {feedback.forbidden_hits.map((hit, i) => (
            <div key={i} className="flex items-center gap-1.5 font-semibold">
              <XCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{hit}</span>
            </div>
          ))}
        </div>
      )}
      {feedback?.matched_criteria?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {feedback.matched_criteria.map((c, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700"
            >
              <CheckCircle2 className="h-3 w-3" /> {c}
            </span>
          ))}
        </div>
      )}
      {feedback?.missing_criteria?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {feedback.missing_criteria.map((c, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-medium text-amber-800"
            >
              <AlertTriangle className="h-3 w-3" /> Missing: {c}
            </span>
          ))}
        </div>
      )}
      {sampleAnswer && (
        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-slate-700">
          <span className="font-semibold text-slate-900">Example Strong Answer: </span>
          {sampleAnswer}
        </div>
      )}
    </div>
  );
}
