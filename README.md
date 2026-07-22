# Reader Source Extensions

This is a standalone repository of user-installed extensions for compatible
reading apps. It is not part of an application binary and it does not contain
or host a book catalog.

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
npm install
npm run check
npm run serve
```

The local Simulator repository URL is:

```text
http://127.0.0.1:4173/.dist/plugins.min.json
```

For a physical device on the same network, rebuild the manifest with the Mac's
LAN address before starting the server:

```bash
SOURCE_BASE_URL=http://192.168.1.10:4173 npm run build
npm run serve
```

Replace the example address with the Mac's actual LAN address. Compatible apps
should still show their normal repository acknowledgement and source trust
review.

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
