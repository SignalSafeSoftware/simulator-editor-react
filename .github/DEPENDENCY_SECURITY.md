# Dependency security

Maintainer: SignalSafeSoftware repository owners. Review this baseline monthly and
when workflows, package managers, default branches or publishing methods change.

## Protection baseline

- Dependabot alerts, dependency graph and automatic security updates are enabled.
- `.github/dependabot.yml` schedules version updates for the repository's owned
  manifests and workflows. Keep documented compatibility ignores; a major upgrade
  requires its normal coordinated migration.
- Every pull request runs `Dependency review`: GitHub dependency review (new high/critical vulnerabilities in runtime, development and unknown scopes).
- The default branch (`main`) uses the `Dependency protection`
  repository ruleset: pull requests, resolved conversations and required checks;
  deletion and force pushes are blocked. No routine bypass is configured.
- Independent review is required where the project's contribution instructions
  require it. The ruleset does not require an unavailable second maintainer's
  approval in this single-maintainer organization.

## Required check contexts

- `Dependency review`
- `SonarCloud coverage analysis`
- `verify`

These names match GitHub Actions check contexts. After a workflow/job rename,
update the ruleset in repository Settings → Rules before relying on the new name.
Keep required workflows eligible for every pull request to the protected branch;
workflow-level path filters can otherwise leave required checks pending forever.

## Handling dependency updates

Inspect the release notes and dependency diff. Merge only after the required and
applicable checks pass. Major versions, peer/runtime changes and documented
compatibility exceptions require review and relevant integration verification;
no blanket Dependabot auto-merge is configured. Vulnerability alerts can exist
before a patch is available; enabling protection does not resolve that backlog.
Do not dismiss an alert merely to obtain a passing check.

## npm publishing

Publishing uses the configured GitHub Actions trusted publisher and short-lived
OIDC credentials. A successful tagged OIDC publication was verified during the
November 2026 migration. npm publishing jobs do not read `NPM_TOKEN` or
`NODE_AUTH_TOKEN` secrets. Keep registry-install credentials separate from
publishing and never restore a permanent publish token as a fallback.

## Complete lock and source checks

The existing required `verify` context aggregates package checks and the eligible
`SonarCloud coverage analysis` result. Both the root and standalone editor example
locks receive full `npm audit --package-lock-only --ignore-scripts` checks, with
all severity levels, development, transitive and optional platform dependencies.
Failed or skipped prerequisites fail trusted analysis and verification. Fork PRs
retain secret isolation; tag analysis remains skipped. Release verification runs
the same full-lock audits before its existing publication prerequisite completes.
Publication triggers and permissions are unchanged.

Sonar includes runtime source, real module/artifact/release tooling, workflows,
compiler/build configuration, both manifests/locks and the example application.
Unit/browser tests and the packed-package consumer harness are classified as tests
and remain analyzed. Runtime coverage retains all existing 100% thresholds. Newly
classified tooling and example source remain visible even where existing runtime
LCOV has no coverage; no exclusion or quality-gate relaxation is introduced.
Primary advisories, malicious packages and license-policy risks require separate
Sonar dependency inventory review in addition to the npm advisory feed.

## Picomatch review evidence — 2026-12-13

The active [CVE-2026-138148](https://github.com/advisories/GHSA-xf29-59h2-f9gj)
affects Picomatch 4.0.7 in the root development graph through Vitest/Vite and
in the editor example through Vite 8.3.8. The registry still offers 4.0.7 as
latest; no maintained release fix is available. The installed normal package
production graph contains no Picomatch. This does not alone establish safety:
Vite compiles `server.fs.deny` with Picomatch as `fsDenyGlob` and
`isFileLoadingAllowed` checks that matcher before filesystem allow rules.

This repository's example dev and preview commands bind to `127.0.0.1`; no custom
filesystem allow/deny rules override Vite's defaults. The server serves trusted
checked-in repository files and installed dependencies. The browser owns JSON
editing, photo data-URL conversion and download creation; none writes filesystem
names, extracts archives or supplies deny-glob patterns to the development server.
The normal build/test commands discover trusted repository filenames. The browser
upload name can be stored as authored metadata, but does not become a server path.
These exact-use preconditions support a narrowly scoped review proposal; no
provider disposition or universal consumer safety is established by this file.
Re-review if a maintained patch is released, untrusted filesystem/archive inputs
are introduced, development serving is exposed beyond loopback, filesystem
serving rules change, or a runtime dependency/use introduces the matcher.

The separate [CVE-2026-112366](https://github.com/advisories/GHSA-fc5q-39xc-vjpf)
was withdrawn as not a security issue. Its review is independent of active
CVE-2026-138148. Final Sonar SCA status and authorized provider review remain
required for the exact revision, including malicious-package and license risks.
