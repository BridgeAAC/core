import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkWebUpdate } from '../src/webUpdate';

function worker(state: ServiceWorkerState) {
  return Object.assign(new EventTarget(), { state, postMessage: vi.fn() });
}

function registration() {
  const reg = {
    active: worker('activated'),
    installing: null as ReturnType<typeof worker> | null,
    waiting: null as ReturnType<typeof worker> | null,
    update: vi.fn(async () => {}),
  };
  vi.stubGlobal('navigator', { onLine: true, serviceWorker: { getRegistration: async () => reg } });
  return reg;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('web updates', () => {
  it('waits for the new worker to activate before allowing a reload', async () => {
    const reg = registration();
    const next = worker('installing');
    reg.update.mockImplementation(async () => { reg.installing = next; });
    const ready = vi.fn();
    const result = checkWebUpdate(new AbortController()).then(ready);
    await vi.waitFor(() => expect(reg.update).toHaveBeenCalledOnce());
    next.state = 'installed';
    next.dispatchEvent(new Event('statechange'));
    expect(next.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    await Promise.resolve();
    expect(ready).not.toHaveBeenCalled();
    next.state = 'activated';
    next.dispatchEvent(new Event('statechange'));
    await result;
    expect(ready).toHaveBeenCalledOnce();
  });

  it('uses a waiting update without starting a second download', async () => {
    const reg = registration();
    const next = reg.waiting = worker('installed');
    const result = checkWebUpdate(new AbortController());
    await vi.waitFor(() => expect(next.postMessage).toHaveBeenCalledOnce());
    next.state = 'activated';
    next.dispatchEvent(new Event('statechange'));
    await result;
    expect(reg.update).not.toHaveBeenCalled();
  });

  it('allows a refresh when the latest worker already controls the app', async () => {
    const reg = registration();
    await checkWebUpdate(new AbortController());
    expect(reg.update).toHaveBeenCalledOnce();
  });

  it('keeps the current page when installation fails', async () => {
    const reg = registration();
    reg.installing = worker('redundant');
    await expect(checkWebUpdate(new AbortController())).rejects.toThrow();
  });

  it('stops a stalled check and allows retry', async () => {
    vi.useFakeTimers();
    const reg = registration();
    reg.update.mockImplementationOnce(() => new Promise<void>(() => {}));
    const stalled = expect(checkWebUpdate(new AbortController())).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(60000);
    await stalled;
    await checkWebUpdate(new AbortController());
    expect(reg.update).toHaveBeenCalledTimes(2);
  });

  it('does not refresh offline', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    await expect(checkWebUpdate(new AbortController())).rejects.toThrow('Offline');
  });

  it('checks for the actual app without a service worker', async () => {
    vi.stubGlobal('navigator', { onLine: true });
    const fetch = vi.fn().mockResolvedValueOnce(new Response('Sign in')).mockResolvedValueOnce(new Response('<div id="app"></div>'));
    vi.stubGlobal('fetch', fetch);
    await expect(checkWebUpdate(new AbortController())).rejects.toThrow();
    await checkWebUpdate(new AbortController());
    expect(fetch).toHaveBeenCalledWith(location.href, expect.objectContaining({ cache: 'reload' }));
  });
});
