import { createFileRoute } from "@tanstack/react-router";
import { RagStudio } from "@/components/rag-studio";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RAG Control Room | Vectorworks" },
      {
        name: "description",
        content:
          "Inspect retrieval traces, verify source evidence, and evaluate production RAG quality.",
      },
      { property: "og:title", content: "RAG Control Room | Vectorworks" },
      {
        property: "og:description",
        content:
          "Inspect retrieval traces, verify source evidence, and evaluate production RAG quality.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <RagStudio />;
}
