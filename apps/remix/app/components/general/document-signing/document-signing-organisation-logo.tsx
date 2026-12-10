import { isSquareLogo } from '@documenso/lib/utils/organisation-logo';
import { cn } from '@documenso/ui/lib/utils';
import { useEffect, useRef, useState } from 'react';

export type DocumentSigningOrganisationLogoProps = {
  logoUrl: string;
  organisationName?: string | null;
};

/**
 * The sending organisation's logo, drawn whole, never cropped or stretched: a wide logo
 * on a rounded, padded white card, fitted within 160x40; a square one filling a plain
 * 40px white square with sharp corners, so the logo itself is never rounded.
 * The card stays hidden until the image has loaded, so a slow or broken logo leaves the
 * page as it is without one, and the card never changes shape after it appears.
 */
export const DocumentSigningOrganisationLogo = ({
  logoUrl,
  organisationName,
}: DocumentSigningOrganisationLogoProps) => {
  const imageRef = useRef<HTMLImageElement>(null);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const [isSquare, setIsSquare] = useState(false);

  const onLoaded = (image: HTMLImageElement) => {
    setIsSquare(isSquareLogo(image.naturalWidth, image.naturalHeight));
    setStatus('loaded');
  };

  // An image that settled before hydration fires no load or error event in React,
  // so ask the browser again with a fresh image (served from its cache).
  useEffect(() => {
    if (!imageRef.current?.complete) {
      return;
    }

    const probe = new Image();
    probe.referrerPolicy = 'no-referrer';
    probe.onload = () => onLoaded(probe);
    probe.onerror = () => setStatus('failed');
    probe.src = logoUrl;
  }, [logoUrl]);

  if (status === 'failed') {
    return null;
  }

  return (
    <div
      className={cn(
        'mb-4 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] md:mb-2',
        isSquare ? 'h-10 w-10 rounded-none' : 'rounded-xl px-3 py-2',
        status === 'loaded' ? 'inline-flex' : 'hidden',
      )}
    >
      <img
        ref={imageRef}
        src={logoUrl}
        alt={organisationName ?? ''}
        referrerPolicy="no-referrer"
        className={cn('block object-contain', isSquare ? 'h-full w-full' : 'h-auto max-h-10 w-auto max-w-40')}
        onLoad={(event) => onLoaded(event.currentTarget)}
        onError={() => setStatus('failed')}
      />
    </div>
  );
};
