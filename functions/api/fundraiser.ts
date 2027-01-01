export const FUNDRAISER_GOAL_CENTS = 100000;
const HCB_URL = 'https://hcb.hackclub.com/api/v3/organizations/bridgeaac';
const CACHE = { 'Cache-Control': 'public, max-age=300' };

function json(data: Record<string, unknown>, status = 200, headers: Record<string, string> = CACHE): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

export const onRequestGet = async () => {
  try {
    const res = await fetch(HCB_URL, {
      headers: { Accept: 'application/json' },
      cf: { cacheTtl: 300, cacheEverything: true },
    } as RequestInit);
    if (!res.ok) return json({ ok: false }, 502, { 'Cache-Control': 'no-store' });
    const data = (await res.json()) as { balances?: { total_raised?: unknown } };
    const raised = Number(data?.balances?.total_raised);
    if (!Number.isFinite(raised) || raised < 0) return json({ ok: false }, 502, { 'Cache-Control': 'no-store' });
    return json({ ok: true, raisedCents: Math.round(raised), goalCents: FUNDRAISER_GOAL_CENTS });
  } catch {
    return json({ ok: false }, 502, { 'Cache-Control': 'no-store' });
  }
};
