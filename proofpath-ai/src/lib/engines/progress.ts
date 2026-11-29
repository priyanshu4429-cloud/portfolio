import { ENGINE_VERSION } from '@/data/skills';
import {
  DiagnosticAssessment,
  DiagnosticSubmissionResult,
  EvidenceRecord,
} from '@/lib/types/domain';
import { computeT2Score } from './confidence';

export function gradeDiagnosticSubmission(input: {
  submissionId: string;
  profileId: string;
  assessment: DiagnosticAssessment;
  answers: { criterionId: string; response: string }[];
  nowIso?: string;
}): {
  result: DiagnosticSubmissionResult;
  evidenceRecord: EvidenceRecord | null;
} {
  const {
    submissionId,
    profileId,
    assessment,
    answers,
    nowIso = new Date().toISOString(),
  } = input;

  const answerMap = new Map(answers.map((a) => [a.criterionId, a.response.trim()]));
  const criteriaResults: DiagnosticSubmissionResult['criteriaResults'] = [];
  let passedCount = 0;

  for (const q of assessment.questions) {
    const response = answerMap.get(q.criterionId) ?? '';
    const lower = response.toLowerCase();
    const matchedKeywords = q.expectedKeywords.filter((kw) =>
      lower.includes(kw.toLowerCase())
    );
    const hasEnoughLength = response.length >= q.minLength;
    const minKeywordHits = Math.min(2, q.expectedKeywords.length);
    const passed = hasEnoughLength && matchedKeywords.length >= minKeywordHits;

    if (passed) {
      passedCount += 1;
    }

    criteriaResults.push({
      criterionId: q.criterionId,
      passed,
      feedback: passed
        ? `Passed rubric check (matched concepts: ${matchedKeywords.join(', ')}).`
        : `Incomplete rubric signal. Expected >= ${q.minLength} chars and key concepts (${q.rubricHint}).`,
    });
  }

  const totalCount = assessment.questions.length;
  const resultingScore = computeT2Score(passedCount, totalCount);
  const passed = totalCount > 0 && passedCount / totalCount >= 0.5;

  const result: DiagnosticSubmissionResult = {
    id: submissionId,
    assessmentId: assessment.id,
    skillId: assessment.skillId,
    passedCount,
    totalCount,
    passed,
    resultingScore,
    criteriaResults,
    createdAt: nowIso,
  };

  // Diagnostics NEVER create T3; capped at T2 <= 55
  const evidenceRecord: EvidenceRecord | null =
    resultingScore > 0
      ? {
          id: `ev-diag-${assessment.skillId}-${submissionId}`,
          profileId,
          skillId: assessment.skillId,
          tier: 'T2_DIAGNOSTIC',
          source: 'diagnostic_rubric',
          verificationMethod: 'rubric_eval',
          sourceKey: `diagnostic:${assessment.id}:${submissionId}`,
          signals: {
            assessmentId: assessment.id,
            passedCount,
            totalCount,
          },
          scoreContribution: resultingScore,
          observedAt: nowIso,
          summary: `Passed ${passedCount}/${totalCount} rubric criteria in ${assessment.title} (T2 cap: 55%).`,
          blindSpotNote:
            'Short diagnostic proves concept/debugging signal only, not production or team artifact experience.',
          engineVersion: ENGINE_VERSION,
        }
      : null;

  return { result, evidenceRecord };
}
