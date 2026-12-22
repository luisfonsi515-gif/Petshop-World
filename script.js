const KEY = "petworld2";
const seed = {
  seq: 1,
  cart: [],
  orders: [],
  po: [],
  produk: [
    {
      id: "P01",
      nama: "Makanan Kucing",
      jenis: "Pakan",
      berat: "1 kg",
      harga: 65000,
      stok: 20,
    },
    {
      id: "P02",
      nama: "Shampoo Anjing",
      jenis: "Perawatan",
      berat: "250 ml",
      harga: 40000,
      stok: 8,
    },
  ],
  hewan: [
    {
      id: "H01",
      nama: "Milo",
      jenis: "Kucing Persia",
      usia: "6 bulan",
      harga: 1500000,
      stok: 1,
    },
  ],
  layanan: [
    {
      id: "L01",
      nama: "Grooming Dasar",
      deskripsi: "Mandi dan potong kuku",
      harga: 75000,
    },
  ],
};
let db = structuredClone(seed);
try {
  db = JSON.parse(localStorage.getItem(KEY)) || db;
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (e) {}
};
const F = {
  produk: ["id", "nama", "jenis", "berat", "harga", "stok"],
  hewan: ["id", "nama", "jenis", "usia", "harga", "stok"],
  layanan: ["id", "nama", "deskripsi", "harga"],
};
const MENU = {
  Pelanggan: ["Pesan", "Stok & Jadwal", "Pesanan Saya"],
  Admin: ["Produk", "Hewan", "Layanan", "Transaksi", "Supplier", "Laporan"],
  Supplier: ["PO Masuk"],
};
let role = "Pelanggan",
  page = "Pesan",
  edit = null;
const $ = (s) => document.querySelector(s);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const rp = (n) => "Rp" + Number(n).toLocaleString("id-ID");
const say = (t) => {
  $("#msg").textContent = t;
  clearTimeout(say.t);
  say.t = setTimeout(() => ($("#msg").textContent = ""), 3500);
};
const items = () =>
  ["produk", "hewan", "layanan"].flatMap((k) =>
    db[k].map((x) => ({ ...x, k })),
  );
const find = (id) => items().find((x) => x.id === id);
const table = (h, r) =>
  `<div class="scroll"><table><tr>${h.map((x) => `<th>${x}</th>`).join("")}</tr>${r.map((c) => `<tr>${c.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${h.length}">Belum ada data.</td></tr>`}</table></div>`;
const btn = (t, a, id, c = "") =>
  `<button type="button" class="${c}" data-a="${a}" data-id="${esc(id)}">${t}</button>`;
const inp = (n, l, v = "", t = "text", x = "") =>
  `<label>${l}<input name="${n}" type="${t}" value="${esc(v)}" required ${x}></label>`;
const sel = (n, l, o) =>
  `<label>${l}<select name="${n}" required>${o.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("")}</select></label>`;
const form = (n, h, b) =>
  `<form data-f="${n}">${h}<button class="p">${b}</button></form>`;
const total = (o) => o.items.reduce((s, i) => s + i.harga * i.qty, 0);
const tag = (o) => `<span class="tag">${o.no}</span>`;
const list = (o) =>
  o.items
    .map(
      (i) =>
        esc(i.nama) +
        " ×" +
        i.qty +
        (i.jadwal ? " (" + i.jadwal.replace("T", " ") + ")" : ""),
    )
    .join(", ");

const V = {
  Pesan: () =>
    "<h2>Pilih produk, hewan, atau grooming</h2>" +
    form(
      "cart",
      sel(
        "item",
        "Item",
        items().map((x) => [x.id, `${x.nama} (${rp(x.harga)})`]),
      ) +
        inp("qty", "Jumlah", 1, "number", 'min="1"') +
        '<label>Jadwal (khusus grooming)<input name="jadwal" type="datetime-local"></label>',
      "Tambah ke keranjang",
    ) +
    "<h2>Keranjang</h2>" +
    table(
      ["Item", "Jumlah", "Subtotal", ""],
      db.cart.map((i, n) => [
        esc(i.nama),
        i.qty,
        rp(i.qty * i.harga),
        btn("Hapus", "uncart", n, "d"),
      ]),
    ) +
    (db.cart.length
      ? `<p><b>Total ${rp(total({ items: db.cart }))}</b> ${btn("Buat pesanan", "order", "", "p")}</p>`
      : ""),
  "Stok & Jadwal": () =>
    "<h2>Stok tersedia</h2>" +
    table(
      ["Nama", "Jenis", "Harga", "Stok"],
      [...db.produk, ...db.hewan].map((x) => [
        esc(x.nama),
        esc(x.jenis),
        rp(x.harga),
        x.stok > 0 ? x.stok : "Habis",
      ]),
    ) +
    "<h2>Jadwal grooming terisi</h2>" +
    table(
      ["Waktu", "Layanan"],
      db.orders
        .flatMap((o) => o.items)
        .filter((i) => i.jadwal)
        .map((i) => [i.jadwal.replace("T", " "), esc(i.nama)]),
    ),
  "Pesanan Saya": () =>
    "<h2>Status pesanan</h2>" +
    table(
      ["Nomor", "Item", "Total", "Status", "Bayar / batal"],
      db.orders.map((o) => [
        tag(o),
        list(o),
        rp(total(o)),
        o.status,
        o.status === "Menunggu bayar"
          ? form(
              "pay",
              `<input type="hidden" name="no" value="${o.no}">${inp("bukti", "No. referensi transfer")}`,
              "Kirim bukti",
            ) + btn("Batalkan", "cancel", o.no, "d")
          : esc(o.bukti),
      ]),
    ),
  Transaksi: () =>
    "<h2>Verifikasi pembayaran</h2>" +
    table(
      ["Nomor", "Item", "Total", "Bukti", "Status", "Aksi"],
      db.orders.map((o) => [
        tag(o),
        list(o),
        rp(total(o)),
        esc(o.bukti || "-"),
        o.status,
        (o.status === "Menunggu verifikasi"
          ? btn("Terima", "verify", o.no, "p") + btn("Tolak", "reject", o.no)
          : "") +
          (o.status !== "Lunas" ? btn("Hapus", "cancel", o.no, "d") : ""),
      ]),
    ),
  Supplier: () =>
    "<h2>Buat PO ke supplier</h2>" +
    form(
      "po",
      inp("supplier", "Nama supplier") +
        sel(
          "item",
          "Produk",
          db.produk.map((x) => [x.id, x.nama]),
        ) +
        inp("qty", "Jumlah", 10, "number", 'min="1"'),
      "Kirim PO",
    ) +
    "<h2>Penerimaan & pemeriksaan barang</h2>" +
    table(
      ["PO", "Supplier", "Barang", "Qty", "Status", "Aksi"],
      db.po.map((p) => [
        p.no,
        esc(p.supplier),
        esc(p.nama),
        p.qty,
        p.status + (p.kirim ? " · " + esc(p.kirim) : ""),
        p.status === "Dikirim"
          ? btn("Terima barang", "recv", p.no, "p")
          : p.status === "Diterima"
            ? btn("Layak", "ok", p.no, "p") +
              btn("Tidak layak", "no", p.no, "d")
            : p.status === "Dipesan"
              ? btn("Batalkan PO", "delpo", p.no, "d")
              : "",
      ]),
    ),
  "PO Masuk": () =>
    "<h2>Pesanan dari PetWorld</h2>" +
    table(
      ["PO", "Supplier", "Barang", "Qty", "Status", "Konfirmasi"],
      db.po.map((p) => [
        p.no,
        esc(p.supplier),
        esc(p.nama),
        p.qty,
        p.status,
        p.status === "Dipesan"
          ? form(
              "ship",
              `<input type="hidden" name="no" value="${p.no}">${inp("kirim", "Tanggal kirim", "", "date")}`,
              "Kirim barang",
            )
          : esc(p.kirim || "-"),
      ]),
    ),
  Laporan: () => {
    const paid = db.orders.filter((o) => o.status === "Lunas"),
      it = paid.flatMap((o) => o.items.map((i) => ({ ...i, no: o.no }))),
      r = (k) =>
        it
          .filter(k)
          .map((i) => [i.no, esc(i.nama), i.qty, rp(i.qty * i.harga)]),
      h = ["Pesanan", "Nama", "Qty", "Nilai"];
    return `<h2>Laporan stok</h2>${table(
      ["ID", "Nama", "Stok"],
      [...db.produk, ...db.hewan].map((x) => [esc(x.id), esc(x.nama), x.stok]),
    )}<h2>Laporan penjualan: ${rp(it.filter((i) => i.k !== "layanan").reduce((s, i) => s + i.qty * i.harga, 0))}</h2>${table(
      h,
      r((i) => i.k !== "layanan"),
    )}<h2>Laporan layanan: ${rp(it.filter((i) => i.k === "layanan").reduce((s, i) => s + i.qty * i.harga, 0))}</h2>${table(
      h,
      r((i) => i.k === "layanan"),
    )}`;
  },
};
function master(k) {
  const e = db[k].find((x) => x.id === edit) || {};
  return (
    `<h2>${edit ? "Ubah" : "Tambah"} ${k}</h2>` +
    form(
      "master",
      F[k]
        .map((f) =>
          inp(
            f,
            f === "id" ? "ID" : f[0].toUpperCase() + f.slice(1),
            e[f],
            f === "harga" || f === "stok" ? "number" : "text",
            f === "harga" || f === "stok"
              ? 'min="0"'
              : f === "id" && edit
                ? "readonly"
                : "",
          ),
        )
        .join("") + (edit ? btn("Batal ubah", "stop", "") : ""),
      "Simpan",
    ) +
    table(
      [...F[k], "aksi"],
      db[k].map((x) => [
        ...F[k].map((f) => (f === "harga" ? rp(x[f]) : esc(x[f]))),
        btn("Ubah", "edit", x.id) + btn("Hapus", "del", x.id, "d"),
      ]),
    )
  );
}
function draw() {
  $("#role").innerHTML = Object.keys(MENU)
    .map(
      (r) =>
        `<button data-a="role" data-id="${r}" aria-pressed="${r === role}">${r}</button>`,
    )
    .join("");
  $("#menu").innerHTML = MENU[role]
    .map(
      (p) =>
        `<button data-a="page" data-id="${p}" aria-pressed="${p === page}" class="${p === page ? "p" : ""}">${p}</button>`,
    )
    .join("");
  $("#app").innerHTML = V[page] ? V[page]() : master(page.toLowerCase());
}
// cek stok seluruh item pesanan
const enough = (l) =>
  l.every(
    (i) =>
      i.k === "layanan" ||
      (find(i.id)?.stok ?? 0) >=
        l.filter((j) => j.id === i.id).reduce((s, j) => s + j.qty, 0),
  );
const taken = (t) => db.orders.some((o) => o.items.some((i) => i.jadwal === t));

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b) return;
  const { a, id } = b.dataset,
    k = page.toLowerCase(),
    o = db.orders.find((x) => x.no === id),
    p = db.po.find((x) => x.no === id);
  if (a === "role") {
    role = id;
    page = MENU[id][0];
    edit = null;
  }
  if (a === "page") {
    page = id;
    edit = null;
  }
  if (a === "edit") edit = id;
  if (a === "stop") edit = null;
  if (a === "del") {
    if (b.textContent !== "Yakin hapus?") {
      b.textContent = "Yakin hapus?";
      return;
    }
    db[k] = db[k].filter((x) => x.id !== id);
    db.cart = db.cart.filter((x) => x.id !== id);
    edit = null;
    say("Data dihapus");
  }
  if (a === "uncart") db.cart.splice(+id, 1);
  if (a === "order") {
    if (!enough(db.cart)) return say("Stok tidak cukup, kurangi isi keranjang");
    const no = "PW-" + String(db.seq++).padStart(3, "0");
    db.orders.push({ no, items: db.cart, status: "Menunggu bayar" });
    db.cart = [];
    say("Pesanan dibuat: " + no);
    page = "Pesanan Saya";
  }
  if (a === "cancel") {
    db.orders = db.orders.filter((x) => x !== o);
    say("Pesanan dihapus");
  }
  if (a === "verify") {
    if (!enough(o.items)) return say("Stok tidak cukup untuk pesanan ini");
    o.items.forEach((i) => {
      if (i.k !== "layanan") db[i.k].find((x) => x.id === i.id).stok -= i.qty;
    });
    o.status = "Lunas";
    say("Pembayaran diterima, stok diperbarui");
  }
  if (a === "reject") {
    o.status = "Menunggu bayar";
    o.bukti = "";
  }
  if (a === "recv") p.status = "Diterima";
  if (a === "ok") {
    const x = db.produk.find((x) => x.id === p.item);
    if (!x) return say("Produk sudah dihapus dari data master");
    x.stok += p.qty;
    p.status = "Layak, stok ditambah";
  }
  if (a === "no") p.status = "Tidak layak";
  if (a === "delpo") db.po = db.po.filter((x) => x !== p);
  save();
  draw();
});

document.addEventListener("submit", (e) => {
  e.preventDefault();
  const n = e.target.dataset.f,
    d = Object.fromEntries(new FormData(e.target));
  if (n === "master") {
    const k = page.toLowerCase();
    for (const f in d) d[f] = d[f].trim();
    if (Object.values(d).includes("")) return say("Semua kolom wajib diisi");
    ["harga", "stok"].forEach((f) => {
      if (f in d) d[f] = +d[f];
    });
    if (
      items().some(
        (x) =>
          x.id !== edit &&
          (x.id.toLowerCase() === d.id.toLowerCase() ||
            (x.k === k && x.nama.toLowerCase() === d.nama.toLowerCase())),
      )
    )
      return say("Duplikat: ID atau nama sudah dipakai");
    const i = db[k].findIndex((x) => x.id === edit);
    i < 0 ? db[k].push(d) : (db[k][i] = d);
    edit = null;
    say("Data disimpan");
  }
  if (n === "cart") {
    const x = find(d.item);
    if (!x) return;
    const svc = x.k === "layanan",
      qty = svc ? 1 : Math.floor(+d.qty);
    if (svc && !d.jadwal) return say("Pilih jadwal grooming");
    if (svc && (taken(d.jadwal) || db.cart.some((i) => i.jadwal === d.jadwal)))
      return say("Jadwal itu sudah terisi, pilih waktu lain");
    const it = {
      id: x.id,
      k: x.k,
      nama: x.nama,
      harga: x.harga,
      qty,
      jadwal: svc ? d.jadwal : "",
    };
    if (!enough([...db.cart, it])) return say("Stok tidak cukup");
    db.cart.push(it);
    say("Masuk keranjang");
  }
  if (n === "pay") {
    const o = db.orders.find((x) => x.no === d.no);
    o.bukti = d.bukti;
    o.status = "Menunggu verifikasi";
    say("Bukti terkirim, menunggu admin");
  }
  if (n === "po") {
    const x = db.produk.find((x) => x.id === d.item);
    db.po.push({
      no: "PO-" + db.seq++,
      supplier: d.supplier,
      item: x.id,
      nama: x.nama,
      qty: Math.floor(+d.qty),
      status: "Dipesan",
    });
    say("PO dikirim ke supplier");
  }
  if (n === "ship") {
    const p = db.po.find((x) => x.no === d.no);
    p.kirim = d.kirim;
    p.status = "Dikirim";
  }
  save();
  draw();
});
// Halaman toko untuk pelanggan
["P03|Pasir Kucing|Perawatan|5 L|55000|15", "P04|Makanan Anjing|Pakan|1.5 kg|98000|12", "P05|Kalung Lonceng|Aksesori|30 g|25000|30"].forEach((r) => {
  const p = Object.fromEntries(F.produk.map((f, i) => [f, r.split("|")[i]]));
  seed.produk.push({ ...p, harga: +p.harga, stok: +p.stok });
});
seed.layanan.push({ id: "L02", nama: "Grooming Lengkap", deskripsi: "Mandi, potong bulu, kuku, dan telinga", harga: 140000 });
try { if (!localStorage.getItem(KEY)) db = structuredClone(seed); } catch (e) {}

let cat = "Semua";
const icon = (x) =>
  x.k === "layanan" ? "✂️" : /anjing/i.test(x.k === "hewan" ? x.jenis : "") ? "🐶" : x.k === "hewan" ? "🐱" : /pakan/i.test(x.jenis) ? "🍖" : /perawatan/i.test(x.jenis) ? "🧴" : "🎀";
const card = (x) => {
  const svc = x.k === "layanan";
  const input = svc ? inp("jadwal", "Pilih jadwal", "", "datetime-local") : inp("qty", "Jumlah", 1, "number", 'min="1"');
  const info = svc ? x.deskripsi : `${x.jenis}, stok ${x.stok}`;
  const action = !svc && x.stok < 1 ? "<p>Stok habis</p>" : form("cart", `<input type="hidden" name="item" value="${esc(x.id)}">${input}`, svc ? "Booking" : "Tambah ke keranjang");
  return `<article class="card"><div class="pic" aria-hidden="true">${icon(x)}<img src="img/${encodeURIComponent(x.id)}.jpg" alt="" onerror="this.remove()"></div><h3>${esc(x.nama)}</h3><p>${esc(info)}<br><b>${rp(x.harga)}</b></p>${action}</article>`;
};
const grid = (list) => `<div class="grid">${list.map(card).join("") || "<p>Belum ada data.</p>"}</div>`;

V.Pesan = () => {
  const all = items(), goods = all.filter((x) => x.k !== "layanan");
  const match = (x) => {
    const t = x.nama + " " + x.jenis;
    if (cat === "Semua") return true;
    if (cat === "Anjing" || cat === "Kucing") return new RegExp(cat, "i").test(t);
    if (cat === "Lainnya") return !/anjing|kucing/i.test(t);
    return x.jenis === cat;
  };
  const tile = (c, i, cls) => `<button class="tile ${cls}" data-a="cat" data-id="${esc(c)}" aria-pressed="${c === cat}"><span aria-hidden="true">${i}</span>${esc(c)}</button>`;
  const slide = (t, s, i, href) => `<div class="hero"><div><h2>${t}</h2><p>${s}</p><a href="${href}">Lihat sekarang</a></div><div class="pets" aria-hidden="true">${i}</div></div>`;
  return `<input id="cari" type="search" placeholder="Cari makanan, grooming, hewan…" aria-label="Cari">
  <nav class="links"><a href="#pet">Kategori hewan</a><a href="#kategori">Kategori produk</a><a href="#produk">Produk</a><a href="#layanan">Layanan</a><a href="#keranjang">🛒 ${db.cart.length}</a></nav>
  <div class="slider">${slide("Anabul wangi, kamu happy", "Booking grooming tanpa antre.", "🛁🐶", "#layanan")}${slide("Stok makan anabul aman", "Pakan dan perlengkapan harian.", "🍖🐱", "#produk")}${slide("Cari teman baru?", "Lihat hewan yang tersedia.", "🐾", "#pet")}</div>
  <h2 id="pet">Kategori hewan</h2><div class="tiles">${tile("Semua", "🐾", "round")}${tile("Anjing", "🐶", "round")}${tile("Kucing", "🐱", "round")}${tile("Lainnya", "🐰", "round")}</div>
  <h2 id="kategori">Kategori produk</h2><div class="tiles">${[...new Set(db.produk.map((x) => x.jenis))].map((c) => tile(c, icon({ k: "produk", jenis: c }), "")).join("")}</div>
  <h2 id="produk">${cat === "Semua" ? "Produk pilihan" : "Produk: " + esc(cat)}</h2>${grid(goods.filter(match))}
  <h2 id="layanan">Layanan</h2>${grid(all.filter((x) => x.k === "layanan"))}
  <h2 id="keranjang">🛒 Keranjang (${db.cart.length})</h2>${table(["Item", "Jumlah", "Subtotal", ""], db.cart.map((i, n) => [esc(i.nama), i.qty, rp(i.qty * i.harga), btn("Hapus", "uncart", n, "d")]))}
  ${db.cart.length ? `<p><b>Total ${rp(total({ items: db.cart }))}</b> ${btn("Buat pesanan", "order", "", "p")}</p>` : ""}`;
};
document.addEventListener("input", (e) => {
  if (e.target.id !== "cari") return;
  const q = e.target.value.toLowerCase();
  document.querySelectorAll(".card").forEach((c) => (c.hidden = !c.querySelector("h3").textContent.toLowerCase().includes(q)));
});
document.addEventListener("click", (e) => {
  const b = e.target.closest('[data-a="cat"]');
  if (b) { cat = b.dataset.id; draw(); }
});

draw();
