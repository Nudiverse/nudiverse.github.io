// Keep ordinary links available until all three scene controls are ready.
(() => {
  const frames = document.querySelector('#cinema .frames');
  const buttons = [...frames.querySelectorAll('button')];

  function expand(selected) {
    for (const button of buttons) {
      const open = button === selected;
      button.closest('.frame').classList.toggle('active', open);
      button.setAttribute('aria-expanded', String(open));
      document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
    }
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => expand(button));
    button.addEventListener('keydown', event => {
      const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[event.key];
      if (!step || event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      const next = buttons[(index + step + buttons.length) % buttons.length];
      expand(next);
      next.focus({preventScroll: true});
    });
    button.hidden = false;
  });
  expand(buttons[1]);
  frames.classList.add('interactive');
})();
