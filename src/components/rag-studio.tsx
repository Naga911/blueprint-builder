import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  BrainCircuit,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Code2,
  Command,
  Database,
  FileText,
  FlaskConical,
  Gauge,
  GitBranch,
  Layers3,
  LoaderCircle,
  LockKeyhole,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Upload,
  Workflow,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  evaluationMetrics,
  initialTrace,
  recentEvaluations,
  roadmapPhases,
  runDemoTrace,
  type DemoTrace,
  type PipelineStage,
} from "@/lib/rag-studio-data";
import { runRagQuery } from "@/lib/rag-query.functions";
import { ApiGeneratorView } from "@/components/api-generator";
import {
  AccessPoliciesView,
  DocsView,
  DocumentsView,
  IndexHealthView,
  SettingsView,
  TracesView,
} from "@/components/rag-studio-ops";
import type { CorpusDocument } from "@/lib/rag-studio-ops-data";

type View =
  | "query-lab"
  | "evaluation"
  | "roadmap"
  | "api-generator"
  | "documents"
  | "index-health"
  | "access"
  | "traces"
  | "settings"
  | "docs";

const viewMeta: Record<View, { label: string; title: string; intro: string }> = {
  "query-lab": {
    label: "Query lab",
    title: "Query lab",
    intro: "Run a question through the simulated retrieval pipeline.",
  },
  evaluation: {
    label: "Evaluations",
    title: "Evaluation runs",
    intro: "Track retrieval and answer quality against curated questions.",
  },
  roadmap: {
    label: "Quality roadmap",
    title: "Quality roadmap",
    intro: "Prioritize improvements against observed quality gaps.",
  },
  "api-generator": {
    label: "API generator",
    title: "API generator",
    intro: "Turn a Swagger / OpenAPI document into typed client or server code.",
  },
  documents: {
    label: "Documents",
    title: "Documents",
    intro: "Upload documents and review connectors and the corpus.",
  },
  "index-health": {
    label: "Index health",
    title: "Index health",
    intro: "Versions, encoders, workers, cache and drift.",
  },
  access: {
    label: "Access policies",
    title: "Access policies",
    intro: "ACL groups, guard layers and red-team results.",
  },
  traces: {
    label: "Traces",
    title: "Traces",
    intro: "Per-request routing, faithfulness, tokens and cost.",
  },
  settings: {
    label: "Settings",
    title: "Pipeline settings",
    intro: "Retrieval, freshness, cost and identity configuration.",
  },
  docs: {
    label: "Docs",
    title: "Architecture docs",
    intro: "The two-lane reference architecture and milestone 3 scope.",
  },
};

const starterQuestions = [
  "How long do you retain customer data after a contract ends?",
  "What can workspace admins change?",
  "How do I update a member’s role?",
];

const sourceIcon: Record<string, string> = {
  policy: "POL",
  guide: "GUIDE",
  reference: "REF",
};

function AppMark() {
  return (
    <div
      className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"
      aria-hidden="true"
    >
      <Network className="size-[17px]" strokeWidth={2.2} />
    </div>
  );
}

function NavButton({
  label,
  icon: Icon,
  active,
  onClick,
  count,
}: {
  label: string;
  icon: typeof Workflow;
  active?: boolean;
  onClick: () => void;
  count?: string;
}) {
  return (
    <Button
      variant="ghost"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`h-9 w-full justify-start gap-2.5 px-2.5 text-[13px] ${active ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-muted-foreground hover:text-foreground"}`}
    >
      <Icon className="size-4 shrink-0" strokeWidth={1.8} />
      <span className="truncate">{label}</span>
      {count ? (
        <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">{count}</span>
      ) : null}
    </Button>
  );
}

function MetricTile({
  metric,
  compact = false,
}: {
  metric: (typeof evaluationMetrics)[number];
  compact?: boolean;
}) {
  return (
    <div
      className={`min-w-0 border-l border-border pl-4 first:border-0 first:pl-0 ${compact ? "py-0" : "py-1"}`}
    >
      <p className="text-[11px] font-medium text-muted-foreground">{metric.label}</p>
      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="text-[22px] font-semibold leading-none tracking-normal text-foreground">
          {metric.current}
        </span>
        <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
          <ArrowUpRight className="size-3" />
          {metric.delta}
        </span>
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">vs {metric.previous} last run</p>
    </div>
  );
}

function StageRow({
  stage,
  index,
  selected,
  onClick,
}: {
  stage: PipelineStage;
  index: number;
  selected: boolean;
  onClick: () => void;
}) {
  const dotTone =
    stage.state === "attention"
      ? "bg-amber-500"
      : stage.state === "idle"
        ? "bg-muted-foreground/40"
        : "bg-emerald-600";
  const boxTone =
    stage.color === "violet"
      ? "stage-violet"
      : stage.color === "mint"
        ? "stage-mint"
        : "stage-neutral";
  return (
    <div className="relative flex min-w-0 items-stretch gap-3">
      <div className="relative flex w-5 shrink-0 justify-center">
        {index < 6 ? <span className="absolute bottom-[-12px] top-[25px] w-px bg-border" /> : null}
        <span
          className={`relative mt-[15px] size-2 rounded-full ring-4 ring-background ${dotTone}`}
        />
      </div>
      <button
        type="button"
        onClick={onClick}
        className={`group flex min-h-[58px] min-w-0 flex-1 items-center justify-between gap-3 border px-3.5 text-left transition-colors ${selected ? "border-foreground/30 bg-accent/70" : "border-border/70 bg-background hover:border-border hover:bg-muted/50"}`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span
            className={`hidden size-7 shrink-0 items-center justify-center rounded-md sm:flex ${boxTone}`}
          >
            {stage.id === "rewrite" ? (
              <BrainCircuit className="size-3.5" />
            ) : stage.id === "bm25" ? (
              <Search className="size-3.5" />
            ) : stage.id === "vector" ? (
              <Database className="size-3.5" />
            ) : stage.id === "fusion" ? (
              <GitBranch className="size-3.5" />
            ) : stage.id === "rerank" ? (
              <Layers3 className="size-3.5" />
            ) : stage.id === "gate" ? (
              <ShieldCheck className="size-3.5" />
            ) : (
              <Sparkles className="size-3.5" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-medium text-foreground">
              {stage.label}
            </span>
            <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">
              {stage.detail}
            </span>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-[10px] tabular-nums text-muted-foreground">
          {stage.latency > 0 ? `${stage.latency}ms` : "—"}
          <span className={`size-1.5 rounded-full ${dotTone}`} />
        </span>
      </button>
    </div>
  );
}

function EvidenceRow({ source, number }: { source: DemoTrace["sources"][number]; number: number }) {
  return (
    <article className="border-t border-border py-3.5 first:border-0 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-[8px] font-semibold text-muted-foreground">
            {sourceIcon[source.kind]}
          </span>
          <div className="min-w-0">
            <h4 className="truncate text-[12px] font-medium text-foreground">{source.title}</h4>
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              {source.id} <span className="px-1">·</span> {source.section}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <span className="block text-[12px] font-semibold tabular-nums text-foreground">
            {source.score.toFixed(2)}
          </span>
          <span className="text-[9px] text-muted-foreground">rank {number + 1}</span>
        </div>
      </div>
      <p className="ml-[38px] mt-2 text-[11px] leading-[1.65] text-muted-foreground">
        “{source.excerpt}”
      </p>
    </article>
  );
}

function TraceView({
  trace,
  selectedStage,
  onSelectStage,
}: {
  trace: DemoTrace;
  selectedStage: string;
  onSelectStage: (id: string) => void;
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(390px,0.9fr)_minmax(400px,1.1fr)]">
      <section className="min-w-0" aria-label="Retrieval trace">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[13px] font-semibold text-foreground">Retrieval trace</h2>
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              Request <span className="font-mono">trc_9f2a…b41c</span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/20 bg-emerald-700/5 px-2 py-1 text-[10px] font-medium text-emerald-800 dark:text-emerald-300">
            <span className="size-1.5 rounded-full bg-emerald-600" />
            {trace.answerable ? "Grounded" : "Abstained"}
          </span>
        </div>
        <div className="space-y-3">
          <div className="relative pl-0">
            <div className="absolute -left-[1px] top-2 size-2 rounded-full bg-foreground ring-4 ring-background" />
            <div className="ml-5 border border-border bg-muted/35 px-3.5 py-2.5">
              <div className="mb-1 text-[9px] font-semibold uppercase text-muted-foreground">
                Input query
              </div>
              <p className="text-[11px] leading-[1.55] text-foreground">{trace.query}</p>
            </div>
          </div>
          <div className="ml-5 border border-dashed border-violet-400/45 bg-violet-500/[0.035] px-3.5 py-2.5 dark:border-violet-300/25">
            <div className="mb-1 flex items-center gap-1.5 text-[9px] font-semibold uppercase text-violet-700 dark:text-violet-300">
              <BrainCircuit className="size-3" />
              Rewritten query
            </div>
            <p className="text-[11px] leading-[1.55] text-foreground">{trace.rewritten}</p>
          </div>
        </div>
        <div className="mt-4 rounded-sm border border-dashed border-border p-3.5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-[9px] font-semibold uppercase text-muted-foreground">
              Hybrid retrieval
            </span>
            <span className="text-[9px] text-muted-foreground">parallel index search</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="min-w-0 border border-violet-400/40 bg-violet-500/[0.045] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-violet-800 dark:text-violet-300">
                <Search className="size-3" />
                BM25
              </div>
              <p className="mt-1 text-[9px] text-muted-foreground">Keyword · 50 candidates</p>
            </div>
            <div className="min-w-0 border border-violet-400/40 bg-violet-500/[0.045] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-violet-800 dark:text-violet-300">
                <Database className="size-3" />
                Vector
              </div>
              <p className="mt-1 text-[9px] text-muted-foreground">Semantic · 50 candidates</p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-center gap-2 border-t border-dashed border-border pt-2.5 text-[10px] text-muted-foreground">
            <GitBranch className="size-3.5" />
            Reciprocal rank fusion <span className="font-mono">k=60</span>
            <ArrowDownRight className="size-3" />
          </div>
        </div>
        <div className="mt-3 space-y-3">
          {trace.stages.slice(4).map((stage, index) => (
            <StageRow
              key={stage.id}
              stage={stage}
              index={index + 4}
              selected={selectedStage === stage.id}
              onClick={() => onSelectStage(stage.id)}
            />
          ))}
        </div>
      </section>

      <section
        className="min-w-0 border-t border-border pt-4 xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0"
        aria-label="Answer and evidence"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[13px] font-semibold text-foreground">Answer & evidence</h2>
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              {trace.sources.length} retrieved passages · {trace.tokens} tokens
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            aria-label="Copy answer"
            className="h-7 gap-1.5 px-2 text-[10px]"
            onClick={() => void navigator.clipboard?.writeText(trace.answer)}
          >
            <FileText className="size-3" />
            Copy
          </Button>
        </div>
        <div
          className={`mt-3 border-l-2 px-4 py-3 ${trace.answerable ? "border-emerald-700 bg-emerald-700/[0.035]" : "border-amber-500 bg-amber-500/[0.045]"}`}
        >
          <div
            className={`mb-2 flex items-center gap-1.5 text-[9px] font-semibold uppercase ${trace.answerable ? "text-emerald-800 dark:text-emerald-300" : "text-amber-800 dark:text-amber-300"}`}
          >
            {trace.answerable ? (
              <BadgeCheck className="size-3" />
            ) : (
              <CircleHelp className="size-3" />
            )}
            {trace.answerable ? "Cited response" : "Quality gate abstention"}
          </div>
          <p className="text-[12px] leading-[1.75] text-foreground">
            {trace.answer.split(/(\*\*.*?\*\*)/g).map((part, index) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={index} className="font-semibold">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                part
              ),
            )}
          </p>
          {trace.answerable ? (
            <p className="mt-2 text-[10px] text-muted-foreground">
              Sources [1] and [2] <span className="px-1">·</span>{" "}
              <span className="text-emerald-800 dark:text-emerald-300">All claims supported</span>
            </p>
          ) : null}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <h3 className="text-[11px] font-semibold text-foreground">Retrieved passages</h3>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground"
          >
            Source policy <ChevronDown className="size-3" />
          </button>
        </div>
        {trace.sources.length > 0 ? (
          <div className="mt-3">
            {trace.sources.map((source, index) => (
              <EvidenceRow key={source.id} source={source} number={index} />
            ))}
          </div>
        ) : (
          <div className="mt-3 border border-dashed border-border px-4 py-6 text-center">
            <CircleHelp className="mx-auto size-5 text-muted-foreground" />
            <p className="mt-2 text-[11px] font-medium text-foreground">
              No supporting passages found
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              The answer was stopped before generation.
            </p>
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-3 text-[10px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="size-3" />
            {trace.latency}ms total
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Gauge className="size-3" />
            Quality gate {trace.answerable ? "0.93 · passed" : "0.21 · below threshold"}
          </span>
        </div>
      </section>
    </div>
  );
}

function EvaluationView() {
  return (
    <div className="space-y-6">
      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold">Retrieval quality</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Sample golden set · baseline vs. candidate
            </p>
          </div>
          <span className="text-[10px] text-muted-foreground">248 questions</span>
        </div>
        <div className="grid grid-cols-2 gap-y-5 border-y border-border py-4 sm:grid-cols-4 sm:gap-y-0">
          {evaluationMetrics.map((metric) => (
            <MetricTile key={metric.key} metric={metric} />
          ))}
        </div>
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold">Offline evaluation runs</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Quality gates stop regressions before release.
            </p>
          </div>
          <Button variant="default" size="sm" className="h-8 gap-1.5 px-3 text-[11px]">
            <FlaskConical className="size-3.5" />
            Run evaluation
          </Button>
        </div>
        <div className="overflow-x-auto border-y border-border">
          <table className="w-full min-w-[560px] text-left text-[11px]">
            <thead>
              <tr className="border-b border-border text-[10px] text-muted-foreground">
                <th className="py-2.5 font-medium">Evaluation set</th>
                <th className="py-2.5 font-medium">Cases</th>
                <th className="py-2.5 font-medium">Score</th>
                <th className="py-2.5 font-medium">Gate</th>
                <th className="py-2.5 text-right font-medium">Last run</th>
              </tr>
            </thead>
            <tbody>
              {recentEvaluations.map((run) => (
                <tr key={run.name} className="border-b border-border/70 last:border-0">
                  <td className="py-3 font-medium text-foreground">{run.name}</td>
                  <td className="py-3 tabular-nums text-muted-foreground">{run.cases}</td>
                  <td className="py-3 font-semibold tabular-nums text-foreground">{run.score}</td>
                  <td className="py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 ${run.state === "Passed" ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${run.state === "Passed" ? "bg-emerald-600" : "bg-amber-500"}`}
                      />
                      {run.state}
                    </span>
                  </td>
                  <td className="py-3 text-right text-muted-foreground">{run.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="border-b border-border pb-5">
        <div className="mb-3">
          <h2 className="text-[14px] font-semibold">Regression gate</h2>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Candidate changes compared against the sample baseline.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "Recall@5 floor", value: "≥ 0.88", state: "Met", fill: "w-[92%]" },
            { label: "Faithfulness floor", value: "≥ 0.90", state: "Met", fill: "w-[96%]" },
            { label: "Unsupported claims", value: "0 tolerated", state: "Met", fill: "w-[100%]" },
          ].map((gate) => (
            <div key={gate.label} className="border border-border px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-foreground">{gate.label}</span>
                <Check className="size-3.5 text-emerald-700 dark:text-emerald-400" />
              </div>
              <div className="mt-2.5 h-1 bg-muted">
                <div className={`h-full bg-emerald-700/70 ${gate.fill}`} />
              </div>
              <div className="mt-2 flex justify-between text-[9px] text-muted-foreground">
                <span>{gate.value}</span>
                <span>{gate.state}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function RoadmapView() {
  return (
    <div className="space-y-5">
      <section>
        <div className="mb-3">
          <h2 className="text-[14px] font-semibold">Quality roadmap</h2>
          <p className="mt-1 text-[11px] text-muted-foreground">
            A measured path to more reliable retrieval.
          </p>
        </div>
        <div className="border-y border-border">
          {roadmapPhases.map((phase) => (
            <article
              key={phase.number}
              className="grid grid-cols-[32px_minmax(0,1fr)_64px] items-start gap-3 border-b border-border py-4 last:border-0 sm:grid-cols-[40px_minmax(0,1fr)_88px]"
            >
              <span className="font-mono text-[11px] text-muted-foreground">{phase.number}</span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h3 className="text-[12px] font-semibold text-foreground">{phase.name}</h3>
                  <span
                    className={`text-[9px] ${phase.status === "Active" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}`}
                  >
                    {phase.status}
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">{phase.detail}</p>
                <div className="mt-2.5 h-1 max-w-sm bg-muted">
                  <div
                    className={`h-full ${phase.status === "Active" ? "bg-emerald-700" : "bg-primary/40"}`}
                    style={{ width: `${phase.progress}%` }}
                  />
                </div>
              </div>
              <span className="text-right text-[10px] tabular-nums text-muted-foreground">
                {phase.progress}%
              </span>
            </article>
          ))}
        </div>
      </section>
      <section className="border-b border-border pb-5">
        <div className="mb-3">
          <h2 className="text-[14px] font-semibold">Proposed improvements</h2>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Prioritized by expected retrieval-quality impact.
          </p>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {[
            {
              icon: BrainCircuit,
              title: "Contextual chunk enrichment",
              body: "Add document context before embedding; measure failed retrievals on the golden set.",
              tag: "High impact",
            },
            {
              icon: Layers3,
              title: "Structure-aware parent retrieval",
              body: "Keep heading and table structure; return the parent section for precise evidence.",
              tag: "High impact",
            },
            {
              icon: ShieldCheck,
              title: "Sufficiency & claim checks",
              body: "Abstain when evidence is thin; verify sentence-level citations against source spans.",
              tag: "Trust",
            },
            {
              icon: Activity,
              title: "Shadow rollout & drift",
              body: "Compare candidate retrievals without serving them; trace freshness and query drift.",
              tag: "Operations",
            },
          ].map((item) => (
            <article key={item.title} className="flex gap-3 border border-border p-3.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
                <item.icon className="size-4 text-foreground" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h3 className="text-[11px] font-semibold text-foreground">{item.title}</h3>
                  <span className="text-[9px] text-muted-foreground">{item.tag}</span>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export function RagStudio() {
  const [view, setView] = useState<View>("query-lab");
  const [trace, setTrace] = useState(initialTrace);
  const [query, setQuery] = useState("");
  const [running, setRunning] = useState(false);
  const [queryError, setQueryError] = useState("");
  const [selectedStage, setSelectedStage] = useState("gate");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const executeQuery = useServerFn(runRagQuery);
  const [uploads, setUploads] = useState<CorpusDocument[]>([]);
  const go = (next: View) => {
    setView(next);
    setSidebarOpen(false);
  };

  const runQuery = async (value: string) => {
    const nextQuery = value.trim();
    if (!nextQuery || running) return;
    if (nextQuery.length > 600) {
      setQueryError("Keep the question under 600 characters.");
      return;
    }
    setRunning(true);
    setQueryError("");
    setQuery(nextQuery);
    try {
      const nextTrace = await executeQuery({ data: { query: nextQuery } });
      setTrace(nextTrace);
      setSelectedStage(nextTrace.answerable ? "gate" : "gate");
    } catch {
      setQueryError("The sample query could not be completed. Please try again.");
    } finally {
      setRunning(false);
    }
  };

  const activeTabLabel = viewMeta[view].label;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-background/70 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[238px] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-[58px] items-center gap-2.5 border-b border-sidebar-border px-4">
          <AppMark />
          <span className="text-[13px] font-semibold tracking-normal">
            vector<span className="font-normal text-muted-foreground">/</span>works
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close navigation"
            className="ml-auto size-7 md:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="size-4" />
          </Button>
        </div>
        <div className="px-3 pt-4">
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md border border-sidebar-border px-2.5 py-2 text-left hover:bg-sidebar-accent"
          >
            <span className="flex size-6 items-center justify-center rounded bg-muted">
              <Command className="size-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[11px] font-medium">Northstar AI</span>
              <span className="block truncate text-[9px] text-muted-foreground">
                Sample workspace
              </span>
            </span>
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </button>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pt-5" aria-label="Main navigation">
          <div>
            <p className="mb-1.5 px-2.5 text-[9px] font-semibold uppercase text-muted-foreground">
              Workspace
            </p>
            <div className="space-y-0.5">
              <NavButton
                label="Query lab"
                icon={Search}
                active={view === "query-lab"}
                onClick={() => {
                  setView("query-lab");
                  setSidebarOpen(false);
                }}
              />
              <NavButton
                label="Evaluations"
                icon={FlaskConical}
                active={view === "evaluation"}
                onClick={() => {
                  setView("evaluation");
                  setSidebarOpen(false);
                }}
                count="3"
              />
              <NavButton
                label="Quality roadmap"
                icon={GitBranch}
                active={view === "roadmap"}
                onClick={() => go("roadmap")}
              />
              <NavButton
                label="API generator"
                icon={Code2}
                active={view === "api-generator"}
                onClick={() => go("api-generator")}
              />
            </div>
          </div>
          <div>
            <p className="mb-1.5 px-2.5 text-[9px] font-semibold uppercase text-muted-foreground">
              Knowledge
            </p>
            <div className="space-y-0.5">
              <NavButton
                label="Documents"
                active={view === "documents"}
                icon={FileText}
                onClick={() => go("documents")}
                count={String(1248 + uploads.length)}
              />
              <NavButton
                label="Index health"
                active={view === "index-health"}
                icon={Database}
                onClick={() => go("index-health")}
              />
              <NavButton
                label="Access policies"
                active={view === "access"}
                icon={LockKeyhole}
                onClick={() => go("access")}
              />
            </div>
          </div>
          <div>
            <p className="mb-1.5 px-2.5 text-[9px] font-semibold uppercase text-muted-foreground">
              System
            </p>
            <div className="space-y-0.5">
              <NavButton
                label="Traces"
                active={view === "traces"}
                icon={Activity}
                onClick={() => go("traces")}
                count="12"
              />
              <NavButton
                label="Settings"
                icon={Settings2}
                active={view === "settings"}
                onClick={() => go("settings")}
              />
            </div>
          </div>
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-2.5 rounded-md px-2 py-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-[9px] font-semibold text-primary">
              NS
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[10px] font-medium">Northstar team</span>
              <span className="block truncate text-[9px] text-muted-foreground">
                Enterprise plan
              </span>
            </span>
            <Settings2 className="size-3.5 text-muted-foreground" />
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[58px] items-center justify-between gap-3 border-b border-border bg-background/95 px-3 backdrop-blur sm:px-5 lg:px-7">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open navigation"
              className="size-8 shrink-0 md:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <PanelLeftOpen className="size-4" />
            </Button>
            <div className="hidden items-center gap-2 text-[11px] text-muted-foreground sm:flex">
              <button
                type="button"
                className="hover:text-foreground"
                onClick={() => go("query-lab")}
              >
                Northstar AI
              </button>
              <span className="text-border">/</span>
              <span className="text-foreground">{activeTabLabel}</span>
            </div>
            <span className="truncate text-[12px] font-semibold sm:hidden">{activeTabLabel}</span>
            <span className="hidden h-4 w-px bg-border sm:block" />
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-700/[0.06] px-2 py-1 text-[9px] font-medium text-emerald-800 dark:text-emerald-300 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-emerald-600" />
              Sample
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button
              variant="outline"
              size="sm"
              className="hidden h-8 gap-1.5 px-2.5 text-[10px] sm:inline-flex"
              onClick={() => go("docs")}
            >
              <BookOpen className="size-3.5" />
              Docs
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Help"
              className="size-8"
              onClick={() => go("docs")}
            >
              <CircleHelp className="size-4" />
            </Button>
            <span className="ml-1 flex size-7 items-center justify-center rounded-full bg-primary/10 text-[9px] font-semibold text-primary">
              NS
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 pb-8 pt-5 sm:px-5 sm:pt-6 lg:px-8">
          <section className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <h1 className="text-[21px] font-semibold tracking-normal text-foreground">
                  RAG control room
                </h1>
                <span className="rounded-sm border border-border px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">
                  v2.4.1
                </span>
              </div>
              <p className="max-w-2xl text-[11px] leading-relaxed text-muted-foreground">
                Inspect retrieval quality, trace evidence, and validate changes against your golden
                set.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 px-2.5 text-[10px]"
                onClick={() => go("documents")}
              >
                <Upload className="size-3.5" />
                <span className="hidden sm:inline">Add documents</span>
                <span className="sm:hidden">Add</span>
              </Button>
              <Button
                variant="default"
                size="sm"
                className="h-8 gap-1.5 px-2.5 text-[10px]"
                onClick={() => go("settings")}
              >
                <Workflow className="size-3.5" />
                <span className="hidden sm:inline">Pipeline settings</span>
                <span className="sm:hidden">Settings</span>
              </Button>
            </div>
          </section>

          <section
            className="grid grid-cols-2 gap-y-4 border-b border-border py-4 sm:grid-cols-4 sm:gap-y-0"
            aria-label="Retrieval metrics"
          >
            {evaluationMetrics.map((metric) => (
              <MetricTile key={metric.key} metric={metric} />
            ))}
          </section>

          <section className="pt-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[14px] font-semibold">{viewMeta[view].title}</h2>
                  <span className="hidden items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-[9px] text-muted-foreground sm:inline-flex">
                    <span className="size-1 rounded-full bg-emerald-600" />
                    Sample index
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">{viewMeta[view].intro}</p>
              </div>
              {view === "query-lab" ? (
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-emerald-600" />
                    Healthy
                  </span>
                  <span className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline">p95 842ms</span>
                </div>
              ) : null}
            </div>

            {view === "query-lab" ? (
              <>
                <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px] text-muted-foreground">
                  <span className="rounded-sm border border-border px-1.5 py-0.5 font-medium">
                    SAMPLE CORPUS
                  </span>
                  <span>Simulated retrieval trace · production documents are not connected</span>
                </div>
                <div className="border border-border bg-background">
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      runQuery(query);
                    }}
                    className="flex items-end gap-2 p-2.5 sm:gap-3 sm:p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor="rag-query"
                        className="mb-1.5 block pl-1 text-[9px] font-medium text-muted-foreground"
                      >
                        Ask the knowledge base
                      </label>
                      <input
                        id="rag-query"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Ask a question about your indexed documents…"
                        className="h-9 w-full border-0 bg-transparent px-1 text-[12px] text-foreground outline-none placeholder:text-muted-foreground/75 focus:ring-0"
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={running || !query.trim()}
                      className="h-9 shrink-0 gap-1.5 px-3 text-[10px]"
                    >
                      {running ? (
                        <LoaderCircle className="size-3.5 animate-spin" />
                      ) : (
                        <Search className="size-3.5" />
                      )}
                      <span className="hidden sm:inline">Run query</span>
                      <span className="sm:hidden">Run</span>
                    </Button>
                  </form>
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-border bg-muted/20 px-3 py-2">
                    <span className="mr-1 text-[9px] text-muted-foreground">Try</span>
                    {starterQuestions.map((question, index) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() => runQuery(question)}
                        disabled={running}
                        className={`max-w-full truncate border border-border/80 bg-background px-2 py-1 text-[9px] text-muted-foreground hover:border-foreground/30 hover:text-foreground ${index > 0 ? "hidden md:block" : ""}`}
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
                {queryError ? (
                  <p role="alert" className="mt-2 text-[11px] text-destructive">
                    {queryError}
                  </p>
                ) : null}
                <div className="mt-5 grid min-w-0 grid-cols-1 items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_258px]">
                  <TraceView
                    trace={trace}
                    selectedStage={selectedStage}
                    onSelectStage={setSelectedStage}
                  />
                  <aside className="min-w-0 border-t border-border pt-4 2xl:border-l 2xl:border-t-0 2xl:pl-4 2xl:pt-0">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-[12px] font-semibold">Pipeline</h2>
                        <p className="mt-0.5 text-[9px] text-muted-foreground">
                          Sample · hybrid-v2
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Collapse pipeline details"
                        className="size-7"
                      >
                        <PanelLeftClose className="size-3.5" />
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {trace.stages.map((stage, index) => (
                        <StageRow
                          key={stage.id}
                          stage={stage}
                          index={index}
                          selected={selectedStage === stage.id}
                          onClick={() => setSelectedStage(stage.id)}
                        />
                      ))}
                    </div>
                    <div className="mt-4 border border-border p-3">
                      <div className="flex items-center gap-2">
                        <span className="flex size-7 items-center justify-center rounded-md bg-muted">
                          <Database className="size-3.5" />
                        </span>
                        <div>
                          <p className="text-[10px] font-medium">Knowledge index</p>
                          <p className="text-[9px] text-muted-foreground">1,248 docs · synced</p>
                        </div>
                        <Check className="ml-auto size-3.5 text-emerald-700 dark:text-emerald-400" />
                      </div>
                      <div className="mt-3 border-t border-border pt-2.5">
                        <div className="flex justify-between text-[9px] text-muted-foreground">
                          <span>Embedding model</span>
                          <span className="font-medium text-foreground">
                            text-embedding-3-large
                          </span>
                        </div>
                        <div className="mt-1.5 flex justify-between text-[9px] text-muted-foreground">
                          <span>Last indexed</span>
                          <span>Today, 09:41</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 border border-emerald-700/20 bg-emerald-700/[0.035] p-3">
                      <div className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-800 dark:text-emerald-300">
                        <ShieldCheck className="size-3.5" />
                        Quality gate passed
                      </div>
                      <p className="mt-1 text-[9px] leading-relaxed text-muted-foreground">
                        Evidence coverage 0.93 · citation checks enabled
                      </p>
                    </div>
                    <div className="mt-4 border-t border-border pt-3">
                      <div className="flex items-center gap-1.5 text-[10px] font-medium text-foreground">
                        <FlaskConical className="size-3.5 text-muted-foreground" />
                        Recent evaluations
                      </div>
                      <div className="mt-2.5 space-y-2.5">
                        {recentEvaluations.slice(0, 2).map((run) => (
                          <div key={run.name} className="flex items-center justify-between gap-2">
                            <span className="truncate text-[9px] text-muted-foreground">
                              {run.name}
                            </span>
                            <span className="shrink-0 text-[9px] font-medium text-emerald-700 dark:text-emerald-400">
                              {run.score}
                            </span>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => go("evaluation")}
                        className="mt-3 inline-flex items-center gap-1 text-[9px] font-medium text-foreground hover:underline"
                      >
                        View all runs <ArrowRight className="size-3" />
                      </button>
                    </div>
                  </aside>
                </div>
              </>
            ) : view === "evaluation" ? (
              <EvaluationView />
            ) : view === "roadmap" ? (
              <RoadmapView />
            ) : view === "api-generator" ? (
              <ApiGeneratorView />
            ) : view === "documents" ? (
              <DocumentsView uploads={uploads} onUpload={(d) => setUploads((p) => [...d, ...p])} />
            ) : view === "index-health" ? (
              <IndexHealthView />
            ) : view === "access" ? (
              <AccessPoliciesView />
            ) : view === "traces" ? (
              <TracesView />
            ) : view === "settings" ? (
              <SettingsView />
            ) : (
              <DocsView />
            )}
          </section>

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-border py-3 text-[9px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <LockKeyhole className="size-3" />
              Document permissions enforced at retrieval
            </span>
            <span>
              Trace sample <span className="font-mono">trc_9f2a…b41c</span>{" "}
              <span className="px-1">·</span> 18 Oct 2025, 14:32 UTC
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
