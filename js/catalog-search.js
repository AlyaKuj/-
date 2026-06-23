let catalogSwiper = null;
let activeGenre = 'all';
let searchQuery = '';
let currentDetailBookId = null;

function findBookByBox(box) {
  if (box.dataset.id) return getBookById(box.dataset.id);
  const title = box.querySelector('.content h3')?.textContent.trim().toLowerCase();
  return BOOKS.find((b) => b.title === title);
}

function getProductFromBook(book) {
  return bookToProduct(book);
}

function getProductFromBox(box) {
  const book = findBookByBox(box);
  if (book) return getProductFromBook(book);
  const img = box.querySelector('.image img');
  const title = box.querySelector('.content h3')?.textContent.trim() || 'Книга';
  const priceEl = box.querySelector('.price');
  const priceText = priceEl?.childNodes[0]?.textContent?.trim() || '1 290 ₽';
  const price = parseInt(String(priceText).replace(/\D/g, ''), 10) || 0;
  const id = box.dataset.id || (img?.getAttribute('src') || 'book') + '-' + title;
  return { id, title, price, priceText: priceText.trim(), image: img?.getAttribute('src') || '' };
}

function filterBooks(genre, query) {
  const q = (query || '').trim().toLowerCase();
  return BOOKS.filter((book) => {
    const genreMatch = genre === 'all' || book.genres.includes(genre);
    if (!genreMatch) return false;
    if (!q) return true;
    const haystack = [book.title, book.author, ...book.genres, book.description].join(' ').toLowerCase();
    return haystack.includes(q);
  });
}

function renderBookCardHTML(book) {
  const oldPrice = book.oldPrice ? `<span>${formatBookPrice(book.oldPrice)}</span>` : '';
  const genresHtml = book.genres.map((g) => `<span class="genre-tag">${g}</span>`).join('');
  const inStock = isBookInStock(book);
  const stockBadge = inStock
    ? `<span class="stock-badge stock-badge--ok">в наличии: ${book.stock}</span>`
    : `<span class="stock-badge stock-badge--out">нет в наличии</span>`;
  const cartBtn = inStock
    ? `<button type="button" class="btn add-cart-btn">в корзину</button>`
    : `<button type="button" class="btn add-cart-btn" disabled>нет в наличии</button>`;
  return `
    <div class="swiper-slide box product-box" data-id="${book.id}" data-genres="${book.genres.join(',')}">
      <div class="icons">
        <button type="button" class="fas fa-search book-detail-btn" data-book-id="${book.id}" aria-label="Подробнее"></button>
        <button type="button" class="fas fa-heart favorite-btn" aria-label="В избранное"></button>
        <button type="button" class="fas fa-eye book-detail-btn" data-book-id="${book.id}" aria-label="Описание"></button>
      </div>
      <div class="image"><img src="${book.image}" alt="${book.title}"></div>
      <div class="content">
        <h3>${book.title}</h3>
        <p class="author">${book.author}</p>
        <p class="genre-tags">${genresHtml}</p>
        ${stockBadge}
        <div class="price">${formatBookPrice(book.price)} ${oldPrice}</div>
        ${cartBtn}
      </div>
    </div>`;
}

function renderCatalog() {
  const wrapper = document.getElementById('catalog-wrapper');
  const emptyEl = document.getElementById('catalog-empty');
  const countEl = document.getElementById('catalog-count');
  if (!wrapper) return;

  const books = filterBooks(activeGenre, searchQuery);
  wrapper.innerHTML = books.map(renderBookCardHTML).join('');

  if (emptyEl) {
    emptyEl.style.display = books.length ? 'none' : 'block';
  }
  if (countEl) {
    const label = books.length === 1 ? 'книга' : books.length >= 2 && books.length <= 4 ? 'книги' : 'книг';
    countEl.textContent = books.length ? `найдено: ${books.length} ${label}` : '';
  }

  if (catalogSwiper) {
    catalogSwiper.destroy(true, true);
    catalogSwiper = null;
  }

  catalogSwiper = new Swiper('.catalog-slider', {
    spaceBetween: 20,
    loop: books.length > 4,
    grabCursor: true,
    autoplay: books.length > 1 ? { delay: 6000, disableOnInteraction: false } : false,
    navigation: { nextEl: '.catalog-next', prevEl: '.catalog-prev' },
    pagination: { el: '.catalog-pagination', clickable: true },
    breakpoints: {
      0: { slidesPerView: 1 },
      500: { slidesPerView: 2 },
      768: { slidesPerView: 3 },
      1024: { slidesPerView: 4 },
    },
  });

  syncFavoriteButtons();
}

function initGenreFilters() {
  refreshGenreFilters();
}

function refreshGenreFilters() {
  const container = document.getElementById('genre-filters');
  if (!container) return;

  const buttons = [
    { id: 'all', label: 'все' },
    ...getAllGenres().map((g) => ({ id: g, label: g })),
  ];

  container.innerHTML = buttons
    .map(
      (b) =>
        `<button type="button" class="genre-filter${b.id === activeGenre ? ' active' : ''}" data-genre="${b.id}">${b.label}</button>`
    )
    .join('');

  if (container.dataset.genreBound) return;
  container.dataset.genreBound = '1';

  container.addEventListener('click', (e) => {
    const btn = e.target.closest('.genre-filter');
    if (!btn) return;
    activeGenre = btn.dataset.genre;
    searchQuery = '';
    const searchInput = document.getElementById('search-box');
    if (searchInput) searchInput.value = '';
    document.getElementById('search-results')?.classList.remove('active');
    container.querySelectorAll('.genre-filter').forEach((el) => el.classList.remove('active'));
    btn.classList.add('active');
    renderCatalog();
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  });
}

function renderSearchResults(books) {
  const container = document.getElementById('search-results');
  if (!container) return;

  if (!searchQuery.trim()) {
    container.classList.remove('active');
    container.innerHTML = '';
    return;
  }

  if (books.length === 0) {
    container.innerHTML = '<p class="search-results__empty">Ничего не найдено</p>';
    container.classList.add('active');
    return;
  }

  container.innerHTML = books
    .slice(0, 8)
    .map(
      (book) => `
      <button type="button" class="search-results__item" data-book-id="${book.id}">
        <img src="${book.image}" alt="">
        <span>
          <strong>${book.title}</strong>
          <small>${book.author} · ${book.genres.join(', ')}</small>
        </span>
      </button>`
    )
    .join('');
  container.classList.add('active');
}

function setupSearch() {
  const input = document.getElementById('search-box');
  const form = document.getElementById('search-form');
  const results = document.getElementById('search-results');

  if (!input) return;

  input.addEventListener('input', () => {
    searchQuery = input.value;
    const books = filterBooks(activeGenre, searchQuery);
    renderSearchResults(books);
    renderCatalog();
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    searchQuery = input.value;
    renderCatalog();
    renderSearchResults(filterBooks(activeGenre, searchQuery));
    searchForm?.classList.remove('active');
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  });

  results?.addEventListener('click', (e) => {
    const item = e.target.closest('[data-book-id]');
    if (!item) return;
    const book = getBookById(item.dataset.bookId);
    if (book) {
      input.value = book.title;
      searchQuery = book.title;
      activeGenre = 'all';
      document.querySelectorAll('.genre-filter').forEach((el) => {
        el.classList.toggle('active', el.dataset.genre === 'all');
      });
      renderCatalog();
      openBookDetail(book.id);
    }
    results.classList.remove('active');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-form')) {
      results?.classList.remove('active');
    }
  });
}

function openBookDetail(bookId) {
  const book = getBookById(bookId);
  const modal = document.getElementById('book-detail-modal');
  if (!book || !modal) return;

  currentDetailBookId = book.id;
  document.getElementById('book-detail-image').src = book.image;
  document.getElementById('book-detail-image').alt = book.title;
  document.getElementById('book-detail-title').textContent = book.title;
  document.getElementById('book-detail-author').textContent = book.author;
  document.getElementById('book-detail-description').textContent = book.description;
  document.getElementById('book-detail-genres').innerHTML = book.genres
    .map((g) => `<span class="genre-tag">${g}</span>`)
    .join('');
  document.getElementById('book-detail-price').innerHTML = `${formatBookPrice(book.price)} <span>${formatBookPrice(book.oldPrice)}</span>`;

  const stockEl = document.getElementById('book-detail-stock');
  if (stockEl) {
    stockEl.textContent = isBookInStock(book)
      ? `В наличии: ${book.stock} шт.`
      : 'Нет в наличии';
    stockEl.className = isBookInStock(book) ? 'book-detail-stock book-detail-stock--ok' : 'book-detail-stock book-detail-stock--out';
  }

  const cartBtn = document.getElementById('book-detail-cart');
  if (cartBtn) {
    cartBtn.disabled = !isBookInStock(book);
    cartBtn.textContent = isBookInStock(book) ? 'в корзину' : 'нет в наличии';
  }

  const favBtn = document.getElementById('book-detail-favorite');
  favBtn.classList.toggle('active', wishlist.some((i) => i.id === book.id));

  const bookForm = document.getElementById('book-review-form');
  if (bookForm) bookForm.dataset.bookId = book.id;
  if (typeof renderBookReviews === 'function') renderBookReviews(book.id);

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeBookDetail() {
  document.getElementById('book-detail-modal')?.classList.remove('active');
  currentDetailBookId = null;
  const userPanel = document.getElementById('user-panel');
  const anyOpen =
    cartPanel?.classList.contains('active') ||
    wishlistPanel?.classList.contains('active') ||
    userPanel?.classList.contains('active') ||
    document.getElementById('delivery-modal')?.classList.contains('active') ||
    document.getElementById('payment-modal')?.classList.contains('active');
  if (!anyOpen) document.body.style.overflow = '';
}

function setupBookDetailModal() {
  document.getElementById('book-detail-backdrop')?.addEventListener('click', closeBookDetail);
  document.getElementById('book-detail-close')?.addEventListener('click', closeBookDetail);

  document.getElementById('book-detail-cart')?.addEventListener('click', () => {
    const book = getBookById(currentDetailBookId);
    if (book) addToCart(getProductFromBook(book));
  });

  document.getElementById('book-detail-favorite')?.addEventListener('click', () => {
    const book = getBookById(currentDetailBookId);
    if (book) toggleWishlist(getProductFromBook(book));
    document.getElementById('book-detail-favorite')?.classList.toggle(
      'active',
      wishlist.some((i) => i.id === currentDetailBookId)
    );
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('book-detail-modal')?.classList.contains('active')) {
      closeBookDetail();
    }
  });
}

function enrichProductBoxes() {
  document.querySelectorAll('.featured .box, .arrivals .box').forEach((box) => {
    const book = findBookByBox(box);
    if (!book) return;
    box.dataset.id = book.id;
    box.dataset.genres = book.genres.join(',');
    const img = box.querySelector('.image img');
    if (img) {
      img.src = book.image;
      img.alt = book.title;
    }
    const content = box.querySelector('.content');
    if (content && !content.querySelector('.genre-tags')) {
      const tags = document.createElement('p');
      tags.className = 'genre-tags';
      tags.innerHTML = book.genres.map((g) => `<span class="genre-tag">${g}</span>`).join('');
      const h3 = content.querySelector('h3');
      if (h3) h3.after(tags);
    }
    const icons = box.querySelector('.icons');
    if (icons && !icons.querySelector('.book-detail-btn')) {
      const searchBtn = icons.querySelector('.fa-search');
      if (searchBtn) {
        searchBtn.classList.add('book-detail-btn');
        searchBtn.setAttribute('data-book-id', book.id);
        if (searchBtn.tagName === 'A') {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = searchBtn.className;
          btn.setAttribute('data-book-id', book.id);
          btn.setAttribute('aria-label', 'Подробнее');
          searchBtn.replaceWith(btn);
        }
      }
      const eyeBtn = icons.querySelector('.fa-eye');
      if (eyeBtn) {
        eyeBtn.classList.add('book-detail-btn');
        eyeBtn.setAttribute('data-book-id', book.id);
        if (eyeBtn.tagName === 'A') {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = eyeBtn.className;
          btn.setAttribute('data-book-id', book.id);
          btn.setAttribute('aria-label', 'Описание');
          eyeBtn.replaceWith(btn);
        }
      }
    }
  });
}

function setupProductDelegation() {
  document.addEventListener('click', (e) => {
    const detailBtn = e.target.closest('.book-detail-btn');
    if (detailBtn?.dataset.bookId) {
      e.preventDefault();
      openBookDetail(detailBtn.dataset.bookId);
      return;
    }
    if (e.target.closest('.add-cart-btn')) return;
    if (e.target.closest('.favorite-btn')) return;
    const box = e.target.closest('.product-box');
    if (box?.dataset.id && e.target.closest('.image, .content h3')) {
      openBookDetail(box.dataset.id);
    }
  });
}

function initCatalogAndSearch() {
  initGenreFilters();
  setupSearch();
  setupBookDetailModal();
  enrichProductBoxes();
  setupProductDelegation();
  renderCatalog();
}
