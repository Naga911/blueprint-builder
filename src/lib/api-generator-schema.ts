import { z } from "zod";

export const generatorLanguages = [
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Java",
  "C#",
] as const;

export const generatorFrameworks: Record<(typeof generatorLanguages)[number], string[]> = {
  TypeScript: [
    "Fetch client",
    "Axios client",
    "Express server",
    "NestJS server",
    "TanStack Query hooks",
  ],
  JavaScript: ["Fetch client", "Axios client", "Express server"],
  Python: ["httpx client", "requests client", "FastAPI server"],
  Go: ["net/http client", "Gin server"],
  Java: ["Spring Boot server", "OkHttp client"],
  "C#": ["HttpClient client", "ASP.NET Core server"],
};

export const apiGenerationSchema = z.object({
  spec: z.string().trim().min(20, "Upload or paste an OpenAPI / Swagger document.").max(200_000),
  instructions: z.string().trim().max(2000).default(""),
  language: z.enum(generatorLanguages),
  framework: z.string().trim().min(2).max(60),
});

export type ApiGenerationInput = z.infer<typeof apiGenerationSchema>;
