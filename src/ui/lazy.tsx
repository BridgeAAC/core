import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n/t';

const loaders: Array<() => Promise<unknown>> = [];

export function lazyView<P extends object = object>(load: () => Promise<ComponentType<P>>): ComponentType<P> {
  let ready: ComponentType<P> | null = null;
  let pending: Promise<ComponentType<P>> | null = null;
  const start = () => {
    pending ??= load().then(
      (c) => (ready = c),
      (err: unknown) => {
        pending = null;
        throw err;
      },
    );
    return pending;
  };
  loaders.push(start);

  return function LazyView(props: P) {
    const [state, setState] = useState<'loading' | 'ready' | 'failed'>(ready ? 'ready' : 'loading');
    useEffect(() => {
      if (state !== 'loading') return;
      if (ready) {
        setState('ready');
        return;
      }
      let alive = true;
      start().then(
        () => alive && setState('ready'),
        () => alive && setState('failed'),
      );
      return () => {
        alive = false;
      };
    }, [state]);
    if (ready) {
      const View = ready;
      return <View {...props} />;
    }
    return (
      <div class="lazy-view" role="status">
        {state === 'failed' ? (
          <button type="button" class="btn" onClick={() => setState('loading')}>
            {t('Try again')}
          </button>
        ) : (
          <div class="spinner" />
        )}
      </div>
    );
  };
}

export async function preloadViews(): Promise<void> {
  for (const load of loaders) await load().catch(() => undefined);
}
