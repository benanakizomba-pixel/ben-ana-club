(() => {
  let installPrompt = null;
  let updateInstallAction = () => {};
  const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const installed = () => window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    updateInstallAction();
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js').catch((error) => {
        console.error('Não foi possível ativar o suporte offline:', error);
      });
    });
  }

  function setupInstall() {
    const main = document.querySelector('main');
    if (!main || installed()) return;

    const style = document.createElement('style');
    style.textContent = `
      .club-install { margin: 14px 0; padding: 16px; border: 1px solid #554321;
        border-radius: 16px; background: #19150e; color: #fff; }
      .club-install p, .club-install-dialog p, .club-install-dialog li {
        line-height: 1.5; color: #ded8cb; }
      .club-install h2, .club-install-dialog h2 { margin: 0 0 8px; color: #e2bf68; }
      .club-install-button { border: 0; border-radius: 10px; padding: 12px 18px;
        background: #d8b45a; color: #15100a; font: bold 16px Arial, sans-serif; cursor: pointer; }
      .club-install-dialog { max-width: min(420px, calc(100vw - 32px)); padding: 22px;
        border: 1px solid #66512a; border-radius: 18px; background: #171410; color: white; }
      .club-install-dialog::backdrop { background: #000a; }
      .club-install-close { margin-top: 12px; border: 1px solid #74613c; border-radius: 10px;
        padding: 10px 15px; background: transparent; color: white; cursor: pointer; }
    `;
    document.head.append(style);

    const card = document.createElement('section');
    card.className = 'club-install';
    card.innerHTML = '<h2>📲 Instalar o Ben &amp; Ana Club</h2>' +
      '<p>Adiciona o Club ao ecrã principal para abrir as aulas com um toque.</p>' +
      '<button class="club-install-button" type="button">Instalar app</button>';
    const anchor = main.querySelector('.hero-slider');
    if (anchor) anchor.after(card);
    else main.prepend(card);

    const dialog = document.createElement('dialog');
    dialog.className = 'club-install-dialog';
    dialog.setAttribute('aria-labelledby', 'club-install-title');
    const steps = isIOS
      ? '<li>Abre benyana.com no Safari.</li><li>Toca em Partilhar (quadrado com seta).</li><li>Escolhe Adicionar ao ecrã principal e confirma.</li>'
      : isAndroid
        ? '<li>Abre benyana.com no Chrome.</li><li>Toca no menu ⋮ do navegador.</li><li>Escolhe Instalar aplicação ou Adicionar ao ecrã principal e confirma.</li>'
        : '<li>No Android, abre no Chrome e procura Instalar aplicação no menu.</li><li>No iPhone, abre no Safari, toca em Partilhar e escolhe Adicionar ao ecrã principal.</li>';
    dialog.innerHTML = '<h2 id="club-install-title">Instalar o Club</h2>' +
      '<p>Se estiveres no WhatsApp ou Instagram, abre primeiro o link no navegador.</p>' +
      '<ol>' + steps + '</ol><button type="button" class="club-install-button" hidden>Instalar app</button> ' +
      '<button type="button" class="club-install-close">Fechar</button>';
    document.body.append(dialog);
    const nativeButton = dialog.querySelector('.club-install-button');
    updateInstallAction = () => { nativeButton.hidden = !installPrompt; };
    updateInstallAction();
    dialog.querySelector('.club-install-close').addEventListener('click', () => dialog.close());
    async function install() {
      if (installPrompt) {
        const prompt = installPrompt;
        installPrompt = null;
        updateInstallAction();
        try {
          await prompt.prompt();
          await prompt.userChoice;
          if (dialog.open) dialog.close();
          return;
        } catch (error) {
          console.error('Não foi possível abrir a instalação:', error);
        }
      }
      if (!dialog.open) dialog.showModal();
    }
    nativeButton.addEventListener('click', install);
    card.querySelector('button').addEventListener('click', install);
    window.addEventListener('appinstalled', () => {
      card.remove();
      dialog.remove();
      installPrompt = null;
      updateInstallAction = () => {};
    });
    if (new URLSearchParams(location.search).get('install') === '1') dialog.showModal();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupInstall);
  else setupInstall();
})();
