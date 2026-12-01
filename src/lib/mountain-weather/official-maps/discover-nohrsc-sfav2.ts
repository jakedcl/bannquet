import { fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { OfficialMapCatalogEntry } from '@/lib/mountain-weather/official-maps/types';

const PAGE = 'https://www.nohrsc.noaa.gov/snowfall/';

/** Official observed snowfall analysis — NOT the snow model, NOT station tables. */
export async function discoverNohrscSfav2Maps(): Promise<OfficialMapCatalogEntry[]> {
  const fetched = await fetchSourceBody(PAGE, 12_000);
  if (!fetched.ok) return [];
  const tokens = new Set<string>();
  const re = /sfav2_CONUS_(06|24|48|72)h_(\d{10})\.png/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(fetched.text)) !== null) {
    tokens.add(`sfav2_CONUS_${m[1]}h_${m[2]}.png`);
  }
  const out: OfficialMapCatalogEntry[] = [];
  for (const token of [...tokens].sort()) {
    const horizon = token.match(/sfav2_CONUS_(\d+h)_/)?.[1] ?? '24h';
    const yyyymm = token.match(/_(\d{6})\d{4}\.png/)?.[1] ?? '';
    out.push({
      id: `nohrsc-sfav2-${horizon}`,
      label: `Observed snowfall analysis (SFAv2) · ${horizon}`,
      group: 'snow-winter',
      operator: 'NOHRSC',
      kind: 'observed-analysis',
      pageUrl: PAGE,
      imageUrl: `https://www.nohrsc.noaa.gov/snowfall/data/${yyyymm}/${token}`,
      snowHub: true,
      snowTab: true,
      mapsHub: true,
    });
  }
  if (!out.length) {
    const guessed = fetched.text.match(/sfav2_CONUS_[^"'\s]+\.png/i)?.[0];
    if (guessed) {
      const yyyymm = guessed.match(/(\d{6})/)?.[1] ?? '';
      const horizon = guessed.match(/sfav2_CONUS_(\d+h)_/i)?.[1] ?? '24h';
      out.push({
        id: `nohrsc-sfav2-${horizon}`,
        label: `Observed snowfall analysis (SFAv2) · ${horizon}`,
        group: 'snow-winter',
        operator: 'NOHRSC',
        kind: 'observed-analysis',
        pageUrl: PAGE,
        imageUrl: `https://www.nohrsc.noaa.gov/snowfall/data/${yyyymm}/${guessed}`,
        snowHub: true,
        snowTab: true,
        mapsHub: true,
      });
    }
  }
  return out;
}