import type { AvgBulletin, AvgCell, AvgDateGrid, AvgPoint, AvgTableRow } from '@/lib/mountain-weather/avg-types';
import { normalizeAvgSearchKey, parseAvgToken } from '@/lib/mountain-weather/parse/avg-values';
import { detectSeasonalOffMessage } from '@/lib/mountain-weather/parse/seasonal-off';

const OFF_SEASON_AVG = [
  /avalanche weather guidance.*not/i,
  /no (?:avg|avalanche weather guidance) (?:will be )?issued/i,
];

function detectAvgSeasonal(text: string): string | null {
  for (const re of OFF_SEASON_AVG) {
    const hit = text.match(re);
    if (hit) return hit[0];
  }
  return detectSeasonalOffMessage(text);
}

function parseElevationFt(title: string): number | null {
  const match = title.match(/\((\d[\d,]*)\s*ft\)/i);
  if (!match) return null;
  const n = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

function splitPointBlocks(text: string): string[] {
  const parts = text.split(/\n\s*\.\.\./);
  const blocks: string[] = [];
  for (let i = 1; i < parts.length; i++) {
    const chunk = `...${parts[i]}`;
    const end = chunk.indexOf('\n\n...');
    blocks.push(end === -1 ? chunk : chunk.slice(0, end));
  }
  return blocks;
}

function rowLabelKey(label: string): string {
  // "Cloud Cover" and "Cloud Cover (%)" are two rows.
  return label
    .replace(/^(cloud cover) \(%\)$/i, '$1 pct')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

type Token = { text: string; end: number };

function tokensOf(line: string, from = 0): Token[] {
  return [...line.slice(from).matchAll(/\S+/g)].map((m) => ({ text: m[0], end: from + m.index + m[0].length }));
}

/** Where each time column ends, from the "Time (LT)   19   22 ..." line. */
function timeColumns(segmentLines: string[]): Token[] {
  const line = segmentLines.find((l) => /^\s*Time \(LT\)/i.test(l));
  return line ? tokensOf(line, line.indexOf(')') + 1) : [];
}

/**
 * A row's numbers put under the hours they were printed under. Gusts, 6-hour snow and highs are only
 * given for some hours, so counting from the left would move them to earlier hours.
 */
function valuesByColumn(tokens: Token[], columns: Token[]): AvgCell[] {
  const plain = () => tokens.map((t) => parseAvgToken(t.text));
  if (columns.length === 0 || tokens.length === 0 || tokens.length === columns.length) return plain();
  const values: AvgCell[] = Array(columns.length).fill(null);
  const taken = new Set<number>();
  for (const token of tokens) {
    const at = columns.findIndex((c) => Math.abs(c.end - token.end) <= 2);
    // A number under no hour, or two under one: the row cannot be read safely.
    if (at < 0 || taken.has(at)) return [];
    taken.add(at);
    values[at] = parseAvgToken(token.text);
  }
  return values;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dayLabel(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${DAY_NAMES[date.getUTCDay()]} ${two(date.getUTCMonth() + 1)}/${two(date.getUTCDate())}/${two(date.getUTCFullYear() % 100)}`;
}

/** The date of each column: a new day starts where the hour drops, and one printed date anchors the rest. */
export function avgDayLabels(headingLine: string, columns: Token[]): string[] {
  let day = 0;
  const days = columns.map((c, i) => {
    if (i > 0 && Number(c.text) < Number(columns[i - 1].text)) day += 1;
    return day;
  });
  const date = headingLine.match(/[A-Za-z]+\s+(\d{2})\/(\d{2})\/(\d{2})/);
  if (!date || columns.length === 0) return [];
  const center = date.index! + date[0].length / 2;
  // The first printed date sits over its own columns.
  const under = columns.reduce((best, c, i) => (Math.abs(c.end - center) < Math.abs(columns[best].end - center) ? i : best), 0);
  const anchor = Date.UTC(2000 + Number(date[3]), Number(date[1]) - 1, Number(date[2]));
  return days.map((d) => dayLabel(new Date(anchor + (d - days[under]) * 86_400_000)));
}

function parseDataLine(line: string, columns: Token[]): AvgTableRow | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('Date ') || trimmed.startsWith('DATE ')) return null;
  // The source prints a second clock row (7P, 10P...) beneath TIME (LT).
  // It supplies column labels, not forecast measurements.
  if (/^\d{1,2}[AP](?:\s+\d{1,2}[AP]){3,}$/i.test(trimmed)) return null;
  const match = trimmed.match(/^([\dA-Za-z][\dA-Za-z0-9 /()%:\-]+?)\s{2,}(.+)$/);
  const labelOnly = trimmed.match(/^([\dA-Za-z][\dA-Za-z0-9 /()%:\-]+?)\s*$/);
  const label = (match?.[1] ?? labelOnly?.[1])?.trim();
  if (!label) return null;
  if (label === 'Time (LT)' || label === 'TIME (LT)') return null;
  const values = match ? valuesByColumn(tokensOf(line, line.indexOf(match[1]) + match[1].length), columns) : [];
  if (values.length === 0 && !labelOnly && !match) return null;
  return { key: rowLabelKey(label), label, values };
}

function parseTimeLabels(segmentLines: string[]): string[] {
  const timeIdx = segmentLines.findIndex((l) => /^Time \(LT\)/i.test(l) || /^TIME \(LT\)/i.test(l));
  if (timeIdx === -1) return [];
  for (let i = timeIdx + 1; i < Math.min(timeIdx + 4, segmentLines.length); i++) {
    const tokens = segmentLines[i].split(/\s+/).filter(Boolean);
    const hourish = tokens.filter((t) => /^\d{1,2}$/.test(t) || /^\d{1,2}[ap]$/i.test(t));
    if (hourish.length >= 4) return tokens;
  }
  return [];
}

function parseDateGrids(block: string): AvgDateGrid[] {
  const lines = block.split('\n');
  const grids: AvgDateGrid[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!/^\s*Date\s+/i.test(line)) {
      i += 1;
      continue;
    }
    const dateHeading = line.trim();
    const segmentLines: string[] = [];
    i += 1;
    while (i < lines.length && !/^\s*Date\s+/i.test(lines[i])) {
      segmentLines.push(lines[i]);
      i += 1;
    }
    const rows: AvgTableRow[] = [];
    const columns = timeColumns(segmentLines);
    for (const segLine of segmentLines) {
      const row = parseDataLine(segLine, columns);
      if (row) rows.push(row);
    }
    if (rows.length > 0) {
      grids.push({
        dateHeading,
        timeLabels: parseTimeLabels(segmentLines.map((l) => l.trim())),
        dayLabels: avgDayLabels(line, columns),
        rows,
      });
    }
  }
  return grids;
}

function parsePointBlock(block: string): AvgPoint | null {
  const titleMatch = block.match(/\.\.\.([\s\S]*?)\.\.\./);
  if (!titleMatch) return null;
  const title = titleMatch[1].replace(/\s+/g, ' ').trim();
  if (!title) return null;
  const grids = parseDateGrids(block);
  if (grids.length === 0) return null;
  return {
    title,
    elevationFt: parseElevationFt(title),
    searchKey: normalizeAvgSearchKey(title),
    grids,
  };
}

export function parseAvgBulletin(
  productText: string,
  issuanceTime: string | null,
  productId: string | null,
): AvgBulletin {
  const seasonalMessage = detectAvgSeasonal(productText);
  const blocks = splitPointBlocks(productText);
  const points = blocks.map(parsePointBlock).filter((p): p is AvgPoint => p !== null);
  return {
    issuanceTime,
    productId,
    points,
    seasonalOff: seasonalMessage !== null && points.length === 0,
    seasonalMessage,
  };
}

export function pickAvgPoint(bulletin: AvgBulletin, pointMatch: string): AvgPoint | null {
  const needle = normalizeAvgSearchKey(pointMatch);
  const exact = bulletin.points.find((p) => p.searchKey === needle);
  if (exact) return exact;
  return (
    bulletin.points.find(
      (p) => p.searchKey.includes(needle) || needle.includes(p.searchKey) || p.title.toUpperCase().includes(pointMatch.toUpperCase()),
    ) ?? null
  );
}
