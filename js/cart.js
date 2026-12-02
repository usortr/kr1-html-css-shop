'use strict';

/* ============================================================
   Корзина — централизованное подмножество PRODUCTS.
   В localStorage храним только [{ id, quantity }],
   сами товары берём из products.js.
   ============================================================ */

const CART_KEY = 'sprucemarket-cart';

/* ===== Чтение / запись ===== */

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Чистим записи, которых больше нет в PRODUCTS, и приводим к {id, quantity}
    return parsed
      .filter(item => item && typeof item.id !== 'undefined' && getProductById(item.id))
      .map(item => ({ id: item.id, quantity: Math.max(1, parseInt(item.quantity, 10) || 1) }));
  } catch (error) {
    console.error('Ошибка чтения корзины:', error);
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (error) {
    console.error('Ошибка сохранения корзины:', error);
  }
}

/* ===== Изменение корзины ===== */

function addToCart(productId) {
  const product = getProductById(productId);
  if (!product) {
    console.warn('Товар не найден в PRODUCTS:', productId);
    return;
  }

  const cart = getCart();
  const existingItem = cart.find(item => item.id === productId);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ id: productId, quantity: 1 });
  }

  saveCart(cart);
  updateCartCount();
  renderCart();
}

function decreaseFromCart(productId) {
  const cart = getCart();
  const existingItem = cart.find(item => item.id === productId);

  if (existingItem) {
    existingItem.quantity -= 1;
    if (existingItem.quantity <= 0) {
      removeFromCart(productId);
      return;
    }
  }

  saveCart(cart);
  updateCartCount();
  renderCart();
}

function removeFromCart(productId) {
  saveCart(getCart().filter(item => item.id !== productId));
  updateCartCount();
  renderCart();
}

function clearCart() {
  saveCart([]);
  updateCartCount();
  renderCart();
}

/* ===== Подсчёты ===== */

function getCartCount() {
  return getCart().reduce((sum, item) => sum + item.quantity, 0);
}

function getCartTotal() {
  return getCart().reduce((total, item) => {
    const product = getProductById(item.id);
    return total + (product ? product.price * item.quantity : 0);
  }, 0);
}

/* ===== Отображение ===== */

function updateCartCount() {
  const count = getCartCount();
  document.querySelectorAll('#cart-count').forEach(badge => {
    badge.textContent = count;
    badge.hidden = count === 0;
  });
}

function renderCart() {
  const cartList = document.getElementById('cart-list');
  if (!cartList) return; // не на странице корзины

  const cart = getCart();
  const totalEl = document.getElementById('cart-total');

  if (cart.length === 0) {
    cartList.innerHTML = '<p class="empty-state">Корзина пуста. Добавьте товары из <a href="catalog.html">каталога</a>.</p>';
    if (totalEl) totalEl.textContent = '0 ₽';
    return;
  }

  cartList.innerHTML = cart.map(item => {
    const product = getProductById(item.id);
    if (!product) return '';

    return `
      <article class="cart-item">
        <div class="cart-item__info">
          ${productPicture(product, 'thumb', 'cart-item__thumb', { width: 64, height: 48 })}
          <div class="cart-item__text">
            <h3 class="cart-item__title">${escapeHtml(product.name)}</h3>
            <p class="cart-item__price">${formatPrice(product.price)} за шт.</p>
          </div>
        </div>
        <div class="cart-item__controls">
          <button class="button button--ghost button--sm button--icon" type="button"
                  data-cart-decrease="${product.id}" aria-label="Уменьшить количество: ${escapeHtml(product.name)}">−</button>
          <span class="cart-item__qty" aria-label="Количество">${item.quantity}</span>
          <button class="button button--ghost button--sm button--icon" type="button"
                  data-cart-add="${product.id}" aria-label="Увеличить количество: ${escapeHtml(product.name)}">+</button>
          <button class="button button--danger button--sm button--icon" type="button"
                  data-cart-remove="${product.id}" aria-label="Удалить товар: ${escapeHtml(product.name)}">
            ${icon('trash')}
          </button>
        </div>
      </article>
    `;
  }).join('');

  if (totalEl) {
    totalEl.textContent = formatPrice(getCartTotal());
  }
}

/* ===== Инициализация ===== */

document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  renderCart();
});

// Синхронизация между вкладками: если корзина изменилась в другой вкладке,
// обновляем счётчик и (если открыта) список корзины.
window.addEventListener('storage', event => {
  if (event.key === CART_KEY) {
    updateCartCount();
    renderCart();
  }
});
