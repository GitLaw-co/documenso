import { prefillGitlawDateFields } from '@documenso/lib/utils/gitlaw-signing-assist';
import type { ComponentProps } from 'react';

import { EmbedSignDocumentV1ClientPage } from '~/components/embed/embed-document-signing-page-v1';

import { DocumentSigningPageViewV1 } from './document-signing-page-view-v1';
import { GitlawSavedSignatureProvider } from './gitlaw-saved-signature';
import { GitlawSigningAssistProvider } from './gitlaw-signing-assist';

export const GitlawDocumentSigningPageViewV1 = (props: ComponentProps<typeof DocumentSigningPageViewV1>) => {
  const { recipient, fields } = props;
  const { documentMeta } = props.document;

  return (
    <GitlawSavedSignatureProvider
      token={recipient.token}
      redirectUrl={documentMeta?.redirectUrl}
      typedSignatureEnabled={documentMeta?.typedSignatureEnabled}
      uploadSignatureEnabled={documentMeta?.uploadSignatureEnabled}
      drawSignatureEnabled={documentMeta?.drawSignatureEnabled}
    >
      <GitlawSigningAssistProvider token={recipient.token} recipientId={recipient.id} fields={fields}>
        <DocumentSigningPageViewV1 {...props} fields={prefillGitlawDateFields(fields, recipient.id, documentMeta)} />
      </GitlawSigningAssistProvider>
    </GitlawSavedSignatureProvider>
  );
};

export const GitlawEmbedSignDocumentV1ClientPage = (props: ComponentProps<typeof EmbedSignDocumentV1ClientPage>) => {
  const { token, recipient, fields, metadata } = props;

  return (
    <GitlawSavedSignatureProvider
      token={token}
      redirectUrl={metadata?.redirectUrl}
      typedSignatureEnabled={metadata?.typedSignatureEnabled}
      uploadSignatureEnabled={metadata?.uploadSignatureEnabled}
      drawSignatureEnabled={metadata?.drawSignatureEnabled}
    >
      <GitlawSigningAssistProvider token={token} recipientId={recipient.id} fields={fields}>
        <EmbedSignDocumentV1ClientPage {...props} fields={prefillGitlawDateFields(fields, recipient.id, metadata)} />
      </GitlawSigningAssistProvider>
    </GitlawSavedSignatureProvider>
  );
};
