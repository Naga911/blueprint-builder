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
- Keep the RAG studio UI and representative pipeline execution in focused client-safe modules under `src/components/` and `src/lib/`; this keeps the interactive sample usable without implying external provider execution.
