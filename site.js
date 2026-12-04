
(async () => {
  'use strict';

  let config = window.EGC_RELEASE || {};

  const button = document.getElementById('download');
  const status = document.getElementById('release-status');

  const logo = document.querySelector('.header .brand img');

  let clicks = 0;
  let timer;

  if (logo) {
    logo.addEventListener('click', event => {
      clicks++;

      clearTimeout(timer);

      timer = setTimeout(() => {
        clicks = 0;
      }, 2000);

      if (clicks === 10) {
        event.preventDefault();
        clicks = 0;
        clearTimeout(timer);

        window.location.assign(
          'https://github.com/ThalyssR/EGC-Launcher-DEV/releases/latest/download/EGC-Launcher-DEV.zip'
        );
      }
    });
  }

  // Buscar a versao oficial automaticamente
  try {
    const response = await fetch(
      'https://api.github.com/repos/ThalyssR/EGC-Site/releases?per_page=100',
      {
        cache: 'no-store',
        signal: AbortSignal.timeout(5000)
      }
    );

    if (!response.ok) {
      throw new Error('API indisponivel');
    }

    const releases = await response.json();

    const oficiais = releases.filter(release =>
      !release.draft &&
      !release.prerelease &&
      /^v\d+\.\d+\.\d+$/.test(release.tag_name) &&
      release.assets.some(asset =>
        asset.name === 'EGC.Launcher.exe' &&
        asset.state === 'uploaded'
      )
    );

    oficiais.sort((a, b) => {
      const x = a.tag_name.slice(1).split('.').map(Number);
      const y = b.tag_name.slice(1).split('.').map(Number);

      return y[0] - x[0] ||
             y[1] - x[1] ||
             y[2] - x[2];
    });

    if (oficiais.length > 0) {
      const release = oficiais[0];

      const exe = release.assets.find(asset =>
        asset.name === 'EGC.Launcher.exe' &&
        asset.state === 'uploaded'
      );

      config = {
        version: release.tag_name.slice(1),
        available: true,
        downloadUrl: exe.browser_download_url,
        size: (exe.size / 1048576)
          .toFixed(1).replace('.', ',') + ' MB',
        sha256: (exe.digest || '').replace(/^sha256:/, '')
      };
    }

  } catch (_) {
    // Usa o versao.js como reserva
  }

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

  try {
    const candidate = new URL(config.downloadUrl);

    const github = candidate.hostname === 'github.com'
      && /^\/ThalyssR\/EGC-Site\/releases\/download\/[^/]+\/EGC\.Launcher\.exe$/i.test(candidate.pathname);

    const drive = candidate.hostname === 'drive.google.com'
      && /^\/file\/d\/[a-zA-Z0-9_-]+\/view\/?$/.test(candidate.pathname);

    if (
      candidate.protocol === 'https:' &&
      !candidate.username &&
      !candidate.password &&
      !candidate.port &&
      (github || drive)
    ) {
      url = candidate;
    }
  } catch (_) {}

  if (config.available === true && url && version) {
    button.href = url.href;
    button.classList.remove('disabled');
    button.removeAttribute('aria-disabled');
    button.removeAttribute('tabindex');

    status.textContent = 'Versão pública ' + version;

    if (
      typeof config.sha256 === 'string' &&
      /^[a-f0-9]{64}$/i.test(config.sha256)
    ) {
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
