import { describe, expect, it } from 'vitest';

import { getGitlawSavedSignatureUrl, isSignatureTypeEnabled } from './gitlaw-saved-signature';

const DRAWN = 'data:image/png;base64,iVBORw0KGgo=';

describe('getGitlawSavedSignatureUrl', () => {
  it.each([
    ['production', 'https://git.law/esign/complete', 'https://esign.git.law/sign/tok', 'https://git.law'],
    [
      'a staging environment',
      'https://stg-chat.gitlaw.co/esign/complete',
      'https://esign.stg-chat.gitlaw.co/embed/sign/tok',
      'https://stg-chat.gitlaw.co',
    ],
    [
      'an on-demand environment that shares the staging signing host',
      'https://sig.env.stg.gitlaw.co/esign/complete',
      'https://esign.stg.gitlaw.co/sign/tok',
      'https://sig.env.stg.gitlaw.co',
    ],
    [
      'local development',
      'http://localhost:3000/esign/complete',
      'http://localhost:3002/sign/tok',
      'http://localhost:3000',
    ],
  ])('points at the GitLaw app of %s', (_name, redirectUrl, pageUrl, appOrigin) => {
    expect(getGitlawSavedSignatureUrl({ redirectUrl, token: 'tok', pageUrl })).toBe(
      `${appOrigin}/api/esign/saved-signature/tok`,
    );
  });

  it('escapes the token', () => {
    expect(
      getGitlawSavedSignatureUrl({
        redirectUrl: 'https://git.law/esign/complete',
        token: 'a/b?c',
        pageUrl: 'https://esign.git.law/sign/x',
      }),
    ).toBe('https://git.law/api/esign/saved-signature/a%2Fb%3Fc');
  });

  it.each([
    ['no redirect', null],
    ['an empty redirect', ''],
    ['a redirect that is not a URL', 'esign/complete'],
    ['a redirect to another site', 'https://evil.example/esign/complete'],
    ['a site that only ends like ours', 'https://notgit.law/esign/complete'],
    ['a lookalike host', 'https://git.law.evil.example/esign/complete'],
    ['an insecure redirect from a secure page', 'http://git.law/esign/complete'],
  ])('asks no one for %s', (_name, redirectUrl) => {
    expect(
      getGitlawSavedSignatureUrl({ redirectUrl, token: 'tok', pageUrl: 'https://esign.git.law/sign/tok' }),
    ).toBeNull();
  });
});

describe('isSignatureTypeEnabled', () => {
  it('allows every type when the document restricts none', () => {
    expect(isSignatureTypeEnabled(DRAWN, {})).toBe(true);
    expect(isSignatureTypeEnabled('Jane Doe', {})).toBe(true);
  });

  it('refuses typed text on a document that turned typing off', () => {
    expect(isSignatureTypeEnabled('Jane Doe', { typedSignatureEnabled: false })).toBe(false);
    expect(isSignatureTypeEnabled(DRAWN, { typedSignatureEnabled: false })).toBe(true);
  });

  it('refuses an image only when drawing and upload are both off', () => {
    expect(isSignatureTypeEnabled(DRAWN, { drawSignatureEnabled: false })).toBe(true);
    expect(isSignatureTypeEnabled(DRAWN, { uploadSignatureEnabled: false })).toBe(true);
    expect(isSignatureTypeEnabled(DRAWN, { drawSignatureEnabled: false, uploadSignatureEnabled: false })).toBe(false);
    expect(isSignatureTypeEnabled('Jane Doe', { drawSignatureEnabled: false, uploadSignatureEnabled: false })).toBe(
      true,
    );
  });
});
