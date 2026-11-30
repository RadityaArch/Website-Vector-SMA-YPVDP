import { useEffect, useState } from 'react';
import { Cpu } from 'lucide-react';
import { getCachedMediaUrl, resolveMediaUrl } from '../utils/firestoreContent.ts';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => {
    if (!src) return '';
    return getCachedMediaUrl(src) ?? (src.startsWith('media://') ? '' : src);
  });

  useEffect(() => {
    setFailed(false);
    if (!src) {
      setResolvedSrc('');
      return;
    }
    if (!src.startsWith('media://')) {
      setResolvedSrc(src);
      return;
    }

    const cached = getCachedMediaUrl(src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }

    let cancelled = false;
    void resolveMediaUrl(src)
      .then((dataUrl) => {
        if (!cancelled) {
          setResolvedSrc(dataUrl);
          if (!dataUrl) setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [src]);

  if (!src || failed || (src.startsWith('media://') && !resolvedSrc)) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#e7f0fc] to-[#d6e4f7] text-[#1e3a8a] p-6 text-center ${className}`}
      >
        <Cpu className="w-8 h-8 opacity-65" aria-hidden="true" />
        <span className="text-xs font-medium text-[#1e3a8a]/80 max-w-[22ch] leading-snug">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
