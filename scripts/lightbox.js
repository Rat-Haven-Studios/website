document.querySelectorAll('[data-lightbox]').forEach(img => {
  img.addEventListener('click', () => {
    // Images in the same gallery can be stepped through; others open alone
    const gallery = img.closest('.screenshot-gallery');
    const images = gallery ? Array.from(gallery.querySelectorAll('[data-lightbox]')) : [img];
    let index = images.indexOf(img);

    const overlay = document.createElement('div');
    overlay.className = 'lightbox-overlay';

    const enlarged = document.createElement('img');
    overlay.appendChild(enlarged);

    const show = i => {
      index = (i + images.length) % images.length;
      enlarged.src = images[index].src;
      enlarged.alt = images[index].alt;
    };
    show(index);

    if (images.length > 1) {
      [['prev', '<', -1], ['next', '>', 1]].forEach(([name, text, step]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn lightbox-step lightbox-${name}`;
        btn.textContent = text;
        btn.setAttribute('aria-label', name === 'prev' ? 'Previous image' : 'Next image');
        btn.addEventListener('click', e => { e.stopPropagation(); show(index + step); });
        overlay.appendChild(btn);
      });
    }

    const onKey = e => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
    };
    const close = () => {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
    };

    overlay.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
  });
});
