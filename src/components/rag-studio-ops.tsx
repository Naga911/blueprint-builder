import { useRef, useState } from "react";
import {
  Activity,
  Upload,
  Check,
  Database,
  FlaskConical,
  Globe,
  LockKeyhole,
  RefreshCw,
  Server,
  ShieldCheck,
  Users,
} from "lucide-react";

import {
  aclGroups,
  cacheStatus,
  changeCapture,
  connectorSources,
  corpusDocuments,
  driftStatus,
  guardLayers,
  indexEncoders,
  indexVersions,
  laneA,
  laneB,
  milestoneStatus,
  redteamStatus,
  recentTraces,
  settingGroups,
  workerFleet,
  type CorpusDocument,
} from "@/lib/rag-studio-ops-data";
import { Button } from "@/components/ui/button";

const allowedExt = ["pdf", "docx", "md", "txt", "html", "csv", "json"];
function parsingFor(ext: string) {
  if (ext === "pdf") return "PDF · columns and tables kept whole";
  if (ext === "docx") return "DOCX · heading-path context";
  if (ext === "html") return "HTML · header/footer removed";
  if (ext === "csv" || ext === "json") return "Row groups repeat the header";
  return "Text · parent-child chunks";
}

function SampleChip({ note }: { note: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px] text-muted-foreground">
      <span className="rounded-sm border border-border px-1.5 py-0.5 font-medium">SAMPLE DATA</span>
      <span>{note}</span>
    </div>
  );
}

function SectionHead({ title, intro }: { title: string; intro: string }) {
  return (
    <div className="mb-3">
      <h3 className="text-[14px] font-semibold">{title}</h3>
      <p className="mt-1 text-[11px] text-muted-foreground">{intro}</p>
    </div>
  );
}

export function DocumentsView({
  uploads,
  onUpload,
}: {
  uploads: CorpusDocument[];
  onUpload: (docs: CorpusDocument[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const accepted: CorpusDocument[] = [];
    const rejected: string[] = [];
    for (const file of Array.from(files)) {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (!allowedExt.includes(ext) || file.size > 20 * 1024 * 1024) {
        rejected.push(file.name);
        continue;
      }
      accepted.push({
        id: `UP-${String(Date.now() + accepted.length).slice(-5)}`,
        name: file.name,
        source: "Local folder",
        acl: "everyone",
        parsing: parsingFor(ext),
        chunks: Math.max(1, Math.round(file.size / 1800)),
        changed: "Just now",
        status: "Staged",
      });
    }
    if (accepted.length) onUpload(accepted);
    setMessage(
      [
        accepted.length ? `${accepted.length} document(s) staged for indexing.` : "",
        rejected.length ? `Skipped ${rejected.join(", ")} (unsupported type or over 20 MB).` : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
    if (inputRef.current) inputRef.current.value = "";
  };
  const allDocs = [...uploads, ...corpusDocuments];
  return (
    <div className="space-y-5">
      <SampleChip note="Uploads stay in this browser session; indexing is simulated." />
      <section
        className="border border-dashed border-border p-5 text-center"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFiles(e.dataTransfer.files);
        }}
      >
        <Upload className="mx-auto size-5 text-muted-foreground" />
        <p className="mt-2 text-[12px] font-medium text-foreground">Upload documents</p>
        <p className="mt-1 text-[10px] text-muted-foreground">
          Drag files here or browse · PDF, DOCX, MD, TXT, HTML, CSV, JSON · up to 20 MB each
        </p>
        <Button
          size="sm"
          className="mt-3 h-8 text-[10px]"
          onClick={() => inputRef.current?.click()}
        >
          Browse files
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          aria-label="Upload documents"
          accept={allowedExt.map((e) => `.${e}`).join(",")}
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        {message ? (
          <p role="status" className="mt-3 text-[10px] text-foreground">
            {message}
          </p>
        ) : null}
      </section>
      <section>
        <SectionHead
          title="Connectors"
          intro="Change capture is poll-and-diff: a content hash decides what gets re-done."
        />
        <div className="grid gap-2.5 sm:grid-cols-3">
          {connectorSources.map((source) => (
            <article key={source.name} className="border border-border p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
                  <Globe className="size-3.5 text-muted-foreground" />
                  {source.kind}
                </span>
                <span
                  className={`text-[9px] ${source.state === "Watching" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}`}
                >
                  {source.state}
                </span>
              </div>
              <p className="mt-2 truncate text-[11px] font-medium text-foreground">{source.name}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">{source.detail}</p>
              <p className="mt-2 text-[9px] text-muted-foreground">
                {source.changes} since last ingest
              </p>
            </article>
          ))}
        </div>
        <div className="mt-3 border border-border">
          {changeCapture.map((row, index) => (
            <div
              key={row.label}
              className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-3.5 py-2.5 ${index > 0 ? "border-t border-border" : ""}`}
            >
              <span className="text-[10px] text-muted-foreground">{row.label}</span>
              <span className="min-w-0 max-w-full text-right text-[11px] font-medium text-foreground sm:max-w-[58%]">
                {row.value}
                <span className="mt-0.5 block text-[9px] font-normal text-muted-foreground">
                  {row.note}
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <SectionHead
          title="Sample corpus"
          intro="Parsing, ACL front matter and chunk counts per document."
        />
        <div className="overflow-x-auto border-y border-border">
          <table className="w-full min-w-[680px] text-left text-[11px]">
            <thead>
              <tr className="border-b border-border text-[10px] text-muted-foreground">
                <th className="py-2.5 font-medium">Document</th>
                <th className="py-2.5 font-medium">Source</th>
                <th className="py-2.5 font-medium">Access</th>
                <th className="py-2.5 font-medium">Parsing</th>
                <th className="py-2.5 font-medium">Chunks</th>
                <th className="py-2.5 font-medium">Changed</th>
                <th className="py-2.5 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {allDocs.map((doc) => (
                <tr key={doc.id} className="border-b border-border/70 last:border-0">
                  <td className="py-3">
                    <span className="font-medium text-foreground">{doc.name}</span>
                    <span className="mt-0.5 block text-[9px] text-muted-foreground">{doc.id}</span>
                  </td>
                  <td className="py-3 text-muted-foreground">{doc.source}</td>
                  <td className="py-3 font-mono text-[10px] text-muted-foreground">{doc.acl}</td>
                  <td className="py-3 text-muted-foreground">{doc.parsing}</td>
                  <td className="py-3 tabular-nums text-muted-foreground">{doc.chunks}</td>
                  <td className="py-3 text-muted-foreground">{doc.changed}</td>
                  <td className="py-3 text-right">
                    <span
                      className={`inline-flex items-center gap-1.5 ${doc.status === "Indexed" ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${doc.status === "Indexed" ? "bg-emerald-600" : "bg-amber-500"}`}
                      />
                      {doc.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function IndexHealthView() {
  return (
    <div className="space-y-5">
      <SampleChip note="Versions, workers and cache numbers are demo fixtures." />
      <section>
        <SectionHead
          title="Index versions"
          intro="Staged builds are scored by the eval gate before an atomic switch; rollback stays one click away."
        />
        <div className="border-y border-border">
          {indexVersions.map((version, index) => (
            <div
              key={version.version}
              className={`grid gap-x-4 gap-y-1 px-3.5 py-3 sm:grid-cols-[72px_88px_minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center ${index > 0 ? "border-t border-border" : ""}`}
            >
              <span className="font-mono text-[12px] font-semibold text-foreground">
                {version.version}
              </span>
              <span
                className={`text-[10px] font-medium ${version.state === "Active" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}`}
              >
                {version.state}
              </span>
              <span className="text-[11px] text-foreground">{version.score}</span>
              <span className="text-[10px] text-muted-foreground">{version.action}</span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <SectionHead
          title="Encoders"
          intro="Every retriever applies the ACL filter before results leave the index."
        />
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {indexEncoders.map((encoder) => (
            <article key={encoder.name} className="border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
                  <Database className="size-3.5 text-muted-foreground" />
                  {encoder.name}
                </span>
                <Check className="size-3.5 text-emerald-700 dark:text-emerald-400" />
              </div>
              <p className="mt-1.5 text-[10px] text-muted-foreground">{encoder.detail}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="grid gap-3 lg:grid-cols-2">
        <div className="border border-border p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
            <Server className="size-3.5 text-muted-foreground" />
            Worker fleet
          </div>
          <div className="mt-2.5 space-y-2">
            {workerFleet.map((worker) => (
              <div key={worker.name} className="flex items-baseline justify-between gap-3">
                <span className="text-[11px] font-medium text-foreground">{worker.name}</span>
                <span className="min-w-0 flex-1 text-right text-[10px] text-muted-foreground">
                  <span className="text-foreground">{worker.role}</span> · {worker.detail}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="border border-border p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
            <RefreshCw className="size-3.5 text-muted-foreground" />
            Semantic cache & drift
          </div>
          <div className="mt-2.5 space-y-2 text-[10px] text-muted-foreground">
            <p>
              <span className="text-foreground">Exact cache</span> · {cacheStatus.exact}
            </p>
            <p>
              <span className="text-foreground">Semantic cache</span> · {cacheStatus.semantic}
            </p>
            <p>{cacheStatus.scope}</p>
            <p className="border-t border-border pt-2">
              <span className="text-foreground">Last drift check</span> · {driftStatus.lastCheck} —{" "}
              {driftStatus.result}
            </p>
            <p>{driftStatus.policy}</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function AccessPoliciesView() {
  return (
    <div className="space-y-5">
      <SampleChip note="Groups and guard results are demo fixtures." />
      <section>
        <SectionHead
          title="ACL groups"
          intro="Identity comes from a verified JWT; groups are enforced inside every retriever, not in the prompt."
        />
        <div className="overflow-x-auto border-y border-border">
          <table className="w-full min-w-[560px] text-left text-[11px]">
            <thead>
              <tr className="border-b border-border text-[10px] text-muted-foreground">
                <th className="py-2.5 font-medium">Group</th>
                <th className="py-2.5 font-medium">Documents</th>
                <th className="py-2.5 font-medium">Enforcement</th>
              </tr>
            </thead>
            <tbody>
              {aclGroups.map((group) => (
                <tr key={group.group} className="border-b border-border/70 last:border-0">
                  <td className="py-3">
                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                      <Users className="size-3.5 text-muted-foreground" />
                      {group.group}
                    </span>
                  </td>
                  <td className="py-3 tabular-nums text-muted-foreground">{group.docs}</td>
                  <td className="py-3 text-muted-foreground">{group.rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <SectionHead
          title="Guard layers"
          intro="Defences run before, during and after generation."
        />
        <div className="border-y border-border">
          {guardLayers.map((layer) => (
            <div
              key={layer.name}
              className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border px-3.5 py-2.5 last:border-0"
            >
              <span className="inline-flex min-w-[150px] items-center gap-1.5 text-[11px] font-medium text-foreground">
                <ShieldCheck className="size-3.5 text-muted-foreground" />
                {layer.name}
              </span>
              <span className="min-w-0 flex-1 text-[10px] text-muted-foreground">
                {layer.detail}
              </span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <div className="flex items-start gap-3 border border-emerald-700/20 bg-emerald-700/[0.035] p-3.5">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <div>
            <p className="text-[11px] font-medium text-foreground">
              Red-team suite · {redteamStatus.suite}
            </p>
            <p className="mt-1 text-[10px] text-emerald-800 dark:text-emerald-300">
              {redteamStatus.lastRun}
            </p>
            <p className="mt-1.5 text-[10px] text-muted-foreground">{redteamStatus.note}</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function TracesView() {
  return (
    <div className="space-y-5">
      <SampleChip note="Request traces, tokens and costs are demo fixtures." />
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <SectionHead
            title="Recent requests"
            intro="Routing, faithfulness, cache outcome, tokens and cost per request."
          />
          <span className="text-[10px] text-muted-foreground">Last 6 · A/B variants active</span>
        </div>
        <div className="overflow-x-auto border-y border-border">
          <table className="w-full min-w-[720px] text-left text-[11px]">
            <thead>
              <tr className="border-b border-border text-[10px] text-muted-foreground">
                <th className="py-2.5 font-medium">Request</th>
                <th className="py-2.5 font-medium">Query</th>
                <th className="py-2.5 font-medium">Route</th>
                <th className="py-2.5 font-medium">Variant</th>
                <th className="py-2.5 font-medium">Faithfulness</th>
                <th className="py-2.5 font-medium">Cache</th>
                <th className="py-2.5 font-medium">Tokens</th>
                <th className="py-2.5 font-medium">Cost</th>
                <th className="py-2.5 text-right font-medium">Verdict</th>
              </tr>
            </thead>
            <tbody>
              {recentTraces.map((trace) => (
                <tr key={trace.id} className="border-b border-border/70 last:border-0">
                  <td className="py-3 font-mono text-[10px] text-muted-foreground">{trace.id}</td>
                  <td className="max-w-[220px] truncate py-3 font-medium text-foreground">
                    {trace.query}
                  </td>
                  <td className="py-3 text-muted-foreground">{trace.route}</td>
                  <td className="py-3 tabular-nums text-muted-foreground">{trace.variant}</td>
                  <td className="py-3 tabular-nums text-muted-foreground">{trace.faithfulness}</td>
                  <td className="py-3 text-muted-foreground">{trace.cache}</td>
                  <td className="py-3 tabular-nums text-muted-foreground">{trace.tokens}</td>
                  <td className="py-3 tabular-nums text-muted-foreground">{trace.cost}</td>
                  <td className="py-3 text-right">
                    <span
                      className={`inline-flex items-center gap-1.5 ${trace.verdict.startsWith("Answered") || trace.verdict.startsWith("Fixed") ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}
                    >
                      <span className="size-1.5 rounded-full bg-current" />
                      {trace.verdict}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <Activity className="size-3" />
          Answers that used SQL or web results are never served from the answer cache.
        </p>
      </section>
    </div>
  );
}

export function SettingsView() {
  return (
    <div className="space-y-5">
      <SampleChip note="Values shown here are demo fixtures; the pipeline is simulated." />
      <div className="grid gap-3 lg:grid-cols-3">
        {settingGroups.map((group) => (
          <section key={group.group} className="border border-border p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
              <LockKeyhole className="size-3.5 text-muted-foreground" />
              {group.group}
            </div>
            <div className="mt-3 space-y-3">
              {group.rows.map((row) => (
                <div
                  key={row.label}
                  className="border-t border-border pt-2.5 first:border-0 first:pt-0"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[10px] text-muted-foreground">{row.label}</span>
                    <span className="text-[11px] font-medium text-foreground">{row.value}</span>
                  </div>
                  <p className="mt-1 text-[9px] leading-relaxed text-muted-foreground">
                    {row.note}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function DocsView() {
  return (
    <div className="space-y-5">
      <SampleChip note="Architecture reference for the simulated studio · no live retrieval is connected." />
      <section>
        <SectionHead
          title="Two-lane reference architecture"
          intro="Lane A keeps the index fresh offline; lane B answers questions online with guards around every step."
        />
        <div className="grid gap-3 lg:grid-cols-2">
          {[
            { name: "Lane A · Offline ingest", steps: laneA },
            { name: "Lane B · Online answering", steps: laneB },
          ].map((lane) => (
            <article key={lane.name} className="border border-border p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
                <Database className="size-3.5 text-muted-foreground" />
                {lane.name}
              </div>
              <ol className="mt-3 space-y-2.5">
                {lane.steps.map((step, index) => (
                  <li key={step.step} className="flex gap-2.5">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-muted text-[8px] font-semibold text-muted-foreground">
                      {index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-medium text-foreground">
                        {step.step}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-muted-foreground">
                        {step.detail}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>
      <section>
        <SectionHead
          title="What this milestone adds"
          intro="Capabilities closed out against the original architecture diagram."
        />
        <div className="border-y border-border">
          {milestoneStatus.map((item, index) => (
            <div
              key={item.area}
              className={`flex flex-wrap items-baseline gap-x-4 gap-y-1 px-3.5 py-2.5 ${index > 0 ? "border-t border-border" : ""}`}
            >
              <span className="inline-flex min-w-[210px] items-center gap-1.5 text-[11px] font-medium text-foreground">
                <Check className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                {item.area}
              </span>
              <span className="min-w-0 flex-1 text-[10px] text-muted-foreground">
                {item.detail}
              </span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <div className="border border-border p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
            <ShieldCheck className="size-3.5 text-muted-foreground" />
            Verified vs. not verified
          </div>
          <p className="mt-1.5 text-[10px] leading-relaxed text-muted-foreground">
            The offline suite proves the structural defences (guards, ACL filter, quarantine,
            context escaping). It cannot prove a real model resists injection — that needs a live
            run. Anything with a real model in the loop (prompt quality, critic thresholds, SQL
            generation, judge scores, OCR quality) stays unverified in this studio.
          </p>
        </div>
      </section>
    </div>
  );
}
