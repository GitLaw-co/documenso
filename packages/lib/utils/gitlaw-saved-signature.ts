import { z } from 'zod';

import { isBase64Image } from '../constants/signatures';

export const ZGitlawSavedSignatureOfferSchema = z.object({
  callerIsRecipient: z.boolean(),
  signature: z.string().nullable(),
});

export type TGitlawSavedSignatureOffer = z.infer<typeof ZGitlawSavedSignatureOfferSchema>;

const SITE_LABEL_COUNT = 2;

const siteOf = (hostname: string) => hostname.split('.').slice(-SITE_LABEL_COUNT).join('.');

const parseUrl = (value: string) => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

type GetGitlawSavedSignatureUrlOptions = {
  redirectUrl: string | null | undefined;
  token: string;
  pageUrl: string;
};

/**
 * Where the GitLaw app that sent this document keeps the signer's saved signature, or null.
 *
 * GitLaw's session cookie only travels to its own site, so an app on another site can never
 * know the signer and is not asked.
 */
export const getGitlawSavedSignatureUrl = ({ redirectUrl, token, pageUrl }: GetGitlawSavedSignatureUrlOptions) => {
  const app = redirectUrl ? parseUrl(redirectUrl) : null;
  const page = parseUrl(pageUrl);

  if (!app || !page || app.protocol !== page.protocol || siteOf(app.hostname) !== siteOf(page.hostname)) {
    return null;
  }

  return `${app.origin}/api/esign/saved-signature/${encodeURIComponent(token)}`;
};

type SignatureTypesEnabled = {
  typedSignatureEnabled?: boolean;
  uploadSignatureEnabled?: boolean;
  drawSignatureEnabled?: boolean;
};

/** Mirrors the rule `DocumentSigningProvider` applies to its initial signature. */
export const isSignatureTypeEnabled = (signature: string, enabled: SignatureTypesEnabled) => {
  if (isBase64Image(signature)) {
    return enabled.uploadSignatureEnabled !== false || enabled.drawSignatureEnabled !== false;
  }

  return enabled.typedSignatureEnabled !== false;
};
