# Security Policy

## Supported version

Security fixes target the latest version on `main`. Older generated source
files may not receive separate patches.

## Report a vulnerability privately

Do not open a public issue for a suspected vulnerability. Use GitHub's private
vulnerability report form:

https://github.com/yes2danny/Reader-Source-Extensions/security/advisories/new

Include the affected source and version, reproduction steps, expected impact,
and a minimal proof of concept. Remove credentials, personal data, copyrighted
content, and unrelated device logs before submitting.

Relevant reports include unsafe URL handling, HTML or script injection,
credential exposure, unintended access to restricted works, rate-limit bypass,
dependency vulnerabilities, and build or release integrity problems.

The maintainer will review reports, coordinate a fix when appropriate, and
publish an advisory after users have a reasonable opportunity to update. Please
do not disclose the issue publicly before that process is complete.

## Out of scope

Site outages, ordinary parser breakage, content disputes, and requests to bypass
authentication or access restrictions are not security vulnerabilities. Use a
regular issue for reproducible non-sensitive bugs.
