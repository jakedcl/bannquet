import { tidyLabel } from '@/lib/mountain-weather/format-display';
import type { AvgCell, AvgDateGrid, AvgTableRow } from '@/lib/mountain-weather/avg-types';

export type AvgMatrixColumn = {
  key: string;
  groupLabel: string;
  slotLabel: string;
};

export type AvgMatrixRow = {
  key: string;
  label: string;
  values: AvgCell[];
};

export function mergeAvgDateGrids(grids: AvgDateGrid[]): {
  columns: AvgMatrixColumn[];
  rows: AvgMatrixRow[];
} {
  const columns: AvgMatrixColumn[] = [];
  const rowMap = new Map<string, AvgMatrixRow>();

  for (let gridIndex = 0; gridIndex < grids.length; gridIndex++) {
    const grid = grids[gridIndex]!;
    const groupLabel = grid.dateHeading
      ? (tidyLabel(grid.dateHeading.replace(/^DATE\s+/i, '')) ?? `Period ${gridIndex + 1}`)
      : `Period ${gridIndex + 1}`;
    const timeLabels =
      grid.timeLabels.length > 0
        ? grid.timeLabels
        : grid.rows[0]?.values.map((_, i) => String(i + 1)) ?? [];

    const colStart = columns.length;
    for (let slotIndex = 0; slotIndex < timeLabels.length; slotIndex++) {
      columns.push({
        key: `${gridIndex}-${slotIndex}`,
        groupLabel: (grid.dayLabels?.length === timeLabels.length && grid.dayLabels[slotIndex]) || groupLabel,
        slotLabel: timeLabels[slotIndex] ?? '',
      });
    }

    const seenKeys = new Set<string>();
    for (const row of grid.rows) {
      seenKeys.add(row.key);
      let merged = rowMap.get(row.key);
      if (!merged) {
        merged = { key: row.key, label: row.label, values: Array(colStart).fill(null) };
        rowMap.set(row.key, merged);
      } else if (merged.values.length < colStart) {
        merged.values.push(...Array(colStart - merged.values.length).fill(null));
      }
      merged.values.push(...row.values);
    }

    for (const merged of rowMap.values()) {
      if (!seenKeys.has(merged.key) && merged.values.length < columns.length) {
        merged.values.push(...Array(columns.length - merged.values.length).fill(null));
      }
    }
  }

  const rows = [...rowMap.values()].map((row) => ({
    ...row,
    values: row.values.length < columns.length
      ? [...row.values, ...Array(columns.length - row.values.length).fill(null)]
      : row.values,
  }));

  return { columns, rows };
}