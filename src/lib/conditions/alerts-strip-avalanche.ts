import { avalancheStripWorthy } from '@/lib/mountain-weather/avalanche-display';
import type { AvalancheProductBundle } from '@/lib/mountain-weather/avalanche-types';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

export type StripAvalancheRow = {
  centerId: string;
  zoneName: string | null;
  label: string;
};

export function stripAvalancheRows(
  centers: SourceResult<AvalancheProductBundle>[],
): StripAvalancheRow[] {
  const rows: StripAvalancheRow[] = [];
  for (const center of centers) {
    if (!center.data || !avalancheStripWorthy(center.status, center.data)) continue;
    const product = center.data;
    const label = product.warningProduct != null
      ? 'Avalanche warning'
      : product.dangerLabel
        ? `${product.dangerLabel} danger`
        : 'High avalanche danger';
    rows.push({
      centerId: product.centerId,
      zoneName: product.zoneName,
      label,
    });
  }
  return rows;
}

export function avalancheStripMiddleCopy(rows: StripAvalancheRow[]): string {
  if (rows.length === 0) return '';
  if (rows.length === 1) {
    const row = rows[0];
    return `${row.label} · ${row.centerId}${row.zoneName ? ` · ${row.zoneName}` : ''}`;
  }
  return rows.map((row) => `${row.centerId}: ${row.label}`).join(' · ');
}