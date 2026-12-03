(() => {
  const form = document.querySelector('.jump');
  if (!form) return;
  const input = form.querySelector('input');
  function revealRound() {
    if (!/^#round-\d+$/.test(location.hash)) return;
    const row = document.getElementById(location.hash.slice(1));
    if (!row) return;
    row.closest('details').open = true;
    row.focus({preventScroll: true});
    row.scrollIntoView({block: 'start'});
  }
  form.hidden = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const hash = '#round-' + input.valueAsNumber;
    if (location.hash === hash) revealRound();
    else location.hash = hash;
  });
  window.addEventListener('hashchange', revealRound);
  revealRound();
})();
