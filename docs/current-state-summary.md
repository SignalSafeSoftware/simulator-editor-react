# Current package state: 0.1.6

The manifest declares the prepared `0.1.6` release. Registry publication,
installed host adoption and GitHub Pages deployment are separate verification
steps; no completed publication is claimed by this source update.

Development uses published simulator-react 0.22.4, with a matching minimum peer
range. The preview example uses published simulator-device 0.22.3 and retains
published editor 0.1.5 until this candidate publishes. Root npm and nested npm
locks are generated normally from registry packages. Candidate qualification is
separate from that example baseline. See the [release changefile](changes/0.1.6.md).

- Add optional section collection/property extension slots and host-owned Add callbacks for selecting existing Pages from a host catalog.
- Preserve inline collection creation when extensions are omitted and keep disabled/invalid-JSON states authoritative.
- Keep Page persistence, catalog authorization and preview composition with the host.


The complete editor and simulator behavior is owned in these packages. Hosts keep
transport, authentication, content retention and persistence. Existing active tests
and retained content are not rewritten by these presentation changes.

See the package README for integration and the owning test/build commands in
`package.json`. The coordinated release report records the exact local checks,
packed artifact identities and any remaining publishing or coverage gaps.

## Earlier state and release evidence

The following dated source records are historical; current versions come from the
manifest and current availability comes from the registry/release workflows.

# Current npm release: @signalsafe/simulator-editor-react 0.1.4

The trusted-publishing migration prepares patch `0.1.4` under immutable
GitHub tag `v0.1.4`. Current release and authentication instructions are in
[RELEASING.md](../RELEASING.md); the migration uses GitHub Actions OIDC rather than
a permanent npm publishing token. Runtime exports and dependency ranges are
unchanged by this patch. Host adoption and Python releases remain independent.

The release workflow is the source of publication evidence. This documentation
follow-up does not reseal or republish an immutable package archive or move a tag.

## Historical release and state record

The previous snapshot below is retained for context; its version and publication
status statements apply to that earlier snapshot.

### Current state

## Unpublished 0.1.5 peer candidate — 2026-11-29

The current source preserves the DeliveryPlus installed published runtime baseline and qualifies React 18.3.1 and 19.3.1. New lower dependencies use the already-consumed core 0.7.4, simulator theme 0.13.6 and editor theme 0.3.9 where applicable. Local sealed archives, not registry repins, identify this review cohort. Older dated release receipts below retain their original versions and publication context. No push, publication or deployment is implied.

## Published registry release — 0.1.3 (2026-11-22)

The immutable `v0.1.3` [release workflow](https://github.com/SignalSafeSoftware/simulator-editor-react/actions/runs/45089644927) passed verification and provenance publication at commit `448705a0c0714484cdf40da9e092cd46a6df33dc`. The public npm archive is byte-identical to the reviewed candidate, including all 191 members. Archive SHA-256: `b99bd160e86eb9c294da3c89583e8f35a6072a32ed17fbad551c3146ea590ba7`.

This patch contains the 23 merged reliability fixes, including explicit label spacing, linear email punctuation stripping, ordinal regional-option sorting and `Number.NaN`. Existing peer ranges, exports and runtime styling are unchanged. Release verification passed 206 tests with 100% executable-source coverage, strict source/test types, lint/module checks, formatting, build, packed consumers for both supported React cohorts and five example browser tests. See [the preparation record and verification scope](release-2026-11-22.md).

The source example now selects published editor 0.1.3 with core 0.7.3, React/device 0.22.0 and theme 0.13.5 through genuine registry lock entries. This source adoption does not claim a new GitHub Pages deployment or application deployment. Previous release checkpoints below remain historical.

## Published registry release — 0.1.2 (2026-11-15)

The immutable `v0.1.2` [release workflow](https://github.com/SignalSafeSoftware/simulator-editor-react/actions/runs/43802312670) passed complete verification and provenance publication at commit `342880a59d8ceb2167b2bb95e893b3eb9a2a73cf`. All 190 files in the actual public npm archive match the reviewed candidate. Archive SHA-256: `6cf963a7da8c479d0127c2e73ae61e86ef380afa365355019ae5dc3b6856664f`.

## November 15 release scope — 0.1.2

Conversation normalization no longer assigns an already represented legacy last-activity timestamp to undated authored rows. Repeated read/write after a runtime reply preserves the authored order, stable IDs and scripted delays while retaining genuine legacy timestamp migration. The React peer range supports both ^0.21.2 and ^0.22.0; runtime composition remains an injected preview rather than an editor dependency.

The final source passes 202 tests with 100% executable-source coverage, strict source/test types, lint/module checks, formatting and build. Release checks include packed consumers against the old and new supported React cohorts and genuine registry development/example locks. The matched Vitest/coverage 4.1.12 development upgrade uses a genuine registry lock and npm audit reports zero vulnerabilities. Publication uses the existing immutable-tag release workflow; historical 0.1.1 details below remain the previous verified checkpoint.

## Historical published checkpoint — 0.1.1

Public release source **0.1.1**, including the unified optional Properties, Preview, JSON tabs. Publication is verified by the v0.1.1 release workflow and npm registry receipt.

## Coordinated public references

| Package | Registry version |
| --- | --- |
| Core | 0.7.2 |
| React | 0.21.2 |
| Device | 0.21.4 |
| Theme | 0.13.4 |

Package manifests and examples select these public registry versions. The example uses editor 0.1.1 from npm; the legacy editor archive is removed. Historical candidate reports remain in the release/verification documents; they describe prior states, not current dependency requirements.

## Verification

184 executable-source tests pass with 100% statements, branches, functions and lines. Strict types, lint, formatting, build and packed-consumer checks pass where applicable. Theme additionally passes real Chromium layout checks. The device example passes 16 browser tests and the public editor example passes 5.

Device 0.21.3 was blocked by a stale local Yarn lock resolution; its tag was retained. Device 0.21.4 was verified from a fresh checkout and empty cache, and its release guard rejects file/link lock resolutions. Theme 0.13.4 preserves the existing scrollbar patch without reverting newer shared layout fixes.

## Links

- [Repository](https://github.com/SignalSafeSoftware/simulator-editor-react)
- [Editor example](https://signalsafesoftware.github.io/simulator-editor-react/)
- [Device example](https://signalsafesoftware.github.io/simulator-device/)
- [Related packages](links.md)
