const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Мобильная навигация
const menuToggle = $('#menuToggle');
const mainNav = $('#mainNav');
menuToggle.addEventListener('click', () => {
  const isOpen = mainNav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
});
$$('.main-nav a').forEach(link => link.addEventListener('click', () => mainNav.classList.remove('open')));

// Фильтрация каталога
const filters = $$('.filter');
const products = $$('.product-card');
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(item => item.classList.toggle('active', item === button));
  const category = button.dataset.filter;
  let visible = 0;
  products.forEach(card => {
    const show = category === 'all' || card.dataset.category === category;
    card.hidden = !show;
    if (show) visible++;
  });
  $('#productTotal').textContent = `${visible} ${visible === 1 ? 'позиция' : visible < 5 ? 'позиции' : 'позиций'}`;
}));

// Корзина: демонстрационная клиентская логика без серверной оплаты
let cart = [];
const cartOverlay = $('#cartOverlay');
function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  $('#cartCount').textContent = count;
  $('#cartHeadingCount').textContent = `(${count})`;
  $('#cartTotal').textContent = `${total.toLocaleString('ru-RU')} ₽`;
  $('#cartItems').innerHTML = cart.length ? cart.map((item, index) => `
    <div class="cart-item"><div><strong>${item.name}</strong><br><span>${item.quantity} шт. · ${(item.price * item.quantity).toLocaleString('ru-RU')} ₽</span></div><button type="button" data-remove="${index}">Удалить</button></div>
  `).join('') : '<p class="empty-cart">Пока здесь пусто.<br>Самое время выбрать экипировку.</p>';
}
function openCart() { cartOverlay.classList.add('open'); cartOverlay.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
function closeCart() { cartOverlay.classList.remove('open'); cartOverlay.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
$('#cartOpen').addEventListener('click', openCart);
$('#cartClose').addEventListener('click', closeCart);
cartOverlay.addEventListener('click', event => { if (event.target === cartOverlay) closeCart(); });
$('#productGrid').addEventListener('click', event => {
  const button = event.target.closest('.quick-add');
  if (!button) return;
  const name = button.dataset.name;
  const price = Number(button.dataset.price);
  const existing = cart.find(item => item.name === name);
  if (existing) existing.quantity++;
  else cart.push({ name, price, quantity: 1 });
  renderCart();
  button.textContent = 'Добавлено ✓';
  window.setTimeout(() => { button.textContent = '+ В корзину'; }, 1300);
});
$('#cartItems').addEventListener('click', event => {
  const button = event.target.closest('[data-remove]');
  if (!button) return;
  cart.splice(Number(button.dataset.remove), 1);
  renderCart();
});
$('#checkoutButton').addEventListener('click', () => alert('Это демонстрационная версия магазина. Подключение оформления заказа и оплаты выполняется отдельно.'));

// Поиск по доступным товарам
const searchPanel = $('#searchPanel');
$('.search-toggle').addEventListener('click', () => { searchPanel.classList.toggle('open'); if (searchPanel.classList.contains('open')) $('#searchInput').focus(); });
$('#searchClose').addEventListener('click', () => searchPanel.classList.remove('open'));
$('#searchForm').addEventListener('submit', event => {
  event.preventDefault();
  const query = $('#searchInput').value.trim().toLocaleLowerCase('ru');
  if (!query) { $('#searchMessage').textContent = 'Введите название товара или категорию.'; return; }
  const matches = products.filter(card => card.textContent.toLocaleLowerCase('ru').includes(query));
  filters.forEach(item => item.classList.remove('active'));
  products.forEach(card => { card.hidden = !matches.includes(card); });
  $('#productTotal').textContent = `${matches.length} ${matches.length === 1 ? 'позиция' : matches.length < 5 ? 'позиции' : 'позиций'}`;
  $('#searchMessage').textContent = matches.length ? `Найдено: ${matches.length}. Результаты показаны в каталоге.` : 'По вашему запросу ничего не найдено.';
  $('#catalog').scrollIntoView({ behavior: 'smooth' });
});

// Подписка: проверка формы на стороне браузера, без отправки на сервер
$('#subscribeForm').addEventListener('submit', event => {
  event.preventDefault();
  const email = $('#email');
  if (!email.checkValidity()) { email.reportValidity(); return; }
  $('#formMessage').textContent = 'Спасибо! Форма работает в демонстрационном режиме — подключите сервис рассылки для приёма подписок.';
  email.value = '';
});

document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeCart(); searchPanel.classList.remove('open'); mainNav.classList.remove('open'); } });
renderCart();


// Премиальные эффекты: появление контента, прогресс страницы и мягкий параллакс.
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealTargets = [
    '.section-heading', '.catalog-toolbar', '.product-card', '.feature-image',
    '.feature-copy', '.campaign', '.editorial-top', '.editorial-photo',
    '.editorial-text', '.community-content', '.newsletter > div', '.subscribe-form',
    '.footer-main > *'
  ].join(',');

  if (!reduceMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -45px 0px' });

    $$(revealTargets).forEach((element, index) => {
      element.classList.add('js-reveal');
      if (element.classList.contains('product-card')) {
        element.style.setProperty('--reveal-delay', `${(index % 4) * 85}ms`);
      }
      observer.observe(element);
    });
  }

  const progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.innerHTML = '<span></span>';
  document.body.append(progress);
  const progressBar = $('span', progress);
  let ticking = false;

  const updateScrollEffects = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
    progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, ratio))})`;

    if (!reduceMotion && window.innerWidth > 700) {
      const heroImage = $('.hero-image');
      if (heroImage && window.scrollY < window.innerHeight) {
        heroImage.style.transform = `translate3d(0, ${window.scrollY * 0.12}px, 0) scale(1.015)`;
      }
    }
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateScrollEffects);
  }, { passive: true });
  updateScrollEffects();
})();
