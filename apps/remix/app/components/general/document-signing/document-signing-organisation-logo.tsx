import { useEffect, useRef, useState } from 'react';

export type DocumentSigningOrganisationLogoProps = {
  logoUrl: string;
  organisationName?: string | null;
};

/**
 * The sending organisation's logo, drawn whole on a white card: fitted within 160x40,
 * never cropped or stretched. Hidden when the image cannot be loaded.
 */
export const DocumentSigningOrganisationLogo = ({
  logoUrl,
  organisationName,
}: DocumentSigningOrganisationLogoProps) => {
  const imageRef = useRef<HTMLImageElement>(null);
  const [hasFailed, setHasFailed] = useState(false);

  // An image that failed before hydration never fires onError in React.
  useEffect(() => {
    const image = imageRef.current;

    if (image?.complete && image.naturalWidth === 0) {
      setHasFailed(true);
    }
  }, [logoUrl]);

  if (hasFailed) {
    return null;
  }

  return (
    <div className="mb-4 inline-flex rounded-xl bg-white px-3 py-2 shadow-[0_1px_2px_rgba(16,24,40,0.04)] md:mb-2">
      <img
        ref={imageRef}
        src={logoUrl}
        alt={organisationName ?? ''}
        className="block h-auto max-h-10 w-auto max-w-40"
        onError={() => setHasFailed(true)}
      />
    </div>
  );
};
