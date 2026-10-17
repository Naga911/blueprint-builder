import { z } from "zod";

export const ragQuerySchema = z.object({ query: z.string().trim().min(3).max(600) });
