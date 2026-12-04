
(() => {
  'use strict';

  const DEV_ORIGIN = 'https://SEU-APP.azurewebsites.net';

  const logo = document.querySelector('.header .brand img');

  let clicks = 0;

  if (!logo) return;

  logo.addEventListener('click', event => {
    clicks++;

    if (clicks >= 10) {
      event.preventDefault();
      clicks = 0;

      window.location.assign(DEV_ORIGIN + '/dev');
    }
  });
})();
