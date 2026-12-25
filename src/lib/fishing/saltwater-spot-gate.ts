/**
 * GIS-backed saltwater spot ids that #317 classifies individually.
 * Stale `catalog_entries` saltwater_spot rows (#313) must not serve pages for ids dropped by classification.
 */
export function gisSpotUsesSaltwaterClassificationGate(id: string): boolean {
  const key = id.trim();
  if (!key) return false;
  if (key.startsWith('shore-')) return true;
  return /^([a-z]{2})f-/.test(key);
}

export function isIdInClassifiedSaltwaterSet(id: string, classifiedIds: ReadonlySet<string>): boolean {
  const key = id.trim();
  if (!gisSpotUsesSaltwaterClassificationGate(key)) return true;
  return classifiedIds.has(key);
}
