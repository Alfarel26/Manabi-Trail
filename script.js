const $ = function (id) { return document.getElementById(id); };
// buat elemen baru dengan teks
function el(tag, teks, kelas) {
  const e = document.createElement(tag);
  e.textContent = teks || "";
  if (kelas) e.className = kelas;
  return e;
}
function tombol(teks, aksi, kelas) {
  const b = el("button", teks, kelas);
  b.onclick = aksi;
  return b;
}

const tugas = JSON.parse(localStorage.getItem("tugas")) || [];
const sesi = JSON.parse(localStorage.getItem("sesi")) || [];
let mulai = Number(localStorage.getItem("mulai"));

// ===== MENU HALAMAN =====
const halaman = { beranda: "Hari ini", jejak: "Jejak", materi: "Materi", tugas: "Tugas" };
function buka(nama) {
  $("menu").innerHTML = "";
  for (const k in halaman) {
    $("hal-" + k).hidden = k !== nama;
    $("menu").appendChild(tombol(halaman[k], function () { buka(k); }, k === nama ? "aktif" : ""));
  }
  segarkan();
}

// ===== HITUNGAN WAKTU =====
function format(d) { return Math.floor(d / 3600) + " jam " + Math.floor((d % 3600) / 60) + " menit"; }
function sesiPada(tgl) { return sesi.filter(function (s) { return s.tanggal === tgl.toDateString(); }); }
function jumlah(daftar) { return daftar.reduce(function (t, s) { return t + s.detik; }, 0); }

// streak = hari berturut-turut yang ada sesinya
function streak() {
  const d = new Date();
  let n = 0;
  if (!sesiPada(d).length) d.setDate(d.getDate() - 1);
  while (sesiPada(d).length) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ===== TIMER =====
function detak() {
  const d = mulai ? Math.floor((Date.now() - mulai) / 1000) : 0;
  $("jam").textContent = [d / 3600, (d % 3600) / 60, d % 60]
    .map(function (n) { return String(Math.floor(n)).padStart(2, "0"); }).join(":");
  $("timer").textContent = mulai ? "Stop" : "Mulai";
  document.body.classList.toggle("jalan", !!mulai);
}
setInterval(detak, 1000);

$("timer").onclick = function () {
  if (!mulai) {
    mulai = Date.now();
    localStorage.setItem("mulai", mulai);
  } else {
    sesi.push({ tanggal: new Date().toDateString(), jenis: $("jenis").value, waktu: mulai,
                catatan: $("catatanSesi").value, detik: Math.round((Date.now() - mulai) / 1000) });
    localStorage.setItem("sesi", JSON.stringify(sesi));
    $("catatanSesi").value = "";
    mulai = 0;
    localStorage.removeItem("mulai");
  }
  detak();
  segarkan();
};

// ===== JEJAK =====
let mode = "Minggu";
let acuan = new Date(); // tanggal yang sedang dilihat

function geser(arah) {
  if (mode === "Hari") acuan.setDate(acuan.getDate() + arah);
  if (mode === "Minggu") acuan.setDate(acuan.getDate() + 7 * arah);
  if (mode === "Bulan") acuan = new Date(acuan.getFullYear(), acuan.getMonth() + arah, 1);
  if (mode === "Tahun") acuan = new Date(acuan.getFullYear() + arah, 0, 1);
  jejak();
}
$("mundur").onclick = function () { geser(-1); };
$("maju").onclick = function () { geser(1); };
$("sekarang").onclick = function () { acuan = new Date(); jejak(); };

function lihatHari(tgl) { acuan = new Date(tgl); mode = "Hari"; jejak(); }
function tulisTanggal(t, opsi) { return t.toLocaleDateString("id-ID", opsi); }

function jejak() {
  $("mode").innerHTML = "";
  ["Hari", "Minggu", "Bulan", "Tahun"].forEach(function (m) {
    $("mode").appendChild(tombol(m, function () { mode = m; jejak(); }, m === mode ? "aktif" : ""));
  });
  const isi = $("isi");
  isi.innerHTML = "";
  isi.className = "";
  const th = acuan.getFullYear(), bl = acuan.getMonth();
  let total = 0;

  if (mode === "Hari") {
    $("judul").textContent = tulisTanggal(acuan, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const daftar = sesiPada(acuan);
    total = jumlah(daftar);
    daftar.forEach(function (s) {
      const pukul = s.waktu ? new Date(s.waktu).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " · " : "";
      isi.appendChild(el("div", "", "kartu")).appendChild(
        el("span", pukul + s.jenis + " · " + format(s.detik) + (s.catatan ? "\n" + s.catatan : "")));
    });
    if (!daftar.length) isi.appendChild(el("p", "Belum ada jejak di hari ini."));
  }

  if (mode === "Minggu") {
    const senin = new Date(acuan);
    senin.setDate(senin.getDate() - ((senin.getDay() + 6) % 7));
    $("judul").textContent = "Minggu " + tulisTanggal(senin, { day: "numeric", month: "long", year: "numeric" });
    for (let i = 0; i < 7; i++) {
      const t = new Date(senin);
      t.setDate(senin.getDate() + i);
      const d = jumlah(sesiPada(t));
      total += d;
      const baris = el("div", "", d ? "jalur isi" : "jalur");
      baris.append(el("span", tulisTanggal(t, { weekday: "long", day: "numeric" })), el("span", format(d)));
      baris.onclick = function () { lihatHari(t); };
      isi.appendChild(baris);
    }
  }

  if (mode === "Bulan") {
    $("judul").textContent = tulisTanggal(acuan, { month: "long", year: "numeric" });
    isi.className = "kalender";
    ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].forEach(function (h) { isi.appendChild(el("small", h)); });
    for (let i = 0; i < (new Date(th, bl, 1).getDay() + 6) % 7; i++) isi.appendChild(el("span"));
    for (let n = 1; n <= new Date(th, bl + 1, 0).getDate(); n++) {
      const t = new Date(th, bl, n);
      const d = jumlah(sesiPada(t));
      total += d;
      // makin lama belajar, warnanya makin pekat
      const warna = !d ? "" : d < 3600 ? "t1" : d < 10800 ? "t2" : "t3";
      isi.appendChild(tombol(n, function () { lihatHari(t); }, warna));
    }
  }

  if (mode === "Tahun") {
    $("judul").textContent = "Tahun " + th;
    for (let m = 0; m < 12; m++) {
      const d = jumlah(sesi.filter(function (s) {
        const t = new Date(s.tanggal);
        return t.getFullYear() === th && t.getMonth() === m;
      }));
      total += d;
      const baris = el("div", "", d ? "jalur isi" : "jalur");
      baris.append(el("span", tulisTanggal(new Date(th, m, 1), { month: "long" })), el("span", format(d)));
      baris.onclick = function () { acuan = new Date(th, m, 1); mode = "Bulan"; jejak(); };
      isi.appendChild(baris);
    }
  }
  $("total").textContent = "Total: " + format(total);
}

// ===== TUGAS =====
let lihatSelesai = false;
function simpanTugas() {
  localStorage.setItem("tugas", JSON.stringify(tugas));
  segarkan();
}

function kartuTugas(t) {
  let info = "Tanpa deadline", kelas = "kartu";
  if (t.deadline) {
    const sisa = Math.round((new Date(t.deadline + "T00:00") - new Date().setHours(0, 0, 0, 0)) / 86400000);
    info = sisa < 0 ? "Terlewat " + -sisa + " hari" : sisa === 0 ? "Deadline hari ini" : sisa + " hari lagi";
    if (!t.selesai && sisa < 0) kelas += " lewat";
    else if (!t.selesai && sisa <= 3) kelas += " dekat";
  }
  if (t.selesai) kelas += " selesai";
  const k = el("div", "", kelas);
  k.appendChild(el("span", t.nama + "\n" + info + (t.catatan ? "\n" + t.catatan : "")));
  k.append(
    tombol(t.selesai ? "Batal" : "Selesai", function () {
      if (user) return kirim(sb.from("tugas").update({ selesai: !t.selesai }).eq("id", t.id));
      t.selesai = !t.selesai;
      simpanTugas();
    }),
    tombol("Hapus", function () {
      if (user) return kirim(sb.from("tugas").delete().eq("id", t.id));
      tugas.splice(tugas.indexOf(t), 1);
      simpanTugas();
    }));
  return k;
}

function tampilkanTugas() {
  $("filter").innerHTML = "";
  [[false, "Belum selesai"], [true, "Selesai"]].forEach(function (f) {
    $("filter").appendChild(tombol(f[1], function () { lihatSelesai = f[0]; tampilkanTugas(); },
      lihatSelesai === f[0] ? "aktif" : ""));
  });
  $("daftar").innerHTML = "";
  tugas.filter(function (t) { return !!t.selesai === lihatSelesai; })
    .forEach(function (t) { $("daftar").appendChild(kartuTugas(t)); });

  // beranda: 3 tugas dengan deadline paling dekat
  $("dekat").innerHTML = "";
  const dekat = tugas.filter(function (t) { return !t.selesai && t.deadline; })
    .sort(function (a, b) { return a.deadline.localeCompare(b.deadline); }).slice(0, 3);
  dekat.forEach(function (t) { $("dekat").appendChild(kartuTugas(t)); });
  if (!dekat.length) $("dekat").appendChild(el("p", "Tidak ada deadline yang menunggu."));
}

$("tambah").onclick = async function () {
  if (!$("nama").value.trim()) return;
  const baru = { nama: $("nama").value, deadline: $("deadline").value, catatan: $("catatan").value };
  if (user) {
    const berhasil = await kirim(sb.from("tugas").insert({ ...baru, deadline: baru.deadline || null }));
    if (!berhasil) return; // isian tidak dikosongkan supaya bisa dicoba lagi
  } else {
    tugas.push(baru);
    simpanTugas();
  }
  $("nama").value = $("deadline").value = $("catatan").value = "";
};

// ===== AKUN & SINKRON (Supabase) =====
// kunci publishable aman ditaruh di web, data dijaga RLS
const sb = window.supabase && window.supabase.createClient(
  "https://cylbrtcsvvtohvszfpox.supabase.co",
  "sb_publishable_rT7T4zvMcZEaEJPzm8GD1Q_BDrkzkym");
let user = null;

function pesanAkun(teks) { $("pesanAkun").textContent = teks; }
function isiTugas(daftar) {
  tugas.splice(0, tugas.length, ...daftar);
  segarkan();
}
function tugasLokal() { return JSON.parse(localStorage.getItem("tugas")) || []; }

async function muat() {
  const { data, error } = await sb.from("tugas").select("*").order("id");
  if (error) return pesanAkun("Gagal mengambil tugas: " + error.message);
  if (user) isiTugas(data);
}

// jalankan perubahan, lalu ambil ulang datanya
async function kirim(perintah) {
  const { error } = await perintah;
  if (error) { pesanAkun("Gagal menyimpan: " + error.message); return false; }
  pesanAkun("");
  await muat();
  return true;
}

// tugas yang dibuat sebelum login dipindahkan ke akun
async function pindahkan() {
  const lama = tugasLokal();
  if (!lama.length) return;
  const { error } = await sb.from("tugas").insert(lama.map(function (t) {
    return { nama: t.nama, deadline: t.deadline || null, catatan: t.catatan, selesai: !!t.selesai };
  }));
  if (!error) localStorage.removeItem("tugas");
}

async function gantiAkun(baru) {
  if ((baru && baru.id) === (user && user.id)) return;
  user = baru;
  $("akunAktif").hidden = !user;
  $("siapa").textContent = user ? "Masuk sebagai " + user.email : "";
  pesanAkun("");
  if (!user) return isiTugas(tugasLokal());
  isiTugas([]);
  await pindahkan();
  await muat();
}

// halaman login menutupi aplikasi selama belum masuk
function kunci(terkunci) {
  document.body.classList.toggle("terkunci", terkunci);
  $("gerbang").hidden = !terkunci;
}

if (sb) {
  document.body.classList.add("terkunci"); // tunggu cek akun dulu
  sb.auth.onAuthStateChange(function (kejadian, sesiLogin) {
    setTimeout(function () {
      kunci(!sesiLogin);
      gantiAkun(sesiLogin ? sesiLogin.user : null);
    });
  });
  // buka lagi aplikasinya = ambil data terbaru
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && user) muat();
  });
} else {
  pesanAkun("Sedang offline, login belum tersedia.");
}

function isian() { return { email: $("email").value.trim(), password: $("sandi").value }; }
$("masuk").onclick = async function () {
  if (!sb) return;
  const { error } = await sb.auth.signInWithPassword(isian());
  pesanAkun(error ? "Gagal masuk: " + error.message : "");
  if (!error) $("sandi").value = "";
};
$("daftarAkun").onclick = async function () {
  if (!sb) return;
  const { error } = await sb.auth.signUp({ ...isian(), options: { emailRedirectTo: location.origin + location.pathname } });
  pesanAkun(error ? "Gagal daftar: " + error.message : "Cek email untuk konfirmasi, lalu klik Masuk.");
};
$("keluar").onclick = function () { sb.auth.signOut(); };

// ===== MATERI: folder di dalam folder =====
// tiap folder: { id, nama, induk }. induk 0 = paling luar
const folder = JSON.parse(localStorage.getItem("folder")) || [];
let aktif = 0; // folder yang sedang dibuka
let db;
const buat = indexedDB.open("manabi", 1);
buat.onupgradeneeded = function () { buat.result.createObjectStore("file", { autoIncrement: true }); };
buat.onsuccess = function () { db = buat.result; tampilkanMateri(); };

function simpanFolder() { localStorage.setItem("folder", JSON.stringify(folder)); }
function masuk(id) { aktif = id; pesan(""); $("berkas").innerHTML = ""; tampilkanMateri(); }

// ambil semua file beserta kuncinya
function semuaFile(selesai) {
  const hasil = [];
  db.transaction("file").objectStore("file").openCursor().onsuccess = function (e) {
    const c = e.target.result;
    if (!c) return selesai(hasil);
    // file dari versi lama belum punya folder, jadi ditaruh paling luar
    const v = c.value.file ? c.value : { folder: 0, file: c.value };
    hasil.push({ id: c.key, folder: v.folder, file: v.file });
    c.continue();
  };
}

function pesan(teks) { $("pesan").textContent = teks; }
// hapus: klik pertama minta yakin, klik kedua baru jalan
function tombolHapus(aksi) {
  const b = tombol("Hapus", function () {
    if (b.textContent === "Yakin?") return aksi();
    b.textContent = "Yakin?";
    setTimeout(function () { b.textContent = "Hapus"; }, 3000);
  });
  return b;
}

// ===== LIHAT FILE =====
let alamat;
function lihat(f) {
  const jenis = f.type, teks = /\.(txt|md|csv|py|js|sql|vb|css|json)$/i.test(f.name);
  let e;
  if (jenis.startsWith("image/")) e = el("img");
  else if (jenis.startsWith("video/")) e = el("video");
  else if (jenis.startsWith("audio/")) e = el("audio");
  else if (jenis === "application/pdf") e = el("iframe");
  else if (teks) e = el("pre");
  else return pesan("Jenis file ini belum bisa ditampilkan. Pakai tombol Unduh.");

  if (teks && e.tagName === "PRE") f.text().then(function (t) { e.textContent = t; });
  else {
    alamat = URL.createObjectURL(f);
    e.src = alamat;
    e.controls = true;
  }
  $("isiLihat").innerHTML = "";
  // di HP, PDF sering tidak tampil di dalam halaman, jadi beri tombol buka
  if (jenis === "application/pdf" && /Android|iPhone|iPad/.test(navigator.userAgent))
    e = tombol("Buka PDF", function () { window.open(alamat); }, "utama");
  $("isiLihat").appendChild(e);
  $("lihat").hidden = false;
}
$("tutup").onclick = function () {
  $("lihat").hidden = true;
  $("isiLihat").innerHTML = "";
  URL.revokeObjectURL(alamat);
};

function tampilkanMateri() {
  // jalur: Materi › Kuliah › Basis Data
  const urutan = [];
  for (let f = folder.find(function (x) { return x.id === aktif; }); f;
       f = folder.find(function (x) { return x.id === f.induk; })) urutan.unshift(f);
  $("jalur").innerHTML = "";
  $("jalur").appendChild(tombol("Semua materi", function () { masuk(0); }));
  urutan.forEach(function (f) {
    $("jalur").appendChild(tombol("› " + f.nama, function () { masuk(f.id); }, f.id === aktif ? "aktif" : ""));
  });

  $("folder").innerHTML = "";
  folder.filter(function (f) { return f.induk === aktif; }).forEach(function (f) {
    const k = el("div", "", "kartu dekat");
    const nama = el("span", "📁 " + f.nama);
    nama.style.cursor = "pointer";
    nama.onclick = function () { masuk(f.id); };
    k.append(nama, tombol("Buka", function () { masuk(f.id); }), tombolHapus(function () {
      semuaFile(function (files) {
        const berisi = folder.some(function (x) { return x.induk === f.id; }) ||
                       files.some(function (x) { return x.folder === f.id; });
        if (berisi) return pesan("Kosongkan dulu isi folder " + f.nama + ".");
        folder.splice(folder.indexOf(f), 1);
        simpanFolder();
        tampilkanMateri();
      });
    }));
    $("folder").appendChild(k);
  });

  const luar = aktif === 0;
  $("file").hidden = $("infoFile").hidden = $("judulFile").hidden = luar;
  if (!db) return;
  const dibuka = aktif;
  semuaFile(function (files) {
    if (dibuka !== aktif) return;
    $("berkas").innerHTML = "";
    files.filter(function (x) { return x.folder === aktif; }).forEach(function (x) {
      const k = el("div", "", "kartu");
      k.append(el("span", x.file.name), tombol("Lihat", function () { lihat(x.file); }, "utama"), tombol("Unduh", function () {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(x.file);
        a.download = x.file.name;
        a.click();
      }), tombolHapus(function () {
        const tr = db.transaction("file", "readwrite");
        tr.objectStore("file").delete(x.id);
        tr.oncomplete = tampilkanMateri;
      }));
      $("berkas").appendChild(k);
    });
    // file lama di luar folder tetap ditampilkan supaya bisa dihapus
    $("judulFile").hidden = luar && !$("berkas").children.length;
    if (!luar && !$("berkas").children.length) $("berkas").appendChild(el("p", "Belum ada file di sini."));
  });
}

$("tambahFolder").onclick = function () {
  const nama = $("namaFolder").value.trim();
  if (!nama) return;
  folder.push({ id: Date.now(), nama: nama, induk: aktif });
  $("namaFolder").value = "";
  simpanFolder();
  tampilkanMateri();
};

$("file").onchange = function () {
  const tr = db.transaction("file", "readwrite");
  for (const f of $("file").files) tr.objectStore("file").add({ folder: aktif, file: f });
  tr.oncomplete = function () { $("file").value = ""; tampilkanMateri(); };
  tr.onabort = function () { pesan("File gagal disimpan. Mungkin penyimpanan penuh."); };
};

function segarkan() {
  $("ringkas").textContent = "Hari ini: " + format(jumlah(sesiPada(new Date()))) + ". Streak: " + streak() + " hari.";
  tampilkanTugas();
  jejak();
  tampilkanMateri();
}

detak();
buka("beranda");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
