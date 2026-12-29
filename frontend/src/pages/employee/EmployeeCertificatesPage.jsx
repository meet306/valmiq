import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Lock, Printer } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import CertificateModal from '../../components/employee/CertificateModal';
import { extractApiError } from '../../services/api';
import {
  fetchAttemptReview,
  fetchMyAnalytics,
  fetchMyAssessments,
} from '../../services/platform';
import EmployeeShell from './EmployeeShell';

const TIER_STYLES = {
  PLATINUM: 'border-indigo-200 bg-indigo-50/60 text-indigo-900',
  GOLD: 'border-amber-200 bg-amber-50/70 text-amber-900',
  SILVER: 'border-slate-300 bg-slate-50 text-slate-900',
  BRONZE: 'border-orange-200 bg-orange-50/50 text-orange-900',
};

export default function EmployeeCertificatesPage() {
  const [analytics, setAnalytics] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [certificateData, setCertificateData] = useState(null);

  const loadTrophyRoom = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meData, assessList] = await Promise.all([
        fetchMyAnalytics({}),
        fetchMyAssessments(),
      ]);
      setAnalytics(meData);
      setAssessments(assessList || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrophyRoom();
  }, [loadTrophyRoom]);

  const handleOpenCert = async (exam) => {
    if (!exam.latest_attempt_id) return;
    try {
      const rev = await fetchAttemptReview(exam.latest_attempt_id);
      setCertificateData({
        title: rev.assessment_title,
        score: rev.total_score,
        recipient: rev.recipient_name,
        organization: rev.organization_name,
        certificateId:
          rev.certificate_id ||
          `VLM-${String(exam.latest_attempt_id).slice(0, 8).toUpperCase()}`,
        issuedAt: rev.submitted_at,
      });
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const earnedCerts = assessments.filter((a) => (a.latest_score || 0) >= 80);
  const upcomingCerts = assessments.filter(
    (a) =>
      (a.latest_score || 0) < 80 &&
      !a.is_universal &&
      !a.title.toLowerCase().includes('diagnostic')
  );

  const badges = analytics?.gamification?.badge_catalog || [];
  const unlockedBadges = badges.filter((b) => b.unlocked);
  const lockedBadges = badges.filter((b) => !b.unlocked);

  return (
    <EmployeeShell
      title="Certificates & Badges"
      breadcrumbs={[
        { label: 'Overview', to: '/employee' },
        { label: 'Certificates & Badges' },
      ]}
    >
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading your certificates and badges...
          </div>
        ) : (
          <>
            {/* Earned Certificates Section */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Earned Certificates (80%+ Exam Score)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pass any skill certification exam with 80% or higher to unlock a printable PDF certificate.
                  </p>
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  {earnedCerts.length} Earned
                </span>
              </div>

              {earnedCerts.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-3">
                  <div className="text-sm font-semibold text-slate-800">
                    No certificates earned yet
                  </div>
                  <p className="mx-auto max-w-md text-xs text-slate-600">
                    Finish a video course and pass its matching skill exam at 80% or higher to unlock your first verified certificate.
                  </p>
                  <Link
                    to="/employee/assessments"
                    className="inline-flex items-center rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Go to Certification Exams →
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {earnedCerts.map((cert) => (
                    <div
                      key={cert.assignment_id}
                      className="flex flex-col justify-between rounded-xl border-2 border-amber-200 bg-amber-50/40 p-5 space-y-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-amber-700 border border-amber-200">
                            <Award className="h-3.5 w-3.5" />
                            Certified
                          </span>
                          <span className="text-xs font-extrabold text-emerald-700">
                            {cert.latest_score}% Score
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900">
                          {cert.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenCert(cert)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        View &amp; Print Certificate
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {upcomingCerts.length > 0 && (
                <div className="pt-2 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Next Certificates Available ({upcomingCerts.length})
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {upcomingCerts.map((item) => (
                      <div
                        key={item.assignment_id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-slate-900">
                            {item.title}
                          </div>
                          <div className="text-slate-500">
                            {item.attempts_count > 0
                              ? `Current: ${item.latest_score}% (need 80%)`
                              : 'Pass Goal: 80%+'}
                          </div>
                        </div>
                        <Link
                          to={`/employee/assessments?exam=${item.assessment_id}`}
                          className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-blue-600 hover:bg-blue-50"
                        >
                          Take →
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Badges Vault */}
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Achievement Badges
                  </h2>
                  <p className="text-xs text-slate-500">
                    Collect badges by finishing exams, passing courses, and building daily practice streaks.
                  </p>
                </div>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                  {unlockedBadges.length} / {badges.length} Unlocked
                </span>
              </div>

              {unlockedBadges.length > 0 && (
                <div className="space-y-3">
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
                          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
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
                <div className="space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Next Badges to Earn ({lockedBadges.length})
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {lockedBadges.map((badge) => (
                      <div
                        key={badge.badge_key}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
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
          </>
        )}

        <CertificateModal
          certificate={certificateData}
          onClose={() => setCertificateData(null)}
        />
      </div>
    </EmployeeShell>
  );
}
