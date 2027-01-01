import { afterEach, describe, expect, it, vi } from 'vitest';
import { FUNDRAISER_GOAL_CENTS, onRequestGet } from '../functions/api/fundraiser';

describe('fundraiser total', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns the amount raised and the goal', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ balances: { total_raised: 12345 } }))));
    const res = await onRequestGet();
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('max-age=300');
    expect(await res.json()).toEqual({ ok: true, raisedCents: 12345, goalCents: FUNDRAISER_GOAL_CENTS });
  });

  it('only passes on the total, not the balance', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ name: 'BridgeAAC', balances: { total_raised: 500, balance_cents: 9 } }))));
    const body = await (await onRequestGet()).json();
    expect(Object.keys(body).sort()).toEqual(['goalCents', 'ok', 'raisedCents']);
  });

  it('reports a failure when HCB is down or sends something odd', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })));
    expect((await onRequestGet()).status).toBe(502);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ balances: { total_raised: 'x' } }))));
    expect((await onRequestGet()).status).toBe(502);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    expect((await onRequestGet()).status).toBe(502);
  });
});

describe('fundraiser route', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is served by the site worker', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ balances: { total_raised: 2500 } }))));
    const { default: worker } = await import('../worker/index');
    const assets = { fetch: vi.fn(async () => new Response('asset')) };
    const res = await worker.fetch(new Request('https://bridgeaac.org/api/fundraiser'), { ASSETS: assets });
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect((await res.json()).raisedCents).toBe(2500);
    expect(assets.fetch).not.toHaveBeenCalled();
    const post = await worker.fetch(new Request('https://bridgeaac.org/api/fundraiser', { method: 'POST' }), { ASSETS: assets });
    expect(post.status).toBe(405);
  });
});
