// Card view / list view switch on the nav pages. The choice is remembered
// across pages and visits.
const viewGrid = document.querySelector('[data-view-grid]');
const viewButtons = document.querySelectorAll('[data-view]');

function setView(view) {
  viewGrid.classList.toggle('list-view', view === 'list');
  viewButtons.forEach(btn => {
    const active = btn.dataset.view === view;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active);
  });
}

// localStorage throws when the browser blocks site data
function savedView() {
  try { return localStorage.getItem('card-view'); } catch { return null; }
}

viewButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    setView(btn.dataset.view);
    try { localStorage.setItem('card-view', btn.dataset.view); } catch { }
  });
});

setView(savedView() === 'list' ? 'list' : 'cards');
