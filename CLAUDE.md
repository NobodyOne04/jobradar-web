# jobradar-web

A simple web UI for jobradar (`../jobradar`): browse matched jobs and track applications
through its REST API (`/api/v1/...`). Design: jobradar ADR 0012.

## Commands
```sh
docker build -t jobradar-web:local .     # nginx image with the static files
cd ../jobradar && docker compose up -d --build web   # run it with the stack: http://localhost:3000
```
No build step, no npm, no tests (ADR 0012): check changes in a browser against the stack.

## Layout
- `public/`: the site, served as is. `index.html` + `jobs.js` (job cards, filters in the URL and
  applied on change, keyset "Load more"), `sync.js` (the sync status strip, jobradar ADR 0017: `<details>` over /api/v1/sync/status, polls 10 s
  while busy, 5 min otherwise), `job.html` + `job.js` (hero with score ring, match
  bars and skill chips, status panel and history), `api.js` (fetch wrappers, `el()` DOM builder,
  `ring()`, `ago()`, `bandTag()`, `places()` location chips, `safeHTML()`, `sourceLinks()`), `style.css`
  (one night-blue theme in the archminimal style, a CSS radar logo that always spins: cyan `#00e5ff` accent, monospace, thin lines,
  translucent panels; palette in the CSS variables at the top; no green)
- `nginx.conf`: serves `public/`, proxies `/api/v1/` to `backend:8080` keeping the Host, sets
  CSP and other headers; `Dockerfile`: `nginx:1.29-alpine` + both

## Conventions
- Same origin only: the backend refuses a foreign `Origin` or Host (`withLocalOnly`). Keep
  `proxy_set_header Host $http_host`; never add CORS.
- Job text comes from external boards: build DOM with `el()` (textContent), never
  `innerHTML` on the page. Descriptions (`description_html`) go through `safeHTML()`: parsed in
  a detached document, rebuilt from a tag allowlist with no attributes but an http(s) `href`;
  keep that allowlist small (no `img`, `style`, `iframe`, forms); links only for `http(s)` URLs. CSP `default-src 'self'`: no inline scripts,
  style attributes, `data:` URLs or third-party assets (icons are inline SVG). Per-element
  values (score, bar width) go through `node.style.setProperty`, which CSP allows.
- Board credits: `sourceLinks` shows each source's `attribution` ("via Himalayas", "via Remote OK"...)
  under its link. Dev Global Jobs' license needs a visible "Powered by Dev Global Jobs" link to
  its site wherever its jobs show: `CREDIT_LINK` puts it under each of its jobs' links (there is
  no site footer). Links stay followed (no `nofollow`: Remote OK). Export nothing.
- Personal data (searches, notes, profile results): no access log for `/api/`, no analytics,
  no `console.log` of responses.
- Plain ES modules; a build step or dependency needs a new ADR in `../jobradar/docs/adr/`.
- Field names follow jobradar's API (ADR 0011, 0008); check `../jobradar/internal/api/` when
  they change.
