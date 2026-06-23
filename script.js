const CART_KEY = 'bookstore_cart';
const WISHLIST_KEY = 'bookstore_wishlist';
const USERS_KEY = 'bookstore_users';
const CURRENT_USER_KEY = 'bookstore_current_user';
const ORDERS_KEY = 'bookstore_orders';

const searchForm = document.querySelector('.search-form');
let loginForm = document.querySelector('.login-form-container');
const cartPanel = document.getElementById('cart-panel');
const wishlistPanel = document.getElementById('wishlist-panel');
const userPanel = document.getElementById('user-panel');

let cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
let wishlist = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
let users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
let orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '{}');
let currentUser = JSON.parse(localStorage.getItem(CURRENT_USER_KEY) || 'null');
let pendingRegistration = null;

function formatPrice(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
}

function parsePrice(text) {
  return parseInt(String(text).replace(/\D/g, ''), 10) || 0;
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function saveWishlist() {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
}

function saveUsers() {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function saveOrders() {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

function saveCurrentUser() {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
}

const REGISTER_FIELD_MAX = 20;
const REGISTER_LETTERS_ONLY = /^[a-zA-Zа-яА-ЯёЁ]+$/;
const REGISTER_USERNAME = /^[a-zA-Zа-яА-ЯёЁ0-9_]+$/;

function getUserFullName(user) {
  if (!user) return '';
  const parts = [user.name, user.surname].filter(Boolean);
  return parts.join(' ').trim();
}

function filterRegisterLetters(value) {
  return value.replace(/[^a-zA-Zа-яА-ЯёЁ]/g, '').slice(0, REGISTER_FIELD_MAX);
}

function filterRegisterUsername(value) {
  return value.replace(/[^a-zA-Zа-яА-ЯёЁ0-9_]/g, '').slice(0, REGISTER_FIELD_MAX);
}

function setupRegisterFieldLimits() {
  const nameInput = document.getElementById('register-name');
  const surnameInput = document.getElementById('register-surname');
  const usernameInput = document.getElementById('register-username');

  nameInput?.addEventListener('input', () => {
    const filtered = filterRegisterLetters(nameInput.value);
    if (nameInput.value !== filtered) nameInput.value = filtered;
  });
  surnameInput?.addEventListener('input', () => {
    const filtered = filterRegisterLetters(surnameInput.value);
    if (surnameInput.value !== filtered) surnameInput.value = filtered;
  });
  usernameInput?.addEventListener('input', () => {
    const filtered = filterRegisterUsername(usernameInput.value);
    if (usernameInput.value !== filtered) usernameInput.value = filtered;
  });
}

function renderUserProfile() {
  const nameEl = document.getElementById('profile-name');
  const surnameEl = document.getElementById('profile-surname');
  const usernameEl = document.getElementById('profile-username');
  const emailEl = document.getElementById('profile-email');
  const greetingEl = document.getElementById('user-panel-greeting');
  if (!currentUser) return;
  if (nameEl) nameEl.textContent = currentUser.name || '—';
  if (surnameEl) surnameEl.textContent = currentUser.surname || '—';
  if (usernameEl) usernameEl.textContent = currentUser.username || '—';
  if (emailEl) emailEl.textContent = currentUser.email || '—';
  if (greetingEl) {
    greetingEl.textContent = currentUser.username || getUserFullName(currentUser) || 'личный кабинет';
  }
}

function logoutUser() {
  currentUser = null;
  saveCurrentUser();
  userPanel?.classList.remove('active');
  setAuthUI();
  showToast('Вы вышли из аккаунта');
}

function setAuthUI() {
  const isLoggedIn = !!currentUser;
  document.querySelectorAll('.auth-only-link').forEach((el) => {
    el.style.display = isLoggedIn ? '' : 'none';
  });
  document.querySelectorAll('.auth-only-section').forEach((el) => {
    el.style.display = isLoggedIn ? 'block' : 'none';
  });
  const loginBtn = document.getElementById('login-btn');
  if (loginBtn) {
    loginBtn.className = isLoggedIn ? 'fas fa-bars user-menu-trigger' : 'fas fa-user';
    loginBtn.title = isLoggedIn ? 'Меню аккаунта' : 'Войти';
    loginBtn.setAttribute('aria-label', isLoggedIn ? 'Меню аккаунта' : 'Войти');
  }
  if (isLoggedIn) renderUserProfile();
  renderOrders();
  if (typeof onAuthChangedForReviews === 'function') onAuthChangedForReviews();
}

function renderOrders() {
  const container = document.getElementById('orders-container');
  if (!container) return;
  if (!currentUser) {
    container.innerHTML = '<p class="orders-empty">Войдите в аккаунт, чтобы увидеть историю заказов.</p>';
    return;
  }
  const userOrders = orders[currentUser.email] || [];
  if (!userOrders.length) {
    container.innerHTML = '<p class="orders-empty">У вас пока нет заказов.</p>';
    return;
  }
  container.innerHTML = userOrders
    .slice()
    .reverse()
    .map((order) => {
      const date = new Date(order.createdAt).toLocaleString('ru-RU');
      return `<div class="order-card">
        <h4>Заказ #${order.id}</h4>
        <p>Дата: ${date}</p>
        <p>Позиций: ${order.itemsCount}</p>
        <p class="total">Сумма: ${formatPrice(order.total)}</p>
      </div>`;
    })
    .join('');
}

function showToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 2500);
}

const consentModal = document.getElementById('consent-modal');
const consentCheckbox = document.getElementById('consent-checkbox');
const consentOkBtn = document.getElementById('consent-ok-btn');
const loginFormEl = document.getElementById('login-form');
const registerFormEl = document.getElementById('register-form');

function closeConsentModal() {
  consentModal?.classList.remove('active');
  if (consentCheckbox) consentCheckbox.checked = false;
  if (consentOkBtn) {
    consentOkBtn.disabled = true;
    consentOkBtn.classList.remove('ready');
  }
}

function openConsentModal() {
  closeConsentModal();
  consentModal?.classList.add('active');
}

function updateConsentOkButton() {
  if (!consentOkBtn || !consentCheckbox) return;
  const checked = consentCheckbox.checked;
  consentOkBtn.disabled = !checked;
  consentOkBtn.classList.toggle('ready', checked);
}

function showAuthForm(type) {
  if (!loginFormEl || !registerFormEl) return;
  if (type === 'register') {
    loginFormEl.classList.add('auth-form--hidden');
    registerFormEl.classList.remove('auth-form--hidden');
  } else {
    registerFormEl.classList.add('auth-form--hidden');
    loginFormEl.classList.remove('auth-form--hidden');
  }
}

function setupAuthForms() {
  setupRegisterFieldLimits();

  loginFormEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email')?.value?.trim().toLowerCase();
    const password = document.getElementById('login-password')?.value || '';
    const user = users.find((u) => u.email === email && u.password === password);
    if (!user) {
      showToast('Неверный email или пароль');
      return;
    }
    currentUser = {
      name: user.name,
      surname: user.surname || '',
      username: user.username || '',
      email: user.email,
    };
    saveCurrentUser();
    loginForm?.classList.remove('active');
    document.body.style.overflow = '';
    loginFormEl.reset();
    setAuthUI();
    showToast(`Добро пожаловать, ${user.username || getUserFullName(user)}!`);
  });

  document.getElementById('show-register')?.addEventListener('click', (e) => {
    e.preventDefault();
    showAuthForm('register');
  });

  document.getElementById('show-login')?.addEventListener('click', (e) => {
    e.preventDefault();
    showAuthForm('login');
  });

  registerFormEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('register-name')?.value?.trim();
    const surname = document.getElementById('register-surname')?.value?.trim();
    const username = document.getElementById('register-username')?.value?.trim();
    const email = document.getElementById('register-email')?.value?.trim().toLowerCase();
    const pass = document.getElementById('register-password')?.value;
    const pass2 = document.getElementById('register-password2')?.value;
    if (!name || !surname || !username || !email || !pass) {
      showToast('Заполните все поля');
      return;
    }
    if (!REGISTER_LETTERS_ONLY.test(name) || !REGISTER_LETTERS_ONLY.test(surname)) {
      showToast('Имя и фамилия — только буквы (до 20 символов)');
      return;
    }
    if (name.length > REGISTER_FIELD_MAX || surname.length > REGISTER_FIELD_MAX) {
      showToast('Имя и фамилия — не более 20 символов');
      return;
    }
    if (!REGISTER_USERNAME.test(username) || username.length > REGISTER_FIELD_MAX) {
      showToast('Ник / логин: буквы, цифры и _, до 20 символов');
      return;
    }
    if (pass !== pass2) {
      showToast('Пароли не совпадают');
      return;
    }
    if (users.some((u) => u.email === email)) {
      showToast('Аккаунт с таким email уже существует');
      return;
    }
    if (users.some((u) => u.username?.toLowerCase() === username.toLowerCase())) {
      showToast('Этот ник / логин уже занят');
      return;
    }
    pendingRegistration = { name, surname, username, email, password: pass };
    openConsentModal();
  });

  consentCheckbox?.addEventListener('change', updateConsentOkButton);

  consentOkBtn?.addEventListener('click', () => {
    if (!consentCheckbox?.checked || !pendingRegistration) return;
    users.push(pendingRegistration);
    saveUsers();
    closeConsentModal();
    loginForm?.classList.remove('active');
    document.body.style.overflow = '';
    showAuthForm('login');
    registerFormEl?.reset();
    pendingRegistration = null;
    showToast('Регистрация успешно завершена!');
  });

  document.getElementById('consent-backdrop')?.addEventListener('click', closeConsentModal);

  document.getElementById('privacy-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    showToast('Политика конфиденциальности');
  });

  document.getElementById('terms-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    showToast('Условия компании');
  });
}

function closeAllPanels() {
  loginForm?.classList.remove('active');
  cartPanel?.classList.remove('active');
  wishlistPanel?.classList.remove('active');
  userPanel?.classList.remove('active');
  closeConsentModal();
  if (typeof closeBookDetail === 'function') closeBookDetail();
  document.body.style.overflow = '';
}

function openPanel(panel) {
  closeAllPanels();
  panel?.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function setupSidePanels() {
  document.querySelectorAll('.side-panel__backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', () => {
      const panel = backdrop.closest('.side-panel');
      panel?.classList.remove('active');
      document.body.style.overflow = '';
    });
  });

  const closeCartBtn = document.getElementById('close-cart-btn');
  const closeWishlistBtn = document.getElementById('close-wishlist-btn');
  const closeUserBtn = document.getElementById('close-user-btn');

  if (closeUserBtn) {
    closeUserBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      userPanel?.classList.remove('active');
      document.body.style.overflow = '';
    });
  }

  document.getElementById('user-menu-orders')?.addEventListener('click', () => {
    userPanel?.classList.remove('active');
    document.body.style.overflow = '';
    const ordersSection = document.getElementById('orders');
    if (ordersSection) {
      ordersSection.scrollIntoView({ behavior: 'smooth' });
    }
  });

  document.getElementById('user-menu-logout')?.addEventListener('click', () => {
    logoutUser();
  });

  if (closeCartBtn) {
    closeCartBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      cartPanel?.classList.remove('active');
      document.body.style.overflow = '';
    });
  }

  if (closeWishlistBtn) {
    closeWishlistBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wishlistPanel?.classList.remove('active');
      document.body.style.overflow = '';
    });
  }

  document.querySelectorAll('.side-panel__drawer').forEach((drawer) => {
    drawer.addEventListener('click', (e) => e.stopPropagation());
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllPanels();
  });
}

function updateBadges() {
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartBadge = document.getElementById('cart-count');
  const wishlistBadge = document.getElementById('wishlist-count');

  if (cartBadge) {
    cartBadge.textContent = cartCount;
    cartBadge.classList.toggle('show', cartCount > 0);
  }
  if (wishlistBadge) {
    wishlistBadge.textContent = wishlist.length;
    wishlistBadge.classList.toggle('show', wishlist.length > 0);
  }
}

function syncFavoriteButtons() {
  document.querySelectorAll('.favorite-btn').forEach((btn) => {
    const box = btn.closest('.box');
    if (!box) return;
    const product = getProductFromBox(box);
    btn.classList.toggle('active', wishlist.some((item) => item.id === product.id));
  });
}

function addToCart(product, showMessage = true) {
  const existing = cart.find((item) => item.id === product.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  saveCart();
  updateBadges();
  renderCart();
  if (showMessage) showToast('«' + product.title + '» добавлена в корзину');
}

function removeFromCart(id) {
  cart = cart.filter((item) => item.id !== id);
  saveCart();
  updateBadges();
  renderCart();
}

function changeQty(id, delta) {
  const item = cart.find((i) => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    removeFromCart(id);
    return;
  }
  saveCart();
  updateBadges();
  renderCart();
}

function toggleWishlist(product) {
  const index = wishlist.findIndex((item) => item.id === product.id);
  if (index >= 0) {
    wishlist.splice(index, 1);
    showToast('Удалено из избранного');
  } else {
    wishlist.push(product);
    showToast('Добавлено в избранное');
  }
  saveWishlist();
  updateBadges();
  renderWishlist();
  syncFavoriteButtons();
}

function renderCart() {
  const container = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total-price');
  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = '<p class="panel-empty">Корзина пуста</p>';
    if (totalEl) totalEl.textContent = '0 ₽';
    return;
  }

  let total = 0;
  container.innerHTML = cart
    .map((item) => {
      total += item.price * item.qty;
      return `
        <div class="panel-item" data-id="${item.id}">
          <img src="${item.image}" alt="${item.title}">
          <div class="info">
            <h4>${item.title}</h4>
            <div class="price">${formatPrice(item.price * item.qty)}</div>
          </div>
          <div class="panel-actions">
            <div class="qty-controls">
              <button type="button" class="qty-minus" data-id="${item.id}">−</button>
              <span>${item.qty}</span>
              <button type="button" class="qty-plus" data-id="${item.id}">+</button>
            </div>
            <button type="button" class="remove-btn" data-id="${item.id}" title="Удалить"><i class="fas fa-trash"></i></button>
          </div>
        </div>`;
    })
    .join('');

  if (totalEl) totalEl.textContent = formatPrice(total);

  container.querySelectorAll('.qty-minus').forEach((btn) => {
    btn.onclick = () => changeQty(btn.dataset.id, -1);
  });
  container.querySelectorAll('.qty-plus').forEach((btn) => {
    btn.onclick = () => changeQty(btn.dataset.id, 1);
  });
  container.querySelectorAll('.remove-btn').forEach((btn) => {
    btn.onclick = () => removeFromCart(btn.dataset.id);
  });
}

function renderWishlist() {
  const container = document.getElementById('wishlist-items');
  if (!container) return;

  if (wishlist.length === 0) {
    container.innerHTML = '<p class="panel-empty">Список избранного пуст</p>';
    return;
  }

  container.innerHTML = wishlist
    .map(
      (item) => `
      <div class="panel-item" data-id="${item.id}">
        <img src="${item.image}" alt="${item.title}">
        <div class="info">
          <h4>${item.title}</h4>
          <div class="price">${item.priceText}</div>
        </div>
        <div class="panel-actions">
          <button type="button" class="add-cart-from-wish" data-id="${item.id}">в корзину</button>
          <button type="button" class="remove-btn" data-id="${item.id}" title="Удалить"><i class="fas fa-trash"></i></button>
        </div>
      </div>`
    )
    .join('');

  container.querySelectorAll('.remove-btn').forEach((btn) => {
    btn.onclick = () => {
      const product = wishlist.find((i) => i.id === btn.dataset.id);
      if (product) toggleWishlist(product);
    };
  });
  container.querySelectorAll('.add-cart-from-wish').forEach((btn) => {
    btn.onclick = () => {
      const product = wishlist.find((i) => i.id === btn.dataset.id);
      if (product) addToCart(product);
    };
  });
}

document.querySelector('#search-btn').onclick = () => {
  searchForm.classList.toggle('active');
};

document.querySelector('#login-btn').onclick = () => {
  if (currentUser) {
    const isOpen = userPanel?.classList.contains('active');
    closeAllPanels();
    if (!isOpen) {
      renderUserProfile();
      openPanel(userPanel);
    }
    return;
  }
  const isOpen = loginForm?.classList.contains('active');
  closeAllPanels();
  if (!isOpen) {
    showAuthForm('login');
    loginForm?.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
};

document.querySelector('#close-login-btn')?.addEventListener('click', () => {
  closeAllPanels();
});

document.getElementById('cart-btn').onclick = () => {
  renderCart();
  openPanel(cartPanel);
};

document.getElementById('wishlist-btn').onclick = () => {
  renderWishlist();
  openPanel(wishlistPanel);
};

document.getElementById('checkout-btn').onclick = () => {
  if (!currentUser) {
    showToast('Сначала войдите в аккаунт');
    return;
  }
  if (cart.length === 0) {
    showToast('Корзина пуста');
    return;
  }
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const order = {
    id: Date.now(),
    createdAt: new Date().toISOString(),
    itemsCount: cart.reduce((sum, item) => sum + item.qty, 0),
    total,
  };
  if (!orders[currentUser.email]) orders[currentUser.email] = [];
  orders[currentUser.email].push(order);
  saveOrders();
  showToast('Спасибо! Заказ оформлен.');
  cart = [];
  saveCart();
  updateBadges();
  renderCart();
  renderOrders();
};

document.querySelectorAll('.add-cart-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const box = btn.closest('.box');
    if (!box) return;
    addToCart(getProductFromBox(box));
    btn.classList.add('added');
    setTimeout(() => btn.classList.remove('added'), 600);
  });
});

document.querySelectorAll('.favorite-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const box = btn.closest('.box');
    if (!box) return;
    toggleWishlist(getProductFromBox(box));
  });
});

window.onscroll = () => {
  searchForm.classList.remove('active');

  if (window.scrollY > 80) {
    document.querySelector('.header .header-2').classList.add('active');
  } else {
    document.querySelector('.header .header-2').classList.remove('active');
  }
};

window.onload = () => {
  if (window.scrollY > 80) {
    document.querySelector('.header .header-2').classList.add('active');
  } else {
    document.querySelector('.header .header-2').classList.remove('active');
  }

  setupSidePanels();
  setupAuthForms();
  setAuthUI();
  initCatalogAndSearch();
  if (typeof initReviews === 'function') initReviews();
  updateBadges();
  renderCart();
  renderWishlist();
  syncFavoriteButtons();
  fadeOut();
};

function loader() {
  document.querySelector('.loader-container').classList.add('active');
}

function fadeOut() {
  setTimeout(loader, 4000);
}

var swiper = new Swiper('.books-slider', {
  loop: true,
  centeredSlides: true,
  autoplay: {
    delay: 9500,
    disableOnInteraction: false,
  },
  breakpoints: {
    0: { slidesPerView: 1 },
    768: { slidesPerView: 2 },
    1024: { slidesPerView: 3 },
  },
});

var swiper = new Swiper('.featured-slider', {
  spaceBetween: 10,
  loop: true,
  centeredSlides: true,
  autoplay: {
    delay: 9500,
    disableOnInteraction: false,
  },
  navigation: {
    nextEl: '.swiper-button-next',
    prevEl: '.swiper-button-prev',
  },
  breakpoints: {
    0: { slidesPerView: 1 },
    450: { slidesPerView: 2 },
    768: { slidesPerView: 3 },
    1024: { slidesPerView: 4 },
  },
});

document.querySelectorAll('.arrivals-slider').forEach((el) => {
  new Swiper(el, {
    spaceBetween: 10,
    loop: true,
    centeredSlides: true,
    autoplay: {
      delay: 9500,
      disableOnInteraction: false,
    },
    breakpoints: {
      0: { slidesPerView: 1 },
      768: { slidesPerView: 2 },
      1024: { slidesPerView: 3 },
    },
  });
});

var swiper = new Swiper('.blogs-slider', {
  spaceBetween: 10,
  grabCursor: true,
  loop: true,
  centeredSlides: true,
  autoplay: {
    delay: 9500,
    disableOnInteraction: false,
  },
  breakpoints: {
    0: { slidesPerView: 1 },
    768: { slidesPerView: 2 },
    1024: { slidesPerView: 3 },
  },
});
