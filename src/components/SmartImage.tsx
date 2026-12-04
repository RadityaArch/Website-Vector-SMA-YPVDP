import { useEffect, useState } from 'react';
import { Cpu } from 'lucide-react';
import { getCachedMediaUrl, resolveMediaUrl } from '../utils/firestoreContent.ts';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  hideFallbackContent?: boolean;
  eager?: boolean;
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  hideFallbackContent = false,
  eager = false,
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

  const isMediaUri = src.startsWith('media://');
  const effectiveSrc = isMediaUri ? resolvedSrc : src;

  // While async resolving media:// from Firestore, avoid flashing fallback text/icons
  if (isMediaUri && !effectiveSrc && !failed) {
    return (
      <div
        aria-hidden="true"
        className={`${
          hideFallbackContent
            ? 'bg-gradient-to-br from-[#0e1526] via-[#152344] to-[#0a0d16]'
            : 'bg-gradient-to-br from-[#d9e2ef] to-[#c7d3e6] dark:from-[#151b2b] dark:to-[#0f1422]'
        } ${className}`}
      />
    );
  }

  if (!effectiveSrc || failed) {
    if (hideFallbackContent) {
      return (
        <div
          aria-hidden="true"
          className={`bg-gradient-to-br from-[#0e1526] via-[#152344] to-[#0a0d16] ${className}`}
        />
      );
    }

    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#eef2f8] to-[#dde5f1] dark:from-[#151b2b] dark:to-[#0f1422] text-[#2563eb] dark:text-[#93c5fd] p-6 text-center ${className}`}
      >
        <Cpu className="w-8 h-8 opacity-65" aria-hidden="true" />
        <span className="text-xs font-medium text-[#3f506b] dark:text-[#9aa8c4] max-w-[22ch] leading-snug">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={effectiveSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
