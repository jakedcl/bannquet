/** Map + DB marker for pins imported from Jake's old adkmap export. */
export const ADK_IMPORT_SOURCE = 'adk-import';

export const ADK_IMPORT_TYPE_LABELS: Record<string, string> = {
  canoe_access_points: 'Canoe launch',
  leantos: 'Lean-to',
  parking: 'Parking',
  primitive_sites: 'Campsite',
  trailheads: 'Trailhead',
  viewpoints: 'Viewpoint',
  waterfalls: 'Waterfall',
};

export function adkImportTypeLabel(importType: string): string {
  return ADK_IMPORT_TYPE_LABELS[importType] ?? importType;
}