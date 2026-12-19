/**
 * Lists webcams with no place link and why; suggests nearest catalog place within the explicit-link threshold.
 *
 *   npm run audit:webcam-places
 */
import { EXPLICIT_PLACE_LINK_MAX_KM, auditWebcamPlaces } from '../../src/lib/mountain-weather/webcam-place-audit';
import { WEBCAM_RULES } from '../../src/lib/mountain-weather/place-webcams';

async function main() {
  const rows = await auditWebcamPlaces();
  const unlinked = rows.filter((r) => r.linkedPlaceIds.length === 0);
  const linked = rows.length - unlinked.length;

  const lines = unlinked.map((row) => {
    const near =
      row.nearest
        ? `${row.nearest.placeName} (${row.nearest.placeId}) · ${row.nearest.distanceKm} km`
        : 'no pin';
    return `- **${row.id}** · ${row.name}\n  - Nearest: ${near}\n  - Reason: ${row.unlinkedReason}`;
  });

  console.log(`# Webcam place audit

Explicit config links may reach **${EXPLICIT_PLACE_LINK_MAX_KM} km**; dynamic auto-links stay within **${WEBCAM_RULES.radiusKm} km** (\`place-webcams.ts\`).

**Summary:** ${rows.length} webcams · ${linked} linked on at least one place · ${unlinked.length} unlinked

${unlinked.length ? `## Unlinked\n\n${lines.join('\n\n')}` : '## Unlinked\n\nNone.'}
`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});