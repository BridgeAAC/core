import { render } from 'preact';
import { App } from './ui/App';
import { boardLocale, loadLanguage, uiLang } from './i18n/t';
import { initSync } from './sync/runtime';
import { startBoardSync } from './sync/boardSync';
import './styles.css';

async function start() {
  try {
    boardLocale.value = localStorage.getItem('bridgeaac.boardLocale') ?? undefined;
  } catch {}
  await Promise.race([loadLanguage(uiLang()), new Promise((r) => setTimeout(r, 1500))]);
  const root = document.getElementById('app');
  if (root) {
    render(<App />, root);
    document.getElementById('intro')?.remove();
  }
  startBoardSync();
  void initSync().catch(() => undefined);
}

void start();
