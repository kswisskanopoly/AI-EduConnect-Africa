# Security posture and response-header deployment notes

## Frontend: GitHub Pages

The public site is hosted at `https://kswisskanopoly.github.io/AI-EduConnect-Africa/`.
GitHub Pages does not provide repository-level configuration for arbitrary HTTP
response headers. HTML security meta elements are useful for supported
directives, but they do not create HTTP response headers.

The current frontend includes a restrictive Content Security Policy meta
policy and a `strict-origin-when-cross-origin` referrer policy. Keep those
policies aligned with the resources the application actually uses. Do not add
`unsafe-inline`, `unsafe-eval`, wildcard script sources, or fake
`X-Frame-Options` / `X-Content-Type-Options` meta tags as workarounds.
In particular, `frame-ancestors` is not enforced from a CSP meta element.

The GitHub Pages origin may return `Access-Control-Allow-Origin: *` for public
static content. That header does not configure the Render API's CORS policy.
The API must continue to use an explicit allowlist.

## API: Render / FastAPI

The API adds these response headers:

- `Content-Security-Policy: default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

The API's restrictive CSP is intended for API responses, not as a replacement
for the frontend's policy. Cross-origin isolation headers (COEP/COOP/CORP) are
not enabled because they can affect the frontend's cross-origin API and asset
loading and are not required for this deployment.

CORS remains restricted to explicitly configured origins, with credentials
disabled and only GET/POST methods and Content-Type request headers permitted.
Keep the Gemini key exclusively in Render environment variables.

## Verification

After deployment, inspect both:

1. The GitHub Pages document response. The GitHub Pages host controls its HTTP
   response headers; a repository change cannot add arbitrary headers there.
2. The Render API response, for example `/health`, which should include the
   API security headers listed above.

A scanner grade for GitHub Pages may still report missing HTTP headers even
when the frontend's supported meta policies are configured correctly. Record
that as a hosting-platform limitation rather than claiming the headers are
present.
