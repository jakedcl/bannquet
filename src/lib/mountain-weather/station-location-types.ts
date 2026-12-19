/** Where a station is (coordinates + provenance). Shared by runtime blobs and config files. */
export type StationLocation = {
  lat: number;
  lon: number;
  elevationFt: number | null;
  basis: string;
  approximate: boolean;
};