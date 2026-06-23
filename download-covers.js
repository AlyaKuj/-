const fs = require('fs');
const path = require('path');
const https = require('https');

const dest = path.join(__dirname, 'image');
if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });

const books = [
  { id: 'war-and-peace', q: 'War+and+Peace+Tolstoy' },
  { id: 'crime-punishment', q: 'Crime+and+Punishment+Dostoevsky' },
  { id: 'master-margarita', q: 'Master+and+Margarita+Bulgakov' },
  { id: 'harry-potter-1', q: 'Harry+Potter+Philosopher+Stone+Rowling' },
  { id: 'little-prince', q: 'Little+Prince+Saint-Exupery' },
  { id: '1984', q: '1984+George+Orwell' },
  { id: 'to-kill-mockingbird', q: 'To+Kill+a+Mockingbird+Lee' },
  { id: 'alchemist', q: 'The+Alchemist+Paulo+Coelho' },
  { id: 'three-musketeers', q: 'Three+Musketeers+Dumas' },
  { id: 'grapes-wrath', q: 'Grapes+of+Wrath+Steinbeck' },
  { id: 'anna-karenina', q: 'Anna+Karenina+Tolstoy' },
  { id: 'eugene-onegin', q: 'Eugene+Onegin+Pushkin' },
  { id: 'fathers-sons', q: 'Fathers+and+Sons+Turgenev' },
  { id: 'game-of-thrones', q: 'Game+of+Thrones+Martin' },
  { id: 'dune', q: 'Dune+Frank+Herbert' },
  { id: 'great-gatsby', q: 'Great+Gatsby+Fitzgerald' },
  { id: 'roadside-picnic', q: 'Roadside+Picnic+Strugatsky' },
  { id: 'twilight', q: 'Twilight+Stephenie+Meyer' },
  { id: 'hobbit', q: 'The+Hobbit+Tolkien' },
  { id: 'hundred-years', q: 'One+Hundred+Years+of+Solitude+Marquez' },
];

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function downloadFile(url, filePath) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return downloadFile(res.headers.location, filePath).then(resolve).catch(reject);
      }
      const stream = fs.createWriteStream(filePath);
      res.pipe(stream);
      stream.on('finish', () => stream.close(resolve));
      stream.on('error', reject);
    }).on('error', reject);
  });
}

(async () => {
  for (const book of books) {
    const out = path.join(dest, `${book.id}.jpg`);
    if (fs.existsSync(out) && fs.statSync(out).size > 5000) {
      console.log('skip', book.id);
      continue;
    }
    try {
      const search = await fetchJson(
        `https://openlibrary.org/search.json?q=${book.q}&limit=1`
      );
      const coverId = search.docs?.[0]?.cover_i;
      if (!coverId) {
        console.log('no cover', book.id);
        continue;
      }
      await downloadFile(
        `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`,
        out
      );
      console.log('ok', book.id);
      await new Promise((r) => setTimeout(r, 300));
    } catch (e) {
      console.log('fail', book.id, e.message);
    }
  }
})();
