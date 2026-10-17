import { createFileRoute } from "@tanstack/react-router";
import { RagStudio } from "@/components/rag-studio";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RAG Control Room | Vectorworks" },
      {
        name: "description",
        content:
          "Explore a simulated RAG retrieval trace, inspect sample source evidence, and review representative evaluation metrics.",
      },
      { property: "og:title", content: "RAG Control Room | Vectorworks" },
      {
        property: "og:description",
        content:
          "Explore a simulated RAG retrieval trace, inspect sample source evidence, and review representative evaluation metrics.",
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
