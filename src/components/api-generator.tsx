import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Code2, Copy, Download, FileUp, LoaderCircle, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  generatorFrameworks,
  generatorLanguages,
  type ApiGenerationInput,
} from "@/lib/api-generator-schema";
import { generateApiCode } from "@/lib/api-generator.functions";

const sampleSpec = `openapi: 3.0.0
info: { title: Pet Store, version: 1.0.0 }
paths:
  /pets:
    get:
      operationId: listPets
      responses: { "200": { description: A list of pets } }
    post:
      operationId: createPet
      requestBody:
        content:
          application/json:
            schema: { type: object, properties: { name: { type: string } } }
      responses: { "201": { description: Created } }
`;

const extFor: Record<string, string> = {
  TypeScript: "ts",
  JavaScript: "js",
  Python: "py",
  Go: "go",
  Java: "java",
  "C#": "cs",
};

export function ApiGeneratorView() {
  const generate = useServerFn(generateApiCode);
  const fileRef = useRef<HTMLInputElement>(null);
  const [spec, setSpec] = useState("");
  const [fileName, setFileName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [language, setLanguage] = useState<ApiGenerationInput["language"]>("TypeScript");
  const [framework, setFramework] = useState(generatorFrameworks.TypeScript[0]!);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 200_000) {
      setError("Spec files must be under 200 KB.");
      return;
    }
    setSpec(await file.text());
    setFileName(file.name);
    setError("");
  };

  const run = async () => {
    if (spec.trim().length < 20) {
      setError("Upload or paste an OpenAPI / Swagger document first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await generate({ data: { spec, instructions, language, framework } });
      setCode(res.code);
      setError(res.error);
    } catch {
      setError("Code generation failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    const blob = new Blob([code], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `api-${framework.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${extFor[language]}`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="min-w-0 space-y-4">
        <div>
          <h3 className="text-[14px] font-semibold">Generate API code</h3>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Upload a Swagger / OpenAPI file, describe what you need, pick a language and framework.
          </p>
        </div>
        <div className="border border-dashed border-border p-4 text-center">
          <FileUp className="mx-auto size-5 text-muted-foreground" />
          <p className="mt-2 text-[11px] font-medium text-foreground">
            {fileName || "JSON or YAML, up to 200 KB"}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-[10px]"
              onClick={() => fileRef.current?.click()}
            >
              Upload spec
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 text-[10px]"
              onClick={() => {
                setSpec(sampleSpec);
                setFileName("petstore.yaml (sample)");
              }}
            >
              Use sample
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            aria-label="Upload Swagger or OpenAPI file"
            accept=".json,.yaml,.yml,application/json,text/yaml"
            className="hidden"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </div>
        <label className="block">
          <span className="mb-1.5 block text-[10px] font-medium text-muted-foreground">
            Spec contents
          </span>
          <textarea
            value={spec}
            onChange={(e) => setSpec(e.target.value)}
            rows={7}
            placeholder="…or paste the spec here"
            className="w-full resize-y border border-border bg-background p-2.5 font-mono text-[10px] text-foreground outline-none focus:border-foreground/40"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[10px] font-medium text-muted-foreground">
            What should the code do? (plain English)
          </span>
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="e.g. Add retries with backoff, bearer auth, and Zod validation of responses"
            className="w-full resize-y border border-border bg-background p-2.5 text-[11px] text-foreground outline-none focus:border-foreground/40"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-[10px] font-medium text-muted-foreground">
              Language
            </span>
            <select
              value={language}
              onChange={(e) => {
                const next = e.target.value as ApiGenerationInput["language"];
                setLanguage(next);
                setFramework(generatorFrameworks[next][0]!);
              }}
              className="h-9 w-full border border-border bg-background px-2 text-[11px] text-foreground"
            >
              {generatorLanguages.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[10px] font-medium text-muted-foreground">
              Framework
            </span>
            <select
              value={framework}
              onChange={(e) => setFramework(e.target.value)}
              className="h-9 w-full border border-border bg-background px-2 text-[11px] text-foreground"
            >
              {generatorFrameworks[language].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
        </div>
        <Button onClick={() => void run()} disabled={busy} className="h-9 gap-1.5 text-[11px]">
          {busy ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : (
            <Sparkles className="size-3.5" />
          )}
          {busy ? "Generating…" : "Generate code"}
        </Button>
        {error ? (
          <p role="alert" className="text-[11px] text-destructive">
            {error}
          </p>
        ) : null}
      </section>
      <section className="min-w-0 border-t border-border pt-4 xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-[13px] font-semibold">
            <Code2 className="size-4" /> Generated code
          </h3>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={!code}
              className="h-7 gap-1 px-2 text-[10px]"
              onClick={() => void navigator.clipboard?.writeText(code)}
            >
              <Copy className="size-3" /> Copy
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!code}
              className="h-7 gap-1 px-2 text-[10px]"
              onClick={download}
            >
              <Download className="size-3" /> Download
            </Button>
          </div>
        </div>
        <pre className="max-h-[640px] min-h-[320px] overflow-auto border border-border bg-muted/30 p-3 font-mono text-[10px] leading-relaxed text-foreground">
          {code || (busy ? "Generating…" : "Your generated code will appear here.")}
        </pre>
      </section>
    </div>
  );
}
