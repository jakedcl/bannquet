import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';

/**
 * A server file may render a 'use client' component, but it may not call a function exported from a 'use client'
 * file: Next compiles that export into a stub that throws at request time ("Attempted to call X() from the server").
 * `next build` and `tsc` both pass, so only a request catches it (this broke /map in production). Shared helpers
 * belong in a plain module under src/lib.
 */
const SRC = resolve(process.cwd(), 'src');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(full);
  }
  return out;
}

const isClient = (source: string) => /^\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/.*\n\s*)*['"]use client['"]/.test(source);

function resolveImport(from: string, spec: string): string | null {
  const base = spec.startsWith('@/') ? join(SRC, spec.slice(2)) : spec.startsWith('.') ? resolve(dirname(from), spec) : null;
  if (!base) return null;
  for (const candidate of [`${base}.tsx`, `${base}.ts`, join(base, 'index.tsx'), join(base, 'index.ts')]) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

test('server modules only import components (not functions) from use-client modules', () => {
  const files = walk(SRC);
  const clientFiles = new Set(files.filter((f) => isClient(readFileSync(f, 'utf8'))));
  const problems: string[] = [];
  for (const file of files) {
    if (clientFiles.has(file)) continue;
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/import\s+(?!type\b)([^;]*?)\s+from\s+['"]([^'"]+)['"]/g)) {
      const target = resolveImport(file, match[2]);
      if (!target || !clientFiles.has(target)) continue;
      const braces = /\{([^}]*)\}/.exec(match[1])?.[1] ?? '';
      for (const raw of braces.split(',')) {
        const name = raw.trim();
        if (!name || name.startsWith('type ')) continue;
        const local = name.split(/\s+as\s+/)[0];
        if (!/^[A-Z]/.test(local)) problems.push(`${file.slice(SRC.length + 1)} imports ${local} from ${match[2]} (use-client)`);
      }
    }
  }
  assert.deepEqual(problems, []);
});
