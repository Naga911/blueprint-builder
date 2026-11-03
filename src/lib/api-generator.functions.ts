import { createServerFn } from "@tanstack/react-start";

import { apiGenerationSchema } from "@/lib/api-generator-schema";

export const generateApiCode = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => apiGenerationSchema.parse(input))
  .handler(async ({ data }) => {
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) return { code: "", error: "Code generation is not configured yet." };

    const system =
      "You are an expert API engineer. Given an OpenAPI/Swagger document, generate production-quality, " +
      "typed code for the requested language and framework. Cover every operation in the spec, include " +
      "request/response types, error handling and a short usage example. Return only code in one fenced block, " +
      "with file boundaries marked by comments like `// file: src/api/client.ts`.";
    const user = `Language: ${data.language}\nFramework: ${data.framework}\nExtra instructions: ${
      data.instructions || "none"
    }\n\nSpec:\n${data.spec}`;

    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });
      if (res.status === 429) return { code: "", error: "Too many requests — try again in a minute." };
      if (res.status === 402) return { code: "", error: "AI credits are used up for this workspace." };
      if (!res.ok) {
        console.error("api generation failed", res.status, await res.text());
        return { code: "", error: "Code generation failed. Please try again." };
      }
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const raw = json.choices?.[0]?.message?.content ?? "";
      const match = raw.match(/```[\w#+-]*\n([\s\S]*?)```/);
      return { code: (match?.[1] ?? raw).trim(), error: "" };
    } catch (error) {
      console.error("api generation error", error);
      return { code: "", error: "Code generation failed. Please try again." };
    }
  });
