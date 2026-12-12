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

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    }
  });
  document.querySelectorAll('.wide-copy, .footer-inner').forEach(section => observer.observe(section));
}
