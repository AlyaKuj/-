const SITE_REVIEWS_KEY = 'bookstore_site_reviews';
const BOOK_REVIEWS_KEY = 'bookstore_book_reviews';
const REVIEW_MAX_LEN = 200;

let siteReviewsSwiper = null;

function loadSiteReviews() {
  return JSON.parse(localStorage.getItem(SITE_REVIEWS_KEY) || '[]');
}

function saveSiteReviews(list) {
  localStorage.setItem(SITE_REVIEWS_KEY, JSON.stringify(list));
}

function loadAllBookReviews() {
  return JSON.parse(localStorage.getItem(BOOK_REVIEWS_KEY) || '{}');
}

function saveAllBookReviews(data) {
  localStorage.setItem(BOOK_REVIEWS_KEY, JSON.stringify(data));
}

function getBookReviews(bookId) {
  const all = loadAllBookReviews();
  return all[bookId] || [];
}

function getReviewAuthorName(user) {
  if (!user) return 'Гость';
  if (user.username) return user.username;
  const parts = [user.name, user.surname].filter(Boolean);
  return parts.join(' ').trim() || user.email;
}

function getCurrentUserForReviews() {
  return JSON.parse(localStorage.getItem('bookstore_current_user') || 'null');
}

function isReviewAdmin(user) {
  return user?.role === 'admin' || user?.email === 'admin@knizhka.ru';
}

function canDeleteReview(review) {
  const user = getCurrentUserForReviews();
  if (!user) return false;
  if (isReviewAdmin(user)) return true;
  return review.email === user.email;
}

function deleteSiteReview(reviewId) {
  const list = loadSiteReviews().filter((r) => r.id !== reviewId);
  saveSiteReviews(list);
  renderSiteReviewsSlider();
}

function deleteBookReview(bookId, reviewId) {
  const all = loadAllBookReviews();
  if (!all[bookId]) return;
  all[bookId] = all[bookId].filter((r) => r.id !== reviewId);
  saveAllBookReviews(all);
  renderBookReviews(bookId);
}

function renderStarsHTML(rating) {
  const r = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
  let html = '';
  for (let i = 1; i <= 5; i++) {
    if (i <= r) html += '<i class="fas fa-star"></i>';
    else if (i - 0.5 <= r) html += '<i class="fas fa-star-half-alt"></i>';
    else html += '<i class="far fa-star"></i>';
  }
  return html;
}

function formatReviewDate(iso) {
  try {
    return new Date(iso).toLocaleString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function getAvatarSrc(index) {
  const covers = [
    'war-and-peace.jpg',
    'crime-punishment.jpg',
    'master-margarita.jpg',
    'harry-potter-1.jpg',
    'hobbit.jpg',
    'hundred-years.jpg',
  ];
  return `image/${covers[index % covers.length]}`;
}

function addSiteReview(user, rating, text) {
  const list = loadSiteReviews();
  const review = {
    id: Date.now(),
    email: user.email,
    authorName: getReviewAuthorName(user),
    rating: Math.max(1, Math.min(5, rating)),
    text: text.trim().slice(0, REVIEW_MAX_LEN),
    createdAt: new Date().toISOString(),
  };
  const idx = list.findIndex((r) => r.email === user.email);
  if (idx >= 0) list[idx] = review;
  else list.push(review);
  saveSiteReviews(list);
  return review;
}

function addBookReview(bookId, user, rating, text) {
  const all = loadAllBookReviews();
  if (!all[bookId]) all[bookId] = [];
  const review = {
    id: Date.now(),
    email: user.email,
    authorName: getReviewAuthorName(user),
    rating: Math.max(1, Math.min(5, rating)),
    text: text.trim().slice(0, REVIEW_MAX_LEN),
    createdAt: new Date().toISOString(),
  };
  const idx = all[bookId].findIndex((r) => r.email === user.email);
  if (idx >= 0) all[bookId][idx] = review;
  else all[bookId].push(review);
  saveAllBookReviews(all);
  return review;
}

function setupStarRatingInput(container, defaultRating = 5) {
  if (!container || container.dataset.starReady) return defaultRating;
  let value = defaultRating;
  const stars = container.querySelectorAll('[data-star]');
  const hidden = container.querySelector('input[type="hidden"]');

  function paint() {
    stars.forEach((btn) => {
      const n = parseInt(btn.dataset.star, 10);
      btn.classList.toggle('active', n <= value);
    });
    if (hidden) hidden.value = value;
  }

  stars.forEach((btn) => {
    btn.addEventListener('click', () => {
      value = parseInt(btn.dataset.star, 10);
      paint();
    });
  });

  paint();
  container.dataset.starReady = '1';
  return () => value;
}

function getStarValueFromContainer(container) {
  const hidden = container?.querySelector('input[type="hidden"]');
  return parseInt(hidden?.value || '5', 10) || 5;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function reviewDeleteBtnHTML(review) {
  if (!canDeleteReview(review)) return '';
  return `<button type="button" class="review-delete-btn" data-review-id="${review.id}" title="Удалить"><i class="fas fa-trash"></i></button>`;
}

function renderSiteReviewsSlider() {
  const wrapper = document.getElementById('site-reviews-wrapper');
  const emptyEl = document.getElementById('site-reviews-empty');
  if (!wrapper) return;

  const reviews = loadSiteReviews().slice().reverse();

  if (emptyEl) {
    emptyEl.style.display = reviews.length ? 'none' : 'block';
  }

  if (!reviews.length) {
    wrapper.innerHTML = '';
  } else {
    wrapper.innerHTML = reviews
      .map(
        (r, i) => `<div class="swiper-slide box review-slide">
        <img src="${getAvatarSrc(i)}" alt="">
        <div class="review-slide__head">
          <h3>${escapeHtml(r.authorName)}</h3>
          ${reviewDeleteBtnHTML(r)}
        </div>
        <p class="review-text-clamp">${escapeHtml(r.text)}</p>
        <div class="stars">${renderStarsHTML(r.rating)}</div>
        <small class="review-date">${formatReviewDate(r.createdAt)}</small>
      </div>`
      )
      .join('');

    wrapper.querySelectorAll('.review-delete-btn').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        deleteSiteReview(parseInt(btn.dataset.reviewId, 10));
        if (typeof showToast === 'function') showToast('Отзыв удалён');
        updateSiteReviewForm();
      };
    });
  }

  if (siteReviewsSwiper) {
    siteReviewsSwiper.destroy(true, true);
    siteReviewsSwiper = null;
  }

  if (reviews.length && typeof Swiper !== 'undefined') {
    siteReviewsSwiper = new Swiper('.reviews-slider', {
      spaceBetween: 10,
      grabCursor: true,
      loop: reviews.length > 1,
      centeredSlides: true,
      autoplay: { delay: 9500, disableOnInteraction: false },
      breakpoints: { 0: { slidesPerView: 1 }, 768: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } },
    });
  }
}

function renderBookReviews(bookId) {
  const listEl = document.getElementById('book-reviews-list');
  const countEl = document.getElementById('book-reviews-count');
  const formWrap = document.getElementById('book-review-form-wrap');
  const loginHint = document.getElementById('book-review-login-hint');
  const form = document.getElementById('book-review-form');
  if (!listEl) return;

  const reviews = getBookReviews(bookId).slice().reverse();
  const user = getCurrentUserForReviews();

  if (countEl) {
    countEl.textContent = reviews.length ? `(${reviews.length})` : '';
  }

  if (!reviews.length) {
    listEl.innerHTML = '<p class="reviews-list-empty">Пока нет отзывов. Будьте первым!</p>';
  } else {
    listEl.innerHTML = reviews
      .map(
        (r) => `<article class="review-card">
        <div class="review-card__head">
          <strong>${escapeHtml(r.authorName)}</strong>
          <div class="review-card__head-right">
            <div class="stars">${renderStarsHTML(r.rating)}</div>
            ${reviewDeleteBtnHTML(r)}
          </div>
        </div>
        <p class="review-text-clamp">${escapeHtml(r.text)}</p>
        <small>${formatReviewDate(r.createdAt)}</small>
      </article>`
      )
      .join('');

    listEl.querySelectorAll('.review-delete-btn').forEach((btn) => {
      btn.onclick = () => {
        deleteBookReview(bookId, parseInt(btn.dataset.reviewId, 10));
        if (typeof showToast === 'function') showToast('Отзыв удалён');
      };
    });
  }

  if (formWrap && loginHint && form) {
    if (user) {
      formWrap.style.display = 'block';
      loginHint.style.display = 'none';
      const existing = getBookReviews(bookId).find((r) => r.email === user.email);
      const textEl = document.getElementById('book-review-text');
      if (textEl) textEl.value = existing?.text || '';
      const starBox = form.querySelector('.star-rating-input');
      if (starBox) {
        delete starBox.dataset.starReady;
        const def = existing?.rating || 5;
        starBox.querySelector('input[type="hidden"]').value = def;
        setupStarRatingInput(starBox, def);
      }
    } else {
      formWrap.style.display = 'none';
      loginHint.style.display = 'block';
    }
  }
}

function updateSiteReviewForm() {
  const form = document.getElementById('site-review-form');
  const block = document.getElementById('user-site-review-block');
  const loginHint = document.getElementById('site-review-login-hint');
  const user = getCurrentUserForReviews();

  if (!block) return;

  if (user) {
    block.style.display = 'block';
    if (loginHint) loginHint.style.display = 'none';
    const existing = loadSiteReviews().find((r) => r.email === user.email);
    const textEl = document.getElementById('site-review-text');
    if (textEl) textEl.value = existing?.text || '';
    const starBox = form?.querySelector('.star-rating-input');
    if (starBox) {
      delete starBox.dataset.starReady;
      const def = existing?.rating || 5;
      starBox.querySelector('input[type="hidden"]').value = def;
      setupStarRatingInput(starBox, def);
    }
  } else {
    block.style.display = 'none';
    if (loginHint) loginHint.style.display = 'block';
  }
}

function validateReviewText(text) {
  if (!text || text.length < 5) return 'Напишите отзыв (минимум 5 символов)';
  if (text.length > REVIEW_MAX_LEN) return `Не более ${REVIEW_MAX_LEN} символов`;
  return null;
}

function initReviews() {
  const siteForm = document.getElementById('site-review-form');
  const bookForm = document.getElementById('book-review-form');

  if (siteForm) {
    const starBox = siteForm.querySelector('.star-rating-input');
    if (starBox) setupStarRatingInput(starBox, 5);

    siteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = getCurrentUserForReviews();
      if (!user) {
        if (typeof showToast === 'function') showToast('Войдите в аккаунт');
        return;
      }
      const text = document.getElementById('site-review-text')?.value?.trim();
      const rating = getStarValueFromContainer(starBox);
      const err = validateReviewText(text);
      if (err) {
        if (typeof showToast === 'function') showToast(err);
        return;
      }
      addSiteReview(user, rating, text);
      renderSiteReviewsSlider();
      updateSiteReviewForm();
      if (typeof showToast === 'function') showToast('Спасибо за отзыв о сайте!');
    });
  }

  if (bookForm) {
    const starBox = bookForm.querySelector('.star-rating-input');
    if (starBox) setupStarRatingInput(starBox, 5);

    bookForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = getCurrentUserForReviews();
      const bookId = bookForm.dataset.bookId;
      if (!user || !bookId) {
        if (typeof showToast === 'function') showToast('Войдите в аккаунт');
        return;
      }
      const text = document.getElementById('book-review-text')?.value?.trim();
      const rating = getStarValueFromContainer(starBox);
      const err = validateReviewText(text);
      if (err) {
        if (typeof showToast === 'function') showToast(err);
        return;
      }
      addBookReview(bookId, user, rating, text);
      renderBookReviews(bookId);
      if (typeof showToast === 'function') showToast('Отзыв о книге сохранён');
    });
  }

  document.getElementById('user-menu-reviews')?.addEventListener('click', () => {
    document.getElementById('user-panel')?.classList.remove('active');
    document.body.style.overflow = '';
    document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' });
  });

  renderSiteReviewsSlider();
  updateSiteReviewForm();
}

function onAuthChangedForReviews() {
  updateSiteReviewForm();
  renderSiteReviewsSlider();
  const modal = document.getElementById('book-detail-modal');
  if (modal?.classList.contains('active') && typeof currentDetailBookId !== 'undefined' && currentDetailBookId) {
    renderBookReviews(currentDetailBookId);
  }
}
