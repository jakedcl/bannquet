import dynamic from 'next/dynamic';

const PoiDirectoryMap = dynamic(
  () => import('@/components/poi/PoiDirectoryMap').then((mod) => mod.PoiDirectoryMap),
  { ssr: false, loading: () => <p className="text-meta text-ink-2">Loading map…</p> },
);

export { PoiDirectoryMap };