'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Map as MlMap } from 'maplibre-gl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { ItemKind } from '@/lib/maps/map-explore';
import {
  communityDetailSelection,
  formatMapDetailSelection,
  parseMapDetailSelection,
  type MapDetailSelection,
} from '@/lib/maps/map-detail-selection';
import { mergeMapDetailIntoSearchParams } from '@/lib/maps/map-detail-url';
import type { MapDetailPayload } from '@/lib/maps/map-detail-types';
import { popupModelToDetail } from '@/lib/maps/map-detail-types';
import type { MapPopupModel } from '@/lib/maps/popup-model';

const DESKTOP_DRAWER_PADDING = 380;

export function useMapDetail({
  map,
  phone,
  syncUrl = true,
  bottomInset = 0,
  applyPadding = true,
}: {
  map: MlMap | null;
  phone: boolean;
  syncUrl?: boolean;
  bottomInset?: number;
  /** False when a docked sidebar owns layout (no floating drawer padding). */
  applyPadding?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [payloads, setPayloads] = useState<readonly MapDetailPayload[]>([]);
  const [at, setAt] = useState<{ lat: number; lng: number } | null>(null);
  const paddingApplied = useRef(false);

  const open = payloads.length > 0;

  const applyMapPadding = useCallback(
    (drawerOpen: boolean) => {
      if (!applyPadding || !map || phone) return;
      if (drawerOpen && !paddingApplied.current) {
        map.setPadding({ top: 0, bottom: 0, left: 0, right: DESKTOP_DRAWER_PADDING });
        paddingApplied.current = true;
      } else if (!drawerOpen && paddingApplied.current) {
        map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
        paddingApplied.current = false;
      }
    },
    [applyPadding, map, phone],
  );

  const syncSelectionUrl = useCallback(
    (selection: MapDetailSelection | null) => {
      if (!syncUrl) return;
      const next = mergeMapDetailIntoSearchParams(new URLSearchParams(searchParams.toString()), selection);
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams, syncUrl],
  );

  const close = useCallback(() => {
    setPayloads([]);
    setAt(null);
    applyMapPadding(false);
    syncSelectionUrl(null);
  }, [applyMapPadding, syncSelectionUrl]);

  const openDetail = useCallback(
    (
      models: readonly MapPopupModel[],
      lngLat: { lng: number; lat: number },
      selection: MapDetailSelection | null = null,
    ) => {
      if (!models.length) {
        close();
        return;
      }
      const rows = models.map((model, index) =>
        popupModelToDetail(model, index === 0 ? selection : null),
      );
      setPayloads(rows);
      setAt(lngLat);
      applyMapPadding(true);
      if (selection) syncSelectionUrl(selection);
      if (map && phone) {
        map.easeTo({
          center: [lngLat.lng, lngLat.lat],
          offset: [0, -Math.min(120, bottomInset / 2)],
          duration: 300,
        });
      } else if (map && !phone) {
        map.easeTo({
          center: [lngLat.lng, lngLat.lat],
          offset: applyPadding ? [-DESKTOP_DRAWER_PADDING / 3, 0] : [0, 0],
          duration: 300,
        });
      }
    },
    [applyPadding, bottomInset, close, map, phone, syncSelectionUrl],
  );

  const openFromCommunity = useCallback(
    (kind: ItemKind, id: string, models: readonly MapPopupModel[], lngLat: { lng: number; lat: number }) => {
      openDetail(models, lngLat, communityDetailSelection(kind, id));
    },
    [openDetail],
  );

  useEffect(() => {
    if (!syncUrl) return;
    const selected = parseMapDetailSelection(searchParams.get('selected'));
    if (!selected || open) return;
    let cancelled = false;
    void fetch(`/api/map/detail?selected=${encodeURIComponent(formatMapDetailSelection(selected))}`, { credentials: 'same-origin' })
      .then((res) => (res.ok ? (res.json() as Promise<MapDetailPayload>) : null))
      .then((body) => {
        if (cancelled || !body) return;
        setPayloads([body]);
        applyMapPadding(true);
        const viewLat = Number(searchParams.get('lat'));
        const viewLng = Number(searchParams.get('lng'));
        if (Number.isFinite(viewLat) && Number.isFinite(viewLng)) {
          setAt({ lat: viewLat, lng: viewLng });
        } else if (body.model.at) {
          setAt(body.model.at);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [applyMapPadding, open, searchParams, syncUrl]);

  return { open, payloads, at, openDetail, openFromCommunity, close };
}