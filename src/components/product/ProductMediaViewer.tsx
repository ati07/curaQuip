'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Box } from 'lucide-react';
import type { ProductMedia } from '@/types';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1200&q=80';

// <model-viewer> is a custom element; cast it so TS/JSX accept its attributes.
const ModelViewer = 'model-viewer' as unknown as React.ComponentType<
  React.HTMLAttributes<HTMLElement> & {
    src?: string;
    alt?: string;
    poster?: string;
    ar?: boolean;
    'camera-controls'?: boolean;
    'auto-rotate'?: boolean;
    'shadow-intensity'?: string;
  }
>;

function useModelViewerLoaded(enabled: boolean): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    let active = true;
    // Self-hosted: importing the package (client-only, it touches `window`)
    // registers the <model-viewer> custom element. Code-split so it's only
    // fetched when a 3D model is actually shown. If already defined this is a
    // no-op and whenDefined resolves immediately.
    if (!window.customElements.get('model-viewer')) {
      import('@google/model-viewer').catch(() => {});
    }
    window.customElements.whenDefined('model-viewer').then(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, [enabled]);
  return ready;
}

interface Props {
  media?: ProductMedia;
  productName: string;
}

/** Renders a single product media item — image, video, or interactive 3D model. */
export default function ProductMediaViewer({ media, productName }: Props) {
  const isModel = media?.type === 'model';
  const modelReady = useModelViewerLoaded(isModel);
  const [src, setSrc] = useState(media?.url || FALLBACK_IMAGE);

  useEffect(() => {
    setSrc(media?.url || FALLBACK_IMAGE);
  }, [media?.url]);

  if (!media || media.type === 'image') {
    return (
      <Image
        src={src}
        alt={media?.alt || productName}
        fill
        priority
        className="object-cover"
        referrerPolicy="no-referrer"
        onError={() => setSrc(FALLBACK_IMAGE)}
      />
    );
  }

  if (media.type === 'video') {
    return (
      <video
        key={media.url}
        src={media.url}
        controls
        playsInline
        className="absolute inset-0 h-full w-full bg-black object-contain"
      >
        {productName} video
      </video>
    );
  }

  // 3D model
  return (
    <div className="absolute inset-0">
      {modelReady ? (
        <ModelViewer
          src={media.url}
          alt={media.alt || `${productName} 3D model`}
          camera-controls
          auto-rotate
          ar
          shadow-intensity="1"
          style={{ width: '100%', height: '100%', backgroundColor: '#f8fafc' }}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-50 text-slate-400">
          <Box className="h-8 w-8 animate-pulse text-teal-500" />
          <span className="text-xs font-semibold">Loading 3D model…</span>
        </div>
      )}
    </div>
  );
}
