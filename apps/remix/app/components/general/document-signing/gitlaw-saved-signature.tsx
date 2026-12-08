import {
  getGitlawSavedSignatureUrl,
  isSignatureTypeEnabled,
  type TGitlawSavedSignatureOffer,
  ZGitlawSavedSignatureOfferSchema,
} from '@documenso/lib/utils/gitlaw-saved-signature';
import { Checkbox } from '@documenso/ui/primitives/checkbox';
import { Trans } from '@lingui/react/macro';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

import { useRequiredDocumentSigningContext } from './document-signing-provider';

const SAVE_TIMEOUT_MS = 5000;

type GitlawSavedSignatureContextValue = {
  isSaveOffered: boolean;
  shouldSave: boolean;
  setShouldSave: (_value: boolean) => void;
  saveIfChosen: () => Promise<void>;
};

const GitlawSavedSignatureContext = createContext<GitlawSavedSignatureContextValue | null>(null);

export type GitlawSavedSignatureProviderProps = {
  token: string;
  redirectUrl: string | null | undefined;
  typedSignatureEnabled?: boolean;
  uploadSignatureEnabled?: boolean;
  drawSignatureEnabled?: boolean;
  children: React.ReactNode;
};

/**
 * Offers a signed-in GitLaw signer the signature they saved, and saves the one they sign with when they ask.
 *
 * Every failure leaves the signing page as it is without this.
 */
export const GitlawSavedSignatureProvider = ({
  token,
  redirectUrl,
  typedSignatureEnabled,
  uploadSignatureEnabled,
  drawSignatureEnabled,
  children,
}: GitlawSavedSignatureProviderProps) => {
  const { signature, setSignature } = useRequiredDocumentSigningContext();

  const [url, setUrl] = useState<string | null>(null);
  const [offer, setOffer] = useState<TGitlawSavedSignatureOffer | null>(null);
  const [shouldSave, setShouldSave] = useState(false);

  const currentSignature = useRef(signature);
  currentSignature.current = signature;

  useEffect(() => {
    const savedSignatureUrl = getGitlawSavedSignatureUrl({ redirectUrl, token, pageUrl: window.location.href });

    if (!savedSignatureUrl) {
      return;
    }

    const controller = new AbortController();

    const loadOffer = async () => {
      const response = await fetch(savedSignatureUrl, { credentials: 'include', signal: controller.signal });

      if (!response.ok) {
        return;
      }

      const loadedOffer = ZGitlawSavedSignatureOfferSchema.parse(await response.json());

      setUrl(savedSignatureUrl);
      setOffer(loadedOffer);

      const isUsable =
        loadedOffer.signature &&
        isSignatureTypeEnabled(loadedOffer.signature, {
          typedSignatureEnabled,
          uploadSignatureEnabled,
          drawSignatureEnabled,
        });

      if (isUsable && !currentSignature.current) {
        setSignature(loadedOffer.signature);
      }
    };

    void loadOffer().catch(() => null);

    return () => controller.abort();
  }, [token, redirectUrl, typedSignatureEnabled, uploadSignatureEnabled, drawSignatureEnabled, setSignature]);

  const isSaveOffered = Boolean(offer?.callerIsRecipient && signature && signature !== offer.signature);

  const saveIfChosen = async () => {
    if (!url || !offer || !isSaveOffered || !shouldSave || !signature) {
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), SAVE_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signature }),
        signal: controller.signal,
      });

      if (response.ok) {
        setOffer({ ...offer, signature });
      }
    } catch {
      // Saving is a convenience: the document is already signed and must still complete.
    } finally {
      clearTimeout(timeout);
    }
  };

  return (
    <GitlawSavedSignatureContext.Provider value={{ isSaveOffered, shouldSave, setShouldSave, saveIfChosen }}>
      {children}
    </GitlawSavedSignatureContext.Provider>
  );
};

/** Resolves once the signature is saved, or at once when there is nothing to save. */
export const useSaveGitlawSignatureIfChosen = () => {
  const context = useContext(GitlawSavedSignatureContext);

  return async () => {
    await context?.saveIfChosen();
  };
};

export const GitlawSaveSignatureCheckbox = () => {
  const context = useContext(GitlawSavedSignatureContext);

  if (!context?.isSaveOffered) {
    return null;
  }

  return (
    <div className="mt-3 flex items-center gap-2">
      <Checkbox
        id="gitlaw-save-signature"
        checked={context.shouldSave}
        onCheckedChange={(value) => context.setShouldSave(value === true)}
      />
      <label htmlFor="gitlaw-save-signature" className="cursor-pointer text-muted-foreground text-sm">
        <Trans>Save this signature for next time</Trans>
      </label>
    </div>
  );
};
