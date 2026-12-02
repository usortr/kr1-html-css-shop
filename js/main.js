'use strict';

/* ============================================================
   SpruceMarket — общий рендеринг и взаимодействие.
   Bootstrap не используется: меню, модальные окна (<dialog>),
   уведомления и валидация форм реализованы на vanilla JS.
   ============================================================ */

/* === 1. Инлайновые SVG-иконки (вместо иконочного шрифта) === */
const ICONS = {
  star: '<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z" fill="currentColor" stroke="none"/>',
  starEmpty: '<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/>',
  cartPlus: '<path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.55L20.5 8H6.2"/><path d="M12 3v5M9.5 5.5h5"/>',
  truck: '<path d="M3 6.5h11v9H3zM14 9.5h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 12.5h9L17.5 7"/>'
};

function icon(name, extraClass = '') {
  return `<svg class="icon${extraClass ? ' ' + extraClass : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;
}

/* === 2. Утилиты === */

// Экранирование пользовательского текста перед вставкой в innerHTML
function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Склонение слова «отзыв» по числу
function pluralizeReviews(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'отзыв';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'отзыва';
  return 'отзывов';
}

function formatPrice(value) {
  return `${value.toLocaleString('ru-RU')} ₽`;
}

/* === 3. Адаптивные изображения (srcset + sizes + <picture>) === */

// Реальная ширина картинки в макете на разных экранах.
// Значения подобраны под сетку из css/responsive.css, а не «на глаз».
const IMAGE_SIZES = {
  // каталог: 1 колонка → 2 (640px) → 3 (1024px, есть боковой фильтр 280px) → 4 (1280px)
  catalog: '(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) calc((100vw - 48px) / 2), (max-width: 1279px) calc((100vw - 368px) / 3), 212px',
  // сетка хитов на главной: бокового фильтра нет
  grid: '(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) calc((100vw - 48px) / 2), 389px',
  // страница товара: одна колонка до 900px, дальше половина контейнера
  detail: '(max-width: 899px) calc(100vw - 32px), 588px',
  related: '240px',
  thumb: '64px'
};

function productSrcset(product, extension) {
  return PRODUCT_IMAGE_WIDTHS
    .map(width => `images/products/${product.category}-${width}.${extension} ${width}w`)
    .join(', ');
}

function productPicture(product, context, className, options = {}) {
  const { loading = 'lazy', width = 640, height = 480 } = options;
  const sizes = IMAGE_SIZES[context] || IMAGE_SIZES.catalog;
  const category = CATEGORY_LABELS[product.category] || 'Товары';
  const alt = `${product.name} — учебное изображение категории «${category}»`;

  return `
    <picture>
      <source type="image/webp" srcset="${productSrcset(product, 'webp')}" sizes="${sizes}">
      <img class="${className}"
           src="images/products/${product.category}-640.jpg"
           srcset="${productSrcset(product, 'jpg')}"
           sizes="${sizes}"
           alt="${escapeHtml(alt)}"
           width="${width}" height="${height}"
           loading="${loading}" decoding="async">
    </picture>
  `;
}

/* === 4. Рейтинг и карточка товара === */

function createRatingHtml(product, modifier = '') {
  const modifierClass = modifier ? ` product-card__rating--${modifier}` : '';
  const { average, count } = getProductRating(product);
  return `
    <div class="product-card__rating${modifierClass}">
      ${icon('star')}
      <span class="product-card__rating-value">${average}</span>
      <span class="product-card__rating-reviews">(${count} ${pluralizeReviews(count)})</span>
    </div>
  `;
}

function createProductCard(product, options = {}) {
  const { modifier = '', context = 'catalog', loading = 'lazy' } = options;
  const modifierClass = modifier ? ` product-card--${modifier}` : '';

  const badgeHtml = product.badge
    ? `<span class="badge product-card__badge">${escapeHtml(product.badge)}</span>`
    : '';

  const oldPriceHtml = product.oldPrice
    ? `<span class="product-card__old-price">${formatPrice(product.oldPrice)}</span>`
    : '';

  return `
    <article class="product-card${modifierClass}">
      ${badgeHtml}
      <a class="product-card__media" href="product.html?id=${product.id}" tabindex="-1" aria-hidden="true">
        ${productPicture(product, context, 'product-card__image', { loading })}
      </a>
      <div class="product-card__body">
        <a class="product-card__link" href="product.html?id=${product.id}">
          <h3 class="product-card__title">${escapeHtml(product.name)}</h3>
        </a>
        ${createRatingHtml(product)}
        <div class="product-card__prices">
          <span class="product-card__price">${formatPrice(product.price)}</span>
          ${oldPriceHtml}
        </div>
        <button class="button button--primary button--sm button--block" type="button" data-cart-add="${product.id}">
          В корзину
        </button>
      </div>
    </article>
  `;
}

/* === 5. Страница товара === */

function renderProductDetail(product) {
  document.title = `${product.name} — SpruceMarket`;

  const breadcrumbCurrent = document.querySelector('.breadcrumbs__current');
  if (breadcrumbCurrent) breadcrumbCurrent.textContent = product.name;

  const badgeHtml = product.badge
    ? `<span class="badge product-detail__badge">${escapeHtml(product.badge)}</span>`
    : '';

  const oldPriceHtml = product.oldPrice
    ? `<span class="product-card__old-price">${formatPrice(product.oldPrice)}</span>`
    : '';

  const specsHtml = product.specs.map(spec => `
    <tr>
      <th scope="row">${escapeHtml(spec.label)}</th>
      <td>${escapeHtml(spec.value)}</td>
    </tr>
  `).join('');

  document.getElementById('product-detail').innerHTML = `
    <div class="product-detail">
      <div class="product-detail__media">
        ${productPicture(product, 'detail', 'product-detail__image', { loading: 'eager', width: 960, height: 720 })}
      </div>
      <div class="product-detail__info">
        ${badgeHtml}
        <h1 class="product-detail__title">${escapeHtml(product.name)}</h1>
        ${createRatingHtml(product, 'lg')}
        <p class="product-detail__description">${escapeHtml(product.description)}</p>
        <div class="product-detail__prices">
          <span class="product-detail__price">${formatPrice(product.price)}</span>
          ${oldPriceHtml}
        </div>
        <div class="product-detail__actions">
          <button class="button button--primary" type="button" data-cart-add="${product.id}">
            ${icon('cartPlus')}В корзину
          </button>
          <button class="button button--ghost" type="button" data-modal-open="order-modal" data-product="${escapeHtml(product.name)}">
            Оформить заказ
          </button>
        </div>
        <p class="product-detail__note">${icon('truck')}Доставка по России · Учебный проект</p>
      </div>
    </div>

    <section class="product-specs" aria-labelledby="specs-title">
      <h2 class="product-specs__title" id="specs-title">Характеристики</h2>
      <div class="table-wrapper">
        <table class="product-table">
          <caption>Основные характеристики товара. На узком экране таблица прокручивается по горизонтали.</caption>
          <thead>
            <tr><th scope="col">Параметр</th><th scope="col">Значение</th></tr>
          </thead>
          <tbody>${specsHtml}</tbody>
        </table>
      </div>
    </section>

    <section class="related" aria-labelledby="related-title">
      <div class="related__header">
        <h2 class="related__title" id="related-title">Похожие товары</h2>
        <a class="button button--ghost button--sm" href="catalog.html">Смотреть все</a>
      </div>
      <div class="related__track" id="related-products">
        ${renderRelatedProducts(product)}
      </div>
    </section>

    ${renderReviews(product)}
  `;
}

// Похожие товары: та же категория, кроме текущего, до 8 штук
function renderRelatedProducts(product) {
  const related = PRODUCTS
    .filter(item => item.category === product.category && item.id !== product.id)
    .slice(0, 8);

  if (related.length === 0) {
    return '<p class="empty-state">Похожих товаров пока нет.</p>';
  }

  return related.map(item => createProductCard(item, { modifier: 'related', context: 'related' })).join('');
}

function createReviewItem(review) {
  const initials = review.author
    .trim()
    .split(/\s+/)
    .map(part => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');

  const stars = Array.from({ length: 5 }, (_, i) => icon(i < review.rating ? 'star' : 'starEmpty')).join('');

  const dateLabel = new Date(review.date).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return `
    <article class="reviews__item">
      <div class="reviews__author">
        <span class="reviews__initials" aria-hidden="true">${escapeHtml(initials)}</span>
        <div>
          <p class="reviews__name">${escapeHtml(review.author)}</p>
          <p class="reviews__date">${dateLabel}</p>
        </div>
      </div>
      <div class="reviews__stars" aria-label="Оценка: ${review.rating} из 5">${stars}</div>
      <p class="reviews__text">${escapeHtml(review.text)}</p>
    </article>
  `;
}

function renderReviews(product) {
  const { average, count } = getProductRating(product);

  if (!product.reviewsList || product.reviewsList.length === 0) {
    return `
      <section class="reviews" aria-labelledby="reviews-title">
        <h2 class="reviews__title" id="reviews-title">Отзывы</h2>
        <p class="empty-state">Отзывов пока нет.</p>
      </section>
    `;
  }

  const sortedReviews = [...product.reviewsList].sort((a, b) => new Date(b.date) - new Date(a.date));
  const summaryStars = Array.from({ length: 5 }, (_, i) => icon(i < Math.round(average) ? 'star' : 'starEmpty')).join('');

  return `
    <section class="reviews" aria-labelledby="reviews-title">
      <div class="reviews__header">
        <h2 class="reviews__title" id="reviews-title">Отзывы</h2>
        <div class="reviews__summary">
          <span class="reviews__average">${average}</span>
          <span class="reviews__stars" aria-hidden="true">${summaryStars}</span>
          <span class="reviews__count">${count} ${pluralizeReviews(count)}</span>
        </div>
      </div>
      <div class="reviews__list">
        ${sortedReviews.map(createReviewItem).join('')}
      </div>
    </section>
  `;
}

/* === 6. Каталог: поиск, фильтры, сортировка === */

function filterCatalog() {
  const catalogGrid = document.getElementById('catalog-grid');
  if (!catalogGrid) return;

  const searchQuery = document.getElementById('catalog-search').value.trim().toLowerCase();
  const sortBy = document.getElementById('catalog-sort').value;
  const selectedCategories = Array.from(document.querySelectorAll('input[name="category"]:checked')).map(cb => cb.value);
  const priceFrom = parseFloat(document.getElementById('price-from').value) || 0;
  const priceTo = parseFloat(document.getElementById('price-to').value) || Infinity;

  const filteredProducts = PRODUCTS.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery);
    const matchesCategory = selectedCategories.length === 0 || selectedCategories.includes(product.category);
    const matchesPrice = product.price >= priceFrom && product.price <= priceTo;
    return matchesSearch && matchesCategory && matchesPrice;
  });

  if (sortBy === 'price-asc') {
    filteredProducts.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price-desc') {
    filteredProducts.sort((a, b) => b.price - a.price);
  }

  catalogGrid.innerHTML = filteredProducts
    .map((product, index) => createProductCard(product, { loading: index < 4 ? 'eager' : 'lazy' }))
    .join('');

  document.getElementById('catalog-count').textContent = filteredProducts.length;
  document.getElementById('catalog-empty').hidden = filteredProducts.length !== 0;
}

function initCatalog() {
  const catalogGrid = document.getElementById('catalog-grid');
  if (!catalogGrid) return;

  // Первая отрисовка: первые карточки грузятся сразу, остальные — лениво
  catalogGrid.innerHTML = PRODUCTS
    .map((product, index) => createProductCard(product, { loading: index < 4 ? 'eager' : 'lazy' }))
    .join('');
  document.getElementById('catalog-count').textContent = PRODUCTS.length;

  const filtersForm = document.getElementById('filters-form');
  const searchForm = document.getElementById('catalog-search-form');

  document.getElementById('catalog-search').addEventListener('input', filterCatalog);
  document.getElementById('catalog-sort').addEventListener('change', filterCatalog);
  searchForm.addEventListener('submit', event => {
    event.preventDefault();
    filterCatalog();
  });
  filtersForm.addEventListener('submit', event => {
    event.preventDefault();
    filterCatalog();
  });
  filtersForm.addEventListener('change', filterCatalog);
  document.getElementById('filters-reset').addEventListener('click', () => {
    filtersForm.reset();
    document.getElementById('catalog-search').value = '';
    document.getElementById('catalog-sort').value = 'popular';
    filterCatalog();
  });
}

/* === 7. Мобильное меню === */

function initNavigation() {
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('main-nav');
  if (!toggle || !nav) return;

  const setOpen = (open) => {
    nav.classList.toggle('site-nav--open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  };

  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('site-nav--open')));
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.site-header')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') setOpen(false);
  });
  // При переходе на планшетную раскладку мобильное состояние сбрасывается
  window.matchMedia('(min-width: 768px)').addEventListener('change', () => setOpen(false));
}

// Подсветка текущего пункта меню (включая корзину)
function highlightCurrentPage() {
  const currentFile = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.site-nav__link, .site-nav__cart').forEach(link => {
    const href = link.getAttribute('href');
    const isCatalogOnProduct = currentFile === 'product.html' && href === 'catalog.html';
    if (href === currentFile || isCatalogOnProduct) {
      link.classList.add('site-nav__link--active');
      link.setAttribute('aria-current', 'page');
    }
  });
}

/* === 8. Модальные окна на нативном <dialog> === */

function openModal(dialog) {
  if (!dialog) return;
  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
  document.body.classList.add('is-locked');
}

function closeModal(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === 'function') {
    dialog.close();
  } else {
    dialog.removeAttribute('open');
  }
  document.body.classList.remove('is-locked');
}

function initModals() {
  document.querySelectorAll('dialog.modal').forEach(dialog => {
    // Клик по затемнённому фону закрывает окно
    dialog.addEventListener('click', event => {
      if (event.target === dialog) closeModal(dialog);
    });
    dialog.addEventListener('close', () => document.body.classList.remove('is-locked'));
  });

  document.addEventListener('click', event => {
    const opener = event.target.closest('[data-modal-open]');
    if (opener) {
      const dialog = document.getElementById(opener.dataset.modalOpen);
      const productName = opener.dataset.product;
      const input = document.getElementById('selectedProduct');
      if (input) input.value = productName || '';
      openModal(dialog);
      return;
    }

    const closer = event.target.closest('[data-modal-close]');
    if (closer) closeModal(closer.closest('dialog'));
  });
}

/* === 9. Уведомления (toast) === */

let toastTimer = null;

function hideToast() {
  const toast = document.getElementById('app-toast');
  if (toast) toast.classList.remove('toast--visible');
  clearTimeout(toastTimer);
}

function showToast(message) {
  const toast = document.getElementById('app-toast');
  const text = document.getElementById('app-toast-text');
  if (!toast || !text) return;

  toast.classList.add('toast--visible');
  // Текст вставляем после показа, чтобы aria-liveregion озвучил сообщение
  requestAnimationFrame(() => { text.textContent = message; });

  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 4000);
}

/* === 10. Валидация форм === */

function clearValidation(form) {
  form.querySelectorAll('.form__field').forEach(field => field.classList.remove('is-invalid'));
  form.querySelectorAll('[aria-invalid]').forEach(control => control.setAttribute('aria-invalid', 'false'));
}

function validateControl(control) {
  const field = control.closest('.form__field');
  if (!field) return true;

  const isValid = control.checkValidity();
  field.classList.toggle('is-invalid', !isValid);
  control.setAttribute('aria-invalid', String(!isValid));
  return isValid;
}

function initFormValidation() {
  document.querySelectorAll('form[data-validate]').forEach(form => {
    const controls = () => Array.from(form.querySelectorAll('input:not([type="hidden"]), select, textarea'));

    form.addEventListener('submit', event => {
      event.preventDefault();

      const results = controls().map(validateControl);
      if (results.includes(false)) {
        const firstInvalid = form.querySelector('.form__field.is-invalid input, .form__field.is-invalid select, .form__field.is-invalid textarea');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      showToast(form.dataset.success || 'Форма успешно отправлена');

      form.reset();
      clearValidation(form);
      if (form.id === 'contact-form') resetContactExtras();
      if (form.id === 'checkout-form') clearCart();

      const dialog = form.closest('dialog');
      if (dialog) closeModal(dialog);
    });

    // После первой ошибки поле проверяется «на лету»
    const revalidate = event => {
      const field = event.target.closest('.form__field');
      if (field && field.classList.contains('is-invalid')) validateControl(event.target);
    };
    form.addEventListener('input', revalidate);
    form.addEventListener('change', revalidate);
    form.addEventListener('focusout', revalidate);
  });
}

/* === 11. Кнопка «Наверх» === */

function initBackToTop() {
  const button = document.getElementById('backToTop');
  if (!button) return;

  const toggle = () => button.classList.toggle('back-to-top--visible', window.scrollY > 200);
  window.addEventListener('scroll', toggle, { passive: true });
  toggle();

  button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* === 12. Действия с корзиной (делегирование событий) === */

function initCartActions() {
  document.addEventListener('click', event => {
    const add = event.target.closest('[data-cart-add]');
    if (add) {
      addToCart(Number(add.dataset.cartAdd));
      showToast('Товар добавлен в корзину');
      return;
    }

    const decrease = event.target.closest('[data-cart-decrease]');
    if (decrease) {
      decreaseFromCart(Number(decrease.dataset.cartDecrease));
      return;
    }

    const remove = event.target.closest('[data-cart-remove]');
    if (remove) {
      removeFromCart(Number(remove.dataset.cartRemove));
      showToast('Товар удалён из корзины');
    }
  });

  const toastClose = document.querySelector('[data-toast-close]');
  if (toastClose) toastClose.addEventListener('click', hideToast);
}

/* === 13. Рейтинг звёздами и chip-кнопки в форме обратной связи === */

function initContactExtras() {
  const ratingEl = document.getElementById('contact-rating');
  const ratingInput = document.getElementById('contact-rating-value');
  const ratingHint = document.getElementById('contact-rating-hint');

  if (ratingEl && ratingInput) {
    const stars = Array.from(ratingEl.querySelectorAll('.rating__star'));

    const paint = (value) => {
      stars.forEach(star => star.classList.toggle('is-active', Number(star.dataset.value) <= value));
    };

    const setRating = (value) => {
      ratingInput.value = value;
      stars.forEach(star => {
        const starValue = Number(star.dataset.value);
        star.classList.toggle('is-active', starValue <= value);
        star.setAttribute('aria-checked', String(starValue === value));
      });
      if (ratingHint) {
        const messages = {
          1: 'Жаль, что так. Расскажите, что улучшить?',
          2: 'Спасибо, будем стараться лучше.',
          3: 'Спасибо, мы ещё работаем над удобством.',
          4: 'Спасибо! Рады, что вам удобно.',
          5: 'Спасибо! Нам очень приятно.'
        };
        ratingHint.textContent = messages[value] || '';
      }
    };

    stars.forEach(star => {
      const value = Number(star.dataset.value);
      star.addEventListener('click', () => setRating(value));
      star.addEventListener('mouseenter', () => paint(value));
      star.addEventListener('mouseleave', () => paint(Number(ratingInput.value) || 0));
      star.addEventListener('focus', () => paint(value));
      star.addEventListener('blur', () => paint(Number(ratingInput.value) || 0));
    });
  }

  const chipsEl = document.getElementById('contact-source');
  const chipsInput = document.getElementById('contact-source-value');

  if (chipsEl && chipsInput) {
    const chips = Array.from(chipsEl.querySelectorAll('.chips__item'));

    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        const wasActive = chip.classList.contains('is-active');

        chips.forEach(item => {
          item.classList.remove('is-active');
          item.setAttribute('aria-pressed', 'false');
        });

        if (wasActive) {
          chipsInput.value = '';
        } else {
          chip.classList.add('is-active');
          chip.setAttribute('aria-pressed', 'true');
          chipsInput.value = chip.dataset.value;
        }
      });
    });
  }
}

function resetContactExtras() {
  const ratingInput = document.getElementById('contact-rating-value');
  const ratingHint = document.getElementById('contact-rating-hint');
  if (ratingInput) ratingInput.value = '';
  if (ratingHint) ratingHint.textContent = '';
  document.querySelectorAll('#contact-rating .rating__star').forEach(star => {
    star.classList.remove('is-active');
    star.setAttribute('aria-checked', 'false');
  });

  const chipsInput = document.getElementById('contact-source-value');
  if (chipsInput) chipsInput.value = '';
  document.querySelectorAll('#contact-source .chips__item').forEach(chip => {
    chip.classList.remove('is-active');
    chip.setAttribute('aria-pressed', 'false');
  });
}

/* === 14. Точка входа === */

document.addEventListener('DOMContentLoaded', () => {
  highlightCurrentPage();
  initNavigation();
  initModals();
  initFormValidation();
  initBackToTop();
  initCartActions();
  initContactExtras();
  initCatalog();

  // Хиты продаж на главной
  const popularGrid = document.getElementById('popular-grid');
  if (popularGrid) {
    popularGrid.innerHTML = PRODUCTS.slice(0, 3)
      .map(product => createProductCard(product, { context: 'grid' }))
      .join('');
  }

  // Детальная страница товара
  const productDetail = document.getElementById('product-detail');
  if (productDetail) {
    const productId = parseInt(new URLSearchParams(window.location.search).get('id'), 10) || 1;
    const product = getProductById(productId);
    if (product) {
      renderProductDetail(product);
    } else {
      productDetail.innerHTML = '<p class="empty-state">Товар не найден. Вернитесь в <a href="catalog.html">каталог</a>.</p>';
    }
  }
});
