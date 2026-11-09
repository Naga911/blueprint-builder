<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

## Application architecture

- Keep the product as a TanStack Start application with route files under `src/routes/`; this preserves the repository's supported SSR and routing toolchain.
- Keep the RAG studio UI in `src/components/`, its typed app-side calls in `*.functions.ts`, and deterministic sample pipeline logic in client-safe `src/lib/` modules; this keeps the demo inspectable without implying live production retrieval.
- Keep query input limits in a shared client-safe schema used by both the server function and its validation tests, so the callable contract stays consistent.
- Keep the reference studio's uploads and generated API clients local and visibly marked as demos until real indexing, storage and API-generation services are connected; this avoids implying live production effects.
- Keep the OpenAPI parser, operation filtering and multi-language client templates in a pure client-safe library so schema handling can be tested without credentials or network calls.
