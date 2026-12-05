const compactDesign = matchMedia('(max-width: 680px)');

document.querySelectorAll('[data-steps]').forEach(steps => {
  const controls = steps.querySelector('.program-steps__controls');
  const panels = steps.querySelector('.program-steps__panels');
  const buttons = [...controls.querySelectorAll('[data-step]')];
  const entries = buttons.map(button => ({ button, panel: document.getElementById(button.dataset.step) }));
  let selected = 0;

  function select(index, focus = false) {
    selected = index;
    entries.forEach(({ button, panel }, position) => {
      const active = position === selected;
      const state = compactDesign.matches ? 'aria-expanded' : 'aria-selected';
      button.setAttribute(state, String(active));
      button.tabIndex = compactDesign.matches || active ? 0 : -1;
      panel.hidden = !active;
    });
    if (focus) buttons[index].focus();
  }

  function setLayout() {
    const compact = compactDesign.matches;
    if (compact) controls.removeAttribute('role');
    else controls.setAttribute('role', 'tablist');

    entries.forEach(({ button, panel }) => {
      button.removeAttribute(compact ? 'aria-selected' : 'aria-expanded');
      if (compact) {
        button.removeAttribute('role');
        panel.setAttribute('role', 'region');
        panel.removeAttribute('tabindex');
        button.after(panel);
      } else {
        button.setAttribute('role', 'tab');
        panel.setAttribute('role', 'tabpanel');
        panel.tabIndex = 0;
        panels.append(panel);
      }
    });
    select(selected);
  }

  entries.forEach(({ button, panel }, index) => {
    button.id = 'step-' + button.dataset.step;
    button.setAttribute('aria-controls', panel.id);
    panel.setAttribute('aria-labelledby', button.id);
    button.addEventListener('click', () => select(index));
  });

  controls.addEventListener('keydown', event => {
    const index = buttons.indexOf(event.target);
    if (index < 0 || compactDesign.matches) return;
    const destinations = {
      ArrowLeft: index - 1, ArrowUp: index - 1,
      ArrowRight: index + 1, ArrowDown: index + 1,
      Home: 0, End: buttons.length - 1,
    };
    if (!(event.key in destinations)) return;
    event.preventDefault();
    select((destinations[event.key] + buttons.length) % buttons.length, true);
  });

  setLayout();
  compactDesign.addEventListener('change', setLayout);
  controls.hidden = false;
});

const firstAcronym = document.querySelector('.home-acronym details');
if (firstAcronym && compactDesign.matches) firstAcronym.open = true;

document.querySelectorAll('[data-carousel]').forEach(carousel => {
  const track = carousel.querySelector('[data-track]');
  const controls = carousel.querySelector('.carousel-controls');
  const pages = controls.querySelector('[data-pages]');
  const previous = controls.querySelector('[data-slide="-1"]');
  const next = controls.querySelector('[data-slide="1"]');
  const pageLabel = carousel.querySelector('h2').textContent.trim();
  let targets = [];

  function nearestPage() {
    return targets.reduce((best, target, index) =>
      Math.abs(target - track.scrollLeft) < Math.abs(targets[best] - track.scrollLeft) ? index : best, 0);
  }

  function update() {
    const active = nearestPage();
    previous.disabled = active === 0;
    next.disabled = active === targets.length - 1;
    [...pages.children].forEach((button, i) => button.setAttribute('aria-current', String(i === active)));
  }

  function goTo(index) {
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    track.scrollTo({ left: targets[index], behavior });
  }

  function measure() {
    const start = track.firstElementChild.offsetLeft;
    const maxScroll = track.scrollWidth - track.clientWidth;
    targets = [...new Set([...track.children].map(card => Math.min(card.offsetLeft - start, maxScroll)))];
    pages.replaceChildren(...targets.map((_, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', pageLabel + ' ' + (index + 1));
      button.setAttribute('aria-controls', track.id);
      button.addEventListener('click', () => goTo(index));
      return button;
    }));
    controls.hidden = targets.length < 2;
    update();
  }

  previous.addEventListener('click', () => goTo(Math.max(0, nearestPage() - 1)));
  next.addEventListener('click', () => goTo(Math.min(targets.length - 1, nearestPage() + 1)));
  track.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(measure).observe(track);
  measure();
});
