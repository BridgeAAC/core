import { h, render } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { lazyView, preloadViews } from '../src/ui/lazy';

const View = () => h('p', null, 'loaded');
const mount = (C: ReturnType<typeof lazyView>) => {
  const el = document.body.appendChild(document.createElement('div'));
  render(h(C, {}), el);
  return el;
};
const shows = (el: Element) => vi.waitFor(() => expect(el.textContent).toBe('loaded'), { timeout: 1500 });
afterEach(() => {
  document.body.innerHTML = '';
});

describe('views loaded on demand', () => {
  it('shows the view once it loads', async () => {
    await shows(mount(lazyView(async () => View)));
  });

  it('shows the view when preloading finishes between its first render and its effect', async () => {
    let finish!: (v: typeof View) => void;
    const Lazy = lazyView(() => new Promise<typeof View>((r) => (finish = r)));
    const preloading = preloadViews();
    await vi.waitFor(() => expect(finish).toBeTypeOf('function'));
    const el = mount(Lazy);
    finish(View);
    await preloading;
    await shows(el);
  });

  it('offers another try after a failed load', async () => {
    let tries = 0;
    const el = mount(
      lazyView(async () => {
        if (tries++ === 0) throw new Error('offline');
        return View;
      }),
    );
    await vi.waitFor(() => expect(el.querySelector('button')).not.toBeNull(), { timeout: 1500 });
    el.querySelector('button')!.click();
    await shows(el);
  });
});
