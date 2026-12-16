# Dependency management

## Lockfile and install consistency

- `package-lock.json` is committed and must stay in sync with `package.json`.
- Use `npm ci` for CI and clean local installs to ensure reproducible dependency resolution.
- Do not run `npm install` to update dependencies unless you are intentionally changing them; commit the resulting `package-lock.json` changes in the same PR.

## Version ranges

- Runtime dependencies in `package.json` may use semver ranges (for example `^`) to receive compatible fixes.
- For security-sensitive or platform-critical packages, prefer tightening ranges or pinning exact versions when an upgrade needs explicit review. Call out the rationale in the PR.

## Updates and security

- Review dependency updates for breaking changes, license changes, and transitive risk before merging.
- Run `npm run security:check` locally before opening a PR. CI runs the same check on pushes and pull requests.
- When a vulnerability is reported, prefer the smallest safe upgrade that resolves it, then re-run tests and security checks.

## Adding a dependency

- Confirm the package is actively maintained and fits the existing NestJS/TypeScript stack.
- Avoid adding dependencies for trivial utilities.
- Document any new runtime configuration or operational requirement introduced by the dependency.
