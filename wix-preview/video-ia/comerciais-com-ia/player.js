const films = document.querySelectorAll('.film video');

for (const film of films) {
  const start = film.parentElement.querySelector('.start-film');
  film.addEventListener('play', () => {
    if (start) start.hidden = true;
    for (const other of films) {
      if (other !== film && !other.paused) other.pause();
    }
  });
  if (!start) continue;
  start.hidden = false;
  start.addEventListener('click', async () => {
    try {
      await film.play();
      film.focus({ preventScroll: true });
    } catch {
      // Leave the native controls available for a retry.
      start.hidden = true;
      film.focus({ preventScroll: true });
    }
  });
}

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const wide = document.querySelector('.wide');
const ease = 'cubic-bezier(.19, 1, .22, 1)';

function revealTitle(title) {
  if (!title.querySelector('.glyph')) {
    title.setAttribute('aria-label', title.textContent);
    const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const letters = Array.from(node.data, character => {
        if (character === ' ') return character;
        const letter = document.createElement('span');
        letter.className = 'glyph';
        letter.setAttribute('aria-hidden', 'true');
        letter.textContent = character;
        return letter;
      });
      node.replaceWith(...letters);
    }
  }
  title.querySelectorAll('.glyph').forEach((letter, index) => {
    letter.animate([
      { transform: 'translateY(.8em) rotateX(-85deg)', opacity: 0 },
      { transform: 'translateY(0) rotateX(0)', opacity: 1 }
    ], { duration: 900, delay: 45 * index, easing: ease, fill: 'backwards' });
  });
}

function revealSection(section) {
  const title = section.querySelector('h1, h2');
  if (title) revealTitle(title);
  const details = section.querySelectorAll('.eyebrow, .lead, .button, p:last-child, figcaption');
  details.forEach((element, index) => {
    element.animate([
      { opacity: 0, translate: '0 32px' },
      { opacity: 1, translate: '0 0' }
    ], { duration: 780, delay: 180 + index * 140, easing: ease, fill: 'backwards' });
  });
}

function updateScene() {
  const bounds = wide.getBoundingClientRect();
  if (bounds.bottom < 0 || bounds.top > innerHeight) return;
  const progress = (innerHeight - bounds.top) / (innerHeight + bounds.height);
  wide.style.setProperty('--drift', (progress - .5) * 18 + '%');
  wide.style.setProperty('--zoom', Math.min(1, .84 + progress * .45));
  wide.style.setProperty('--progress', Math.min(1, progress * 2.6));
}

const entrances = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting && motion.matches) revealSection(entry.target);
  }
});

function configureMotion() {
  entrances.disconnect();
  window.removeEventListener('scroll', updateScene);
  window.removeEventListener('resize', updateScene);
  if (!motion.matches) {
    document.getAnimations().forEach(animation => animation.cancel());
    return;
  }
  document.querySelectorAll('.pitch, .feature, .wide-copy, .footer-inner')
    .forEach(section => entrances.observe(section));
  window.addEventListener('scroll', updateScene, { passive: true });
  window.addEventListener('resize', updateScene);
  updateScene();
}

motion.addEventListener('change', configureMotion);
configureMotion();
