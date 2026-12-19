import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost, resetGoogleTokenCache } from '../functions/api/join-android-beta';
import { onRequestPost as ttsPost } from '../functions/api/tts';

const ORIGIN = 'https://bridgeaac.org';
const env = {
  GOOGLE_SERVICE_ACCOUNT_EMAIL: 'svc@example.iam.gserviceaccount.com',
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: 'key',
  GOOGLE_WORKSPACE_ADMIN_EMAIL: 'admin@example.org',
  GOOGLE_BETA_GROUP_EMAIL: 'beta@example.org',
  GOOGLE_PLAY_OPT_IN_URL: 'https://play.google.com/apps/testing/org.bridgeaac',
};

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`${ORIGIN}/api/join-android-beta`, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.9', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('Android beta signup', () => {
  let groupStatus = 200;
  let tokenCalls = 0;
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (new URL(url).hostname === 'oauth2.googleapis.com') {
      tokenCalls++;
      return new Response(JSON.stringify({ access_token: 'tok' }), { status: 200 });
    }
    return new Response('{}', { status: groupStatus });
  });

  beforeEach(() => {
    groupStatus = 200;
    tokenCalls = 0;
    resetGoogleTokenCache();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(crypto.subtle, 'importKey').mockResolvedValue({} as CryptoKey);
    vi.spyOn(crypto.subtle, 'sign').mockResolvedValue(new Uint8Array([1, 2, 3]).buffer);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('answers new and existing members the same way', async () => {
    const fresh = await (await onRequestPost({ request: post({ email: 'a@example.com' }), env })).json();
    groupStatus = 409;
    const existing = await (await onRequestPost({ request: post({ email: 'a@example.com' }), env })).json();
    expect(existing).toEqual(fresh);
    expect(fresh).not.toHaveProperty('alreadyMember');
  });

  it('reuses the Google token between signups', async () => {
    await onRequestPost({ request: post({ email: 'a@example.com' }), env });
    await onRequestPost({ request: post({ email: 'b@example.com' }), env });
    expect(tokenCalls).toBe(1);
  });

  it('gives bots that fill the hidden field no opt-in link and adds nobody', async () => {
    const res = await (await onRequestPost({ request: post({ email: 'a@example.com', website: 'x' }), env })).json();
    expect(res).toEqual({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('turns away oversized bodies and rate-limited callers', async () => {
    const big = await onRequestPost({ request: post({ email: 'a@example.com', pad: 'x'.repeat(4000) }), env });
    expect(big.status).toBe(413);
    const limited = await onRequestPost({
      request: post({ email: 'a@example.com' }),
      env: { ...env, BETA_RATE_LIMITER: { limit: async () => ({ success: false }) } },
    });
    expect(limited.status).toBe(429);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('still signs people up when the rate limiter is unavailable', async () => {
    const res = await onRequestPost({
      request: post({ email: 'a@example.com' }),
      env: { ...env, BETA_RATE_LIMITER: { limit: async () => { throw new Error('down'); } } },
    });
    expect(res.status).toBe(200);
  });

  it('refuses oversized speech requests without calling upstream', async () => {
    const res = await ttsPost({
      request: new Request(`${ORIGIN}/api/tts`, {
        method: 'POST',
        headers: { Origin: ORIGIN, 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: 'x'.repeat(5000), tl: 'en' }),
      }),
    });
    expect(res.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
