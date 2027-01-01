import { onRequestPost as joinAndroidBetaPost, type RateLimiter } from '../functions/api/join-android-beta';
import { onRequestPost as ttsPost } from '../functions/api/tts';
import { onRequestGet as fundraiserGet } from '../functions/api/fundraiser';

interface WorkerEnv {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  BETA_RATE_LIMITER?: RateLimiter;
  GOOGLE_SERVICE_ACCOUNT_EMAIL?: string;
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?: string;
  GOOGLE_WORKSPACE_ADMIN_EMAIL?: string;
  GOOGLE_BETA_GROUP_EMAIL?: string;
  GOOGLE_PLAY_OPT_IN_URL?: string;
}

function withApiHeaders(res: Response): Response {
  const out = new Response(res.body, res);
  out.headers.set('X-Content-Type-Options', 'nosniff');
  return out;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/join-android-beta') {
      if (request.method !== 'POST') {
        return withApiHeaders(new Response(null, { status: 405, headers: { Allow: 'POST' } }));
      }
      return withApiHeaders(await joinAndroidBetaPost({ request, env }));
    }

    if (url.pathname === '/api/tts') {
      if (request.method !== 'POST') {
        return withApiHeaders(new Response(null, { status: 405, headers: { Allow: 'POST' } }));
      }
      return withApiHeaders(await ttsPost({ request }));
    }

    if (url.pathname === '/api/fundraiser') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return withApiHeaders(new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } }));
      }
      return withApiHeaders(await fundraiserGet());
    }

    return env.ASSETS.fetch(request);
  },
};
