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
      const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
        method: "POST",
        headers: {
          "Lovable-API-Key": key,
          "X-Lovable-AIG-SDK": "fetch",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openai/gpt-6-astra",
          instructions: system,
          input: user,
          reasoning: { effort: "low" },
          store: false,
          stream: true,
        }),
      });
      if (res.status === 429)
        return { code: "", error: "Too many requests — try again in a minute." };
      if (res.status === 402)
        return { code: "", error: "AI credits are used up for this workspace." };
      if (!res.ok || !res.body) {
        console.error("api generation failed", res.status, await res.text());
        return { code: "", error: "Code generation failed. Please try again." };
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let raw = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const evt = JSON.parse(payload) as { type?: string; delta?: string };
            if (evt.type === "response.output_text.delta" && evt.delta) raw += evt.delta;
          } catch {
            // ignore partial events
          }
        }
      }
      const match = raw.match(/```[\w#+-]*\n([\s\S]*?)```/);
      const code = (match?.[1] ?? raw).trim();
      return code
        ? { code, error: "" }
        : { code: "", error: "No code was returned. Please try again." };
    } catch (error) {
      console.error("api generation error", error);
      return { code: "", error: "Code generation failed. Please try again." };
    }
  });
