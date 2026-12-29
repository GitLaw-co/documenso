import { PDF_VIEWER_CONTENT_SELECTOR } from '@documenso/lib/constants/pdf-viewer';
import { DO_NOT_INVALIDATE_QUERY_ON_MUTATION } from '@documenso/lib/constants/trpc';
import {
  getGitlawKnownValues,
  getGitlawPendingFields,
  getGitlawSignatureFieldToPlace,
} from '@documenso/lib/utils/gitlaw-signing-assist';
import { trpc } from '@documenso/trpc/react';
import type { Field } from '@prisma/client';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useRevalidator } from 'react-router';

import { useRequiredDocumentSigningContext } from './document-signing-provider';

type GitlawSigningAssistContextValue = {
  signatureAddedCount: number;
  applyAddedSignature: (signature: string) => void;
};

const GitlawSigningAssistContext = createContext<GitlawSigningAssistContextValue | null>(null);

export type GitlawSigningAssistProviderProps = {
  token: string;
  recipientId: number;
  fields: Field[];
  children: React.ReactNode;
};

/** Every failure here leaves the field empty, for the signer to fill by hand. */
export const GitlawSigningAssistProvider = ({
  token,
  recipientId,
  fields,
  children,
}: GitlawSigningAssistProviderProps) => {
  const { fullName, email } = useRequiredDocumentSigningContext();
  const { revalidate } = useRevalidator();

  const { mutateAsync: signFieldWithToken } = trpc.field.signFieldWithToken.useMutation(
    DO_NOT_INVALIDATE_QUERY_ON_MUTATION,
  );

  const [signatureAddedCount, setSignatureAddedCount] = useState(0);

  const pendingFields = getGitlawPendingFields(fields, recipientId);
  const nextField = pendingFields.at(0);

  const hasFilledKnownValues = useRef(false);
  const knownValueFieldIds = useRef(new Set<number>());

  useEffect(() => {
    if (hasFilledKnownValues.current) {
      return;
    }

    hasFilledKnownValues.current = true;

    const knownValues = getGitlawKnownValues(fields, recipientId, { fullName, email });

    if (knownValues.length === 0) {
      return;
    }

    knownValueFieldIds.current = new Set(knownValues.map(({ fieldId }) => fieldId));

    void Promise.allSettled(
      knownValues.map(async ({ fieldId, value }) => signFieldWithToken({ token, fieldId, value, isBase64: false })),
    ).then(async () => revalidate());
  }, []);

  const filledByHandCount = fields.filter(
    (field) => field.recipientId === recipientId && field.inserted && !knownValueFieldIds.current.has(field.id),
  ).length;

  const previousFilledByHandCount = useRef(filledByHandCount);
  const shouldStayOnAppliedSignature = useRef(false);
  const isPlacingSignature = useRef(false);

  useEffect(() => {
    const hasFilledAnother = filledByHandCount > previousFilledByHandCount.current;
    const shouldStay = shouldStayOnAppliedSignature.current;

    previousFilledByHandCount.current = filledByHandCount;

    if (!hasFilledAnother) {
      return;
    }

    shouldStayOnAppliedSignature.current = false;

    if (!shouldStay && nextField) {
      scrollToField(nextField);
    }
  }, [filledByHandCount]);

  const applyAddedSignature = (signature: string) => {
    const signatureField = getGitlawSignatureFieldToPlace(fields, recipientId);

    if (!signature || !signatureField || isPlacingSignature.current) {
      return;
    }

    isPlacingSignature.current = true;
    setSignatureAddedCount((count) => count + 1);
    scrollToField(signatureField);
    shouldStayOnAppliedSignature.current = true;

    void signFieldWithToken({
      token,
      fieldId: signatureField.id,
      value: signature,
      isBase64: signature.startsWith('data:image'),
    })
      .then(async () => revalidate())
      .catch(() => {
        shouldStayOnAppliedSignature.current = false;
      })
      .finally(() => {
        isPlacingSignature.current = false;
      });
  };

  return (
    <GitlawSigningAssistContext.Provider value={{ signatureAddedCount, applyAddedSignature }}>
      {children}
    </GitlawSigningAssistContext.Provider>
  );
};

/** Signs the signer's next empty signature field with the signature they just added in the panel. */
export const useApplyAddedGitlawSignature = () => {
  const context = useContext(GitlawSigningAssistContext);

  return context?.applyAddedSignature ?? (() => undefined);
};

/** Closes the phone panel, which covers the document, once the added signature is placed. */
export const useCloseGitlawPanelOnSignatureAdded = (closePanel: () => void) => {
  const signatureAddedCount = useContext(GitlawSigningAssistContext)?.signatureAddedCount ?? 0;

  useEffect(() => {
    if (signatureAddedCount > 0) {
      closePanel();
    }
  }, [signatureAddedCount]);
};

const scrollToField = (field: Field) => {
  const fieldElement = document.getElementById(`field-${field.id}`);

  if (fieldElement) {
    fieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  document.querySelector(PDF_VIEWER_CONTENT_SELECTOR)?.setAttribute('data-scroll-to-page', String(field.page));
};
