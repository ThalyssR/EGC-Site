(() => {
  'use strict';

  const config = window.EGC_RELEASE || {};
  const button = document.getElementById('download');
  const status = document.getElementById('release-status');
  const version = typeof config.version === 'string' && /^\d+\.\d+\.\d+$/.test(config.version)
    ? config.version : '';

  let url;
  try {
    const candidate = new URL(config.downloadUrl);
    const path = /^\/ThalyssR\/EGC-Launcher\/releases\/download\/([A-Za-z0-9._-]+)\/(EGC-Launcher\.exe|EGC\.Launcher\.(\d+\.\d+\.\d+)\.exe|EGC\.Launcher\.exe)$/i.exec(candidate.pathname);
    if (candidate.protocol === 'https:' && candidate.hostname === 'github.com' &&
        !candidate.username && !candidate.password && !candidate.port &&
        !candidate.search && !candidate.hash && path &&
        (path[3] ? path[3] === version : path[1] === 'v' + version)) {
      url = candidate;
    }
  } catch (_) {}

  if (config.available !== true || !url || !version) {
    status.textContent = 'Download público ainda não liberado.';
    document.getElementById('version').textContent = 'Versão a definir';
    return;
  }

  document.getElementById('version').textContent = 'v' + version;
  if (typeof config.size === 'string' && config.size.trim()) {
    document.getElementById('file-size').textContent = config.size.slice(0, 40);
  }
  button.href = url.href;
  button.classList.remove('disabled');
  button.removeAttribute('aria-disabled');
  button.removeAttribute('tabindex');
  status.textContent = 'Versão pública ' + version;

  if (typeof config.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(config.sha256)) {
    document.getElementById('integrity').hidden = false;
    const hash = config.sha256.toLowerCase();
    document.getElementById('hash').textContent = hash;
    const copy = document.getElementById('copy-hash');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(hash);
        copy.textContent = 'Copiado!';
      } catch (_) {
        copy.textContent = 'Selecione e copie o código acima.';
      }
    });
  }
})();
