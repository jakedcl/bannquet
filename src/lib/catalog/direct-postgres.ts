/** Node tests use Postgres directly (no Next `unstable_cache`). Set in CI after migrate + catalog:import. */
export function catalogUsesDirectPostgresReads(): boolean {
  return process.env.BANNQUET_CATALOG_DIRECT === '1';
}