import { staticBooks } from "./staticBooks";
const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
const cloth = ["#23463f", "#8f2f3c", "#c98a1b", "#2b3f73", "#5b3a63", "#b4532a", "#1f5f7a", "#3d3a36"];

export async function api(path, { body, ...options } = {}) {
  if (process.env.NEXT_PUBLIC_STATIC_BOOKS === "1" && path.startsWith("/books")) return staticBooks(path);
  let res;
  try {
    res = await fetch(BASE + path, {
      ...options,
      headers: { Accept: "application/json", ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Tidak bisa menghubungi server. Pastikan `php artisan serve` berjalan.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 429) throw new Error("Terlalu banyak percobaan. Tunggu satu menit.");
    if (res.status === 404) throw new Error("Data tidak ditemukan.");
    throw new Error(Object.values(data.errors ?? {})[0]?.[0] ?? data.message ?? "Permintaan gagal.");
  }
  return data;
}

// API membagi daftar per halaman (maksimal 100), jadi ambil semuanya
export async function getBooks() {
  const all = [];
  for (let page = 1, last = 1; page <= last; page++) {
    const res = await api(`/books?per_page=100&page=${page}`);
    all.push(...res.data);
    last = res.meta.last_page;
  }
  return all.map((b) => ({ ...b, color: clothFor(b.id) }));
}

export const clothFor = (id) => cloth[(id - 1) % cloth.length];

export const formatDate = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
