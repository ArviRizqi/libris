// Data contoh. Nanti diganti dengan fetch ke API Laravel.
// [id Project Gutenberg, judul, penulis, kategori, total, tersedia, ringkasan]
const rows = [
  [1342, "Pride and Prejudice", "Jane Austen", "Romansa", 5, 2, "Elizabeth Bennet dan Mr. Darcy belajar bahwa kesan pertama bisa sangat keliru."],
  [84, "Frankenstein", "Mary Shelley", "Horor", 4, 1, "Seorang ilmuwan muda menciptakan makhluk hidup, lalu lari dari tanggung jawabnya."],
  [11, "Alice's Adventures in Wonderland", "Lewis Carroll", "Anak", 6, 4, "Alice mengejar kelinci putih dan jatuh ke dunia yang logikanya terbalik."],
  [1661, "The Adventures of Sherlock Holmes", "Arthur Conan Doyle", "Misteri", 4, 0, "Dua belas kasus yang dipecahkan Holmes dan dicatat oleh Dr. Watson."],
  [2701, "Moby Dick", "Herman Melville", "Petualangan", 3, 3, "Kapten Ahab memburu paus putih yang pernah merenggut kakinya."],
  [345, "Dracula", "Bram Stoker", "Horor", 4, 2, "Catatan harian dan surat mengungkap seorang bangsawan Transylvania yang haus darah."],
  [174, "The Picture of Dorian Gray", "Oscar Wilde", "Fiksi", 3, 1, "Dorian tetap muda, sementara lukisan dirinya yang menua dan memburuk."],
  [120, "Treasure Island", "R. L. Stevenson", "Petualangan", 5, 5, "Peta harta karun membawa Jim Hawkins berlayar bersama para bajak laut."],
  [35, "The Time Machine", "H. G. Wells", "Fiksi Ilmiah", 3, 2, "Seorang penjelajah waktu melihat nasib umat manusia ratusan ribu tahun ke depan."],
  [55, "The Wonderful Wizard of Oz", "L. Frank Baum", "Anak", 4, 3, "Dorothy terbawa angin puting beliung dan mencari jalan pulang."],
  [1260, "Jane Eyre", "Charlotte Brontë", "Romansa", 3, 0, "Seorang guru privat mempertahankan harga dirinya di rumah yang menyimpan rahasia."],
  [36, "The War of the Worlds", "H. G. Wells", "Fiksi Ilmiah", 4, 4, "Makhluk Mars mendarat di Inggris dengan mesin perang raksasa."],
  [98, "A Tale of Two Cities", "Charles Dickens", "Fiksi", 3, 2, "London dan Paris di tengah gejolak Revolusi Prancis."],
  [5200, "Metamorphosis", "Franz Kafka", "Fiksi", 2, 1, "Gregor Samsa bangun pagi dan mendapati dirinya menjadi serangga."],
  [113, "The Secret Garden", "Frances Hodgson Burnett", "Anak", 4, 2, "Taman yang terkunci bertahun-tahun mengubah dua anak yang kesepian."],
  [43, "Dr. Jekyll and Mr. Hyde", "R. L. Stevenson", "Misteri", 3, 3, "Seorang pengacara menyelidiki hubungan aneh dokter terhormat dengan pria keji."],
];
const cloth = ["#23463f", "#8f2f3c", "#c98a1b", "#2b3f73", "#5b3a63", "#b4532a", "#1f5f7a", "#3d3a36"];
// tahun terbit pertama
const years = { 1342: 1813, 84: 1818, 11: 1865, 1661: 1892, 2701: 1851, 345: 1897, 174: 1890, 120: 1883, 35: 1895, 55: 1900, 1260: 1847, 36: 1898, 98: 1859, 5200: 1915, 113: 1911, 43: 1886 };

export const books = rows.map(([id, title, author, category, total, available, description], i) => ({
  id, title, author, category, total, available, description,
  year: years[id],
  color: cloth[i % cloth.length],
  coverUrl: "",
  readUrl: `https://www.gutenberg.org/ebooks/${id}`,
}));
