'use client';

import { useState } from 'react';
import Image from 'next/image';

/**
 * A round member avatar: their photo, or their initial on a green disc.
 * `size` is the box in px. Photos are not resized by Vercel.
 * If the photo fails to load, the initial is shown in the same box.
 */
export function Avatar({
  name,
  src,
  size = 36,
  className = '',
  alt,
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
  alt?: string;
}) {
  const initial = (name.trim()[0] ?? '?').toUpperCase();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showPhoto = Boolean(src) && failedSrc !== src;
  const photoAlt = alt ?? (name.trim() ? `${name.trim()}'s profile photo` : 'Profile photo');

  return (
    <span
      className={`avatar ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(12, Math.round(size * 0.42)) }}
      aria-hidden={showPhoto ? undefined : true}
    >
      {showPhoto ? (
        <Image
          src={src!}
          alt={photoAlt}
          width={size * 2}
          height={size * 2}
          unoptimized
          className="h-full w-full object-cover"
          onError={() => {
            if (src) setFailedSrc(src);
          }}
        />
      ) : (
        initial
      )}
    </span>
  );
}
