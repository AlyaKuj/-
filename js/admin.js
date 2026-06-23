const ADMIN_EMAIL = 'admin@knizhka.ru';
const ADMIN_PASSWORD = 'admin123';

function isAdminUser(user) {
  return user?.role === 'admin' || user?.email === ADMIN_EMAIL;
}

function ensureAdminAccount() {
  let admin = users.find((u) => u.email === ADMIN_EMAIL);
  if (!admin) {
    admin = {
      name: 'Админ',
      surname: 'Системы',
      username: 'admin',
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin',
    };
    users.push(admin);
    saveUsers();
  } else if (admin.role !== 'admin') {
    admin.role = 'admin';
    saveUsers();
  }
}

function renderAdminBooksList() {
  const container = document.getElementById('admin-books-list');
  if (!container) return;
  container.innerHTML = BOOKS.map(
    (book) => `
    <div class="admin-book-row" data-id="${book.id}">
      <div class="admin-book-row__info">
        <strong>${escapeAdminHtml(book.title)}</strong>
        <small>${escapeAdminHtml(book.author)} · ${formatBookPrice(book.price)} · в наличии: ${book.stock ?? 0}</small>
      </div>
      <button type="button" class="btn admin-edit-book-btn" data-id="${book.id}">изменить</button>
    </div>`
  ).join('');

  container.querySelectorAll('.admin-edit-book-btn').forEach((btn) => {
    btn.onclick = () => openAdminBookEditor(btn.dataset.id);
  });
}

function renderAdminUsersList() {
  const container = document.getElementById('admin-users-list');
  if (!container) return;
  const regularUsers = users.filter((u) => u.role !== 'admin');
  if (!regularUsers.length) {
    container.innerHTML = '<p class="panel-empty">Нет зарегистрированных пользователей</p>';
    return;
  }
  container.innerHTML = regularUsers
    .map(
      (u) => `
    <div class="admin-user-row" data-email="${escapeAdminHtml(u.email)}">
      <div class="admin-user-row__info">
        <strong>${escapeAdminHtml(u.username || u.name)}</strong>
        <small>${escapeAdminHtml(u.email)} · ${escapeAdminHtml(getUserFullName(u))}</small>
      </div>
      <button type="button" class="remove-btn admin-delete-user-btn" data-email="${escapeAdminHtml(u.email)}" title="Удалить"><i class="fas fa-trash"></i></button>
    </div>`
    )
    .join('');

  container.querySelectorAll('.admin-delete-user-btn').forEach((btn) => {
    btn.onclick = () => deleteUserByAdmin(btn.dataset.email);
  });
}

function escapeAdminHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openAdminBookEditor(bookId) {
  const book = getBookById(bookId);
  const form = document.getElementById('admin-book-form');
  if (!book || !form) return;
  form.dataset.bookId = book.id;
  document.getElementById('admin-book-title').value = book.title;
  document.getElementById('admin-book-author').value = book.author;
  document.getElementById('admin-book-price').value = book.price;
  document.getElementById('admin-book-old-price').value = book.oldPrice || '';
  document.getElementById('admin-book-stock').value = book.stock ?? 0;
  document.getElementById('admin-book-genres').value = book.genres.join(', ');
  document.getElementById('admin-book-description').value = book.description || '';
  document.getElementById('admin-book-editor').classList.add('active');
}

function closeAdminBookEditor() {
  document.getElementById('admin-book-editor')?.classList.remove('active');
}

function saveAdminBookEdit(e) {
  e.preventDefault();
  const form = document.getElementById('admin-book-form');
  const bookId = form?.dataset.bookId;
  const book = getBookById(bookId);
  if (!book) return;

  const title = document.getElementById('admin-book-title')?.value?.trim();
  const author = document.getElementById('admin-book-author')?.value?.trim();
  const price = parseInt(document.getElementById('admin-book-price')?.value, 10);
  const oldPrice = parseInt(document.getElementById('admin-book-old-price')?.value, 10) || 0;
  const stock = parseInt(document.getElementById('admin-book-stock')?.value, 10);
  const genresRaw = document.getElementById('admin-book-genres')?.value || '';
  const description = document.getElementById('admin-book-description')?.value?.trim();

  if (!title || !author || !price || price < 0) {
    showToast('Заполните название, автора и цену');
    return;
  }
  if (isNaN(stock) || stock < 0) {
    showToast('Укажите корректное количество на складе');
    return;
  }

  book.title = title;
  book.author = author;
  book.price = price;
  book.oldPrice = oldPrice || book.oldPrice;
  book.stock = stock;
  book.description = description || book.description;
  book.genres = genresRaw
    .split(',')
    .map((g) => g.trim().toLowerCase())
    .filter(Boolean);

  saveBooksData();
  renderAdminBooksList();
  closeAdminBookEditor();
  showToast('Книга обновлена');
}

function deleteUserByAdmin(email) {
  if (!isAdminUser(currentUser)) return;
  if (email === ADMIN_EMAIL) {
    showToast('Нельзя удалить администратора');
    return;
  }
  if (!confirm(`Удалить пользователя ${email}?`)) return;

  users = users.filter((u) => u.email !== email);
  saveUsers();
  delete orders[email];
  saveOrders();
  localStorage.removeItem(`bookstore_cart_${email}`);
  localStorage.removeItem(`bookstore_wishlist_${email}`);

  renderAdminUsersList();
  showToast('Пользователь удалён');
}

function renderAdminPanel() {
  if (!isAdminUser(currentUser)) return;
  renderAdminBooksList();
  renderAdminUsersList();
}

function initAdmin() {
  ensureAdminAccount();

  document.getElementById('user-menu-admin')?.addEventListener('click', () => {
    userPanel?.classList.remove('active');
    renderAdminPanel();
    openPanel(document.getElementById('admin-panel'));
  });

  document.getElementById('close-admin-btn')?.addEventListener('click', () => {
    document.getElementById('admin-panel')?.classList.remove('active');
    document.body.style.overflow = '';
  });

  document.getElementById('admin-book-form')?.addEventListener('submit', saveAdminBookEdit);
  document.getElementById('admin-book-cancel')?.addEventListener('click', closeAdminBookEditor);
}
