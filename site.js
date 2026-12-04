
(() => {
  'use strict';

  const config = window.EGC_RELEASE || {};
  const button = document.getElementById('download');
  const status = document.getElementById('release-status');

  const version = typeof config.version === 'string'
    && /^v?\d+(\.\d+){1,3}$/.test(config.version)
    ? config.version.replace(/^v/, '') : '';

  document.getElementById('version').textContent =
    version ? 'v' + version : 'Versão a definir';

  if (typeof config.size === 'string' && config.size.trim()) {
    document.getElementById('file-size').textContent =
      config.size.slice(0, 40);
  }

  let url;
  let host;

  try {
    const candidate = new URL(config.downloadUrl);

    const github = candidate.hostname === 'github.com'
      && /^\/[^/]+\/[^/]+\/releases\/download\/[^/]+\/[^/]+\.(exe|zip)$/i.test(candidate.pathname);

    const drive = candidate.hostname === 'drive.google.com'
      && /^\/file\/d\/[a-zA-Z0-9_-]+\/view\/?$/.test(candidate.pathname);

    if (candidate.protocol === 'https:' &&
        !candidate.username &&
        !candidate.password &&
        !candidate.port &&
        (github || drive)) {
      url = candidate;
      host = github ? 'GitHub' : 'Google Drive';
    }
  } catch (_) {}

  if (config.available === true && url && version) {
    button.href = url.href;
    button.classList.remove('disabled');
    button.removeAttribute('aria-disabled');
    button.removeAttribute('tabindex');

    status.textContent = 'Versão pública ' + version
      + ' · Download pelo ' + host;

    if (typeof config.sha256 === 'string' &&
        /^[a-f0-9]{64}$/i.test(config.sha256)) {

      document.getElementById('integrity').hidden = false;
      document.getElementById('hash').textContent =
        config.sha256.toLowerCase();

      const copy = document.getElementById('copy-hash');

      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(
            config.sha256.toLowerCase()
          );
          copy.textContent = 'Copiado!';
        } catch (_) {
          copy.textContent = 'Selecione e copie o código acima.';
        }
      });
    }
  }
})();
