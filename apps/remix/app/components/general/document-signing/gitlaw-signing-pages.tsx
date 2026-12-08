import type { ComponentProps } from 'react';

import { EmbedSignDocumentV1ClientPage } from '~/components/embed/embed-document-signing-page-v1';

import { DocumentSigningPageViewV1 } from './document-signing-page-view-v1';
import { GitlawSavedSignatureProvider } from './gitlaw-saved-signature';

export const GitlawDocumentSigningPageViewV1 = (props: ComponentProps<typeof DocumentSigningPageViewV1>) => {
  const { documentMeta } = props.document;

  return (
    <GitlawSavedSignatureProvider
      token={props.recipient.token}
      redirectUrl={documentMeta?.redirectUrl}
      typedSignatureEnabled={documentMeta?.typedSignatureEnabled}
      uploadSignatureEnabled={documentMeta?.uploadSignatureEnabled}
      drawSignatureEnabled={documentMeta?.drawSignatureEnabled}
    >
      <DocumentSigningPageViewV1 {...props} />
    </GitlawSavedSignatureProvider>
  );
};

export const GitlawEmbedSignDocumentV1ClientPage = (props: ComponentProps<typeof EmbedSignDocumentV1ClientPage>) => {
  const { metadata } = props;

  return (
    <GitlawSavedSignatureProvider
      token={props.token}
      redirectUrl={metadata?.redirectUrl}
      typedSignatureEnabled={metadata?.typedSignatureEnabled}
      uploadSignatureEnabled={metadata?.uploadSignatureEnabled}
      drawSignatureEnabled={metadata?.drawSignatureEnabled}
    >
      <EmbedSignDocumentV1ClientPage {...props} />
    </GitlawSavedSignatureProvider>
  );
};
