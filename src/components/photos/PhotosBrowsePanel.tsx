'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { Button } from '@/components/hub/Button';
import { Card } from '@/components/hub/Card';
import { PhotoGrid } from '@/components/profile/ProfileLists';
import type { GalleryPhoto } from '@/lib/gallery';

export function PhotosBrowsePanel({
  photos,
  members,
  who,
  before,
  next,
}: {
  photos: GalleryPhoto[];
  members: Array<{ handle: string; name: string }>;
  who: string;
  before: string | null;
  next: string | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return photos;
    return photos.filter((photo) => (photo.caption ?? '').toLowerCase().includes(needle));
  }, [photos, query]);

  const queryHref = (extra: Record<string, string>) => {
    const search = new URLSearchParams({ ...(who ? { who } : {}), ...extra }).toString();
    return search ? `/photos?${search}` : '/photos';
  };

  return (
    <Card>
      <div className="space-y-4">
        <UnifiedFilterBar
          query={query}
          onQueryChange={setQuery}
          searchPlaceholder="Caption"
          shown={shown.length}
          total={photos.length}
          groups={
            members.length > 1
              ? [{
                  id: 'who',
                  label: 'Whose photos',
                  value: who,
                  options: [{ id: '', label: 'Everyone' }, ...members.map((m) => ({ id: m.handle, label: m.name }))],
                  onChange: (id) => router.push(id ? `/photos?who=${encodeURIComponent(id)}` : '/photos'),
                }]
              : []
          }
        />
        {shown.length === 0 ? <p className="text-sm">No photos match.</p> : (
          <PhotoGrid photos={shown} manage={false} profilePath="/photos" wide />
        )}
        {before || next ? (
          <div className="flex flex-wrap gap-2">
            {before ? <Button href={queryHref({})}>Newest</Button> : null}
            {next ? <Button href={queryHref({ before: next })}>Older photos</Button> : null}
          </div>
        ) : null}
      </div>
    </Card>
  );
}