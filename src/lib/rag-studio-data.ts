export type PipelineStage = {
  id: string;
  label: string;
  detail: string;
  latency: number;
  state: "complete" | "attention" | "idle";
  color: "violet" | "mint" | "neutral";
};

export type RetrievedSource = {
  id: string;
  title: string;
  section: string;
  excerpt: string;
  score: number;
  kind: "policy" | "guide" | "reference";
};

export type DemoTrace = {
  query: string;
  rewritten: string;
  answer: string;
  answerable: boolean;
  latency: number;
  tokens: number;
  stages: PipelineStage[];
  sources: RetrievedSource[];
};

const baseStages: PipelineStage[] = [
  {
    id: "rewrite",
    label: "Query rewrite",
    detail: "Contextual expansion · 1 variant",
    latency: 84,
    state: "complete",
    color: "violet",
  },
  {
    id: "bm25",
    label: "BM25 keyword search",
    detail: "Exact terms · top 50",
    latency: 42,
    state: "complete",
    color: "violet",
  },
  {
    id: "vector",
    label: "Vector search",
    detail: "Semantic ANN · top 50",
    latency: 67,
    state: "complete",
    color: "violet",
  },
  {
    id: "fusion",
    label: "Reciprocal rank fusion",
    detail: "RRF · k = 60",
    latency: 8,
    state: "complete",
    color: "violet",
  },
  {
    id: "rerank",
    label: "Cross-encoder reranker",
    detail: "Top 50 → top 5",
    latency: 126,
    state: "complete",
    color: "violet",
  },
  {
    id: "gate",
    label: "Retrieval quality gate",
    detail: "Coverage and answerability",
    latency: 31,
    state: "complete",
    color: "mint",
  },
  {
    id: "generate",
    label: "Generate cited answer",
    detail: "Grounded response · 3 sources",
    latency: 412,
    state: "complete",
    color: "neutral",
  },
];

const policySources: RetrievedSource[] = [
  {
    id: "POL-184",
    title: "Data retention and deletion policy",
    section: "§ 4.2 · Customer content",
    excerpt:
      "Customer content is retained for the duration of an active subscription. Following termination, production content is removed within 30 days; encrypted backups expire within a further 35 days.",
    score: 0.94,
    kind: "policy",
  },
  {
    id: "SEC-092",
    title: "Secure data lifecycle standard",
    section: "§ 7 · Backup lifecycle",
    excerpt:
      "Backup media uses envelope encryption and a rolling expiration schedule. Deleted objects are not recoverable after the applicable backup retention window.",
    score: 0.87,
    kind: "reference",
  },
  {
    id: "OPS-031",
    title: "Enterprise offboarding runbook",
    section: "Step 5 · Verify deletion",
    excerpt:
      "After an enterprise workspace is closed, the operations team confirms primary-store deletion and logs the scheduled final backup purge date.",
    score: 0.78,
    kind: "guide",
  },
];

const accessSources: RetrievedSource[] = [
  {
    id: "SEC-118",
    title: "Workspace access control standard",
    section: "§ 3.1 · Role boundaries",
    excerpt:
      "Workspace administrators may invite or remove members, assign workspace roles, and review audit events. Organization-wide identity settings require an organization owner.",
    score: 0.96,
    kind: "policy",
  },
  {
    id: "GUIDE-044",
    title: "Managing team permissions",
    section: "§ 2 · Update a member",
    excerpt:
      "Open Workspace settings, select Members, then update the role from the member's action menu. Changes take effect on the next authorized request.",
    score: 0.88,
    kind: "guide",
  },
  {
    id: "AUD-016",
    title: "Access change audit events",
    section: "Event catalog · member.role.updated",
    excerpt:
      "Role changes emit an audit event with the actor, affected member, prior role, new role, and timestamp.",
    score: 0.82,
    kind: "reference",
  },
];

function formatQuestion(query: string) {
  const normalized = query.toLowerCase();
  if (
    normalized.includes("retain") ||
    normalized.includes("delete") ||
    normalized.includes("backup")
  ) {
    return {
      rewritten:
        "customer content retention period after subscription termination, including encrypted backup deletion window",
      answer:
        "After a subscription ends, customer content is removed from production within **30 days**. Encrypted backups expire within a further **35 days**, so the complete removal window is up to 65 days.",
      sources: policySources,
      answerable: true,
    };
  }
  if (
    normalized.includes("role") ||
    normalized.includes("permission") ||
    normalized.includes("admin")
  ) {
    return {
      rewritten: "workspace administrator permissions and member role change procedure",
      answer:
        "Workspace administrators can manage members, assign workspace roles, and review audit events. Organization-wide identity settings remain restricted to an organization owner.",
      sources: accessSources,
      answerable: true,
    };
  }
  if (
    normalized.includes("moon") ||
    normalized.includes("quantum") ||
    normalized.includes("weather")
  ) {
    return {
      rewritten: `${query.trim()} — answerability check against the connected knowledge base`,
      answer:
        "I couldn’t find enough evidence in the connected knowledge base to answer that reliably. The quality gate abstained rather than generating an unsupported response.",
      sources: [],
      answerable: false,
    };
  }
  return {
    rewritten: `${query.trim()} — locate the most relevant policy, guide, and reference evidence`,
    answer:
      "The retrieved documents contain a few related passages, but they do not provide enough evidence to support a precise answer. The quality gate has flagged this result for review.",
    sources: [policySources[2], accessSources[2]].filter(
      (source): source is RetrievedSource => source !== undefined,
    ),
    answerable: false,
  };
}

export function runDemoTrace(query: string): DemoTrace {
  const result = formatQuestion(query);
  const stages: PipelineStage[] = baseStages.map((stage) => ({ ...stage }));
  if (!result.answerable) {
    for (const [index, stage] of stages.entries()) {
      if (stage.id === "gate") {
        stages[index] = {
          ...stage,
          state: "attention",
          detail: "Insufficient answer coverage · abstain",
        };
      }
      if (stage.id === "generate") {
        stages[index] = {
          ...stage,
          state: "idle",
          detail: "Skipped · waiting for sufficient evidence",
          latency: 0,
        };
      }
    }
  }
  return {
    query,
    rewritten: result.rewritten,
    answer: result.answer,
    answerable: result.answerable,
    latency: stages.reduce((total, stage) => total + stage.latency, 0),
    tokens: 384 + Math.round(query.length * 1.8),
    stages,
    sources: result.sources,
  };
}

export const initialTrace = runDemoTrace(
  "How long do you retain customer data after a contract ends?",
);

export const evaluationMetrics = [
  { key: "recall", label: "Recall@5", current: "0.92", previous: "0.88", delta: "+4.5%", up: true },
  { key: "mrr", label: "MRR", current: "0.84", previous: "0.80", delta: "+5.0%", up: true },
  { key: "ndcg", label: "nDCG@10", current: "0.91", previous: "0.89", delta: "+2.2%", up: true },
  {
    key: "faithfulness",
    label: "Faithfulness",
    current: "0.96",
    previous: "0.94",
    delta: "+2.1%",
    up: true,
  },
];

export const recentEvaluations = [
  {
    name: "Golden set · production",
    cases: 248,
    score: "96.4%",
    state: "Passed",
    time: "8 min ago",
  },
  {
    name: "Retention policy sweep",
    cases: 42,
    score: "97.6%",
    state: "Passed",
    time: "1 hour ago",
  },
  { name: "Hard negatives · v2", cases: 86, score: "93.0%", state: "Review", time: "Yesterday" },
];

export const roadmapPhases = [
  {
    number: "01",
    name: "Evaluation foundation",
    detail: "Golden set · regression gate",
    status: "Active",
    progress: 76,
  },
  {
    number: "02",
    name: "Contextual retrieval",
    detail: "Chunk enrichment · parsing",
    status: "Next",
    progress: 28,
  },
  {
    number: "03",
    name: "Ranking quality",
    detail: "Embeddings · cascade reranker",
    status: "Planned",
    progress: 12,
  },
  {
    number: "04",
    name: "Trust & answerability",
    detail: "Sufficiency · citation checks",
    status: "Planned",
    progress: 8,
  },
];
