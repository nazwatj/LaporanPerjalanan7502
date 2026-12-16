const DEMO = !window.API_URL;
const VERSI = '2026-12-16.1'; // samakan dengan version.json setiap kali ada pembaruan
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const $ = id => document.getElementById(id);
const val = id => ($(id) ? $(id).value.trim() : '');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
const tgl = iso => { const d = new Date(iso + 'T00:00:00'); return { hari: HARI[d.getDay()], tgl: d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear() }; };
const hariIni = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

let sesi = lsGet('lapkeg-sesi'), D = null, tab = 'kegiatan', kegId = '', fKeg = '', fTgl = '', foto = [], pdfUrl = '';

function toast(m) { const t = $('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', 4000); }
const terbuka = () => $('modal').style.display === 'flex';
let lewati = false, formAktif = false;
function modal(h) { if (!terbuka()) history.pushState({ lk: 1 }, ''); formAktif = false; $('mb').innerHTML = h; $('modal').style.display = 'flex'; }
function sembunyikan() { formAktif = false; $('modal').style.display = 'none'; }
function tutup() { if (!terbuka()) return; sembunyikan(); lewati = true; history.back(); }
function pilihKegiatan(id) { kegId = id; history.pushState({ lk: 1 }, ''); render(); }
// Kembali dari form laporan: isian disimpan sebagai draf supaya tidak hilang.
function simpanDrafForm() {
  if (!formAktif) return;
  const d = bacaForm();
  if (!d.iso) return;
  lsSet(kunciDraf(kegId, d.iso), d); lsSet(kunciDraf(kegId, ''), d); toast('Disimpan sebagai draf');
}
window.addEventListener('popstate', () => {
  if (lewati) { lewati = false; return; }
  if (terbuka()) { simpanDrafForm(); sembunyikan(); } else if (kegId) { kegId = ''; render(); }
});

async function api(a, b) {
  const q = Object.assign({ a, t: sesi && sesi.t }, b);
  let r;
  if (DEMO) r = demoApi(q);
  else {
    try { r = await (await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(q) })).json(); }
    catch (e) { throw new Error('Tidak bisa menghubungi server. Periksa internet lalu coba lagi.'); }
  }
  if (!r.ok) {
    if (r.err === 'SESI') { keluar(); throw new Error('Sesi habis, silakan masuk lagi.'); }
    throw new Error(r.err);
  }
  return r;
}
// Semua tombol aksi lewat sini: cegah klik ganda dan tampilkan pesan galat.
async function jalan(btn, fn) {
  if (btn) btn.disabled = true;
  try { await fn(); } catch (e) { toast(e.message); }
  if (btn) btn.disabled = false;
}
async function muat() { D = await api('data'); render(); }
function keluar() { sesi = null; D = null; kegId = ''; lsSet('lapkeg-sesi', null); tutup(); render(); muatNama(); }

/* ---------- masuk ---------- */
let peran = 'petugas', daftarNama = null;
async function muatNama() {
  try { daftarNama = (await api('nama')).nama; } catch (e) { return; } // gagal: tetap ketik manual
  if (!sesi && peran === 'petugas' && !val('lk')) render();
}
function inputNama() {
  if (!daftarNama || !daftarNama.length) return '<input id="ln" autocomplete="username">';
  return `<select id="ln"><option value="">— pilih nama —</option>${daftarNama.map(n => `<option>${esc(n)}</option>`).join('')}</select>`;
}
function vMasuk() {
  const adm = peran === 'admin';
  return `<div class="card" style="margin-top:22px"><h2>Masuk</h2>
  <div class="tabs"><button class="${adm ? '' : 'on'}" onclick="peran='petugas';render()">Petugas</button><button class="${adm ? 'on' : ''}" onclick="peran='admin';render()">Admin</button></div>
  <form onsubmit="event.preventDefault();masuk(this.querySelector('button'))">
  ${adm ? '' : '<label for="ln">Nama lengkap</label>' + inputNama()}
  <label for="lk">${adm ? 'Password admin' : 'Kode petugas (5 digit)'}</label><input id="lk" type="password" autocomplete="current-password" ${adm ? '' : 'inputmode="numeric"'}>
  <button class="b p" style="width:100%;margin-top:14px">Masuk</button></form></div>
  ${DEMO ? '<div class="flag"><b>Mode demo.</b> Data hanya tersimpan di perangkat ini. Admin: password <b>admin123</b>. Petugas: <b>Petugas Contoh</b>, kode <b>12345</b>.</div>' : ''}`;
}
function masuk(btn) {
  jalan(btn, async () => {
    const r = await api('login', { role: peran, nama: val('ln'), kode: val('lk') });
    sesi = { t: r.t, role: r.role, nama: r.nama }; lsSet('lapkeg-sesi', sesi);
    tab = 'kegiatan'; await muat();
  });
}

function render() {
  if (!sesi) { $('app').innerHTML = vMasuk(); return; }
  const top = `<div class="bar"><span><b>${esc(sesi.nama)}</b> · ${sesi.role === 'admin' ? 'Admin' : 'Petugas'}</span><span class="sp"></span><button class="b s" onclick="jalan(this,muat)">Muat ulang</button><button class="b s" onclick="keluar()">Keluar</button></div>`;
  if (!D) { $('app').innerHTML = top + '<div class="card mut">Memuat data…</div>'; return; }
  $('app').innerHTML = top + (sesi.role === 'admin' ? vAdmin() : vPetugas());
}

/* ---------- petugas ---------- */
const kunciDraf = (k, t) => 'lapkeg-draf|' + D.saya.id + '|' + k + '|' + t;
function vPetugas() {
  const k = D.kegiatan.find(x => x.id === kegId);
  if (!k) {
    return `<div class="card"><h2>Pilih kegiatan</h2><div class="mut">Hanya kegiatan aktif yang Anda ikuti yang tampil.</div></div>` +
      (D.kegiatan.map(x => `<div class="card row"><div class="f"><h3>${esc(x.nama)}</h3><div class="mut">${D.laporan.filter(l => l.kegiatanId === x.id).length} laporan terkirim</div></div><button class="b p" onclick="pilihKegiatan('${esc(x.id)}')">Pilih</button></div>`).join('') ||
        '<div class="card mut">Belum ada kegiatan untuk Anda. Hubungi admin.</div>');
  }
  const lap = D.laporan.filter(l => l.kegiatanId === k.id).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  return `<button class="b s" onclick="history.back()">← Kegiatan lain</button>
  <div class="card"><h2>${esc(k.nama)}</h2><div class="mut">Satu laporan per tanggal tugas.</div><button class="b p" style="margin-top:10px" onclick="formLaporan('')">Isi laporan</button></div>` +
    (lap.map(l => { const t = tgl(l.tanggal); return `<div class="card row"><div class="f"><b>${t.hari}, ${t.tgl}</b><div class="mut">Dikirim ${esc(l.dikirim)}</div></div><span class="tag ok">Terkirim</span><button class="b s" onclick="formLaporan('${esc(l.tanggal)}')">Ubah</button></div>`; }).join('') ||
      '<div class="card mut">Belum ada laporan untuk kegiatan ini.</div>');
}

// Kalimat uraian diatur admin; petugas cukup mengisi jam. Kotak teks hanya muncul bila admin belum mengisinya.
function barisUraian(r, i, semua, tampil) {
  if (!tampil) {
    const judul = i === 0 ? 'Berangkat' : i === semua.length - 1 ? 'Pulang' : 'Pelaksanaan' + (semua.length > 3 ? ' ' + i : '');
    return `<div class="uk"><b>${judul}</b><div class="row"><div class="f"><label>Jam mulai${i ? ' (otomatis)' : ''}</label><input type="time" class="um" value="${esc(i ? semua[i - 1].selesai : r.mulai)}"${i ? ' readonly tabindex="-1" style="background:#f1eee6;pointer-events:none"' : ''}></div><div class="f"><label>Jam selesai</label><input type="time" class="us" value="${esc(r.selesai)}" oninput="sambungJam()" onchange="sambungJam()"></div></div><input type="hidden" class="ut" value="${esc(r.teks)}"></div>`;
  }
  return `<div class="uk"><div class="row"><div class="f"><label>Jam mulai</label><input type="time" class="um" value="${esc(r.mulai)}"></div><div class="f"><label>Jam selesai</label><input type="time" class="us" value="${esc(r.selesai)}"></div></div>
  <label>Uraian kegiatan</label><textarea class="ut">${esc(r.teks)}</textarea><button type="button" class="b s d" onclick="this.parentNode.remove()">Hapus baris</button></div>`;
}
// Jam mulai tiap bagian (selain Berangkat) = jam selesai bagian sebelumnya.
function sambungJam() {
  const um = document.querySelectorAll('.um'), us = document.querySelectorAll('.us');
  um.forEach((e, i) => { if (e.readOnly) e.value = us[i - 1].value; });
}
// Desa dan kecamatan disimpan terpisah, digabung untuk kalimat laporan.
const asalPetugas = p => [[p.asalDesa, /^(desa|kelurahan|kampung)\s/i, 'Desa '], [p.asalKec, /^(kecamatan|distrik)\s/i, 'Kecamatan ']]
  .filter(a => a[0]).map(([v, ada, awalan]) => ada.test(v) ? v : awalan + v).join(', ');
function formLaporan(iso) {
  const k = D.kegiatan.find(x => x.id === kegId), me = D.saya;
  const sent = D.laporan.find(l => l.kegiatanId === k.id && l.tanggal === iso);
  const d = (iso && lsGet(kunciDraf(k.id, iso))) || (sent && JSON.parse(sent.data)) || lsGet(kunciDraf(k.id, '')) || {
    iso: iso || hariIni(), nama: me.nama, jabatan: me.jabatan, asal: asalPetugas(me), fields: {}, saran: '',
    uraian: (lines(k.uraian).length ? lines(k.uraian) : ['']).map(t => ({ mulai: '', selesai: '', teks: t }))
  };
  foto = [];
  const n = +k.jumlahFoto || 0, baku = lines(k.uraian);
  // Selalu pakai kalimat terbaru dari admin; jam yang sudah diisi tetap dipertahankan.
  const uraian = baku.length ? baku.map((t, i) => Object.assign({ mulai: '', selesai: '' }, d.uraian[i], { teks: t })) : d.uraian;
  modal(`<div style="position:sticky;top:-18px;z-index:1;background:#fff;margin:-18px -18px 8px;padding:12px 18px;border-bottom:1px solid var(--line)"><button type="button" class="b s" onclick="history.back()">← Kembali</button></div><h2>${esc(k.nama)}</h2><div class="mut">Semua kolom wajib diisi, total jam minimal 4 jam. Kalimat uraian di PDF terisi otomatis.</div>
  <label>Tanggal tugas</label><input type="date" id="f_iso" value="${esc(d.iso)}">
  <label>Nama</label><input id="f_nama" value="${esc(me.nama)}" readonly>
  <label>Jabatan</label><input id="f_jabatan" value="${esc(d.jabatan)}">
  <label>Berangkat dari (alamat asal)</label><input id="f_asal" value="${esc(d.asal)}">
  ${lines(k.fields).map(f => `<label>${esc(f)}</label><input class="fx" data-f="${esc(f)}" value="${esc(d.fields[f])}">`).join('')}
  <div id="urs">${uraian.map((r, i) => barisUraian(r, i, uraian, !baku.length)).join('')}</div>
  ${baku.length ? '' : `<button type="button" class="b s" style="margin-top:8px" onclick="$('urs').insertAdjacentHTML('beforeend',barisUraian({},0,[],true))">Tambah baris uraian</button>`}
  <label>Kendala/Solusi dan Rencana Tindak Lanjut (minimal 20 karakter)</label><textarea id="f_saran">${esc(d.saran)}</textarea>
  ${Array.from({ length: n }, (_, i) => `<label>Foto dokumentasi ${i + 1}</label><input type="file" accept="image/*" onchange="pilihFoto(${i},this)"><div id="ft${i}"></div>`).join('')}
  ${sent ? '<div class="flag">Tanggal ini sudah terkirim. Mengirim ulang mengganti PDF sebelumnya, dan foto perlu dipilih lagi.</div>' : ''}
  <div id="f_warn"></div>
  <div class="row" style="margin-top:14px"><button class="b" onclick="draf()">Simpan draf</button><span class="sp"></span><button class="b" onclick="tutup()">Batal</button><button class="b p" onclick="kirim(this)">Kirim laporan</button></div>`);
  formAktif = true;
}
async function pilihFoto(i, inp) {
  const file = inp.files && inp.files[0], box = $('ft' + i);
  foto[i] = null;
  if (!file) return;
  box.textContent = 'Memproses foto…';
  try { foto[i] = await lpComp(file); box.innerHTML = `<img src="${foto[i].u}" alt="Pratinjau foto ${i + 1}" style="height:96px;border-radius:8px;margin-top:5px">`; }
  catch (e) { box.textContent = 'Foto tidak bisa dibaca. Pilih berkas JPG atau PNG.'; }
}
function bacaForm() {
  const fields = {};
  document.querySelectorAll('.fx').forEach(e => fields[e.dataset.f] = e.value.trim());
  const uraian = [...document.querySelectorAll('.uk')].map(e => ({ mulai: e.querySelector('.um').value, selesai: e.querySelector('.us').value, teks: e.querySelector('.ut').value.trim() }));
  return { iso: val('f_iso'), nama: val('f_nama'), jabatan: val('f_jabatan'), asal: val('f_asal'), fields, uraian, saran: val('f_saran') };
}
function draf() {
  const d = bacaForm();
  if (!d.iso) return toast('Isi tanggal tugas dulu');
  lsSet(kunciDraf(kegId, d.iso), d); lsSet(kunciDraf(kegId, ''), d); tutup(); toast('Draf disimpan di perangkat ini (foto tidak ikut)');
}
// Kolom wilayah digabung jadi satu baris; nama responden hanya tampil di tabel; kolom lain mendapat baris sendiri.
function identitas(k, d) {
  const semua = Object.entries(d.fields), wil = /desa|kelurahan|kecamatan|distrik|kampung|dusun|sls|nks|wilayah|blok/i;
  const w = semua.filter(([a]) => wil.test(a)).map(([a, b]) => a + ': ' + b).join(', ');
  return [['Nama', d.nama], ['Jabatan', d.jabatan]].concat(w ? [[k.labelWilayah || 'Wilayah Tugas', w]] : [], semua.filter(([a]) => !wil.test(a) && !/responden/i.test(a)));
}
// "Identifikasi ...", "Pendataan ...", dst. diambil dari nama kegiatan; selain itu dianggap pendataan.
const jenisKerja = nama => ((nama.match(/identifikasi|pendataan|pemutakhiran|pencacahan|pemeriksaan|pengawasan/i) || ['pendataan'])[0]).toLowerCase();
// Semua pelanggaran dikumpulkan sekaligus supaya petugas tidak memperbaiki satu per satu.
function periksaLaporan(k, d, baku, n) {
  const salah = [], menit = j => +j.slice(0, 2) * 60 + +j.slice(3, 5);
  [[d.iso, 'Tanggal tugas'], [d.jabatan, 'Jabatan'], [d.asal, 'Alamat asal']].concat(lines(k.fields).map(f => [d.fields[f], f]))
    .forEach(([isi, nama]) => { if (!isi) salah.push(nama + ' belum diisi'); });
  let total = 0, jamLengkap = d.uraian.length > 0;
  d.uraian.forEach((r, i) => {
    const bagian = baku ? (i === 0 ? 'Berangkat' : i === d.uraian.length - 1 ? 'Pulang' : 'Pelaksanaan') : 'Baris ' + (i + 1);
    if (!r.mulai || !r.selesai) { jamLengkap = false; salah.push('Jam ' + bagian + ' belum lengkap'); }
    else if (menit(r.selesai) <= menit(r.mulai)) { jamLengkap = false; salah.push('Jam selesai ' + bagian + ' harus setelah jam mulainya'); }
    else total += menit(r.selesai) - menit(r.mulai);
    if (!r.teks) salah.push('Uraian ' + bagian + ' belum diisi');
  });
  if (!d.uraian.length) salah.push('Uraian kegiatan belum ada');
  if (jamLengkap && total < 240) salah.push(`Total jam minimal 4 jam (sekarang ${Math.floor(total / 60)} jam ${total % 60} menit)`);
  const huruf = d.saran.replace(/\s+/g, ' ').trim().length;
  if (huruf < 20) salah.push(`Kendala/Solusi dan Rencana Tindak Lanjut minimal 20 karakter (sekarang ${huruf})`);
  for (let i = 0; i < n; i++) if (!foto[i]) salah.push('Foto dokumentasi ' + (i + 1) + ' belum dipilih');
  return salah;
}
function kirim(btn) {
  jalan(btn, async () => {
    const k = D.kegiatan.find(x => x.id === kegId), d = bacaForm(), n = +k.jumlahFoto || 0, baku = lines(k.uraian).length;
    const salah = periksaLaporan(k, d, baku, n);
    $('f_warn').innerHTML = salah.length ? `<div class="flag" role="alert" style="border-color:var(--bad);color:var(--bad)"><b>Laporan belum dikirim. Perbaiki dulu:</b><ul style="margin:4px 0 0;padding-left:18px">${salah.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
    if (salah.length) { $('f_warn').scrollIntoView({ block: 'center' }); throw new Error('Laporan belum lengkap'); }
    const vars = Object.assign({ nama: d.nama, asal: d.asal, kegiatan: k.nama, jenis: jenisKerja(k.nama) }, d.fields);
    const isi = s => s.replace(/\{([^{}]+)\}/g, (m, x) => vars[x.trim()] !== undefined ? vars[x.trim()] : m);
    const t = tgl(d.iso);
    const pdf = lpBuild({
      judul1: 'Laporan Perjalanan', judul2: k.nama, hari: t.hari, tgl: t.tgl, saran: d.saran,
      identitas: identitas(k, d),
      uraian: d.uraian.map(r => ({ jam: r.mulai + ' - ' + r.selesai, teks: isi(r.teks) }))
    }, foto.slice(0, n));
    let s = '';
    for (let i = 0; i < pdf.length; i += 8192) s += String.fromCharCode.apply(null, pdf.subarray(i, i + 8192));
    toast('Mengirim…');
    await api('kirim', { kegiatanId: k.id, tanggal: d.iso, data: JSON.stringify(d), pdf: btoa(s) });
    lsSet(kunciDraf(k.id, d.iso), null); lsSet(kunciDraf(k.id, ''), null);
    D = await api('data'); render();
    URL.revokeObjectURL(pdfUrl);
    pdfUrl = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
    window.pdfTerakhir = { bytes: pdf, nama: d.iso + ' - ' + d.nama + '.pdf' };
    modal(`<h2>Laporan terkirim</h2><p>${DEMO ? 'Ini mode demo, jadi PDF tidak dikirim ke Drive.' : 'PDF sudah tersimpan di Google Drive admin.'}</p><div class="row"><button class="b p" onclick="unduh()">Unduh salinan PDF</button><span class="sp"></span><button class="b" onclick="tutup()">Tutup</button></div>`);
    $('toast').style.display = 'none';
  });
}
async function unduh() {
  const p = window.pdfTerakhir;
  try {
    const dl = window.claude && await window.claude.use('downloads');
    if (dl) { await dl.save({ filename: p.nama, data: new Blob([p.bytes], { type: 'application/pdf' }) }); return; }
  } catch (e) { return toast('Unduhan dibatalkan atau tidak tersedia.'); }
  const a = document.createElement('a'); a.href = pdfUrl; a.download = p.nama; a.click();
}

/* ---------- admin ---------- */
function vAdmin() {
  const T = [['kegiatan', 'Kegiatan'], ['petugas', 'Petugas'], ['laporan', 'Laporan'], ['atur', 'Pengaturan']];
  const h = `<div class="tabs">${T.map(t => `<button class="${tab === t[0] ? 'on' : ''}" onclick="tab='${t[0]}';render()">${t[1]}</button>`).join('')}</div>`;
  if (tab === 'kegiatan') return h + `<button class="b p" onclick="formKeg('')">Tambah kegiatan</button>` +
    (D.kegiatan.map(k => `<div class="card row"><div class="f"><h3>${esc(k.nama)}</h3><div class="mut">${D.petugas.filter(p => p.aktif === '1' && ikut(p, k.id)).length} petugas · ${D.laporan.filter(l => l.kegiatanId === k.id).length} laporan</div></div>
      <span class="tag ${k.aktif === '1' ? 'ok' : ''}">${k.aktif === '1' ? 'Aktif' : 'Nonaktif'}</span><button class="b s" onclick="formKeg('${esc(k.id)}')">Ubah</button></div>`).join('') || '<div class="card mut">Belum ada kegiatan. Tambahkan yang pertama.</div>');
  if (tab === 'petugas') return h + `<div class="row"><button class="b p" onclick="formPtg('')">Daftarkan petugas</button><button class="b" onclick="formBanyak()">Daftar banyak sekaligus</button></div>
    <div class="row" style="margin-top:8px"><button class="b" onclick="jalan(this,unduhTemplate)">Unduh template</button><label class="b" style="margin:0;color:var(--ink);font-size:inherit">Unggah template<input type="file" accept=".xlsx" hidden onchange="unggahTemplate(this)"></label></div>
    <div class="card"><b>Daftar Mitra Kepka</b><div class="mut">${(D.kepka || []).length ? D.kepka.length + ' mitra tersimpan, dipakai untuk mencocokkan nama.' : 'Belum ada. Unggah agar nama di template bisa dicocokkan.'}</div>
    <label class="b s" style="margin-top:8px;color:var(--ink);font-size:13px">${(D.kepka || []).length ? 'Ganti daftar' : 'Unggah daftar'}<input type="file" accept=".xlsx,.csv" hidden onchange="unggahKepka(this)"></label></div>` +
    (D.petugas.map(p => `<div class="card row"><div class="f"><h3>${esc(p.nama)}</h3><div class="mut">${esc(p.jabatan)} · kode <b>${esc(p.kode)}</b></div><div class="mut">Ikut: ${esc(namaKeg(p.kegiatan))}</div></div>
      ${p.aktif === '1' ? '' : '<span class="tag">Nonaktif</span>'}<button class="b s" onclick="formPtg('${esc(p.id)}')">Ubah</button></div>`).join('') || '<div class="card mut">Belum ada petugas terdaftar.</div>');
  if (tab === 'laporan') {
    if (!D.kegiatan.some(k => k.id === fKeg)) fKeg = D.kegiatan.length ? D.kegiatan[0].id : '';
    const L = D.laporan.filter(l => l.kegiatanId === fKeg && (!fTgl || l.tanggal === fTgl)).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    const belum = D.petugas.filter(p => p.aktif === '1' && ikut(p, fKeg) && !L.some(l => l.petugasId === p.id));
    return h + `<div class="card"><div class="row"><div class="f"><label>Kegiatan</label><select onchange="fKeg=this.value;render()">${D.kegiatan.map(k => `<option value="${esc(k.id)}" ${k.id === fKeg ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select></div>
      <div class="f"><label>Tanggal (kosong = semua)</label><input type="date" value="${esc(fTgl)}" onchange="fTgl=this.value;render()"></div></div></div>
      <details class="card"><summary><b>Belum mengirim (${belum.length})</b></summary><div class="mut">${belum.map(p => esc(p.nama)).join('<br>') || 'Semua sudah mengirim.'}</div></details>` +
      (L.map(l => `<div class="card row"><div class="f"><b>${esc(l.nama)}</b><div class="mut">${tgl(l.tanggal).hari}, ${tgl(l.tanggal).tgl} · dikirim ${esc(l.dikirim)}</div></div>${l.url ? `<a class="b s" href="${esc(l.url)}" target="_blank" rel="noopener">Buka PDF</a>` : '<span class="tag">Demo, tanpa berkas</span>'}</div>`).join('') || '<div class="card mut">Belum ada laporan untuk pilihan ini.</div>');
  }
  return h + `<div class="card"><h3>Ganti password admin</h3><label>Password baru (minimal 8 karakter)</label><input type="password" id="pw1" autocomplete="new-password"><label>Ulangi password baru</label><input type="password" id="pw2" autocomplete="new-password">
    <button class="b p" style="margin-top:12px" onclick="gantiPw(this)">Simpan password</button></div>`;
}
const namaKeg = ids => !ids ? 'semua kegiatan' : D.kegiatan.filter(k => ids.split(',').includes(k.id)).map(k => k.nama).join('; ') || '-';
const ikut = (p, id) => !p.kegiatan || p.kegiatan.split(',').includes(id);
const aksiBawah = (simpan, hapus) => `<div class="row" style="margin-top:14px">${hapus ? `<button class="b d" onclick="${hapus}">Hapus</button>` : ''}<span class="sp"></span><button class="b" onclick="tutup()">Batal</button><button class="b p" onclick="${simpan}">Simpan</button></div>`;
const simpan = (btn, a, b) => jalan(btn, async () => { await api(a, b); tutup(); D = await api('data'); render(); toast('Tersimpan'); });
function hapus(btn, a, id) {
  if (!btn.dataset.yakin) { btn.dataset.yakin = 1; btn.textContent = 'Klik lagi untuk hapus'; return; }
  simpan(btn, a, { id });
}

function formKeg(id) {
  const k = D.kegiatan.find(x => x.id === id) || { labelWilayah: 'Wilayah Tugas', fields: 'Desa/Kelurahan\nKecamatan\nNama responden pertama\nNama responden kedua', uraian: 'Persiapan lalu berangkat dari {asal} menuju Desa {Desa/Kelurahan}, Kecamatan {Kecamatan}\nMelakukan koordinasi dengan PML dilanjutkan {kegiatan} di desa {Desa/Kelurahan}, diantaranya adalah Responden Pertama a.n {Nama responden pertama} dan Responden Kedua a.n {Nama responden kedua}. Setelah itu dilanjut {jenis} beberapa sampel yang masuk di assignment.\nEvaluasi dan pemeriksaan hasil, lalu pulang ke {asal}', jumlahFoto: '2', aktif: '1' };
  modal(`<h2>${id ? 'Ubah' : 'Tambah'} kegiatan</h2>
  <label>Nama kegiatan</label><input id="k_nama" value="${esc(k.nama)}" placeholder="Pendataan Susenas Maret 2027">
  <div class="mut">Judul PDF: "Laporan Perjalanan", lalu nama kegiatan ini.</div>
  <label>Label wilayah di PDF</label><input id="k_labelWilayah" value="${esc(k.labelWilayah)}">
  <label>Kolom isian petugas (satu per baris)</label><textarea id="k_fields">${esc(k.fields)}</textarea>
  <label>Contoh uraian kegiatan (satu baris tabel per baris)</label><textarea id="k_uraian" placeholder="Berangkat dari {asal} menuju Desa {Desa/Kelurahan}">${esc(k.uraian)}</textarea>
  <div class="mut">Pakai {asal}, {nama}, {kegiatan} (nama kegiatan), {jenis} (identifikasi/pendataan/dll. dari nama kegiatan), atau {nama kolom} agar terisi otomatis.</div>
  <label>Jumlah foto dokumentasi</label><select id="k_jumlahFoto">${[0, 1, 2, 3, 4].map(n => `<option ${+k.jumlahFoto === n ? 'selected' : ''}>${n}</option>`).join('')}</select>
  <label class="cek" style="margin-top:12px"><input type="checkbox" id="k_aktif" ${k.aktif === '1' ? 'checked' : ''}> Aktif (tampil untuk petugas)</label>
  ${aksiBawah(`simpanKeg(this,'${esc(id)}')`, id ? `hapus(this,'hapusKegiatan','${esc(id)}')` : '')}`);
}
function simpanKeg(btn, id) {
  const k = { id };
  ['nama', 'labelWilayah', 'fields', 'uraian', 'jumlahFoto'].forEach(f => k[f] = val('k_' + f));
  k.aktif = $('k_aktif').checked ? '1' : '0';
  if (!k.nama) return toast('Nama kegiatan wajib diisi');
  simpan(btn, 'simpanKegiatan', { k });
}

function formPtg(id) {
  const p = D.petugas.find(x => x.id === id) || { kegiatan: '', aktif: '1' };
  modal(`<h2>${id ? 'Ubah' : 'Daftarkan'} petugas</h2>
  <label>Nama lengkap</label><input id="p_nama" value="${esc(p.nama)}">
  <label>Jabatan</label><input id="p_jabatan" value="${esc(p.jabatan)}" placeholder="PPL / PML / Organik">
  <div class="row"><div class="f"><label>Desa/Kelurahan asal</label><input id="p_asalDesa" value="${esc(p.asalDesa)}"></div><div class="f"><label>Kecamatan asal</label><input id="p_asalKec" value="${esc(p.asalKec)}"></div></div>
  <label>Kode masuk (5 digit, kosongkan agar dibuat otomatis)</label><input id="p_kode" inputmode="numeric" maxlength="5" value="${esc(p.kode)}">
  <label>Kegiatan yang diikuti (tidak dicentang sama sekali = semua)</label>
  ${D.kegiatan.map(k => `<label class="cek"><input type="checkbox" class="pk" value="${esc(k.id)}" ${p.kegiatan.split(',').includes(k.id) ? 'checked' : ''}> ${esc(k.nama)}</label>`).join('')}
  <label class="cek" style="margin-top:12px"><input type="checkbox" id="p_aktif" ${p.aktif === '1' ? 'checked' : ''}> Aktif (boleh masuk)</label>
  ${aksiBawah(`simpanPtg(this,'${esc(id)}')`, id ? `hapus(this,'hapusPetugas','${esc(id)}')` : '')}`);
}
function simpanPtg(btn, id) {
  const p = { id, nama: val('p_nama'), jabatan: val('p_jabatan'), asalDesa: val('p_asalDesa'), asalKec: val('p_asalKec'), kode: val('p_kode'), aktif: $('p_aktif').checked ? '1' : '0', kegiatan: [...document.querySelectorAll('.pk:checked')].map(e => e.value).join(',') };
  if (!p.nama) return toast('Nama petugas wajib diisi');
  if (p.kode && !/^\d{5}$/.test(p.kode)) return toast('Kode harus 5 angka');
  simpan(btn, 'simpanPetugas', { list: [p] });
}
function formBanyak() {
  modal(`<h2>Daftar banyak petugas</h2><div class="mut">Satu orang per baris: Nama; Jabatan; Desa asal; Kecamatan asal. Kode dibuat otomatis.</div>
  <textarea id="bm" style="min-height:180px;margin-top:8px" placeholder="Nama Petugas; PPL; Huntu; Batudaa"></textarea>${aksiBawah('simpanBanyak(this)')}`);
}
function simpanBanyak(btn) {
  const list = lines($('bm').value).map(l => { const [nama, jabatan, asalDesa, asalKec] = l.split(/[;\t]/).map(x => x.trim()); return { id: '', nama, jabatan: jabatan || '', asalDesa: asalDesa || '', asalKec: asalKec || '', kode: '', kegiatan: '', aktif: '1' }; });
  const nm = list.map(p => p.nama.toLowerCase());
  if (!list.length) return toast('Daftar masih kosong');
  if (nm.some((n, i) => nm.indexOf(n) !== i)) return toast('Ada nama yang ditulis dua kali');
  simpan(btn, 'simpanPetugas', { list });
}
/* ---------- template Excel petugas ---------- */
const KOLOM = ['Nama', 'Jabatan', 'Desa asal', 'Kecamatan asal'];
// Pustaka Excel baru dimuat saat admin membutuhkannya.
function excel() {
  if (window.ExcelJS) return Promise.resolve();
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
    s.onload = ok;
    s.onerror = () => { s.remove(); no(new Error('Gagal memuat pembaca Excel. Periksa internet lalu coba lagi.')); };
    document.head.appendChild(s);
  });
}
async function unduhTemplate() {
  await excel();
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Petugas', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = KOLOM.concat('Kegiatan').map((header, i) => ({ header, width: [32, 20, 24, 24, 44][i], style: { numFmt: '@' } }));
  const kg = wb.addWorksheet('Kegiatan');
  kg.getColumn(1).width = 60;
  D.kegiatan.filter(k => k.aktif === '1').forEach(k => kg.addRow([k.nama]));
  const jumlahKeg = D.kegiatan.filter(k => k.aktif === '1').length;
  // Pilihan turun di kolom Kegiatan. Lebih dari satu kegiatan boleh diketik, dipisah titik koma.
  if (jumlahKeg) for (let r = 2; r <= 300; r++) ws.getCell(r, 5).dataValidation = { type: 'list', allowBlank: true, showErrorMessage: false, formulae: ['Kegiatan!$A$1:$A$' + jumlahKeg] };
  ws.getRow(1).eachCell(c => { c.font = { bold: true, color: { argb: 'FFF0C14B' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF17171A' } }; });
  const p = wb.addWorksheet('Petunjuk');
  p.getColumn(1).width = 80;
  ['Isi tab Petugas mulai baris 2, satu orang per baris.', 'Jangan mengubah urutan kolom.', 'Kolom Kegiatan: pilih dari daftar. Lebih dari satu dipisah titik koma (;). Kosong = semua kegiatan.', 'Simpan, lalu di aplikasi klik Unggah template.', 'Contoh: Nama Petugas | PPL | Huntu | Batudaa'].forEach(t => p.addRow([t]));
  const kepka = D.kepka || [];
  if (kepka.length) {
    const k = wb.addWorksheet('Mitra Kepka');
    k.columns = KOLOM.map((header, i) => ({ header, width: [34, 34, 24, 24][i] }));
    kepka.forEach(m => k.addRow([m.nama, m.jabatan, m.asalDesa, m.asalKec]));
  }
  const isi = await wb.xlsx.writeBuffer(), nama = 'Template Petugas.xlsx';
  const blob = new Blob([isi], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const dl = window.claude && await window.claude.use('downloads');
  if (dl) return dl.save({ filename: nama, data: blob });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nama; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
// Nama disamakan bentuknya: huruf kecil, tanpa tanda baca dan gelar.
const GELAR = /^(s|a|m)?\.?(pd|e|h|t|kom|sos|ag|si|ip|kep|km|tr|st|sst|amd|md|ap|mm|se|sh|spd|skom|ssi|ssos|skm|mpd|msi|apt)$/;
const polos = n => n.toLowerCase().split(',')[0].replace(/[^a-z\s.]/g, ' ').split(/[\s.]+/).filter((w, i) => w && !(i > 1 && GELAR.test(w))).join(' ');
function jarak(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return p[b.length];
}
// Nilai 0..1. Juga mengenali nama yang disingkat atau hanya ditulis sebagian.
function mirip(a, b) {
  if (a === b) return 1;
  const huruf = 1 - jarak(a.replace(/ /g, ''), b.replace(/ /g, '')) / Math.max(a.replace(/ /g, '').length, b.replace(/ /g, '').length);
  const [x, y] = [a.split(' '), b.split(' ')].sort((m, n) => m.length - n.length);
  const sisa = y.slice();
  const cocok = x.every(w => {
    const i = sisa.findIndex(v => v === w || (w.length === 1 && v[0] === w) || (w.length > 3 && jarak(w, v) <= 1));
    return i >= 0 && sisa.splice(i, 1);
  });
  return Math.min(0.99, Math.max(huruf, cocok && x.join('').length >= 4 ? 0.8 : 0));
}
let antre = [], calon = [];
function unggahTemplate(inp) {
  const file = inp.files && inp.files[0];
  inp.value = '';
  if (!file) return;
  jalan(null, async () => {
    await excel();
    const wb = new ExcelJS.Workbook();
    try { await wb.xlsx.load(await file.arrayBuffer()); } catch (e) { throw new Error('Berkas tidak bisa dibaca. Gunakan template .xlsx.'); }
    const ws = wb.getWorksheet('Petugas') || wb.worksheets[0];
    if (!ws || !/^nama/i.test(ws.getCell(1, 1).text.trim())) throw new Error('Kolom tidak cocok. Gunakan berkas dari Unduh template.');
    const baca = sheet => {
      const hasil = [];
      sheet.eachRow((row, n) => {
        const [nama, jabatan, asalDesa, asalKec] = [1, 2, 3, 4].map(i => row.getCell(i).text.trim());
        if (n > 1 && nama) hasil.push({ nama, jabatan, asalDesa, asalKec });
      });
      return hasil;
    };
    const wk = wb.getWorksheet('Mitra Kepka');
    const daftar = (D.kepka || []).length ? D.kepka : (wk ? baca(wk) : []);
    const kepka = daftar.map(m => Object.assign({ p: polos(m.nama) }, m));
    const kegiatanBaris = [];
    const asing = new Set();
    ws.eachRow((row, n) => {
      if (n === 1 || !row.getCell(1).text.trim()) return;
      const sel = /^kegiatan/i.test(ws.getCell(1, 5).text.trim()) ? row.getCell(5).text.trim() : '';
      // Cocokkan nama utuh dulu, supaya nama kegiatan yang memuat titik koma tetap dikenali.
      const cari = x => D.kegiatan.find(k => k.nama.trim().toLowerCase() === x.toLowerCase());
      const bagian = !sel ? [] : cari(sel) ? [sel] : sel.split(';').map(x => x.trim()).filter(Boolean);
      kegiatanBaris.push(bagian.map(x => { const k = cari(x); if (!k) asing.add(x); return k && k.id; }).filter(Boolean));
    });
    if (asing.size) throw new Error('Kegiatan tidak dikenal: ' + [...asing].join(', ') + '. Samakan dengan nama di menu Kegiatan.');
    calon = baca(ws).map((t, i) => {
      t.keg = kegiatanBaris[i];
      const p = polos(t.nama);
      const nilai = kepka.map(m => ({ m, n: mirip(p, m.p) })).filter(c => c.n >= 0.72).sort((a, b) => b.n - a.n);
      const persis = nilai.filter(c => c.n === 1);
      return { t, opsi: (persis.length ? persis : nilai.slice(0, 4)).map(c => c.m), pasti: persis.length === 1 };
    });
    if (!calon.length) throw new Error('Template masih kosong');
    periksa(!!kepka.length);
  });
}
/* ---------- daftar Mitra Kepka ---------- */
function bacaCsv(teks) {
  const pisah = (teks.split('\n')[0].split(';').length > teks.split('\n')[0].split(',').length) ? ';' : ',';
  const rows = [[]];
  let sel = '', kutip = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (kutip) { if (c !== '"') sel += c; else if (teks[i + 1] === '"') { sel += c; i++; } else kutip = false; }
    else if (c === '"') kutip = true;
    else if (c === pisah) { rows[rows.length - 1].push(sel); sel = ''; }
    else if (c === '\n') { rows[rows.length - 1].push(sel); sel = ''; rows.push([]); }
    else if (c !== '\r') sel += c;
  }
  rows[rows.length - 1].push(sel);
  return rows;
}
// Menerima template (Nama, Jabatan, Desa asal, Kecamatan asal) maupun ekspor daftar mitra (Nama Lengkap, Posisi, ...).
function ambilMitra(rows) {
  const head = (rows[0] || []).map(h => String(h || '').trim().toLowerCase());
  const kol = re => head.findIndex(h => re.test(h));
  const iN = kol(/^nama( lengkap)?$/), iJ = kol(/^(jabatan|posisi)$/), iD = kol(/desa/), iK = kol(/kecamatan/), iS = kol(/^status seleksi$/);
  if (iN < 0) throw new Error('Kolom "Nama" atau "Nama Lengkap" tidak ditemukan di baris pertama');
  const sel = (r, i) => i < 0 ? '' : String(r[i] || '').trim().replace(/\s+/g, ' ');
  // "(022) BATU DAA" menjadi "Batu Daa"
  const wilayah = v => /^\(\d+\)/.test(v) ? v.replace(/^\(\d+\)\s*/, '').toLowerCase().replace(/(^|[\s-])\w/g, h => h.toUpperCase()) : v;
  const sudah = new Set(), hasil = [];
  rows.slice(1).forEach(r => {
    const m = { nama: sel(r, iN), jabatan: sel(r, iJ), asalDesa: wilayah(sel(r, iD)), asalKec: wilayah(sel(r, iK)) };
    const kunci = [m.nama, m.asalDesa, m.asalKec].join('|').toLowerCase();
    if (!m.nama || (iS >= 0 && !/^diterima$/i.test(sel(r, iS))) || sudah.has(kunci)) return;
    sudah.add(kunci); hasil.push(m);
  });
  return hasil.sort((a, b) => a.nama.localeCompare(b.nama));
}
let mitraBaru = [];
function unggahKepka(inp) {
  const file = inp.files && inp.files[0];
  inp.value = '';
  if (!file) return;
  jalan(null, async () => {
    let rows = [];
    if (/\.csv$/i.test(file.name)) rows = bacaCsv((await file.text()).replace(/^\uFEFF/, ''));
    else {
      await excel();
      const wb = new ExcelJS.Workbook();
      try { await wb.xlsx.load(await file.arrayBuffer()); } catch (e) { throw new Error('Berkas tidak bisa dibaca. Gunakan .xlsx atau .csv.'); }
      const ws = wb.getWorksheet('Mitra Kepka') || wb.worksheets[0];
      ws.eachRow(row => rows.push(Array.from({ length: ws.columnCount }, (_, i) => row.getCell(i + 1).text)));
    }
    mitraBaru = ambilMitra(rows);
    if (!mitraBaru.length) throw new Error('Tidak ada nama mitra di berkas itu');
    modal(`<h2>Ganti daftar Mitra Kepka</h2><p>${mitraBaru.length} mitra akan menggantikan ${(D.kepka || []).length} mitra yang tersimpan. Petugas yang sudah terdaftar tidak berubah.</p>
    ${mitraBaru.slice(0, 5).map(m => `<div class="card"><b>${esc(m.nama)}</b><div class="mut">${esc(m.jabatan)} · ${esc(asalPetugas(m))}</div></div>`).join('')}
    <div class="mut">Menampilkan ${Math.min(5, mitraBaru.length)} pertama.</div>${aksiBawah("simpan(this,'simpanKepka',{list:mitraBaru})")}`);
  });
}
function periksa(adaKepka) {
  const ket = m => esc(m.nama) + ' · ' + esc(asalPetugas(m));
  const ragu = calon.filter(c => !c.pasti && c.opsi.length).length;
  const baris = calon.map((c, i) => {
    let isi;
    if (c.pasti) isi = `<span class="tag ok">Mitra Kepka</span><div class="mut">${ket(c.opsi[0])}</div>`;
    else if (c.opsi.length) isi = `<span class="tag w">Nama berbeda, pilih</span><select class="pilih" data-i="${i}" style="margin-top:6px"><option value="">Yang dimaksud siapa?</option>${c.opsi.map((m, j) => `<option value="${j}">Kepka: ${ket(m)}</option>`).join('')}<option value="baru">Mitra baru: ${esc(c.t.nama)}</option></select>`;
    else isi = adaKepka ? '<span class="tag">Mitra baru</span>' : '';
    return `<div class="card"><b>${esc(c.t.nama)}</b> ${isi}<div class="mut">Kegiatan: ${esc(namaKeg(c.t.keg.join(',')))}</div></div>`;
  }).join('');
  modal(`<h2>Periksa sebelum disimpan</h2><div class="mut">${calon.length} nama di template${ragu ? ', ' + ragu + ' perlu Anda pilih' : ''}.</div>
  ${adaKepka ? '' : '<div class="flag">Daftar Mitra Kepka belum ada, jadi nama tidak dicocokkan. Unggah dulu lewat tombol Unggah daftar.</div>'}
  ${baris}${aksiBawah('simpanTemplate(this)')}`);
}
function simpanTemplate(btn) {
  const pilih = {};
  document.querySelectorAll('.pilih').forEach(e => pilih[e.dataset.i] = e.value);
  if (Object.values(pilih).includes('')) return toast('Masih ada nama yang belum dipilih');
  // Nama yang sudah terdaftar tidak dibuat dua kali; kegiatannya saja yang ditambah.
  const daftar = new Map(D.petugas.map(p => [polos(p.nama) || p.nama.toLowerCase(), p])), baru = new Map(), lewati = [];
  const gabung = (lama, tambah) => !lama || !tambah.length ? '' : [...new Set(lama.split(',').concat(tambah))].join(',');
  calon.forEach((c, i) => {
    const m = c.pasti ? c.opsi[0] : (pilih[i] !== undefined && pilih[i] !== 'baru' ? c.opsi[+pilih[i]] : null);
    const nama = m ? m.nama : c.t.nama, kunci = polos(nama) || nama.toLowerCase();
    if (baru.has(kunci)) { const x = baru.get(kunci); x.kegiatan = gabung(x.kegiatan, c.t.keg); return; }
    const p = daftar.get(kunci);
    if (p) {
      const kegiatan = c.t.keg.length && p.kegiatan ? gabung(p.kegiatan, c.t.keg) : p.kegiatan;
      if (kegiatan === p.kegiatan) return lewati.push(p.nama);
      return baru.set(kunci, Object.assign({}, p, { kegiatan }));
    }
    baru.set(kunci, { id: '', nama, jabatan: c.t.jabatan || (m && m.jabatan) || '', asalDesa: c.t.asalDesa || (m && m.asalDesa) || '', asalKec: c.t.asalKec || (m && m.asalKec) || '', kode: '', kegiatan: c.t.keg.join(','), aktif: '1' });
  });
  antre = [...baru.values()];
  if (!antre.length) return toast('Tidak ada yang berubah: semua sudah terdaftar di kegiatan itu');
  jalan(btn, async () => {
    await api('simpanPetugas', { list: antre });
    tutup(); D = await api('data'); render();
    toast(antre.length + ' petugas tersimpan' + (lewati.length ? ', tidak berubah: ' + lewati.join(', ') : ''));
  });
}
function gantiPw(btn) {
  if (val('pw1') !== val('pw2')) return toast('Kedua password tidak sama');
  jalan(btn, async () => { await api('gantiPassword', { pw: val('pw1') }); $('pw1').value = $('pw2').value = ''; toast('Password diganti'); });
}

$('instansi').textContent = window.INSTANSI;
/* ---------- pembaruan versi ---------- */
const BERKAS = ['./', 'index.html', 'app.js', 'pdf.js', 'demo.js', 'config.js', 'sw.js'];
let ditunda = '';
async function cekVersi() {
  if ($('versi')) return;
  let baru;
  try { baru = (await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json()).versi; } catch (e) { return; }
  if (!baru || baru === VERSI || baru === ditunda || $('versi')) return;
  document.body.insertAdjacentHTML('beforeend', `<div id="versi" role="alertdialog" aria-label="Pembaruan tersedia" style="position:fixed;inset:0;background:#0009;display:flex;align-items:center;justify-content:center;z-index:30;padding:20px">
    <div class="card" style="max-width:360px;width:100%"><h2>Versi baru tersedia</h2><p>Perbarui dulu supaya laporan terkirim dengan benar. Isian form disimpan sebagai draf, tetapi foto perlu dipilih lagi.</p>
    <div class="row"><button class="b" id="v_nanti">Nanti</button><span class="sp"></span><button class="b p" id="v_ya">Perbarui sekarang</button></div></div></div>`);
  $('v_nanti').onclick = () => { ditunda = baru; $('versi').remove(); };
  $('v_ya').onclick = async () => {
    $('v_ya').disabled = true; $('v_ya').textContent = 'Memperbarui…';
    simpanDrafForm();
    // Ambil ulang dari server, lewati simpanan browser.
    try { await Promise.all(BERKAS.map(f => fetch(f, { cache: 'reload' }))); if (window.caches) await caches.delete('lapkeg'); } catch (e) {}
    location.reload();
  };
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) cekVersi(); });
setInterval(cekVersi, 5 * 60 * 1000);
cekVersi();

render();
if (!sesi) muatNama();
if (sesi) muat().catch(e => toast(e.message));
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !DEMO) navigator.serviceWorker.register('sw.js').catch(() => {});
