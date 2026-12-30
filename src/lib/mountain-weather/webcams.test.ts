import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findWebcam,
  webcamsForPlace,
  stationCameraGroups,
  webcamsForStation,
} from '@/lib/mountain-weather/webcams.server';
import {
  webcamPagePath,
  webcamIdFromPagePath,
  webcamMayHaveStillImage,
  webcamStillImageUrl,
} from '@/lib/mountain-weather/webcams';
import { findWebcamInFiles, webcamOperatorUrls, webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';

test('webcamIdFromPagePath reverses webcamPagePath', () => {
  assert.equal(webcamIdFromPagePath('/weather/webcams/mwo-wildcat'), 'mwo-wildcat');
  assert.equal(webcamIdFromPagePath('/weather/stations'), null);
});

test('every webcam has a unique id and a valid page path', () => {
  const ids = webcamsFromFiles().map((w) => w.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const webcam of webcamsFromFiles()) {
    assert.match(webcamPagePath(webcam.id), /^\/weather\/webcams\//);
    assert.match(webcam.viewUrl, /^https:\/\//);
    if (webcam.presentation === 'embed-mp4' || webcam.presentation === 'embed-image') {
      assert.ok(webcam.embedUrl || webcam.sourceId, webcam.id);
    }
    if (webcam.presentation === 'embed-iframe') assert.ok(webcam.embedUrl, webcam.id);
  }
});

test('Whiteface timelapse is linked to WFMS and the four Adirondack places', async () => {
  const cam = await findWebcam('whiteface-summit-timelapse');
  assert.ok(cam);
  assert.equal(cam?.presentation, 'embed-mp4');
  assert.deepEqual(cam?.stationIds, ['WFMS']);
  assert.deepEqual(new Set(cam?.placeIds), new Set(['whiteface-mountain', 'mount-marcy', 'algonquin-peak', 'mount-colden']));
  assert.ok((await webcamsForPlace('mount-marcy')).length >= 1);
  assert.equal((await webcamsForStation('WFMS')).length, 1);
});

test('operator URL list matches one view URL per webcam plus embed URLs', () => {
  const rows = webcamOperatorUrls();
  const views = rows.filter((r) => r.role === 'view');
  assert.equal(views.length, webcamsFromFiles().length);
});

test('Mount Washington Observatory cams avoid the dead todays-summit-conditions slug', async () => {
  for (const webcam of webcamsFromFiles()) {
    assert.doesNotMatch(webcam.viewUrl, /todays-summit-conditions/);
  }
  assert.equal(findWebcamInFiles('mwo-webcam-index'), null);
  assert.equal(webcamsFromFiles().filter((w) => w.id.startsWith('mwo-')).length, 10);
  const washCams = await webcamsForPlace('mount-washington');
  for (const id of [
    'mwo-observation-deck',
    'mwo-observatory-tower',
    'mwo-west-view',
    'mwo-north-view',
    'mwo-wildcat',
    'mwo-bretton-woods',
    'mwo-cog-waumbek-down',
    'mwo-cog-waumbek-up',
  ]) {
    assert.ok(washCams.some((w) => w.id === id), id);
  }
  assert.ok((await webcamsForStation('SUMT')).length >= 4);
  assert.ok((await webcamsForStation('KMWN')).length >= 4);
  assert.ok((await webcamsForStation('WILD')).some((w) => w.id === 'ne-webcam-wildcat-snow-stake'));
  assert.ok((await webcamsForStation('ESSX')).some((w) => w.id === 'nysm-essx-cam'));
});

test('NYS Mesonet mountain site cameras embed latest stills', async () => {
  const wfmb = await findWebcam('nysm-wfmb-cam');
  assert.equal(wfmb?.presentation, 'embed-image');
  assert.equal(wfmb?.sourceId, 'nysm-cam:WFMB');
  assert.equal((await webcamsForStation('WFMB')).length, 1);
  assert.ok((await webcamsForPlace('whiteface-mountain')).some((w) => w.id === 'nysm-wfmb-cam'));
});

test('Sugarbush cameras embed on their own pages and Parks View is omitted', async () => {
  const sugarbush = webcamsFromFiles().filter((w) => w.id.startsWith('sugarbush-'));
  assert.equal(sugarbush.length, 15);
  assert.equal(sugarbush.some((w) => w.embedUrl?.includes('g62DJU12NLs')), false);
  assert.equal(findWebcamInFiles('sugarbush-parks-view'), null);
  for (const webcam of sugarbush) {
    assert.equal(webcam.presentation, 'embed-iframe');
    assert.ok(webcam.embedUrl);
    assert.match(webcam.viewUrl, /sugarbush\.com\/mountain\/webcams/i);
  }
  const summit = webcamsFromFiles().find((w) => w.id === 'sugarbush-summit-stake');
  const mid = webcamsFromFiles().find((w) => w.id === 'sugarbush-mid-stake');
  assert.equal(summit?.kind, 'manual');
  assert.equal(mid?.kind, 'manual');
  assert.match(summit?.embedUrl ?? '', /gWPiruOopeE/);
  assert.equal((await webcamsForStation('SB-SUMMIT-STAKE')).length, 0);
  assert.equal(
    (await webcamsForPlace('mount-ellen')).filter((w) => w.id.startsWith('sugarbush-')).length,
    15,
  );
});
test('still thumbnails come from Mesonet readers or a verified config stillUrl', () => {
  const stills = webcamsFromFiles().filter(webcamMayHaveStillImage).map((w) => w.id).sort();
  assert.deepEqual(stills, [
    'mwo-bretton-woods',
    'mwo-north-view',
    'mwo-observation-deck',
    'mwo-observatory-tower',
    'mwo-west-view',
    'mwo-wildcat',
    'ne-webcam-attitash-base-area',
    'ne-webcam-attitash-bear-peak-base',
    'ne-webcam-attitash-snow-stake',
    'ne-webcam-bear-creek-base',
    'ne-webcam-bear-creek-snowsports',
    'ne-webcam-bear-creek-timberline',
    'ne-webcam-blue-mountain-camera-1',
    'ne-webcam-blue-mountain-camera-2',
    'ne-webcam-blue-mountain-camera-3',
    'ne-webcam-blue-mountain-camera-4',
    'ne-webcam-blue-mountain-camera-5',
    'ne-webcam-blue-mountain-camera-6',
    'ne-webcam-camel-s-hump-camel-s-hump',
    'ne-webcam-camnet-acadia-left',
    'ne-webcam-camnet-acadia-right',
    'ne-webcam-camnet-bluehill-left',
    'ne-webcam-camnet-bluehill-right',
    'ne-webcam-camnet-boston-left',
    'ne-webcam-camnet-boston-right',
    'ne-webcam-camnet-brigantine-left',
    'ne-webcam-camnet-brigantine-right',
    'ne-webcam-camnet-burlington-left',
    'ne-webcam-camnet-burlington-right',
    'ne-webcam-camnet-mtwash',
    'ne-webcam-camnet-nyc-left',
    'ne-webcam-camnet-nyc-right',
    'ne-webcam-cannon-mountain-view',
    'ne-webcam-gore-bear-bear-mountain',
    'ne-webcam-gunstock-base-area',
    'ne-webcam-gunstock-historic-lodge',
    'ne-webcam-gunstock-summit-toward-lake-winnipesaukee',
    'ne-webcam-hidden-valley-avalanche-lodge',
    'ne-webcam-hidden-valley-front-face',
    'ne-webcam-hunter-base-area',
    'ne-webcam-hunter-hunter-east',
    'ne-webcam-hunter-midstation',
    'ne-webcam-hunter-summit',
    'ne-webcam-jfbb-big-boulder-discovery',
    'ne-webcam-jfbb-big-boulder-tannenbaum',
    'ne-webcam-jfbb-jack-frost-discovery',
    'ne-webcam-liberty-alpine-base',
    'ne-webcam-liberty-backside',
    'ne-webcam-liberty-boulder-ridge-tubing',
    'ne-webcam-liberty-courtyard',
    'ne-webcam-liberty-learning-area',
    'ne-webcam-liberty-summit',
    'ne-webcam-mccauley-ptz-summit',
    'ne-webcam-monadnock-link',
    'ne-webcam-montage-camera-1',
    'ne-webcam-montage-camera-2',
    'ne-webcam-montage-camera-3',
    'ne-webcam-moose-lodge-link',
    'ne-webcam-mount-snow-carinthia',
    'ne-webcam-mount-snow-main-base-area',
    'ne-webcam-mount-snow-snow-stake',
    'ne-webcam-mount-snow-summit',
    'ne-webcam-neoc-katahdin-region',
    'ne-webcam-nps-jordan-pond',
    'ne-webcam-okemo-roundhouse',
    'ne-webcam-okemo-snow-stake',
    'ne-webcam-okemo-sugar-house',
    'ne-webcam-okemo-summit',
    'ne-webcam-old-forge-information-center',
    'ne-webcam-old-forge-main-street',
    'ne-webcam-old-forge-mccauley-mountain-base',
    'ne-webcam-old-forge-mccauley-mountain-summit',
    'ne-webcam-old-forge-moose-river',
    'ne-webcam-old-forge-point-park',
    'ne-webcam-old-forge-recreational-center',
    'ne-webcam-old-forge-stillwater-reservoir',
    'ne-webcam-ragged-elmwood-lodge',
    'ne-webcam-ragged-meetinghouse-lodge',
    'ne-webcam-roundtop-disco',
    'ne-webcam-roundtop-j-bar',
    'ne-webcam-roundtop-mountain-view',
    'ne-webcam-royal-bunny-slope',
    'ne-webcam-royal-main-view',
    'ne-webcam-royal-summit',
    'ne-webcam-sawmill-camera-1',
    'ne-webcam-sawmill-camera-2',
    'ne-webcam-seven-springs-north-face-base',
    'ne-webcam-seven-springs-north-face-summit',
    'ne-webcam-seven-springs-stowe-and-wagner-slopes',
    'ne-webcam-seven-springs-tubing-park',
    'ne-webcam-shawnee-mountain-view',
    'ne-webcam-stowe-gondola',
    'ne-webcam-stowe-snow-stake',
    'ne-webcam-stowe-spruce-peak-village',
    'ne-webcam-stowe-stowe',
    'ne-webcam-sunapee-express-lift',
    'ne-webcam-sunapee-spruce-lodge',
    'ne-webcam-sunapee-summit',
    'ne-webcam-whitetail-expert-s-choice',
    'ne-webcam-whitetail-snow-tubing',
    'ne-webcam-whitetail-snowpark',
    'ne-webcam-whitetail-summit',
    'ne-webcam-wildcat-base-area',
    'ne-webcam-wildcat-base-lodge',
    'ne-webcam-wildcat-snow-stake',
    'ne-webcam-wski-sugarloaf-quad-cam',
    'ny-webcam-plattekill-twitch-link',
    'nysm-beac-cam',
    'nysm-ches-cam',
    'nysm-clar-cam',
    'nysm-edin-cam',
    'nysm-elle-cam',
    'nysm-essx-cam',
    'nysm-gabr-cam',
    'nysm-gfal-cam',
    'nysm-hfal-cam',
    'nysm-ilak-cam',
    'nysm-lkpl-cam',
    'nysm-nbra-cam',
    'nysm-newc-cam',
    'nysm-nhud-cam',
    'nysm-oldf-cam',
    'nysm-pise-cam',
    'nysm-raqu-cam',
    'nysm-roxb-cam',
    'nysm-sara-cam',
    'nysm-suff-cam',
    'nysm-tann-cam',
    'nysm-tico-cam',
    'nysm-tupp-cam',
    'nysm-voor-cam',
    'nysm-wall-cam',
    'nysm-wbou-cam',
    'nysm-wfmb-cam',
    'nysm-wfporc-cam',
    'nysm-wgat-cam',
  ]);
});

test('verified Mount Washington stills keep their source credit', async () => {
  const deck = await findWebcam('mwo-observation-deck');
  const tower = await findWebcam('mwo-observatory-tower');
  const north = await findWebcam('mwo-north-view');
  const bretton = await findWebcam('mwo-bretton-woods');
  assert.equal(deck?.stillUrl, 'https://g1.ipcamlive.com/player/snapshot.php?alias=61d49b9c05650');
  assert.equal(deck?.stillCredit, 'IPCamLive');
  assert.equal(await webcamStillImageUrl(deck!), deck?.stillUrl);
  assert.equal(tower?.stillUrl, 'https://g1.ipcamlive.com/player/snapshot.php?alias=628b62b9f11a0');
  assert.equal(tower?.stillCredit, 'IPCamLive');
  assert.equal(north?.stillUrl, 'https://g1.ipcamlive.com/player/snapshot.php?alias=665f45bb4d20f');
  assert.equal(north?.stillCredit, 'IPCamLive');
  assert.equal(bretton?.stillUrl, 'https://i.ytimg.com/vi/lszYWqVLg9w/hqdefault.jpg');
  assert.equal(bretton?.stillCredit, 'YouTube');
});

test('iframe, link, and timelapse cameras without a verified still have no still URL', async () => {
  const samples = await Promise.all([
    findWebcam('mwo-cannon-mountain'),
    findWebcam('mwo-cranmore-meister'),
    findWebcam('mwo-cog-waumbek-down'),
    findWebcam('mwo-cog-waumbek-up'),
    findWebcam('whiteface-summit-timelapse'),
    findWebcam('sugarbush-summit-stake'),
  ]);
  for (const webcam of samples) {
    assert.ok(webcam, 'sample webcam');
    assert.equal(webcam.stillUrl, null);
    assert.equal(webcamMayHaveStillImage(webcam), false);
    assert.equal(await webcamStillImageUrl(webcam), null);
  }
});

test('station pages only call a camera a site camera when it is the station\'s own Mesonet camera', async () => {
  // Mesonet site cameras are mounted at their Mesonet station.
  for (const stid of ['WFMB', 'NEWC', 'LKPL', 'TUPP', 'ESSX']) {
    const groups = await stationCameraGroups(stid);
    assert.deepEqual(groups.map((g) => g.title), ['Camera'], stid);
    assert.equal(groups[0].webcams[0].sourceId, `nysm-cam:${stid}`);
  }
  // Everything else tied to a station is a view from nearby.
  for (const stid of ['WFMS', 'SUMT', 'WILD', 'CANN', 'CRAN', 'BRWD', 'CWAU']) {
    assert.deepEqual((await stationCameraGroups(stid)).map((g) => g.title), ['Nearby cameras'], stid);
  }
  assert.deepEqual(await stationCameraGroups('NO-SUCH-STATION'), []);
});
