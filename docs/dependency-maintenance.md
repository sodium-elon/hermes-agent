# JavaScript dependency maintenance

Use the repository's npm workspaces and existing lock owners. The root lock owns
`apps/*`, `ui-tui`, its `packages/*`, `web`, and `tests-js`. `website/`,
`scripts/whatsapp-bridge/`, and the Photon sidecar are independent npm roots.
Never install or rebuild the live Hermes checkout, its venv, gateway, profiles,
or plugins while testing source updates in this development repository.

## Versions and compatibility

- Root `package.json` versions the core/TUI/web/docs source release. Desktop,
  bootstrap installer, WhatsApp bridge, and Photon sidecar have their own
  release versions. A dependency update merits a patch unless its migration
  changes the application's public contract. This update raises the JavaScript
  source release's supported Node floor from 20 to 22.19 (agent-browser 0.44
  requires 22+, Ink 8 requires 22+, and Undici 8 requires 22.19+), so the root
  release advances to **2.0.0**, not an automatic maintenance patch. The Python
  release identifier is independent and is not changed. Keep the installer's npm, Tauri,
  and Cargo version metadata synchronized. Do not bump untouched release roots.
  The desktop release independently advances to **1.0.0**, not a patch:
  Electron 44+ drops macOS 12 and requires macOS 13 (Ventura) or later.
  Declare `build.mac.minimumSystemVersion: 13.0.0` and expose that requirement
  in the desktop download guide. The platform-contract regression demonstrates
  RED without those declarations and GREEN after them. Official upstream basis:
  https://www.electronjs.org/docs/latest/breaking-changes#planned-breaking-api-changes-440
- TypeScript 6.0.3 is the highest current stable compiler supported by
  `typescript-eslint` 8.77.0 (`>=4.8.4 <6.1.0`). Re-query both releases and peers
  on every maintenance run; adopt TypeScript 7 when that consumer supports it.
  The independent website uses TypeScript 7: disable the inherited obsolete
  `baseUrl` with `null` and define `@site/*` relative to the website itself.
  Use the public compiler CLI, not TypeScript's removed legacy JavaScript API.
- Shared-config consumers keep ESLint and `@eslint/js` on the highest supported
  9.39.5 release: current `eslint-plugin-react` 7.37.5 peers exclude ESLint 10.
  The standalone web config supports ESLint 10. Re-query the React plugin's
  release/peer range each run; do not disable strict peers or hide diagnostics.
- jsdom 29.1.1 is the highest stable version supporting the current Node 24.12
  toolchain. jsdom 30 and 31 require Node `^22.22.2 || ^24.15.0 || >=26.0.0`.
  Re-query those engines each run and revisit after an authorized Node upgrade.
  Keep jsdom available at the root so the hoisted Vitest worker resolves its
  environment after **fresh `npm ci`**, not only after incremental installs.
- react-arborist 5 owns a private dnd-kit context per tree and removes
  `dndManager`, `dndBackend`, and `dndRootElement`. The file pane already disables
  tree drag/drop, so remove its obsolete HTML5-manager workaround and unused
  direct react-dnd dependencies rather than inventing a shared sensor adapter.
  The regression uses the published tree implementation, rejects removed props,
  and verifies file activation before and after a keyed collapse remount.
- December 15 re-query: UI 2.0.1 removes the legacy `./ui/*` public exports,
  including bottom-sheet, list-item, selection-switcher, segmented, stats, and
  command-block, and replaces the visual token/typography system. A strict fresh
  installation succeeded after satisfying peers, but the canonical entry-point
  regression failed on the application's existing imports. Keep the highest
  compatible UI 1.x release, 1.5.2, rather than inventing replacement controls or
  accepting an unrelated product redesign. Re-query exports and supported stable
  releases daily; remove this constraint when an API-preserving migration passes
  the entry-point, semantic-component, typecheck, and full application gates.
  Both UI 1.5.2 and UI 2.0.1 require Motion `^12.38.0` and Three `^0.180.0`;
  use the highest stable matching releases (Motion 12.43.0 and Three 0.180.0).
  Motion 15.0.2 is a reproduced strict-peer conflict, not a supported upgrade.
  Revisit those peer ranges daily; never override them.
- The Photon sidecar's exact Spectrum pin is intentional, not a generic ncu
  exclusion. Previously checked SDK 12.16.0 and latest 8/9/10/11 builds changed the inbound
  mapper structure and fail the current mixed-attachment patch's guards. Follow
  `plugins/platforms/photon/README.md`'s deliberate migration protocol. Its final
  DM/group roundtrip and gateway-restart verification is outside a no-runtime-
  activation maintenance job. Recheck published SDK sources every run; do not
  silently widen the pin, bypass the patch, or claim live verification occurred.

## December 19, 2026 recheck and fixture repair

Fresh registry metadata still limits typescript-eslint consumers to TypeScript
6.0.3 and shared eslint-plugin-react consumers to ESLint 9. UI 2.0.2 still removes
legacy public entry points used here; UI 1.5.2 still requires Motion 12 and Three
0.180. Keep those supported ranges, not incompatible peer overrides. The website
can use TypeScript 7.1.2 independently. Re-query these boundaries daily.

The controlled menu fixture mounts a root and a portaled submenu simultaneously.
The current Radix modal effect marks the submenu portal `aria-hidden=true` as an
outside sibling. A diagnostic ancestor walk confirmed the hidden ancestor; waiting
longer did not repair it. The fixture now uses a non-modal root for its
preset/session-routing assertions. Production modal behavior is unchanged, and
all original preset and gateway assertions remain. The exact menu/pin command
failed before this fixture repair and passed afterward, followed by the full
root `npm run check` on that intermediate dependency snapshot. Final dependency
changes still require a new clean install and all gates; that earlier run is not
approval of later lock changes.

## December 22, 2026 verification prerequisites

Fresh strict-peer npm installs deliberately suppress lifecycle scripts. Before
running the complete offline check, provision only the inspected native build
prerequisites in the candidate: `node-pty` through the desktop staging script
and the pinned Electron distribution through its package install script. Use
private HOME/Electron caches and permit network only for that prerequisite
installation; then rerun the unchanged full `npm run check` without egress.
A missing cached Electron header or binary is not an application regression
and is not permission to skip desktop packaging or weaken native checks.

The stylesheet regression uses explicit UTF-8 directory-entry encoding so the
current Node declarations infer filenames rather than `string | Buffer`. The
canonical `tests-js` typecheck demonstrated RED before that annotation and GREEN
after it; the existing filesystem assertions are unchanged.

Rechecked compatibility still holds TypeScript-eslint consumers on TypeScript
6.0.3, shared React-plugin consumers on ESLint 9, UI consumers on UI 1.5.2 with
Motion 12 / Three 0.180, and jsdom on 29.1.1 for Node 24.12.0. Current stable
parser/plugin 8.77.0 and Vite 8.4.5 are admitted by their unchanged peers in this
npm root. Keep Photon SDK/patch migration and live DM/group verification outside
this source-only maintenance job.

## December 24, 2026 security maintenance

The website now declares the already-accepted root Node requirement (22.19+),
with a regression keeping those declarations in sync. This reconciles stale
website metadata; it does not introduce another support-floor decision.

Refresh vulnerable transitive packages within their existing parent ranges.
Docusaurus theme-mermaid 3.10.2 declares Mermaid `>=11.6.0`, which also admits
unreviewed major 13. Keep its parent-scoped override on the highest stable 11.x
branch, currently `^11.17.2`, while the separate major Dependabot PR awaits human
review. This is within the parent's declared range, not a peer override. Re-query
11.x releases and the parent range daily; remove or revise it after the major
migration is explicitly reviewed and verified. The website regression resolves
Mermaid from the actual Docusaurus parent, not an unrelated hoisted package.
Do not treat failed attempts, prior broad-gate passes, or source updates as a
security-clean claim; retain alert/parent constraints separately.

## Isolated gates

Start from authoritative remote main in a wrapper-local sibling worktree.
Preserve legitimate instruction files and unrelated primary edits byte-for-byte.
Inspect install/build scripts before execution. Install with scripts suppressed,
strict peers, and existing lock/security policies. Run a fresh frozen install for
every changed package-manager root. Archive inherited workspace-local
`node_modules` as well as the root before checking a fresh npm workspace install.
If npm 10 retains stale incompatible lock resolutions despite an explicit update,
preserve the old lock externally and regenerate from the unchanged manifests;
`npm ls --all` must pass in addition to `npm ci`. Rebuild only inspected required native
prerequisites in the candidate; Electron and node-pty caches must be private.

Run `npm run check`, workspace lint, complete TUI/web/installer frontend builds,
and independent website typecheck/tests/build plus WhatsApp bridge regressions.
`tests-js` includes entrypoint, native release-version, style-asset, DOM-environment,
and referenced-project typecheck contracts. The web compatibility adapter keeps
legacy dashboard/plugin component props usable with UI 1.x; preserve semantic
HTML, typography, and removed presentation flags without leaking them to the DOM.

Use a clean environment and network-isolated sandbox, with candidate-only writable
paths and temporary HOME/HERMES_HOME. Never contact production databases,
providers, speakers or messaging gateways. Build output is verification output,
not a deployed release. Record warnings separately from passing exit codes.

Before a no-PR maintenance push, independently review the final file hashes,
recheck remote main and release versions, and inspect push-triggered effects.
The upstream-only docs/container deployment guards must remain unchanged. Do not
publish/tag/deploy or disable workflows/protections. Reconcile primary losslessly
only after exact remote-main readback; installed runtime activation stays pending.
