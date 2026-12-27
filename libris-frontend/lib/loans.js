// Kode pinjam disimpan di browser ini, jadi pengunjung tidak perlu login atau mengingat kode.
const KEY = "libris:loans";

export function savedCodes() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list.filter((c) => typeof c === "string").slice(0, 30) : [];
  } catch {
    return [];
  }
}

export function setCodes(codes) {
  try { localStorage.setItem(KEY, JSON.stringify(codes)); } catch {}
}

export function saveCode(code) {
  const c = code.toUpperCase();
  const all = savedCodes();
  if (!all.includes(c)) setCodes([c, ...all]);
}

export const forgetCode = (code) => setCodes(savedCodes().filter((c) => c !== code.toUpperCase()));
