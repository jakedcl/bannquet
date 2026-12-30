/** Only change providers whose players accept silent playback parameters. */
export function webcamPlaybackUrl(src: string, reducedMotion: boolean): string {
  const url = URL.parse(src);
  if (!url || url.protocol !== 'https:') return src;
  const youtube = ['www.youtube.com', 'www.youtube-nocookie.com', 'camstreamer.com'].includes(url.hostname);
  if (!youtube && url.hostname !== 'g1.ipcamlive.com') return src;
  url.searchParams.set('autoplay', reducedMotion ? '0' : '1');
  url.searchParams.set('mute', '1');
  if (youtube) url.searchParams.set('playsinline', '1');
  return url.href;
}
