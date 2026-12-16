/* Mode demo: meniru Code.gs memakai penyimpanan browser. Dipakai hanya kalau API_URL kosong. */
(function () {
  const uid = p => p + Math.random().toString(36).slice(2, 10);
  let db = {
    pw: 'admin123',
    kegiatan: [{ id: 'K1', nama: 'Pendataan Lapangan 2027', labelWilayah: 'Wilayah Tugas',
      fields: 'Desa/Kelurahan\nKecamatan\nNama responden pertama\nNama responden kedua', uraian: 'Persiapan lalu berangkat dari {asal} menuju Desa {Desa/Kelurahan}, Kecamatan {Kecamatan}\nMelakukan koordinasi dengan PML dilanjutkan {kegiatan} di desa {Desa/Kelurahan}, diantaranya adalah Responden Pertama a.n {Nama responden pertama} dan Responden Kedua a.n {Nama responden kedua}. Setelah itu dilanjut {jenis} beberapa sampel yang masuk di assignment.\nEvaluasi dan pemeriksaan hasil, lalu pulang ke {asal}', jumlahFoto: '2', aktif: '1' }],
    petugas: [{ id: 'P1', nama: 'Petugas Contoh', jabatan: 'Petugas Pendataan', asalDesa: 'Contoh', asalKec: 'Batudaa', kode: '12345', kegiatan: '', aktif: '1' }],
    laporan: []
  };
  try { db = JSON.parse(localStorage.getItem('lapkeg-demo5')) || db; } catch (e) {}
  const store = () => { try { localStorage.setItem('lapkeg-demo5', JSON.stringify(db)); } catch (e) {} };
  const norm = s => String(s || '').toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
  const bad = err => ({ ok: false, err });
  const up = (list, o) => { const i = list.findIndex(x => x.id === o.id); if (i < 0) list.push(o); else list[i] = o; };
  const ikut = (p, id) => !p.kegiatan || p.kegiatan.split(',').includes(id);

  window.demoApi = function (q) {
    q = JSON.parse(JSON.stringify(q));
    if (q.a === 'nama') return { ok: true, nama: db.petugas.filter(p => p.aktif === '1').map(p => p.nama).sort((a, b) => a.localeCompare(b)) };
    if (q.a === 'login') {
      if (q.role === 'admin') return q.kode === db.pw ? { ok: true, t: 'admin', role: 'admin', nama: 'Admin' } : bad('Password admin salah');
      const u = db.petugas.find(p => p.aktif === '1' && norm(p.nama) === norm(q.nama) && p.kode === q.kode);
      return u ? { ok: true, t: u.id, role: 'petugas', nama: u.nama } : bad('Nama atau kode petugas salah');
    }
    const me = db.petugas.find(p => p.id === q.t && p.aktif === '1'), admin = q.t === 'admin';
    if (!me && !admin) return bad('SESI');
    if (q.a === 'data') {
      if (admin) return { ok: true, kegiatan: db.kegiatan, petugas: db.petugas, laporan: db.laporan, kepka: db.kepka || [] };
      return { ok: true, saya: me, kegiatan: db.kegiatan.filter(k => k.aktif === '1' && ikut(me, k.id)), laporan: db.laporan.filter(l => l.petugasId === me.id) };
    }
    if (q.a === 'kirim') {
      const old = db.laporan.find(l => l.kegiatanId === q.kegiatanId && l.petugasId === me.id && l.tanggal === q.tanggal);
      const rec = { id: old ? old.id : uid('L'), kegiatanId: q.kegiatanId, petugasId: me.id, nama: me.nama, tanggal: q.tanggal, data: q.data, url: '', dikirim: new Date().toLocaleString('id-ID') };
      up(db.laporan, rec);
    } else if (!admin) return bad('Khusus admin');
    else if (q.a === 'simpanKegiatan') { q.k.id = q.k.id || uid('K'); up(db.kegiatan, q.k); }
    else if (q.a === 'simpanKepka') db.kepka = q.list;
    else if (q.a === 'simpanPetugas') {
      for (const p of q.list) {
        if (db.petugas.some(x => x.id !== p.id && norm(x.nama) === norm(p.nama))) return bad('Nama sudah terdaftar: ' + p.nama);
        p.id = p.id || uid('P');
        while (!/^\d{5}$/.test(p.kode || '') ) p.kode = String(10000 + Math.floor(Math.random() * 90000));
        up(db.petugas, p);
      }
    }
    else if (q.a === 'hapusKegiatan') {
      if (db.laporan.some(l => l.kegiatanId === q.id)) return bad('Kegiatan sudah punya laporan. Nonaktifkan saja.');
      db.kegiatan = db.kegiatan.filter(x => x.id !== q.id);
    }
    else if (q.a === 'hapusPetugas') db.petugas = db.petugas.filter(x => x.id !== q.id);
    else if (q.a === 'gantiPassword') { if (q.pw.length < 8) return bad('Password minimal 8 karakter'); db.pw = q.pw; }
    store();
    return { ok: true, url: '', dikirim: new Date().toLocaleString('id-ID') };
  };
})();
