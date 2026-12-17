import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const PRIOR_CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://identitytoolkit.googleapis.com; worker-src 'self'; manifest-src 'self'; font-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
const RELEASE_SOURCE = 'https://api.github.com/repos/IgnacioBarEsp/maca-cotizador/releases';
const NEW_CSP = PRIOR_CSP.replace(
  "connect-src 'self' https://identitytoolkit.googleapis.com;",
  `connect-src 'self' https://identitytoolkit.googleapis.com ${RELEASE_SOURCE};`,
);
const ROLLBACK_CSP = PRIOR_CSP;
const PAGE_URL = 'https://maca.invalid/';
const IDENTITY_URL = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup';
const RELEASE_URL = `${RELEASE_SOURCE}?per_page=100&page=2`;
const BLOCKED_HTTPS = [
  `${RELEASE_SOURCE}/latest`,
  'https://api.github.com/repos/IgnacioBarEsp/otro-repo/releases?per_page=100&page=2',
  'https://evil.example/repos/IgnacioBarEsp/maca-cotizador/releases?per_page=100&page=2',
];
const BLOCKED_HTTP = 'http://api.github.com/repos/IgnacioBarEsp/maca-cotizador/releases?per_page=100&page=2';

test('_headers has the exact Android release CSP', () => {
  const headers = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8');
  const csp = headers
    .split(/\r?\n/)
    .map(line => line.match(/^\s*Content-Security-Policy:\s*(.+)$/i))
    .filter(Boolean)
    .map(match => match[1].trim());
  assert.deepEqual(csp, [NEW_CSP]);
  assert.ok(headers.includes(`Content-Security-Policy: ${NEW_CSP}`));
});

test('headless Edge enforces prior, new, and rollback CSP with no external traffic', async () => {
  const modulePath = process.env.MACA_PLAYWRIGHT_MODULE;
  assert.ok(modulePath, 'MACA_PLAYWRIGHT_MODULE is required');
  const { chromium } = await import(pathToFileURL(modulePath).href);
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  try {
    const scenarios = [
      { name: 'prior', csp: PRIOR_CSP, releaseAllowed: false },
      { name: 'new', csp: NEW_CSP, releaseAllowed: true },
      { name: 'rollback', csp: ROLLBACK_CSP, releaseAllowed: false },
    ];

    for (const scenario of scenarios) {
      const context = await browser.newContext({ serviceWorkers: 'block' });
      try {
        const reached = [];
        await context.route('**/*', async route => {
          const request = route.request();
          const url = request.url();
          if (request.isNavigationRequest() && url === PAGE_URL) {
            await route.fulfill({
              status: 200,
              headers: {
                'content-type': 'text/html; charset=utf-8',
                'content-security-policy': scenario.csp,
                'cache-control': 'no-store',
              },
              body: '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><title>synthetic</title>',
            });
            return;
          }
          reached.push(url);
          await route.fulfill({
            status: 200,
            headers: {
              'content-type': 'application/json; charset=utf-8',
              'access-control-allow-origin': '*',
              'cache-control': 'no-store',
            },
            body: JSON.stringify({ ok: true }),
          });
        });

        const page = await context.newPage();
        page.setDefaultTimeout(5000);
        const response = await page.goto(PAGE_URL, { waitUntil: 'domcontentloaded' });
        assert.ok(response, `${scenario.name}: navigation response`);
        assert.equal(
          response.headers()['content-security-policy'],
          scenario.csp,
          `${scenario.name}: CSP header`,
        );

        await page.evaluate(() => {
          window.__cspViolations = [];
          document.addEventListener('securitypolicyviolation', event => {
            window.__cspViolations.push({
              effectiveDirective: event.effectiveDirective,
              blockedURI: event.blockedURI,
              disposition: event.disposition,
            });
          });
        });

        const attempt = async url => {
          await page.evaluate(() => { window.__cspViolations = []; });
          const before = reached.length;
          const result = await page.evaluate(async target => {
            try {
              const res = await fetch(target, { redirect: 'error', credentials: 'omit' });
              return { ok: res.ok, status: res.status };
            } catch (error) {
              return { ok: false, error: `${error.name}: ${error.message}` };
            }
          }, url);
          return { result, seen: reached.slice(before), before };
        };

        const expectAllowed = async (url, label) => {
          const { result, seen } = await attempt(url);
          assert.equal(result.ok, true, `${scenario.name} ${label}: ${result.error ?? result.status}`);
          assert.equal(result.status, 200, `${scenario.name} ${label}: status`);
          assert.deepEqual(seen, [url], `${scenario.name} ${label}: route count`);
          const violations = await page.evaluate(() => window.__cspViolations);
          assert.deepEqual(violations, [], `${scenario.name} ${label}: unexpected CSP violation`);
        };

        const expectBlockedHttps = async (url, label) => {
          const { result, seen, before } = await attempt(url);
          assert.equal(result.ok, false, `${scenario.name} ${label}: should reject`);
          assert.equal(typeof result.error, 'string', `${scenario.name} ${label}: rejection`);
          assert.equal(seen.length, 0, `${scenario.name} ${label}: route must not be reached`);
          assert.equal(reached.length, before, `${scenario.name} ${label}: network count`);
          await page.waitForFunction(() => window.__cspViolations.length > 0);
          const violations = await page.evaluate(() => window.__cspViolations);
          assert.ok(
            violations.some(violation => violation.effectiveDirective === 'connect-src'),
            `${scenario.name} ${label}: connect-src CSP violation`,
          );
        };

        const expectBlockedHttp = async (url, label) => {
          const { result, seen, before } = await attempt(url);
          assert.equal(result.ok, false, `${scenario.name} ${label}: should reject`);
          assert.equal(typeof result.error, 'string', `${scenario.name} ${label}: rejection`);
          assert.equal(seen.length, 0, `${scenario.name} ${label}: route must not be reached`);
          assert.equal(reached.length, before, `${scenario.name} ${label}: network count`);
        };

        await expectAllowed(new URL('/', PAGE_URL).href, 'same-origin /');
        await expectAllowed(IDENTITY_URL, 'Identity Toolkit');
        if (scenario.releaseAllowed) {
          await expectAllowed(RELEASE_URL, 'GitHub releases endpoint');
        } else {
          await expectBlockedHttps(RELEASE_URL, 'GitHub releases endpoint');
        }
        for (const [index, url] of BLOCKED_HTTPS.entries()) {
          await expectBlockedHttps(url, `blocked HTTPS ${index + 1}`);
        }
        await expectBlockedHttp(BLOCKED_HTTP, 'HTTP release URL');

        assert.deepEqual(
          reached,
          scenario.releaseAllowed ? [PAGE_URL, IDENTITY_URL, RELEASE_URL] : [PAGE_URL, IDENTITY_URL],
          `${scenario.name}: final route log`,
        );
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});
