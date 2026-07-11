# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.x     | Supported          |
| < 1.0   | Not supported      |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, please report them via email to: **security@userprofileapi.com**

Include in your report:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

You should receive a response within **48 hours**. If the issue is confirmed, we will:

1. Acknowledge receipt within 48 hours
2. Provide an estimated timeline for a fix
3. Notify you when the fix is released
4. Credit you in the changelog (unless you prefer anonymity)

## Security Measures in This Project

- **Helmet.js**: Sets secure HTTP headers (CSP, HSTS, X-Frame-Options, etc.)
- **CORS**: Configurable origin allowlist
- **Rate Limiting**: Per-IP request throttling (100 req/min by default)
- **Input Sanitization**: XSS protection on all request inputs
- **Input Validation**: Strict Zod schemas reject malformed data
- **No Stack Traces**: Production errors never expose internal details
- **Environment Variables**: All secrets via environment, never hardcoded
- **Non-Root Docker**: Container runs as unprivileged `nodejs` user
- **Dependency Auditing**: Run `npm audit` regularly

## Dependency Security

Run security audits:
```bash
npm audit
npm audit fix
```

## Reporting Third-Party Vulnerabilities

If you discover a vulnerability in one of our dependencies, please report it directly to the dependency maintainer AND notify us so we can update our dependency.
