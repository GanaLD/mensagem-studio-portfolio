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

const wideCopy = document.querySelector('.wide-copy');
if (wideCopy && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      wideCopy.classList.add('visible');
      observer.disconnect();
    }
  });
  observer.observe(wideCopy);
}
