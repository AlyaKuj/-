const BOOKS_STORAGE_KEY = 'bookstore_books_data';

const DEFAULT_BOOKS = [
  {
    id: 'war-and-peace',
    title: 'война и мир',
    author: 'л. н. толстой',
    image: 'image/war-and-peace.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['классика', 'исторический роман'],
    description: 'Эпический роман о русском обществе эпохи наполеоновских войн. История любви, чести и поиска смысла жизни на фоне великих исторических событий.',
  },
  {
    id: 'crime-punishment',
    title: 'преступление и наказание',
    author: 'ф. м. достоевский',
    image: 'image/crime-punishment.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['классика', 'психологический роман'],
    description: 'История студента Раскольникова, совершившего убийство и проходящего через мучительные размышления о морали, вине и искуплении.',
  },
  {
    id: 'master-margarita',
    title: 'мастер и маргарита',
    author: 'м. а. булгаков',
    image: 'image/master-margarita.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['классика', 'фантастика'],
    description: 'Мистический роман о дьяволе, посетившем Москву, и трагической любви Мастера и Маргариты. Сатира, философия и вечная история добра и зла.',
  },
  {
    id: 'harry-potter-1',
    title: 'гарри поттер и философский камень',
    author: 'дж. к. роулинг',
    image: 'image/harry-potter-1.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['фантастика', 'приключения'],
    description: 'Одиннадцатилетний Гарри узнаёт, что он волшебник, и отправляется в Хогвартс, где его ждут дружба, магия и первая встреча с тёмными силами.',
  },
  {
    id: 'little-prince',
    title: 'маленький принц',
    author: 'антуан де сент-экзюпери',
    image: 'image/little-prince.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['философия', 'сказка'],
    description: 'Трогательная сказка для взрослых о маленьком принце с далёкой планеты, который учит видеть сердцем и ценить настоящую дружбу.',
  },
  {
    id: '1984',
    title: '1984',
    author: 'джордж оруэлл',
    image: 'image/1984.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['фантастика', 'антиутопия'],
    description: 'Мрачный мир тотального контроля, где правда переписывается, а мысли подчинены Большому Брату. Классика политической фантастики.',
  },
  {
    id: 'to-kill-mockingbird',
    title: 'убить пересмешника',
    author: 'харпер ли',
    image: 'image/to-kill-mockingbird.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['классика', 'драма'],
    description: 'История детства Скаут и её отца-адвоката, защищающего невиновного человека. Роман о справедливости, расизме и человеческом достоинстве.',
  },
  {
    id: 'alchemist',
    title: 'алхимик',
    author: 'пауло коэльо',
    image: 'image/alchemist.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['философия', 'приключения'],
    description: 'Пастух Сантьяго отправляется за сокровищами и находит свой путь. Аллегория о мечтах, судьбе и смелости следовать зову сердца.',
  },
  {
    id: 'three-musketeers',
    title: 'три мушкетёра',
    author: 'александр дюма',
    image: 'image/three-musketeers.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['приключения', 'классика'],
    description: 'Д’Артаньян и его верные друзья сражаются за честь королевы. Дуэли, интриги и неугасающий дух приключений.',
  },
  {
    id: 'grapes-wrath',
    title: 'гроздья гнева',
    author: 'джон стейнбек',
    image: 'image/grapes-wrath.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['классика', 'драма'],
    description: 'Семья Джоуд вынуждена покинуть дом во время Великой депрессии. Мощная история о бедности, надежде и борьбе простых людей.',
  },
  {
    id: 'anna-karenina',
    title: 'анна каренина',
    author: 'л. н. толстой',
    image: 'image/anna-karenina.jpg',
    price: 1490,
    oldPrice: 1890,
    genres: ['классика', 'роман'],
    description: 'Трагическая любовь замужней Анны Карениной на фоне жизни русского дворянства. Роман о страсти, долге и неизбежности выбора.',
  },
  {
    id: 'eugene-onegin',
    title: 'евгений онегин',
    author: 'а. с. пушкин',
    image: 'image/eugene-onegin.jpg',
    price: 990,
    oldPrice: 1390,
    genres: ['классика', 'поэзия'],
    description: 'Роман в стихах о «лишнем человеке», не сумевшем ответить на искреннюю любовь Татьяны. Вершина русской литературы.',
  },
  {
    id: 'fathers-sons',
    title: 'отцы и дети',
    author: 'и. с. тургенев',
    image: 'image/fathers-sons.jpg',
    price: 1190,
    oldPrice: 1590,
    genres: ['классика', 'философия'],
    description: 'Столкновение поколений и идеологий через судьбу Базарова — нигилиста, который бросает вызов традициям и сам себе.',
  },
  {
    id: 'game-of-thrones',
    title: 'игра престолов',
    author: 'джордж мартин',
    image: 'image/game-of-thrones.jpg',
    price: 1390,
    oldPrice: 1790,
    genres: ['фантастика', 'приключения'],
    description: 'Великие дома борются за Железный трон. Интриги, драконы и жестокая реальность, где каждый шаг может стоить жизни.',
  },
  {
    id: 'dune',
    title: 'дюна',
    author: 'фрэнк герберт',
    image: 'image/dune.jpg',
    price: 1490,
    oldPrice: 1990,
    genres: ['фантастика', 'приключения'],
    description: 'Пустынная планета Арракис, специя меланж и пророчество юного Пола Атрейдеса. Эпос о власти, экологии и судьбе.',
  },
  {
    id: 'great-gatsby',
    title: 'великий гэтсби',
    author: 'ф. скотт фицджеральд',
    image: 'image/great-gatsby.jpg',
    price: 1090,
    oldPrice: 1490,
    genres: ['классика', 'роман'],
    description: 'Америка 1920-х, загадочный Джей Гэтсби и несбывшаяся мечта о прошлом. История американской мечты и её хрупкости.',
  },
  {
    id: 'roadside-picnic',
    title: 'пикник на обочине',
    author: 'братья стругацкие',
    image: 'image/roadside-picnic.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['фантастика', 'философия'],
    description: 'Сталкеры проникают в Зону за артефактами. Философская научная фантастика о человеке перед непознаваемым и цене любопытства.',
  },
  {
    id: 'twilight',
    title: 'сумерки',
    author: 'стефани майер',
    image: 'image/twilight.jpg',
    price: 1190,
    oldPrice: 1590,
    genres: ['фантастика', 'роман'],
    description: 'Белла Свон влюбляется в вампира Эдварда. Романтическая сага о любви, опасности и выборе между двумя мирами.',
  },
  {
    id: 'hobbit',
    title: 'хоббит',
    author: 'дж. р. р. толкин',
    image: 'image/hobbit.jpg',
    price: 1390,
    oldPrice: 1790,
    genres: ['фантастика', 'приключения'],
    description: 'Бильбо Бэггинс отправляется к Одинокой горе с отрядом гномов. Сказочное путешествие, драконы и находка кольца.',
  },
  {
    id: 'hundred-years',
    title: 'сто лет одиночества',
    author: 'габриэль гарсиа маркес',
    image: 'image/hundred-years.jpg',
    price: 1290,
    oldPrice: 1690,
    genres: ['классика', 'магический реализм'],
    description: 'Семь поколений семьи Буэндия в вымышленном Макондо. Магический реализм, одиночество и цикличность человеческой истории.',
  },
];

function initBooksArray() {
  const saved = localStorage.getItem(BOOKS_STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length) {
        return parsed.map((b) => ({ stock: 10, ...b, stock: typeof b.stock === 'number' ? b.stock : 10 }));
      }
    } catch (e) {}
  }
  return DEFAULT_BOOKS.map((b) => ({ ...b, stock: 10 }));
}

let BOOKS = initBooksArray();

function saveBooksData() {
  localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(BOOKS));
  if (typeof refreshGenreFilters === 'function') refreshGenreFilters();
  if (typeof renderCatalog === 'function') renderCatalog();
  if (typeof enrichProductBoxes === 'function') enrichProductBoxes();
}

function getAllGenres() {
  return [...new Set(BOOKS.flatMap((b) => b.genres))].sort();
}

function getBookById(id) {
  return BOOKS.find((b) => b.id === id);
}

function isBookInStock(book) {
  return book && (book.stock ?? 0) > 0;
}

function formatBookPrice(price) {
  return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
}

function bookToProduct(book) {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    price: book.price,
    priceText: formatBookPrice(book.price),
    image: book.image,
    genres: book.genres,
    description: book.description,
    stock: book.stock ?? 0,
  };
}

function decreaseBookStock(bookId, qty) {
  const book = getBookById(bookId);
  if (!book) return false;
  if ((book.stock ?? 0) < qty) return false;
  book.stock -= qty;
  saveBooksData();
  return true;
}
