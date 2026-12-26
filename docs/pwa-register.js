(() => {
  let installPrompt = null;
  let updateAction = () => {};
  const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const installed = () => window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  const seenKey = 'benAnaInstallPopupSeen';
  const hasSeen = () => { try { return localStorage.getItem(seenKey) === '1'; } catch { return false; } };
  const markSeen = () => { try { localStorage.setItem(seenKey, '1'); } catch {} };

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    updateAction();
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js').catch((error) => {
        console.error('Não foi possível ativar o suporte offline:', error);
      });
    });
  }

  function setupInstall() {
    if (!document.querySelector('main') || installed()) return;
    const style = document.createElement('style');
    style.textContent = `
      .club-install-popup { box-sizing: border-box; width: min(390px, calc(100vw - 32px));
        max-height: calc(100dvh - 40px); overflow: auto; padding: 22px;
        border: 1px solid #66512a; border-radius: 22px; background: #171410;
        color: #fff; text-align: left; box-shadow: 0 16px 55px #0009; }
      .club-install-popup::backdrop { background: #0008; }
      .club-install-popup h2 { margin: 12px 0 8px; color: #e2bf68; font-size: 22px; }
      .club-install-popup p, .club-install-popup li { color: #ded8cb; line-height: 1.5; }
      .club-install-popup .club-install-icon { width: 52px; height: 52px; border-radius: 12px; }
      .club-install-popup button, .club-install-link { cursor: pointer; font-family: inherit; }
      .club-install-primary { width: 100%; padding: 12px; border: 0; border-radius: 10px;
        background: #d8b45a; color: #15100a; font-size: 16px; font-weight: bold; }
      .club-install-close { position: absolute; right: 12px; top: 10px; border: 0;
        background: transparent; color: #fff; font-size: 24px; padding: 4px 8px; }
      .club-install-link { border: 0; background: transparent; color: #d8b45a;
        text-decoration: underline; font-size: 13px; padding: 6px; }
      .club-install-popup .club-install-help { margin-top: 10px; text-align: center;
        width: 100%; color: #ded8cb; }
      .club-install-popup ol { padding-left: 22px; }
    `;
    document.head.append(style);

    const dialog = document.createElement('dialog');
    dialog.className = 'club-install-popup';
    dialog.setAttribute('aria-labelledby', 'club-install-title');
    const steps = isIOS
      ? '<li>Abre benyana.com no Safari.</li><li>Toca em Partilhar (quadrado com seta).</li><li>Escolhe Adicionar ao ecrã principal e confirma.</li>'
      : isAndroid
        ? '<li>Abre benyana.com no Chrome.</li><li>Toca no menu ⋮.</li><li>Escolhe Instalar aplicação ou Adicionar ao ecrã principal e confirma.</li>'
        : '<li>No Android, abre no Chrome e procura Instalar aplicação no menu.</li><li>No iPhone, abre no Safari, toca em Partilhar e escolhe Adicionar ao ecrã principal.</li>';
    dialog.innerHTML = '<button type="button" class="club-install-close" aria-label="Fechar">×</button>' +
      '<img class="club-install-icon" src="./assets/pwa-icon-192.png" alt="">' +
      '<h2 id="club-install-title">Ben &amp; Ana Club no teu telemóvel</h2>' +
      '<p>Adiciona o Club ao ecrã principal e abre as aulas com um toque.</p>' +
      '<button type="button" class="club-install-primary">Instalar app</button>' +
      '<button type="button" class="club-install-link club-install-help">Como instalar</button>' +
      '<div class="club-install-steps" hidden><p>Se estiveres no WhatsApp ou Instagram, abre primeiro o link no navegador.</p><ol>' +
      steps + '</ol></div>';
    document.body.append(dialog);
    const primary = dialog.querySelector('.club-install-primary');
    const help = dialog.querySelector('.club-install-help');
    const instructions = dialog.querySelector('.club-install-steps');
    updateAction = () => {
      primary.textContent = installPrompt ? 'Instalar app' : 'Ver passos de instalação';
    };
    updateAction();
    dialog.querySelector('.club-install-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', markSeen);
    help.addEventListener('click', () => { instructions.hidden = !instructions.hidden; });
    primary.addEventListener('click', async () => {
      if (!installPrompt) {
        instructions.hidden = false;
        return;
      }
      const prompt = installPrompt;
      installPrompt = null;
      updateAction();
      try {
        await prompt.prompt();
        await prompt.userChoice;
        if (dialog.open) dialog.close();
      } catch {
        instructions.hidden = false;
      }
    });

    const reopen = document.createElement('button');
    reopen.type = 'button';
    reopen.className = 'club-install-link';
    reopen.textContent = 'Instalar app';
    reopen.addEventListener('click', () => { if (!dialog.open) dialog.showModal(); });
    (document.querySelector('footer') || document.body).append(reopen);

    window.addEventListener('appinstalled', () => {
      markSeen();
      if (dialog.open) dialog.close();
      dialog.remove();
      reopen.remove();
      installPrompt = null;
      updateAction = () => {};
    });

    const requested = new URLSearchParams(location.search).get('install') === '1';
    function showWhenReady() {
      const consent = document.getElementById('analytics-consent');
      if (consent && !consent.hidden) {
        const observer = new MutationObserver(() => {
          if (consent.hidden) { observer.disconnect(); setTimeout(showWhenReady, 700); }
        });
        observer.observe(consent, { attributes: true, attributeFilter: ['hidden'] });
        return;
      }
      if (!installed() && !dialog.open) {
        markSeen();
        dialog.showModal();
      }
    }
    if (requested || ((isIOS || isAndroid) && !hasSeen())) {
      setTimeout(showWhenReady, requested ? 300 : 1800);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupInstall);
  else setupInstall();
})();
