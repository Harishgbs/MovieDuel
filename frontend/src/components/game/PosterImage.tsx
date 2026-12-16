import { useState, useEffect } from 'react';
import { Film } from 'lucide-react';

interface PosterImageProps {
  src?: string;
  alt: string;
  className?: string;
  iconSize?: number;
}

/**
 * Renders a movie poster thumbnail with no-referrer loading and a fallback icon when missing or blocked.
 */
export function PosterImage({
  src,
  alt,
  className = 'w-8 h-11 rounded',
  iconSize = 14,
}: PosterImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-duel-dark flex items-center justify-center shrink-0 border border-duel-border/60`}
      >
        <Film size={iconSize} className="text-duel-purple-light" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover shrink-0 bg-duel-dark`}
    />
  );
}
