const USERS_KEY = 'bookstore_users';
const CURRENT_USER_KEY = 'bookstore_current_user';
const ORDERS_KEY = 'bookstore_orders';
const REMEMBER_EMAIL_KEY = 'bookstore_remember_email';
const SUBSCRIBERS_KEY = 'bookstore_subscribers';

searchForm = document.querySelector('.search-form');
let loginForm = document.querySelector('.login-form-container');
const cartPanel = document.getElementById('cart-panel');
const wishlistPanel = document.getElementById('wishlist-panel');
const userPanel = document.getElementById('user-panel');

let cart = [];
let wishlist = [];
let users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
let orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '{}');
let currentUser = JSON.parse(localStorage.getItem(CURRENT_USER_KEY) || 'null');
let pendingRegistration = null;
let pendingCheckout = null;

function getCartKey() {
  return currentUser ? `bookstore_cart_${currentUser.email}` : null;
}

function getWishlistKey() {
  return currentUser ? `bookstore_wishlist_${currentUser.email}` : null;
}

function loadUserSessionData() {
  if (!currentUser) {
    cart = [];
    wishlist = [];
    return;
  }
  cart = JSON.parse(localStorage.getItem(getCartKey()) || '[]');
  wishlist = JSON.parse(localStorage.getItem(getWishlistKey()) || '[]');
}

function formatPrice(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
}

function parsePrice(text) {
  return parseInt(String(text).replace(/\D/g, ''), 10) || 0;
}

function saveCart() {
  const key = getCartKey();
  if (!key) return;
  localStorage.setItem(key, JSON.stringify(cart));
}

function saveWishlist() {
  const key = getWishlistKey();
  if (!key) return;
  localStorage.setItem(key, JSON.stringify(wishlist));
}

function saveUsers() {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function saveOrders() {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

function saveCurrentUser() {
  if (currentUser) localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
  else localStorage.removeItem(CURRENT_USER_KEY);
}

function requireAuth(message) {
  if (currentUser) return true;
  showToast(message || 'Войдите в аккаунт');
  closeAllPanels();
  showAuthForm('login');
  loginForm?.classList.add('active');
  document.body.style.overflow = 'hidden';
  return false;
}

const REGISTER_FIELD_MAX = 20;
const REGISTER_LETTERS_ONLY = /^[a-zA-Zа-яА-ЯёЁ]+$/;
const REGISTER_USERNAME = /^[a-zA-Zа-яА-ЯёЁ0-9_]+$/;
const REVIEW_MAX_CHARS = 200;
const DELIVERY_PHONE_MAX = 11;
const DELIVERY_CITY_MAX = 30;
const DELIVERY_ADDRESS_MAX = 100;
const DELIVERY_ZIP_LEN = 6;

function getUserFullName(user) {
  if (!user) return '';
  const parts = [user.name, user.surname].filter(Boolean);
  return parts.join(' ').trim();
}

function showFieldError(inputId, message) {
  const input = document.getElementById(inputId);
  if (!input) return;
  let err = input.parentElement?.querySelector('.field-error');
  if (!err) {
    err = document.createElement('span');
    err.className = 'field-error';
    input.after(err);
  }
  err.textContent = message;
  input.classList.add('field-error-input');
}

function clearFieldError(inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.classList.remove('field-error-input');
  input.parentElement?.querySelector('.field-error')?.remove();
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

  const handleLetters = (input, id) => {
    input?.addEventListener('input', () => {
      const raw = input.value;
      const filtered = filterRegisterLetters(raw);
      if (raw !== filtered) {
        showFieldError(id, 'Имя и фамилия — только буквы, без цифр и знаков');
        showToast('Имя и фамилия — только буквы');
      } else {
        clearFieldError(id);
      }
      if (input.value !== filtered) input.value = filtered;
    });
  };

  handleLetters(nameInput, 'register-name');
  handleLetters(surnameInput, 'register-surname');

  usernameInput?.addEventListener('input', () => {
    const raw = usernameInput.value;
    const filtered = filterRegisterUsername(raw);
    if (raw !== filtered) {
      showFieldError('register-username', 'Ник: буквы, цифры и _');
      showToast('Ник — только буквы, цифры и _');
    } else {
      clearFieldError('register-username');
    }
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
  loadUserSessionData();
  userPanel?.classList.remove('active');
  setAuthUI();
  updateBadges();
  renderCart();
  renderWishlist();
  syncFavoriteButtons();
  showToast('Вы вышли из аккаунта');
}

function setAuthUI() {
  const isLoggedIn = !!currentUser;
  const admin = isLoggedIn && typeof isAdminUser === 'function' && isAdminUser(currentUser);

  document.querySelectorAll('.auth-only-link').forEach((el) => {
    el.style.display = isLoggedIn ? '' : 'none';
  });
  document.querySelectorAll('.auth-only-section').forEach((el) => {
    el.style.display = isLoggedIn ? 'block' : 'none';
  });
  document.querySelectorAll('.admin-only-link').forEach((el) => {
    el.style.display = admin ? '' : 'none';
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
  if (typeof renderAdminPanel === 'function' && admin) renderAdminPanel();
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
      const delivery = order.delivery
        ? `<p>${order.delivery.city}, ${order.delivery.address}</p>`
        : '';
      const payment = order.payment ? `<p>Оплата: ${order.payment}</p>` : '';
      return `<div class="order-card">
        <h4>Заказ #${order.id}</h4>
        <p>Дата: ${date}</p>
        <p>Позиций: ${order.itemsCount}</p>
        ${delivery}
        ${payment}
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

function openDocModal(title, content) {
  const modal = document.getElementById('doc-modal');
  if (!modal) return;
  document.getElementById('doc-modal-title').textContent = title;
  document.getElementById('doc-modal-body').innerHTML = content;
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeDocModal() {
  document.getElementById('doc-modal')?.classList.remove('active');
  if (!document.querySelector('.side-panel.active') && !loginForm?.classList.contains('active')) {
    document.body.style.overflow = '';
  }
}

const PRIVACY_HTML = `
<p>«Книжная точка» обрабатывает персональные данные (имя, email, адрес доставки) только для оформления заказов и регистрации на сайте.</p>
<p>Данные хранятся локально в браузере пользователя в учебных целях и не передаются третьим лицам.</p>
<p>Вы можете запросить удаление аккаунта через администратора.</p>`;

const TERMS_HTML = `
<p>Регистрируясь на сайте «Книжная точка», вы соглашаетесь с правилами пользования интернет-магазином.</p>
<p>Заказы обрабатываются после подтверждения доставки и оплаты. Возврат возможен в течение 10 дней.</p>
<p>Администрация вправе изменять ассортимент и цены без предварительного уведомления.</p>`;

function setupAuthForms() {
  setupRegisterFieldLimits();

  const remembered = localStorage.getItem(REMEMBER_EMAIL_KEY);
  if (remembered) {
    const emailInput = document.getElementById('login-email');
    const rememberCb = document.getElementById('remember-me');
    if (emailInput) emailInput.value = remembered;
    if (rememberCb) rememberCb.checked = true;
  }

  loginFormEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email')?.value?.trim().toLowerCase();
    const password = document.getElementById('login-password')?.value || '';
    const remember = document.getElementById('remember-me')?.checked;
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
      role: user.role || 'user',
    };
    saveCurrentUser();
    if (remember) localStorage.setItem(REMEMBER_EMAIL_KEY, email);
    else localStorage.removeItem(REMEMBER_EMAIL_KEY);

    loadUserSessionData();
    loginForm?.classList.remove('active');
    document.body.style.overflow = '';
    loginFormEl.reset();
    if (remember) document.getElementById('login-email').value = email;
    if (remember) document.getElementById('remember-me').checked = true;
    setAuthUI();
    updateBadges();
    renderCart();
    renderWishlist();
    syncFavoriteButtons();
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
    if (!REGISTER_LETTERS_ONLY.test(name)) {
      showFieldError('register-name', 'Только буквы, без цифр и знаков');
      showToast('Имя — только буквы');
      return;
    }
    if (!REGISTER_LETTERS_ONLY.test(surname)) {
      showFieldError('register-surname', 'Только буквы, без цифр и знаков');
      showToast('Фамилия — только буквы');
      return;
    }
    if (name.length > REGISTER_FIELD_MAX || surname.length > REGISTER_FIELD_MAX) {
      showToast('Имя и фамилия — не более 20 символов');
      return;
    }
    if (!REGISTER_USERNAME.test(username) || username.length > REGISTER_FIELD_MAX) {
      showFieldError('register-username', 'Буквы, цифры и _, до 20 символов');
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
    pendingRegistration = { name, surname, username, email, password: pass, role: 'user' };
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
    openDocModal('Политика конфиденциальности', PRIVACY_HTML);
  });

  document.getElementById('terms-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    openDocModal('Условия компании', TERMS_HTML);
  });

  document.getElementById('footer-privacy-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    openDocModal('Политика конфиденциальности', PRIVACY_HTML);
  });

  document.getElementById('doc-modal-close')?.addEventListener('click', closeDocModal);
  document.getElementById('doc-modal-backdrop')?.addEventListener('click', closeDocModal);
}

function closeAllPanels() {
  loginForm?.classList.remove('active');
  cartPanel?.classList.remove('active');
  wishlistPanel?.classList.remove('active');
  userPanel?.classList.remove('active');
  document.getElementById('admin-panel')?.classList.remove('active');
  closeConsentModal();
  closeDocModal();
  closeDeliveryModal();
  closePaymentModal();
  closeLocationModal();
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

  document.getElementById('close-user-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    userPanel?.classList.remove('active');
    document.body.style.overflow = '';
  });

  document.getElementById('user-menu-orders')?.addEventListener('click', () => {
    userPanel?.classList.remove('active');
    document.body.style.overflow = '';
    document.getElementById('orders')?.scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('user-menu-logout')?.addEventListener('click', () => logoutUser());

  document.getElementById('close-cart-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    cartPanel?.classList.remove('active');
    document.body.style.overflow = '';
  });

  document.getElementById('close-wishlist-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    wishlistPanel?.classList.remove('active');
    document.body.style.overflow = '';
  });

  document.querySelectorAll('.side-panel__drawer').forEach((drawer) => {
    drawer.addEventListener('click', (e) => e.stopPropagation());
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllPanels();
  });
}

function updateBadges() {
  const cartCount = currentUser ? cart.reduce((sum, item) => sum + item.qty, 0) : 0;
  const wishlistCount = currentUser ? wishlist.length : 0;
  const cartBadge = document.getElementById('cart-count');
  const wishlistBadge = document.getElementById('wishlist-count');

  if (cartBadge) {
    cartBadge.textContent = cartCount;
    cartBadge.classList.toggle('show', cartCount > 0);
  }
  if (wishlistBadge) {
    wishlistBadge.textContent = wishlistCount;
    wishlistBadge.classList.toggle('show', wishlistCount > 0);
  }
}

function syncFavoriteButtons() {
  document.querySelectorAll('.favorite-btn').forEach((btn) => {
    const box = btn.closest('.box');
    if (!box) return;
    const product = getProductFromBox(box);
    btn.classList.toggle('active', currentUser && wishlist.some((item) => item.id === product.id));
  });
}

function addToCart(product, showMessage = true) {
  if (!requireAuth('Войдите, чтобы добавить в корзину')) return;

  const book = getBookById(product.id);
  if (book && !isBookInStock(book)) {
    showToast('Книги нет в наличии');
    return;
  }

  const existing = cart.find((item) => item.id === product.id);
  const newQty = (existing?.qty || 0) + 1;
  if (book && newQty > book.stock) {
    showToast(`Доступно только ${book.stock} шт.`);
    return;
  }

  if (existing) existing.qty += 1;
  else cart.push({ ...product, qty: 1 });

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
  const book = getBookById(id);
  const newQty = item.qty + delta;
  if (book && newQty > book.stock) {
    showToast(`Доступно только ${book.stock} шт.`);
    return;
  }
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
  if (!requireAuth('Войдите, чтобы добавить в избранное')) return;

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

  if (!currentUser) {
    container.innerHTML = '<p class="panel-empty">Войдите в аккаунт, чтобы пользоваться корзиной</p>';
    if (totalEl) totalEl.textContent = '0 ₽';
    return;
  }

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

  if (!currentUser) {
    container.innerHTML = '<p class="panel-empty">Войдите в аккаунт, чтобы пользоваться избранным</p>';
    return;
  }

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

function openDeliveryModal() {
  const modal = document.getElementById('delivery-modal');
  if (!modal || !currentUser) return;
  document.getElementById('delivery-name').value = getUserFullName(currentUser);
  document.getElementById('delivery-phone').value = '';
  document.getElementById('delivery-city').value = '';
  document.getElementById('delivery-address').value = '';
  document.getElementById('delivery-zip').value = '';
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeDeliveryModal() {
  document.getElementById('delivery-modal')?.classList.remove('active');
}

function openPaymentModal(deliveryData) {
  pendingCheckout = { delivery: deliveryData };
  closeDeliveryModal();
  document.getElementById('payment-modal')?.classList.add('active');
}

function closePaymentModal() {
  document.getElementById('payment-modal')?.classList.remove('active');
  pendingCheckout = null;
}

function setupCheckoutModals() {
  document.getElementById('delivery-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('delivery-name')?.value?.trim();
    const phone = document.getElementById('delivery-phone')?.value?.trim();
    const city = document.getElementById('delivery-city')?.value?.trim();
    const address = document.getElementById('delivery-address')?.value?.trim();
    const zip = document.getElementById('delivery-zip')?.value?.trim();

    if (!name || !phone || !city || !address || !zip) {
      showToast('Заполните все поля доставки');
      return;
    }
    if (!/^\d{10,11}$/.test(phone.replace(/\D/g, ''))) {
      showToast('Телефон: 10–11 цифр');
      return;
    }
    if (!/^\d{6}$/.test(zip)) {
      showToast('Индекс: 6 цифр');
      return;
    }
    if (city.length > DELIVERY_CITY_MAX || address.length > DELIVERY_ADDRESS_MAX) {
      showToast('Слишком длинный адрес или город');
      return;
    }

    openPaymentModal({ name, phone, city, address, zip });
  });

  document.getElementById('delivery-modal-close')?.addEventListener('click', closeDeliveryModal);
  document.getElementById('delivery-modal-backdrop')?.addEventListener('click', closeDeliveryModal);

  document.getElementById('payment-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!pendingCheckout?.delivery || !currentUser) return;

    const method = document.querySelector('input[name="payment-method"]:checked')?.value;
    if (!method) {
      showToast('Выберите способ оплаты');
      return;
    }

    const paymentLabels = { card: 'Банковская карта', sbp: 'СБП', cash: 'Наличные при получении' };
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    for (const item of cart) {
      if (!decreaseBookStock(item.id, item.qty)) {
        showToast(`«${item.title}» — недостаточно на складе`);
        return;
      }
    }

    const order = {
      id: Date.now(),
      createdAt: new Date().toISOString(),
      itemsCount: cart.reduce((sum, item) => sum + item.qty, 0),
      total,
      delivery: pendingCheckout.delivery,
      payment: paymentLabels[method] || method,
    };

    if (!orders[currentUser.email]) orders[currentUser.email] = [];
    orders[currentUser.email].push(order);
    saveOrders();

    cart = [];
    saveCart();
    updateBadges();
    renderCart();
    renderOrders();
    closePaymentModal();
    cartPanel?.classList.remove('active');
    document.body.style.overflow = '';
    showToast('Спасибо! Заказ оформлен.');
  });

  document.getElementById('payment-modal-close')?.addEventListener('click', closePaymentModal);
  document.getElementById('payment-modal-backdrop')?.addEventListener('click', closePaymentModal);
}

function setupNewsletter() {
  const form = document.getElementById('newsletter-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('newsletter-email');
    const email = input?.value?.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      showToast('Введите корректный email');
      return;
    }
    const subs = JSON.parse(localStorage.getItem(SUBSCRIBERS_KEY) || '[]');
    if (subs.includes(email)) {
      showToast('Вы уже подписаны');
      return;
    }
    subs.push(email);
    localStorage.setItem(SUBSCRIBERS_KEY, JSON.stringify(subs));
    input.value = '';
    showToast(`Письмо с подтверждением отправлено на ${email} (имитация)`);
  });
}

const LOCATIONS = {
  russia: {
    title: 'Россия — Новосибирск',
    map: 'https://yandex.ru/maps/?text=Новосибирск%2C%20Красный%20проспект%2C%2020&z=16',
    embed: 'https://www.openstreetmap.org/export/embed.html?bbox=82.88,55.01,82.96,55.05&layer=mapnik&marker=55.0302,82.9204',
  },
  usa: {
    title: 'США — Нью-Йорк',
    map: 'https://yandex.ru/maps/?text=New%20York%2C%205th%20Avenue&z=15',
    embed: 'https://www.openstreetmap.org/export/embed.html?bbox=-73.99,40.73,-73.96,40.76&layer=mapnik&marker=40.7484,-73.9857',
  },
  india: {
    title: 'Индия — Нью-Дели',
    map: 'https://yandex.ru/maps/?text=New%20Delhi%2C%20Connaught%20Place&z=15',
    embed: 'https://www.openstreetmap.org/export/embed.html?bbox=77.21,28.62,77.23,28.64&layer=mapnik&marker=28.6315,77.2167',
  },
  france: {
    title: 'Франция — Париж',
    map: 'https://yandex.ru/maps/?text=Paris%2C%20Rue%20de%20Rivoli&z=16',
    embed: 'https://www.openstreetmap.org/export/embed.html?bbox=2.32,48.85,2.36,48.87&layer=mapnik&marker=48.8566,2.3522',
  },
  japan: {
    title: 'Япония — Токио',
    map: 'https://yandex.ru/maps/?text=Tokyo%2C%20Shibuya&z=15',
    embed: 'https://www.openstreetmap.org/export/embed.html?bbox=139.69,35.65,139.71,35.67&layer=mapnik&marker=35.6595,139.7004',
  },
};

function openLocationModal(key) {
  const loc = LOCATIONS[key];
  const modal = document.getElementById('location-modal');
  if (!loc || !modal) return;
  document.getElementById('location-modal-title').textContent = loc.title;
  document.getElementById('location-map-link').href = loc.map;
  document.getElementById('location-map-frame').src = loc.embed || loc.map;
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeLocationModal() {
  const modal = document.getElementById('location-modal');
  if (modal) {
    modal.classList.remove('active');
    document.getElementById('location-map-frame').src = '';
  }
}

function setupLocations() {
  document.querySelectorAll('[data-location]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      openLocationModal(link.dataset.location);
    });
  });
  document.getElementById('location-modal-close')?.addEventListener('click', closeLocationModal);
  document.getElementById('location-modal-backdrop')?.addEventListener('click', closeLocationModal);
}

function setupCharCounters() {
  document.querySelectorAll('[data-max-chars]').forEach((el) => {
    const max = parseInt(el.dataset.maxChars, 10);
    const counterId = el.dataset.counter;
    const counter = counterId ? document.getElementById(counterId) : null;
    const update = () => {
      if (el.value.length > max) el.value = el.value.slice(0, max);
      if (counter) counter.textContent = `${el.value.length}/${max}`;
    };
    el.addEventListener('input', update);
    update();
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

document.querySelector('#close-login-btn')?.addEventListener('click', () => closeAllPanels());

document.getElementById('cart-btn').onclick = () => {
  renderCart();
  openPanel(cartPanel);
};

document.getElementById('wishlist-btn').onclick = () => {
  renderWishlist();
  openPanel(wishlistPanel);
};

document.getElementById('checkout-btn').onclick = () => {
  if (!requireAuth('Сначала войдите в аккаунт')) return;
  if (cart.length === 0) {
    showToast('Корзина пуста');
    return;
  }
  openDeliveryModal();
};

document.querySelectorAll('.add-cart-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const box = btn.closest('.box');
    if (!box || btn.disabled) return;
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
  const header2 = document.querySelector('.header .header-2');
  if (window.scrollY > 80) header2?.classList.add('active');
  else header2?.classList.remove('active');
};

window.onload = () => {
  loadUserSessionData();
  if (typeof ensureAdminAccount === 'function') ensureAdminAccount();

  const header2 = document.querySelector('.header .header-2');
  if (window.scrollY > 80) header2?.classList.add('active');
  else header2?.classList.remove('active');

  setupSidePanels();
  setupAuthForms();
  setupCheckoutModals();
  setupNewsletter();
  setupLocations();
  setupCharCounters();
  if (typeof initAdmin === 'function') initAdmin();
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
  document.querySelector('.loader-container')?.classList.add('active');
}

function fadeOut() {
  setTimeout(loader, 4000);
}

var swiper = new Swiper('.books-slider', {
  loop: true,
  centeredSlides: true,
  autoplay: { delay: 9500, disableOnInteraction: false },
  breakpoints: { 0: { slidesPerView: 1 }, 768: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } },
});

var swiper = new Swiper('.featured-slider', {
  spaceBetween: 10,
  loop: true,
  centeredSlides: true,
  autoplay: { delay: 9500, disableOnInteraction: false },
  navigation: { nextEl: '.featured-slider .swiper-button-next', prevEl: '.featured-slider .swiper-button-prev' },
  breakpoints: { 0: { slidesPerView: 1 }, 450: { slidesPerView: 2 }, 768: { slidesPerView: 3 }, 1024: { slidesPerView: 4 } },
});

document.querySelectorAll('.arrivals-slider').forEach((el) => {
  new Swiper(el, {
    spaceBetween: 10,
    loop: true,
    centeredSlides: true,
    autoplay: { delay: 9500, disableOnInteraction: false },
    breakpoints: { 0: { slidesPerView: 1 }, 768: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } },
  });
});

var swiper = new Swiper('.blogs-slider', {
  spaceBetween: 10,
  grabCursor: true,
  loop: true,
  centeredSlides: true,
  autoplay: { delay: 9500, disableOnInteraction: false },
  breakpoints: { 0: { slidesPerView: 1 }, 768: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } },
});
