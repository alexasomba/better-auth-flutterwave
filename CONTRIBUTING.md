# Contributing to Better Auth Flutterwave

Use the [issue forms](https://github.com/alexasomba/better-auth-flutterwave/issues/new/choose)
for bugs, features, and integration requests. Submit security findings through
[private vulnerability reporting](https://github.com/alexasomba/better-auth-flutterwave/security/advisories/new).

Use the Node.js version in `.node-version` and the pnpm version in `package.json`. Install
dependencies, build the plugin, and run its checks before opening a pull request.

```sh
vp install --frozen-lockfile
vp pack
vp check
vp test
```

See the [TanStack demo](examples/tanstack/README.md) for local billing and sandbox setup.

## Release notes and versioning

Write a squash-merge title that summarizes the change for a user reading the changelog.
[Release Please](https://github.com/googleapis/release-please) reads Conventional Commits on
`main` to open or update a release PR.

- `fix: preserve the original amount during transaction verification` qualifies for a patch release.
- `feat: add a new subscription billing option` qualifies for a minor release.
- `fix!: require a separately configured webhook secret` marks a breaking change. Explain what
  existing installations need to do and include that guidance in a `BREAKING CHANGE:` footer in
  the squash commit body.

Review the version and changelog in the release PR. Merging it triggers the existing GitHub
Release, npm publishing, and starter archive workflow.
