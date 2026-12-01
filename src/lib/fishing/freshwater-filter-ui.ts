import type { FreshwaterLayout } from '@/lib/fishing/freshwater-rows';
import type { FreshwaterTab } from '@/lib/fishing/freshwater-states';

export type FreshwaterSortToggle = 'name' | 'status';

export function showWaterTypeKindPills(tab: FreshwaterTab, kindCount: number): boolean {
  return tab === 'all' && kindCount > 1;
}

export function freshwaterDefaultSort(
  layout: FreshwaterLayout,
  toggle: FreshwaterSortToggle,
): { id: string; dir: 'asc' | 'desc' } {
  if (toggle === 'status' && layout === 'summary') {
    return { id: 'status', dir: 'asc' };
  }
  if (layout === 'River' && toggle === 'status') {
    return { id: 'verdict', dir: 'asc' };
  }
  return { id: 'name', dir: 'asc' };
}

export function readFreshwaterSortToggle(value: string | undefined): FreshwaterSortToggle {
  return value === 'status' ? 'status' : 'name';
}