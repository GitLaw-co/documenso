import { GITLAW_HOME_URL } from '@documenso/lib/constants/app';
import type { EmailBrandingColors } from '@documenso/lib/utils/email-branding-colors';
import { createContext, useContext } from 'react';

type BrandingContextValue = {
  brandingEnabled: boolean;
  brandingUrl: string;
  brandingLogo: string;
  brandingCompanyDetails: string;
  brandingHidePoweredBy: boolean;
  brandingColors?: EmailBrandingColors;
};

const BrandingContext = createContext<BrandingContextValue | undefined>(undefined);

const getDefaultBrandingContextValue = (): BrandingContextValue => ({
  brandingEnabled: true,
  brandingUrl: GITLAW_HOME_URL(),
  brandingLogo: `${GITLAW_HOME_URL()}/email-logo.png`,
  brandingCompanyDetails: 'GitLaw',
  brandingHidePoweredBy: true,
});

export const BrandingProvider = (props: { branding?: BrandingContextValue; children: React.ReactNode }) => {
  return (
    <BrandingContext.Provider value={props.branding ?? getDefaultBrandingContextValue()}>
      {props.children}
    </BrandingContext.Provider>
  );
};

export const useBranding = () => {
  const ctx = useContext(BrandingContext);

  if (!ctx) {
    throw new Error('Branding context not found');
  }

  return ctx;
};

export type BrandingSettings = BrandingContextValue;
