import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { runDemoTrace } from "@/lib/rag-studio-data";

export const runRagQuery = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ query: z.string().trim().min(3).max(600) }).parse(input),
  )
  .handler(async ({ data }) => runDemoTrace(data.query));
