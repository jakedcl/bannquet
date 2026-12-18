/**
 * One-off audit: embed/preview status per webcam. Network-heavy (Compass snapshot feeds).
 * Usage: npx tsx scripts/audit-webcam-embed-previews.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { webcams } from '../src/lib/mountain-weather/webcam-registry.ts';
import { checkWebcamAvailability } from '../src/lib/mountain-weather/webcam-availability.ts';
import { nysmCamFromSourceId, readNysmCamUncached } from '../src/lib/mountain-weather/readers/nys-mesonet-cam.ts';
import { parseCompassCctvRef, readCompassCctvUncached } from '../src/lib/mountain-weather/readers/compass-ne-cctv.ts';
import { syncWebcamPreviewImageUrl } from '../src/lib/mountain-weather/webcam-preview.ts';

const defs = webcams();

const rows = [];
for (const cam of defs) {
  const oldPreview = syncWebcamPreviewImageUrl(cam);
  const hadNoEmbed = cam.presentation === 'link';
  const hadNoPreview =
    cam.presentation === 'embed-image' && !cam.stillUrl && cam.sourceId?.startsWith('nysm-cam');
  const availability = await checkWebcamAvailability(cam);
  let preview = null;
  if (availability.state !== 'down') {
    if (cam.presentation === 'embed-image') {
      const nysm = nysmCamFromSourceId(cam.sourceId);
      if (nysm) {
        const media = await readNysmCamUncached(nysm.stid, nysm.network);
        preview = media.status === 'ok' ? media.data?.imageUrl ?? null : null;
      }
      const compass = parseCompassCctvRef(cam.sourceId);
      if (compass) {
        const media = await readCompassCctvUncached(compass.network, compass.cameraId);
        preview = media.status === 'ok' ? media.data?.imageUrl ?? null : null;
      }
    } else {
      preview = syncWebcamPreviewImageUrl(cam);
    }
  }
  const needsRow =
    hadNoEmbed ||
    hadNoPreview ||
    !oldPreview ||
    availability.state !== 'up' ||
    !preview;
  if (!needsRow) continue;
  rows.push({
    id: cam.id,
    name: cam.name,
    presentation: cam.presentation,
    oldPreview: oldPreview ? 'yes' : 'no',
    state: availability.state,
    reason: availability.reason ?? '',
    preview: preview ? 'yes' : 'no',
  });
}

const lines = [
  '| Camera | Was | Reason (source) | Change | Now |',
  '| --- | --- | --- | --- | --- |',
  ...rows.map((r) => {
    const was = `${r.presentation}${r.oldPreview === 'no' ? ', no card preview' : ''}`;
    const change =
      r.id.startsWith('ne511-') ? 'Compass CCTV ingest + card preview' :
      r.state === 'up' && r.preview === 'yes' ? 'Preview/availability fix' :
      r.reason.includes('still-fallback') ? 'IPCamLive still fallback' :
      '—';
    return `| ${r.name} | ${was} | ${r.reason.slice(0, 80)} | ${change} | ${r.state}, preview ${r.preview} |`;
  }),
];

const out = lines.join('\n');
writeFileSync('/opt/cursor/artifacts/webcam-embed-audit.md', out);
console.log(out);
console.log('\nWrote /opt/cursor/artifacts/webcam-embed-audit.md');