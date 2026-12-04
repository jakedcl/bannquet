#!/usr/bin/env node
/**
 * Fetch /api/health and exit 1 if the database or any feed is down.
 * Used by .github/workflows/uptime.yml. Writes a markdown report to
 * $HEALTH_REPORT_PATH (default health-report.md) for the issue body.
 */

import { writeFileSync } from 'node:fs';

const url = process.env.HEALTH_URL || 'https://www.bannquet.com/api/health';
const reportPath = process.env.HEALTH_REPORT_PATH || 'health-report.md';
const timeoutMs = Number(process.env.HEALTH_TIMEOUT_MS || 20_000);

function fail(message, extra) {
  const body = [message, extra].filter(Boolean).join('\n\n');
  console.error(body);
  writeReport(body);
  process.exit(1);
}


function writeReport(markdown) {
  try {
    writeFileSync(reportPath, markdown);
  } catch (err) {
    console.error(`Could not write ${reportPath}: ${err instanceof Error ? err.message : err}`);
  }
}

function formatChecks(checks) {
  const rows = Object.entries(checks).map(([id, check]) => {
    const ok = check?.ok ? 'ok' : 'FAIL';
    const status = check?.status == null ? '—' : String(check.status);
    const ms = check?.durationMs == null ? '—' : `${check.durationMs}ms`;
    const error = check?.error ? String(check.error).replace(/\s+/g, ' ').slice(0, 200) : '';
    return `| ${id} | ${ok} | ${status} | ${ms} | ${error} |`;
  });
  return [
    '| Check | Status | HTTP | Duration | Error |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

function failingIds(checks) {
  return Object.entries(checks)
    .filter(([, check]) => !check?.ok)
    .map(([id]) => id)
    .sort();
}

let response;
try {
  response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'Bannquet-uptime-check' },
    signal: AbortSignal.timeout(timeoutMs),
  });
} catch (err) {
  fail(`Could not reach ${url}: ${err instanceof Error ? err.message : err}`);
}

const text = await response.text();
let report;
try {
  report = JSON.parse(text);
} catch {
  fail(
    `${url} returned HTTP ${response.status} but not JSON.`,
    text.slice(0, 400),
  );
}

const checks = report.checks && typeof report.checks === 'object' ? report.checks : {};
const failed = failingIds(checks);
const markdown = [
  '<!-- health-checks: ' + failed.join(',') + ' -->',
  `# Production health check`,
  '',
  `- URL: ${url}`,
  `- HTTP: ${response.status}`,
  `- Checked at: ${report.checkedAt ?? 'unknown'}`,
  `- Cached: ${report.cached ? 'yes' : 'no'}`,
  `- Overall: ${report.ok ? 'ok' : 'unhealthy'}`,
  '',
  formatChecks(checks),
].join('\n');

writeReport(markdown);
console.log(markdown);

const databaseDown = checks.database && checks.database.ok === false;
if (!response.ok || report.ok !== true || failed.length > 0 || databaseDown) {
  process.exit(1);
}
