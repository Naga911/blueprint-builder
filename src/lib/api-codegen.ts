import { parse as parseYaml } from "yaml";

export type CodegenLanguage = "typescript" | "python" | "go";

export type ApiOperation = {
  method: string;
  path: string;
  operationId: string;
  summary: string;
  pathParams: string[];
  hasBody: boolean;
};

export type ParsedSpec = {
  title: string;
  version: string;
  baseUrl: string;
  operations: ApiOperation[];
};

const METHODS = ["get", "post", "put", "patch", "delete"];

function toIdentifier(method: string, path: string) {
  const parts = path
    .split("/")
    .filter(Boolean)
    .map((part) => part.replace(/[{}]/g, ""))
    .map((part) => part.replace(/[^a-zA-Z0-9]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : "")))
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));
  return method.toLowerCase() + parts.join("");
}

/** Parses an OpenAPI 3 / Swagger 2 JSON document. Throws a readable error for bad input. */
export function parseSpec(text: string): ParsedSpec {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    try {
      doc = parseYaml(text);
    } catch {
      throw new Error("The file is not valid JSON or YAML. Upload an OpenAPI or Swagger document.");
    }
  }
  if (!doc || typeof doc !== "object") throw new Error("The document is empty.");
  const spec = doc as Record<string, unknown>;
  if (!spec.openapi && !spec.swagger) {
    throw new Error("No 'openapi' or 'swagger' field found — this does not look like an API schema.");
  }
  const paths = spec.paths && typeof spec.paths === "object" ? spec.paths as Record<string, unknown> : {};
  const operations: ApiOperation[] = [];
  for (const [path, rawItem] of Object.entries(paths)) {
    if (!rawItem || typeof rawItem !== "object") continue;
    const item = rawItem as Record<string, unknown>;
    for (const method of METHODS) {
      const rawOp = item[method];
      if (!rawOp || typeof rawOp !== "object") continue;
      const op = rawOp as Record<string, unknown>;
      const pathParameters = Array.isArray(item.parameters) ? item.parameters : [];
      const operationParameters = Array.isArray(op.parameters) ? op.parameters : [];
      const params = [...pathParameters, ...operationParameters].filter(
        (parameter): parameter is Record<string, unknown> => Boolean(parameter) && typeof parameter === "object",
      );
      const fromTemplate = [...path.matchAll(/\{([^}]+)\}/g)].map((m) => m[1] as string);
      const pathParams = Array.from(
        new Set([
          ...fromTemplate,
          ...params.filter((p) => p.in === "path" && typeof p.name === "string").map((p) => String(p.name)),
        ]),
      );
      operations.push({
        method: method.toUpperCase(),
        path,
        operationId:
          typeof op.operationId === "string" && /^[A-Za-z_][A-Za-z0-9_]*$/.test(op.operationId)
            ? op.operationId
            : toIdentifier(method, path),
        summary: String(op.summary ?? op.description ?? "").split("\n")[0] ?? "",
        pathParams,
        hasBody: Boolean(op.requestBody) || params.some((p) => p.in === "body"),
      });
    }
  }
  if (operations.length === 0) throw new Error("The schema has no operations under 'paths'.");
  const server =
    (Array.isArray(spec.servers) && typeof spec.servers[0] === "object" && spec.servers[0] !== null
      ? (spec.servers[0] as Record<string, unknown>).url
      : undefined) ??
    (typeof spec.host === "string"
      ? `${Array.isArray(spec.schemes) && typeof spec.schemes[0] === "string" ? spec.schemes[0] : "https"}://${spec.host}${typeof spec.basePath === "string" ? spec.basePath : ""}`
      : "");
  return {
    title: String((spec.info as Record<string, unknown> | undefined)?.title ?? "API"),
    version: String((spec.info as Record<string, unknown> | undefined)?.version ?? "1.0.0"),
    baseUrl: String(server || "https://api.example.com"),
    operations,
  };
}

const STOP = new Set(["a", "an", "the", "and", "or", "for", "to", "of", "with", "only", "all", "client", "generate", "api", "me", "please", "sdk", "code", "in", "framework"]);

/** Keeps operations whose path, id, summary or method match words in the plain-language request. */
export function filterOperations(ops: ApiOperation[], instructions: string) {
  const words = instructions
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  if (words.length === 0) return ops;
  const methodWords: Record<string, string> = { read: "GET", list: "GET", fetch: "GET", create: "POST", update: "PUT", delete: "DELETE", remove: "DELETE" };
  const matched = ops.filter((op) => {
    const hay = `${op.path} ${op.operationId} ${op.summary}`.toLowerCase();
    return words.some((w) => hay.includes(w.replace(/s$/, "")) || methodWords[w] === op.method);
  });
  return matched.length > 0 ? matched : ops;
}

function className(title: string) {
  const base = title.replace(/[^a-zA-Z0-9]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : ""));
  const name = base.charAt(0).toUpperCase() + base.slice(1);
  return /^[A-Za-z]/.test(name) ? `${name}Client` : "ApiClient";
}

function snake(name: string) {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
}

function pascal(name: string) {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function generateClient(spec: ParsedSpec, ops: ApiOperation[], language: CodegenLanguage) {
  const cls = className(spec.title);
  if (language === "typescript") {
    const methods = ops
      .map((op) => {
        const args = [...op.pathParams.map((p) => `${p}: string`), ...(op.hasBody ? ["body: unknown"] : [])];
        const url = op.path.replace(/\{([^}]+)\}/g, (_, p: string) => `\${encodeURIComponent(${p})}`);
        return `  /** ${op.method} ${op.path}${op.summary ? ` — ${op.summary}` : ""} */
  ${op.operationId}(${args.join(", ")}) {
    return this.request("${op.method}", \`${url}\`${op.hasBody ? ", body" : ""});
  }`;
      })
      .join("\n\n");
    return `// ${spec.title} v${spec.version} — generated TypeScript client
export class ${cls} {
  constructor(
    private baseUrl = "${spec.baseUrl}",
    private headers: Record<string, string> = {},
  ) {}

  private async request(method: string, path: string, body?: unknown) {
    const res = await fetch(this.baseUrl + path, {
      method,
      headers: { "content-type": "application/json", ...this.headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) throw new Error(\`\${method} \${path} failed: \${res.status}\`);
    return res.status === 204 ? null : res.json();
  }

${methods}
}
`;
  }
  if (language === "python") {
    const methods = ops
      .map((op) => {
        const params = op.pathParams.map(snake);
        const args = ["self", ...params.map((p) => `${p}: str`), ...(op.hasBody ? ["body: dict"] : [])];
        const url = op.path.replace(/\{([^}]+)\}/g, (_, p: string) => `{${snake(p)}}`);
        return `    def ${snake(op.operationId)}(${args.join(", ")}):
        """${op.method} ${op.path}${op.summary ? ` — ${op.summary}` : ""}"""
        return self._request("${op.method}", f"${url}"${op.hasBody ? ", body" : ""})`;
      })
      .join("\n\n");
    return `# ${spec.title} v${spec.version} — generated Python client
import requests


class ${cls}:
    def __init__(self, base_url: str = "${spec.baseUrl}", headers: dict | None = None):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update(headers or {})

    def _request(self, method: str, path: str, body: dict | None = None):
        res = self.session.request(method, self.base_url + path, json=body)
        res.raise_for_status()
        return None if res.status_code == 204 else res.json()

${methods}
`;
  }
  const methods = ops
    .map((op) => {
      const args = [...op.pathParams.map((p) => `${p} string`), ...(op.hasBody ? ["body any"] : [])];
      const fmt = op.path.replace(/\{[^}]+\}/g, "%s");
      const urlExpr = op.pathParams.length
        ? `fmt.Sprintf("${fmt}", ${op.pathParams.map((p) => `url.PathEscape(${p})`).join(", ")})`
        : `"${op.path}"`;
      return `// ${pascal(op.operationId)} calls ${op.method} ${op.path}${op.summary ? ` — ${op.summary}` : ""}
func (c *${cls}) ${pascal(op.operationId)}(${args.join(", ")}) (*http.Response, error) {
	return c.do("${op.method}", ${urlExpr}, ${op.hasBody ? "body" : "nil"})
}`;
    })
    .join("\n\n");
  return `// ${spec.title} v${spec.version} — generated Go client
package client

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
)

type ${cls} struct {
	BaseURL string
	HTTP    *http.Client
}

func New${cls}() *${cls} {
	return &${cls}{BaseURL: "${spec.baseUrl}", HTTP: http.DefaultClient}
}

func (c *${cls}) do(method, path string, body any) (*http.Response, error) {
	var buf bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			return nil, err
		}
	}
	req, err := http.NewRequest(method, c.BaseURL+path, &buf)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	return c.HTTP.Do(req)
}

${methods}
`;
}

export const sampleSpec = JSON.stringify(
  {
    openapi: "3.0.0",
    info: { title: "Pet Store", version: "1.0.0" },
    servers: [{ url: "https://petstore.example.com/v1" }],
    paths: {
      "/pets": {
        get: { operationId: "listPets", summary: "List all pets" },
        post: { operationId: "createPet", summary: "Create a pet", requestBody: {} },
      },
      "/pets/{petId}": {
        get: { operationId: "getPet", summary: "Get a pet by id" },
        delete: { operationId: "deletePet", summary: "Delete a pet" },
      },
      "/orders": { get: { operationId: "listOrders", summary: "List store orders" } },
    },
  },
  null,
  2,
);
