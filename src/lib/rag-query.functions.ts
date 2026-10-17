import { createServerFn } from "@tanstack/react-start";

import { ragQuerySchema } from "@/lib/rag-query-schema";
import { runDemoTrace } from "@/lib/rag-studio-data";

export const runRagQuery = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ragQuerySchema.parse(input))
  .handler(async ({ data }) => runDemoTrace(data.query));
