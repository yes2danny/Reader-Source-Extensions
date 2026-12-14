# Reader Source Extensions

This is a standalone repository of user-installed extensions for compatible
reading apps. It is not part of an application binary and it does not contain
or host a book catalog.

## Repository safety

Public visibility allows people to inspect and fork this code, but it does not
give them permission to change this repository. Only the maintainer can approve
and merge changes. Contributions must pass automated checks and arrive through
a pull request; the protected `main` branch is the release source.

Extensions in this repository must not contain books, credentials, DRM or
paywall bypasses, challenge-bypass code, or embedded copies of restricted
material. See [CONTRIBUTING.md](CONTRIBUTING.md) for the full acceptance rules.

## Archive of Our Own (AO3)

The first source supports public AO3 works:

- browse and search with useful filters;
- work metadata, tags, series information, and completion status;
- chapter lists and chapter reading;
- explicit errors for rate limits, browser challenges, adult confirmation, and
  login-only works;
- serialized requests with a minimum delay so the source cannot issue a burst
  of parallel requests.

Mature, Explicit, and Not Rated works are hidden by default. They require the
source setting **Allow Mature, Explicit, and Not Rated works**. This setting
adds AO3's explicit `view_adult=true` confirmation only after the user opts in.

Account-restricted works are intentionally unsupported in this first version.
The source never asks for or stores an AO3 username or password.

## Local development

```bash
npm ci
npm run check
npm run serve
```

The local Simulator repository URL is:

```text
http://127.0.0.1:4173/.dist/plugins.min.json
```

The server listens on loopback by default. For a physical device on the
same trusted network, replace the example IP with your Mac’s LAN IPv4 address.
This makes the built files available on that interface until you stop the server.

```bash
SOURCE_HOST=192.168.1.10 SOURCE_PORT=4173 npm run serve
```

Paste the printed repository URL into the reader. Both local manifests point
to the running server, even on a custom port. Switching devices requires no
rebuild and serving never edits release files. Rebuild after source edits.
Compatible apps should still show their normal trust review.

## Install from GitHub

Add this repository URL in a compatible reader:

```text
https://raw.githubusercontent.com/yes2danny/Reader-Source-Extensions/main/.dist/plugins.min.json
```

## Attribution

The AO3 source architecture was informed by the MIT-licensed LNReader plugin
repository's unpublished `plugins/english/ao3.ts` implementation. Parsing is
based on the public HTML structure in the open-source OTW Archive application.

This project is not affiliated with or endorsed by the Organization for
Transformative Works or Archive of Our Own. AO3 names and marks belong to their
respective owner.

## Contributing, security, and license

- Read [CONTRIBUTING.md](CONTRIBUTING.md) before proposing a change.
- Report vulnerabilities privately using [SECURITY.md](SECURITY.md).
- Project decisions and merge authority are described in
  [GOVERNANCE.md](GOVERNANCE.md).
- The source code is available under the [MIT License](LICENSE).
