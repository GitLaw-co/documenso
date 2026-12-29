# GitLaw Fork Deltas

This fork carries a set of deviations from upstream `documenso/documenso`. This
document inventories them and highlights files where upstream changes are most
likely to cause merge conflicts during the weekly `sync-upstream.yml` run.

Keeping this file up to date is the responsibility of whoever introduces a new
fork delta.

## Categories

### New fork-only files (zero upstream-sync risk)

These files do not exist upstream. Upstream-sync never touches them.

- `packages/trpc/server/admin-router/create-team-for-platform.ts` + `.types.ts`
- `packages/trpc/server/admin-router/delete-team-for-platform.ts` + `.types.ts`
- `packages/trpc/server/admin-router/create-api-token-for-platform.ts` + `.types.ts`
- `packages/trpc/server/admin-router/delete-api-token-for-platform.ts` + `.types.ts`
- `packages/trpc/server/admin-router/create-webhook-for-platform.ts` + `.types.ts`
- `packages/trpc/server/admin-router/delete-webhook-for-platform.ts` + `.types.ts`
- `packages/trpc/server/admin-router/README-admin-api.md`
- `packages/trpc/server/open-api-public.ts` — filters `/admin/*` paths out of the public OpenAPI spec.
- `packages/lib/server-only/organisation/get-organisation-with-owner-for-admin-token.ts`
- `packages/lib/server-only/team/create-team-for-platform.ts`
- `packages/lib/utils/document-time-zone.ts` + `.test.ts`: v1 document create accepts any IANA time zone luxon resolves, not only `@vvo/tzdb` names.
- `apps/remix/app/components/general/document-signing/document-signing-organisation-logo.tsx`: the sending organisation's logo on the V1 signing page: a white card for a wide logo, a plain 40px white square, with no rounding, for a square one.
- `packages/lib/utils/organisation-logo.ts` + `.test.ts`: when a logo counts as square (ratio below 1.5:1).
- `packages/prisma/migrations/20261208120000_add_external_organisation_fields/`: `DocumentMeta.externalOrganisationName` and `externalOrganisationLogoUrl`.
- `packages/lib/utils/gitlaw-saved-signature.ts` + `.test.ts`: finds the GitLaw app that sent a document, from `documentMeta.redirectUrl`, and only on the signing page's own site.
- `apps/remix/app/components/general/document-signing/gitlaw-saved-signature.tsx`: asks that GitLaw app for the signer's saved signature, prefills it, and saves the one used when the signer ticks "Save this signature for next time".
- `apps/remix/app/components/general/document-signing/gitlaw-signing-pages.tsx`: the V1 signing page and V1 embed page, wrapped in that provider and in the signing assist provider, with the signer's date fields shown as filled.
- `packages/lib/utils/gitlaw-signing-assist.ts` + `.test.ts`: which of a signer's fields GitLaw fills for them (date, name, email) and which still need the signer.
- `apps/remix/app/components/general/document-signing/gitlaw-signing-assist.tsx`: fills the signer's name and email fields when the page opens, places a signature added in the panel into the next empty signature field, and scrolls to the next empty field after each one.
- `packages/app-tests/e2e/fixtures/gitlaw-signing.ts` and `packages/app-tests/e2e/recipient/gitlaw-signing-assist.spec.ts`: the test helper for fields the page fills, and the end-to-end spec for the signing assist.

### Modified upstream files

Ordered by conflict-resolution risk during upstream sync.

#### Low risk — appends / additions only

| File | Our change | Conflict red flag |
| --- | --- | --- |
| `.env.example` | Added `# [[ADMIN API]]` section at the end | Upstream restructures the file |
| `turbo.json` | Added `DOCUMENSO_ADMIN_API_KEY`, `DOCUMENSO_ONDEMAND_ORG_ID` to `globalEnv` | Upstream renames or reshapes `globalEnv` |
| `packages/lib/server-only/rate-limit/rate-limits.ts` | Added `adminV2RateLimit` entry | Upstream reorders entries or changes the factory signature |
| `packages/lib/universal/extract-request-metadata.ts` | Widened `ApiRequestMetadata.auth` union with `'apiAdminToken'` | Upstream replaces the union with an enum/const |
| `packages/lib/utils/logger.ts` | Added pino `redact` config covering `Authorization` header paths | Upstream replaces pino or introduces its own redact config |
| `.github/workflows/ci.yml` | Added `dev` to `pull_request.branches` with `paths:` filter | Upstream overhauls CI triggers |
| `packages/trpc/server/admin-router/router.ts` | Registered 6 new procedures under existing namespaces plus two new (`apiToken`, `webhook`) | Upstream restructures the admin router shape |

#### Medium risk — edits inside actively-maintained files

| File | Our change | Conflict red flag |
| --- | --- | --- |
| `apps/remix/app/routes/_recipient+/sign.$token+/_index.tsx` | `SigningPageV1` renders `GitlawDocumentSigningPageViewV1` in place of `DocumentSigningPageViewV1` (import and tag name) | Upstream renames or restructures the V1 page mount |
| `apps/remix/app/routes/embed+/_v0+/sign.$token.tsx` | `EmbedSignDocumentPageV1` renders `GitlawEmbedSignDocumentV1ClientPage` in place of `EmbedSignDocumentV1ClientPage` (import and tag name) | Upstream renames or restructures the V1 embed mount |
| `apps/remix/app/components/general/document-signing/document-signing-form.tsx` | `<GitlawSaveSignatureCheckbox />` under the sidebar signature pad; the pad's `onChange` also calls `applyAddedGitlawSignature` | Upstream reworks the signature block of the form |
| `apps/remix/app/components/general/document-signing/document-signing-page-view-v1.tsx` | `completeDocument` awaits `saveGitlawSignatureIfChosen()` after `completeDocumentWithToken` and before the redirect; the phone panel closes on "Next Field" (`fieldsValidated`) and when a signature is added (`useCloseGitlawPanelOnSignatureAdded`) | Upstream reworks `completeDocument` or the `isExpanded` panel; the save must stay before the redirect |
| `apps/remix/app/components/embed/embed-document-signing-page-v1.tsx` | `<GitlawSaveSignatureCheckbox />` under the signature pad; `onCompleteClick` awaits `saveGitlawSignatureIfChosen()` before it posts `document-completed`; the pad's `onChange` also calls `applyAddedGitlawSignature`, and the phone panel closes when a signature is added | Upstream reworks `onCompleteClick`, the signature block or the `isExpanded` panel |
| `packages/lib/server-only/document/complete-document-with-token.ts` | Empty date fields are stamped at completion for V1 envelopes too, not only V2 (the `internalVersion === 2` condition is gone) | Upstream reworks the date auto-insert block; V1 must stay covered, or completion fails on the date fields the page shows as filled |
| `packages/app-tests/e2e/**` signing specs (`action-auth`, `assistant-grouped-dictation-ui`, `next-recipient-dictation`, `stepper-component`, `include-document-certificate`, `signing-groups`, `api/v1/document-sending`) | A tap on a signing field goes through `insertFieldUnlessFilled` (`e2e/fixtures/gitlaw-signing.ts`), which skips a field the page already filled | Keep the helper call when upstream changes these loops, or the specs tap a filled field and clear it |
| `packages/trpc/server/trpc.ts` | Appended `adminTokenMiddleware` + `adminTokenProcedure` at end of file | Upstream edits the import block or inserts its own new middleware at the end |
| `packages/api/v1/schema.ts`, `packages/api/v1/implementation.ts`, `packages/prisma/schema.prisma`, `packages/lib/utils/document.ts` (`extractDerivedDocumentMeta`) | `meta.externalOrganisationName` and `meta.externalOrganisationLogoUrl` (http or https) are stored on `DocumentMeta`, next to `externalOwnerName/Email` | Upstream reshapes the v1 `meta` schema or `DocumentMeta` |
| `packages/api/v1/implementation.ts` | `createDocument` validates `meta.timezone` with fork-only `resolveDocumentTimeZone` instead of `TIME_ZONES`, so legacy names such as `Asia/Calcutta` are accepted | Upstream reworks the v1 create-document time zone check |
| `apps/remix/server/router.ts` | Added `bypassForPathPrefixes` helper, `/api/v2/admin/*` mount, imports `openApiDocument` from `open-api-public.ts` instead of `open-api.ts` | Upstream reshuffles the rate-limit mounting order or changes how openApiDocument is consumed |
| `apps/remix/app/components/general/document-signing/document-signing-page-view-v1.tsx` | Shows `documentMeta.externalOrganisationLogoUrl` (set by back-law) above the title; the upstream team branding `<img>` block is wrapped in a ternary | Upstream restyles or moves the branding logo block |

All other team, webhook, api-token, and open-api upstream helpers are **byte-for-byte identical to upstream**. We intentionally avoid modifying them so upstream-sync PRs that touch those files cannot conflict with our fork.

## Principles when adding new fork deltas

1. **Prefer new files over edits.** A new file in a fork-only directory is free during upstream sync. An edit to an upstream file is weekly merge-conflict risk.
2. **Prefer composition over factory extension.** Wrapping an upstream factory at the call site keeps the factory untouched. Extending a factory signature couples us to upstream evolution.
3. **Accept minor UX costs to avoid fork-delta creep.** Example: the admin API accepts the upstream `deleteTeam` helper's team-deleted email even though it's noisy for automated teardown, because modifying the helper would cost a merge conflict on every upstream sync touching the team module.
4. **Update this file.** Every new fork delta adds a row to the appropriate table and notes its red flag.

## Related

- `packages/trpc/server/admin-router/README-admin-api.md` — operational contract for the admin API.
- `.github/workflows/sync-upstream.yml` — the weekly sync itself.
