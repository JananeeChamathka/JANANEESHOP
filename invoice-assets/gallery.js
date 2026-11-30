const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
let cakes = [];
let settings = {};
let category = 'All';
const defaultMessage = "Hi Jananee! I'd like to discuss a cake for my celebration.";
const normalisePhone = value => {
  const digits = String(value || '').replace(/\D/g, '');
  return /^0\d{9}$/.test(digits) ? '94' + digits.slice(1) : digits;
};
function whatsappLink(cakeName) {
  const message = cakeName
    ? 'Hi Jananee! I am interested in the ' + cakeName + '. Can we discuss the date, size and price?'
    : defaultMessage;
  return 'https://wa.me/' + normalisePhone(settings.phone) + '?text=' + encodeURIComponent(message);
}
function applySettings() {
  document.title = settings.name + ' ' + settings.tagline;
  document.querySelectorAll('[data-setting]').forEach(element => {
    element.textContent = settings[element.dataset.setting] || '';
  });
  document.querySelectorAll('[data-call]').forEach(element => {
    element.href = 'tel:+' + normalisePhone(settings.phone);
  });
  document.querySelectorAll('[data-whatsapp]').forEach(element => element.href = whatsappLink());
  if (settings.headline && settings.headline !== 'A little sweetness. A lot of love.') {
    $('#headline').textContent = settings.headline;
  }
  $('#description').textContent = settings.description;
  $('#contactText').textContent = settings.contactText;
  $('#contactEmail').href = 'mailto:' + settings.email;
}
function renderFilters() {
  $('#filters').innerHTML = ['All', ...new Set(cakes.map(cake => cake.category))].map(value =>
    '<button type="button" data-filter="' + esc(value) + '" aria-pressed="' + (value === category) + '">' +
    esc(value === 'All' ? 'All cakes' : value) + '</button>'
  ).join('');
}
function render() {
  const query = $('#cakeSearch').value.trim().toLowerCase();
  const filtered = cakes.filter(cake =>
    (category === 'All' || cake.category === category) &&
    (cake.name + ' ' + cake.description).toLowerCase().includes(query)
  );
  $('#clearSearch').hidden = !query && category === 'All';
  $('#resultCount').textContent = filtered.length + (filtered.length === 1 ? ' cake' : ' cakes') + ' to explore';
  $('#cakeGrid').innerHTML = filtered.length ? filtered.map(cake => `
    <article class="cake-card">
      <button class="cake-photo" data-view="${esc(cake.id)}" aria-label="View ${esc(cake.name)}">
        <img src="${esc(cake.image)}" alt="${esc(cake.name)}" loading="lazy" decoding="async">
        <span class="view-photo">View cake</span>
      </button>
      <div class="cake-info"><p class="eyebrow">${esc(cake.category)}</p><h3>${esc(cake.name)}</h3>
      <p>${esc(cake.description)}</p><a href="${esc(whatsappLink(cake.name))}" target="_blank" rel="noopener noreferrer">Enquire on WhatsApp</a></div>
    </article>`).join('') : '<div class="empty"><h3>' +
    (cakes.length ? 'A different cake in mind?' : 'Your next cake starts with a conversation.') +
    '</h3><p>' + (cakes.length ? 'Try another search, or send us your ideas.' : 'Chat with Jananee to discuss your celebration.') +
    '</p><a class="button secondary" href="' + esc(whatsappLink()) +
    '" target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></div>';
}
function renderHero() {
  const ordered = [...cakes.filter(cake => cake.featured), ...cakes.filter(cake => !cake.featured)].slice(0, 3);
  if (!ordered.length) {
    $('#heroCollage').innerHTML = '<div class="hero-empty"><h2>Your next sweet memory starts here.</h2><a class="button primary" href="#contact">Talk to Jananee</a></div>';
    return;
  }
  $('#heroCollage').innerHTML = '<div class="hero-showcase">' + ordered.map((cake, index) =>
    '<button class="hero-cake" data-hero-view="' + esc(cake.id) + '" aria-label="View ' + esc(cake.name) + '">' +
    '<img ' + (index === 0 ? 'id="heroImage" fetchpriority="high" ' : '') + 'src="' + esc(cake.image) + '" alt="' + esc(cake.name) + '">' +
    '<span class="hero-caption"><small>' + esc(cake.category) + '</small><strong>' + esc(cake.name) + '</strong><span>View cake</span></span></button>'
  ).join('') + '</div>';
}
let detailTrigger = null;
function showDetail(id, trigger) {
  const cake = cakes.find(value => value.id === id);
  if (!cake) return;
  detailTrigger = trigger;
  $('#detailImage').src = cake.image;
  $('#detailImage').alt = cake.name;
  $('#detailName').textContent = cake.name;
  $('#detailCategory').textContent = cake.category;
  $('#detailDescription').textContent = cake.description;
  $('#detailWhatsapp').href = whatsappLink(cake.name);
  $('#cakeDialog').showModal();
}
$('#cakeGrid').addEventListener('click', event => {
  const button = event.target.closest('[data-view]');
  if (button) showDetail(button.dataset.view, button);
});
$('#heroCollage').addEventListener('click', event => {
  const button = event.target.closest('[data-hero-view]');
  if (button) showDetail(button.dataset.heroView, button);
});
$('#closeCake').onclick = () => $('#cakeDialog').close();
$('#cakeDialog').addEventListener('close', () => detailTrigger?.focus());
$('#cakeDialog').addEventListener('click', event => {
  if (event.target !== event.currentTarget) return;
  const rect = event.currentTarget.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
});
$('#filters').onclick = event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  category = button.dataset.filter;
  renderFilters();
  render();
};
$('#cakeSearch').oninput = render;
$('#clearSearch').onclick = () => {
  category = 'All';
  $('#cakeSearch').value = '';
  renderFilters();
  render();
};
const menu = $('#menuToggle');
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  $('#mainNav').classList.remove('open');
}
menu.onclick = () => {
  const expanded = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(expanded));
  $('#mainNav').classList.toggle('open', expanded);
};
$('#mainNav').addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
$('#backToTop').onclick = () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'instant' : 'smooth' });
window.addEventListener('scroll', () => {
  $('#backToTop').hidden = window.scrollY < 800;
  $('#siteHeader').classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });
async function load() {
  $('#galleryError').hidden = true;
  $('#retryGallery').hidden = true;
  $('#cakeGrid').setAttribute('aria-busy', 'true');
  try {
    const response = await fetch('/api/gallery');
    if (!response.ok) throw Error('The collection could not be loaded. Please try again or contact Jananee.');
    const data = await response.json();
    cakes = data.cakes;
    settings = data.settings;
    applySettings();
    renderHero();
    renderFilters();
    render();
  } catch (error) {
    $('#galleryError').textContent = error.message;
    $('#galleryError').hidden = false;
    $('#retryGallery').hidden = false;
    $('#resultCount').textContent = 'Collection unavailable';
    $('#cakeGrid').innerHTML = '';
  } finally {
    $('#cakeGrid').setAttribute('aria-busy', 'false');
  }
}
$('#retryGallery').onclick = load;
load();
