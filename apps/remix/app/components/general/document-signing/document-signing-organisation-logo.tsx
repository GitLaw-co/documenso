import { cn } from '@documenso/ui/lib/utils';
import { useEffect, useRef, useState } from 'react';

export type DocumentSigningOrganisationLogoProps = {
  logoUrl: string;
  organisationName?: string | null;
};

/**
 * The sending organisation's logo, drawn whole on a white card: fitted within 160x40,
 * never cropped or stretched. The card stays hidden until the image has loaded, so a
 * slow or broken logo leaves the page as it is without one.
 */
export const DocumentSigningOrganisationLogo = ({
  logoUrl,
  organisationName,
}: DocumentSigningOrganisationLogoProps) => {
  const imageRef = useRef<HTMLImageElement>(null);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');

  // An image that settled before hydration fires no load or error event in React,
  // so ask the browser again with a fresh image (served from its cache).
  useEffect(() => {
    if (!imageRef.current?.complete) {
      return;
    }

    const probe = new Image();
    probe.referrerPolicy = 'no-referrer';
    probe.onload = () => setStatus('loaded');
    probe.onerror = () => setStatus('failed');
    probe.src = logoUrl;
  }, [logoUrl]);

  if (status === 'failed') {
    return null;
  }

  return (
    <div
      className={cn(
        'mb-4 rounded-xl bg-white px-3 py-2 shadow-[0_1px_2px_rgba(16,24,40,0.04)] md:mb-2',
        status === 'loaded' ? 'inline-flex' : 'hidden',
      )}
    >
      <img
        ref={imageRef}
        src={logoUrl}
        alt={organisationName ?? ''}
        referrerPolicy="no-referrer"
        className="block h-auto max-h-10 w-auto max-w-40 object-contain"
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('failed')}
      />
    </div>
  );
};
