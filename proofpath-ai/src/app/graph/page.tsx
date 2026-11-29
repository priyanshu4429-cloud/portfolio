'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/ui/AppShell';
import { TierBadge } from '@/components/ui/TierBadge';
import { ROLE_CATALOG } from '@/data/roles';
import { usePassport } from '@/lib/hooks/usePassport';
import { GraphAnalysis, GraphNodeView } from '@/lib/types/domain';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Lock,
  Sparkles,
  Table as TableIcon,
} from 'lucide-react';

const STATUS_META = {
  satisfied: {
    label: 'Satisfied',
    cardClass: 'border-lime-400/50 bg-lime-400/10 text-lime-200',
    badgeClass: 'bg-lime-400/20 text-lime-300 border-lime-400/40',
    icon: CheckCircle2,
  },
  outer_fringe: {
    label: 'Ready Next (Outer Fringe)',
    cardClass: 'border-sky-400/60 bg-sky-500/10 text-sky-100',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    icon: Sparkles,
  },
  blocked: {
    label: 'Blocked',
    cardClass: 'border-red-500/40 bg-red-500/10 text-red-200',
    badgeClass: 'bg-red-500/20 text-red-300 border-red-500/40',
    icon: Lock,
  },
};

export default function GraphPage() {
  const { data, persistenceMode, loading } = usePassport();
  const [roleOverride, setRoleOverride] = useState<string | null>(null);
  const [graph, setGraph] = useState<GraphAnalysis | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNodeView | null>(null);
  const [viewMode, setViewMode] = useState<'visual' | 'table'>('visual');

  const roleId = roleOverride ?? data?.profile.targetRoleId ?? 'fullstack_ai_engineer';

  useEffect(() => {
    let cancelled = false;
    async function loadGraph() {
      const res = await fetch(`/api/skills/graph/${roleId}`, { cache: 'no-store' });
      const json = await res.json();
      if (!cancelled && res.ok && json.data) {
        setGraph(json.data);
        setSelectedNode(
          json.data.outerFringeTop[0] ?? json.data.nodes[0] ?? null
        );
      }
    }
    if (data) loadGraph();
    return () => {
      cancelled = true;
    };
  }, [roleId, data]);

  if (loading || !data || !graph) {
    return (
      <AppShell>
        <div className="py-20 text-center text-sm font-mono text-slate-400">
          Validating static prerequisite DAG...
        </div>
      </AppShell>
    );
  }

  // Group nodes by topological depth for clean visual columns
  const depthMap = new Map<string, number>();
  for (const id of graph.topologicalOrder) {
    const node = graph.nodes.find((n) => n.skillId === id);
    if (!node) continue;
    const maxPrereqDepth = node.prerequisites.reduce(
      (max, p) => Math.max(max, depthMap.get(p.skillId) ?? 0),
      -1
    );
    depthMap.set(id, maxPrereqDepth + 1);
  }
  const maxDepth = Math.max(0, ...Array.from(depthMap.values()));
  const columns: GraphNodeView[][] = Array.from({ length: maxDepth + 1 }, () => []);
  for (const node of graph.nodes) {
    const d = depthMap.get(node.skillId) ?? 0;
    columns[d].push(node);
  }

  return (
    <AppShell
      profileName={data.profile.displayName}
      targetRoleTitle={data.selectedRoleMatch.title}
      persistenceMode={persistenceMode}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Explainable Skill Dependency Graph
            </h1>
            <p className="text-sm text-slate-400">
              Curated acyclic prerequisite DAG. Topological validation: <span className="text-lime-400 font-mono">ACYCLIC · VALID</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select target role for graph"
              value={roleId}
              onChange={(e) => setRoleOverride(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#0e1523] px-3 py-1.5 text-xs text-white focus:border-lime-400 focus:outline-none"
            >
              {ROLE_CATALOG.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
            <div className="inline-flex rounded-lg border border-slate-800 bg-[#0e1523] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('visual')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 ${
                  viewMode === 'visual' ? 'bg-lime-400 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>DAG View</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 ${
                  viewMode === 'table' ? 'bg-lime-400 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                <TableIcon className="h-3.5 w-3.5" />
                <span>Accessible Table</span>
              </button>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded border border-lime-400/40 bg-lime-400/10 px-2.5 py-1 text-lime-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Satisfied ({graph.satisfiedCount})
          </span>
          <span className="inline-flex items-center gap-1.5 rounded border border-sky-400/40 bg-sky-500/10 px-2.5 py-1 text-sky-300">
            <Sparkles className="h-3.5 w-3.5" />
            Ready Next / Outer Fringe ({graph.nodes.filter((n) => n.status === 'outer_fringe').length})
          </span>
          <span className="inline-flex items-center gap-1.5 rounded border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-red-300">
            <Lock className="h-3.5 w-3.5" />
            Blocked ({graph.blockedCount})
          </span>
          <span className="inline-flex items-center gap-1.5 rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-amber-300">
            <AlertCircle className="h-3.5 w-3.5" />
            Claimed-Only Overlay ({graph.claimedOnlyCount})
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Graph or Accessible Table */}
          <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0e1523] p-4 overflow-x-auto">
            {viewMode === 'visual' ? (
              <div className="flex gap-4 min-w-[680px]">
                {columns.map((col, colIdx) => (
                  <div key={colIdx} className="flex-1 min-w-[165px] space-y-2.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-800 pb-1">
                      Tier {colIdx + 1}
                    </div>
                    {col.map((node) => {
                      const meta = STATUS_META[node.status];
                      const Icon = meta.icon;
                      const isSelected = selectedNode?.skillId === node.skillId;
                      return (
                        <button
                          key={node.skillId}
                          type="button"
                          onClick={() => setSelectedNode(node)}
                          className={`w-full text-left rounded-lg border p-2.5 transition-all focus:outline-none focus:ring-2 focus:ring-lime-400 ${
                            meta.cardClass
                          } ${isSelected ? 'ring-2 ring-white' : ''}`}
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <span className="text-xs font-semibold leading-tight">
                              {node.label}
                            </span>
                            <Icon className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono opacity-85">
                            <span>
                              {node.confidence}% / {node.targetConfidence}%
                            </span>
                            {node.isClaimedUnverified && (
                              <span className="rounded bg-amber-500/30 px-1 text-amber-200">
                                CLAIMED
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400 font-mono uppercase text-[11px]">
                  <tr>
                    <th className="py-2 pr-3">Skill</th>
                    <th className="py-2 pr-3">State</th>
                    <th className="py-2 pr-3">Confidence</th>
                    <th className="py-2 pr-3">Prerequisites</th>
                    <th className="py-2">Unlocks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {graph.nodes.map((node) => {
                    const meta = STATUS_META[node.status];
                    return (
                      <tr
                        key={node.skillId}
                        onClick={() => setSelectedNode(node)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedNode(node);
                          }
                        }}
                        tabIndex={0}
                        className="cursor-pointer hover:bg-slate-800/40 focus:bg-slate-800/60 focus:outline-none"
                      >
                        <td className="py-2.5 pr-3 font-medium text-white">
                          {node.label}
                          {node.isClaimedUnverified && (
                            <span className="ml-2 text-[10px] font-mono text-amber-300">
                              (Claimed-Only)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-mono ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-slate-300">
                          {node.confidence}% / {node.targetConfidence}%
                        </td>
                        <td className="py-2.5 pr-3 text-slate-400">
                          {node.prerequisites.length === 0
                            ? 'None'
                            : node.prerequisites.map((p) => p.label).join(', ')}
                        </td>
                        <td className="py-2.5 font-mono text-slate-400">
                          {node.downstreamUnlockCount}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Explainability Drawer */}
          <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
            {selectedNode ? (
              <>
                <div className="space-y-1 border-b border-slate-800 pb-3">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Node Inspector · {selectedNode.skillId}
                  </div>
                  <h2 className="text-lg font-bold text-white">{selectedNode.label}</h2>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <TierBadge
                      tier={selectedNode.highestTier}
                      confidence={selectedNode.confidence}
                    />
                    <span
                      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-mono ${
                        STATUS_META[selectedNode.status].badgeClass
                      }`}
                    >
                      {STATUS_META[selectedNode.status].label}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {selectedNode.description}
                </p>

                <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3 text-xs space-y-1">
                  <div className="font-mono text-[10px] uppercase text-slate-400">
                    Evidence Rationale
                  </div>
                  <p className="text-slate-200">{selectedNode.explanation}</p>
                </div>

                <div className="space-y-2">
                  <div className="font-mono text-[10px] uppercase text-slate-400">
                    Prerequisites ({selectedNode.prerequisites.length})
                  </div>
                  {selectedNode.prerequisites.length === 0 ? (
                    <div className="text-xs text-slate-500">Root skill — no prerequisites.</div>
                  ) : (
                    <div className="space-y-1.5">
                      {selectedNode.prerequisites.map((p) => (
                        <div
                          key={p.skillId}
                          className="rounded border border-slate-800 bg-[#080c14] p-2 text-xs"
                        >
                          <div className="flex items-center justify-between font-medium">
                            <span className="text-white">{p.label}</span>
                            <span
                              className={`font-mono text-[10px] ${
                                p.satisfied ? 'text-lime-400' : 'text-red-400'
                              }`}
                            >
                              {p.satisfied ? 'SATISFIED' : 'UNSATISFIED'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {p.rationale}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="font-mono text-[10px] uppercase text-slate-400">
                    Downstream Unlocks ({selectedNode.downstreamSkillIds.length})
                  </div>
                  <div className="text-xs text-slate-300 font-mono">
                    {selectedNode.downstreamSkillIds.length > 0
                      ? selectedNode.downstreamSkillIds.join(', ')
                      : 'Terminal role skill'}
                  </div>
                </div>

                <a
                  href={selectedNode.curatedDocsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-lime-400 hover:underline"
                >
                  <span>Curated Documentation</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </>
            ) : (
              <div className="text-xs text-slate-400">Select a skill node to inspect.</div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
