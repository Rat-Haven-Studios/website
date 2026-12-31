document.querySelectorAll('.game-embed-placeholder').forEach(placeholder => {
  const width = placeholder.dataset.width || 640;
  const height = placeholder.dataset.height || 380;
  const ratio = `${width} / ${height}`;
  placeholder.style.aspectRatio = ratio;

  placeholder.tabIndex = 0;
  placeholder.setAttribute('role', 'button');
  placeholder.setAttribute('aria-label', 'Play');
  placeholder.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); placeholder.click(); }
  });

  placeholder.addEventListener('click', () => {
    const iframe = document.createElement('iframe');
    iframe.src = placeholder.dataset.src;
    iframe.width = width;
    iframe.height = height;
    iframe.style.aspectRatio = ratio;
    iframe.allowFullscreen = true;
    iframe.className = 'itch-embed';
    placeholder.replaceWith(iframe);
    iframe.focus();
  });
});
