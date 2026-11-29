'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CareerMatchResult,
  DiagnosticSubmissionResult,
  EvidenceRecord,
  GitHubConnectionState,
  GraphAnalysis,
  ProgressEvent,
  RoadmapPlan,
  StudentProfile,
  StudentSkillState,
} from '@/lib/types/domain';

export interface PassportBundle {
  profile: StudentProfile;
  resumeText: string;
  githubConnection: GitHubConnectionState | null;
  skillStates: StudentSkillState[];
  evidenceRecords: EvidenceRecord[];
  careerMatches: CareerMatchResult[];
  selectedRoleMatch: CareerMatchResult;
  graph: GraphAnalysis;
  roadmap: RoadmapPlan | null;
  diagnosticSubmissions: DiagnosticSubmissionResult[];
  progressEvents: ProgressEvent[];
  limitationDisclosure: string;
}

export function usePassport(autoDemoFallback = true) {
  const [data, setData] = useState<PassportBundle | null>(null);
  const [persistenceMode, setPersistenceMode] = useState<string>('local_server_memory');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let res = await fetch('/api/passport', { cache: 'no-store' });
      if (res.status === 401 && autoDemoFallback) {
        await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'demo' }),
        });
        res = await fetch('/api/passport', { cache: 'no-store' });
      }
      const json = await res.json();
      if (!res.ok || json.error) {
        setError(json.error?.message || 'Failed to load passport data.');
      } else {
        setData(json.data);
        if (json.meta?.persistenceMode) {
          setPersistenceMode(json.meta.persistenceMode);
        }
      }
    } catch {
      setError('Network error while loading passport.');
    } finally {
      setLoading(false);
    }
  }, [autoDemoFallback]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        if (autoDemoFallback) {
          const sessRes = await fetch('/api/auth/session', { cache: 'no-store' });
          const sessJson = await sessRes.json();
          if (!sessJson.data?.authenticated) {
            await fetch('/api/auth/session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ mode: 'demo' }),
            });
          }
        }
        const res = await fetch('/api/passport', { cache: 'no-store' });
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok || json.error) {
          setError(json.error?.message || 'Failed to load passport data.');
        } else {
          setData(json.data);
          if (json.meta?.persistenceMode) {
            setPersistenceMode(json.meta.persistenceMode);
          }
        }
      } catch {
        if (!cancelled) setError('Network error while loading passport.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [autoDemoFallback]);

  return { data, persistenceMode, loading, error, refresh };
}
