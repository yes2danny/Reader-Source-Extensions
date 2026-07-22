# Contributing

Thank you for helping improve Reader Source Extensions. A public repository
lets anyone propose work, but proposals do not enter `main` automatically. The
maintainer reviews every pull request and may decline changes that are unsafe,
out of scope, legally questionable, or difficult to maintain.

## Before you start

Open an issue before building a new source or making a large behavior change.
For small fixes, a focused pull request is fine.

Never use a public issue for a security vulnerability. Follow
[SECURITY.md](SECURITY.md) instead.

## Safety and scope requirements

Contributions must:

- access only public material or material the end user is authorized to access;
- respect site rate limits and avoid bursts of parallel requests;
- fail clearly when a site requires login, consent, or a browser challenge;
- keep credentials and personal data out of source code, fixtures, and logs;
- sanitize remotely supplied HTML before passing it to a reader; and
- include tests for parser, filtering, and access-control behavior.

Contributions must not:

- host or embed books, chapters, or other copyrighted catalogs;
- bypass DRM, paywalls, authentication, CAPTCHAs, or anti-bot challenges;
- disguise traffic, evade bans, or deliberately defeat a site's controls;
- collect credentials, analytics, or personal information; or
- add a source when its operation would require unlawful access.

## Development setup

Use Node.js 20 or newer:

```bash
npm ci
npm test
```

The committed `dist` and `.dist` files are release artifacts. After changing a
source or build script, regenerate them with the public repository URL:

```bash
SOURCE_BASE_URL=https://raw.githubusercontent.com/yes2danny/Reader-Source-Extensions/main npm run build
git diff --exit-code -- .dist dist
```

Commit intentional generated-file changes with the source change. Do not edit
generated files by hand.

## Pull requests

Keep each pull request focused. Explain what changed, why it is safe, and how it
was tested. Automated checks must pass. The maintainer may request changes and
has final authority over merges and releases.

By contributing, you agree that your contribution is licensed under this
repository's [MIT License](LICENSE).
