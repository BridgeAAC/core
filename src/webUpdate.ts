function waitForActivation(worker: ServiceWorker, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    function check() {
      if (signal.aborted || worker.state === 'redundant') {
        reject(new Error('Update interrupted'));
      } else if (worker.state === 'activated') {
        resolve();
      } else {
        if (worker.state === 'installed') worker.postMessage({ type: 'SKIP_WAITING' });
        return;
      }
      worker.removeEventListener('statechange', check);
      signal.removeEventListener('abort', check);
    }
    worker.addEventListener('statechange', check);
    signal.addEventListener('abort', check);
    check();
  });
}

async function prepareUpdate(signal: AbortSignal): Promise<void> {
  if (!navigator.onLine) throw new Error('Offline');
  const registration = await navigator.serviceWorker?.getRegistration();
  if (!registration) {
    const response = await fetch(location.href, { cache: 'reload', signal });
    if (!response.ok || !(await response.text()).includes('id="app"')) {
      throw new Error('App unavailable');
    }
    return;
  }
  if (!registration.installing && !registration.waiting) await registration.update();
  const worker = registration.installing ?? registration.waiting ?? registration.active;
  if (!worker) throw new Error('No active worker');
  await waitForActivation(worker, signal);
}

export async function checkWebUpdate(controller: AbortController): Promise<void> {
  const { signal } = controller;
  const timeout = setTimeout(() => controller.abort(), 60000);
  try {
    await Promise.race([
      prepareUpdate(signal),
      new Promise<never>((_, reject) => {
        signal.addEventListener('abort', () => reject(new Error('Update cancelled')), { once: true });
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}
