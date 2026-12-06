import React, { useEffect, useState } from 'react';

/**
 * Turns the logo's flat off-white JPG background into real transparency (in the browser),
 * so the logo sits directly on the page without a white box in light or dark mode.
 */
let cache: Promise<string> | null = null;

function makeTransparent(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        reject(new Error('no 2d context'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const px = data.data;
      const BG = 247; // the logo's background grey-white
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i];
        const g = px[i + 1];
        const b = px[i + 2];
        const m = Math.min(r, g, b);
        let a = 1;
        if (m >= 240) a = 0;
        else if (m > 190) a = (240 - m) / 50;
        if (a === 0) {
          px[i + 3] = 0;
        } else {
          if (a < 1) {
            // remove the white that anti-aliased edge pixels picked up
            px[i] = Math.max(0, Math.min(255, (r - BG * (1 - a)) / a));
            px[i + 1] = Math.max(0, Math.min(255, (g - BG * (1 - a)) / a));
            px[i + 2] = Math.max(0, Math.min(255, (b - BG * (1 - a)) / a));
          }
          px[i + 3] = Math.round(a * 255);
        }
      }
      ctx.putImageData(data, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = src;
  });
}

interface TransparentLogoProps {
  src: string;
  alt: string;
  className?: string;
}

export const TransparentLogo: React.FC<TransparentLogoProps> = ({ src, alt, className }) => {
  const alreadyTransparent = /\.(webp|png|svg)(\?.*)?$/i.test(src);
  const [url, setUrl] = useState<string | null>(alreadyTransparent ? src : null);

  useEffect(() => {
    if (alreadyTransparent) {
      setUrl(src);
      return;
    }
    let alive = true;
    cache = cache ?? makeTransparent(src);
    cache
      .then((u) => alive && setUrl(u))
      .catch(() => {
        cache = null;
        if (alive) setUrl(src); // fall back to the original file
      });
    return () => {
      alive = false;
    };
  }, [src, alreadyTransparent]);

  return (
    <img
      src={url ?? undefined}
      alt={alt}
      draggable={false}
      className={`${className ?? ''} transition-opacity duration-200 ${url ? 'opacity-100' : 'opacity-0'}`}
    />
  );
};
