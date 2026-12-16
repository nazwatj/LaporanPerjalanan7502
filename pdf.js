/* Pembuat PDF A4 tanpa pustaka luar */
const LHW={r:[556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],b:[556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,556,278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]};
function lpClean(s){s=String(s==null?'':s).replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/…/g,'...').replace(/ /g,' ').replace(/\t/g,' ');let o='';for(const ch of s){const c=ch.charCodeAt(0);if(ch==='\n'||(c>=32&&c<=126)||(c>=160&&c<=255)||c===0x96||c===0x97||c===0x95)o+=ch;else if(c===0x2013)o+='\u0096';else if(c===0x2014)o+='\u0097';else if(c===0x2022)o+='\u0095';else if(c===0x221A)o+='v';else o+='?'}return o}
function lpW(s,b,z){const t=LHW[b?'b':'r'];let w=0;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);w+=(c<256?t[c]:556)}return w*z/1000}
function lpWrap(s,b,z,mw){const out=[];String(s).split('\n').forEach(par=>{const ws=par.split(/ +/).filter(x=>x.length);if(!ws.length){out.push('');return}let cur='';ws.forEach(w=>{while(lpW(w,b,z)>mw){let k=w.length;while(k>1&&lpW(w.slice(0,k),b,z)>mw)k--;if(cur){out.push(cur);cur=''}out.push(w.slice(0,k));w=w.slice(k)}const t=cur?cur+' '+w:w;if(lpW(t,b,z)<=mw)cur=t;else{out.push(cur);cur=w}});out.push(cur)});return out}
function lpEsc(s){let o='';for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if(c===40||c===41||c===92)o+='\\'+s[i];else if(c>126)o+='\\'+c.toString(8).padStart(3,'0');else o+=s[i]}return o}
function lpComp(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const W=750,H=1000,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);const s=Math.min(W/im.width,H/im.height),w=im.width*s,h=im.height*s;x.drawImage(im,(W-w)/2,(H-h)/2,w,h);URL.revokeObjectURL(u);c.toBlob(b=>{if(!b){no();return}b.arrayBuffer().then(a=>ok({w:W,h:H,b:new Uint8Array(a),u:c.toDataURL('image/jpeg',.4)}))},'image/jpeg',.78)};im.onerror=()=>{URL.revokeObjectURL(u);no()};im.src=u})}
function lpBuild(d, imgs) {
  const PW = 595.3, PH = 841.9, pages = [];
  let C, y;
  const f = n => (Math.round(n * 100) / 100).toString();
  const newPage = () => { C = ['0.5 w 0 G']; pages.push({ C, im: [] }); y = 48; };
  const T = (x, top, s, b, z, center) => {
    z = z || 10; s = lpClean(s); if (!s) return;
    if (center) x -= lpW(s, b, z) / 2;
    C.push('BT /' + (b ? 'F2' : 'F1') + ' ' + z + ' Tf 0 g 1 0 0 1 ' + f(x) + ' ' + f(PH - top - z * 0.905) + ' Tm (' + lpEsc(s) + ') Tj ET');
  };
  const L = (x0, t0, x1, t1) => C.push(f(x0) + ' ' + f(PH - t0) + ' m ' + f(x1) + ' ' + f(PH - t1) + ' l S');
  const wrap = (s, w, b, z) => lpWrap(lpClean(s), b || 0, z || 10, w);
  const X0 = 45, X1 = 137, X2 = 232, X3 = 550, LH = 12, BOTTOM = 800;

  newPage();
  [d.judul1, d.judul2].filter(Boolean).forEach(j => wrap(j.toUpperCase(), X3 - X0, 1, 12).forEach(s => { T(PW / 2, y, s, 1, 12, true); y += 15; }));
  y += 10;
  d.identitas.forEach(([a, v]) => {
    const la = wrap(a, 104), ls = wrap(v, X3 - 162);
    la.forEach((s, i) => T(50, y + i * LH, s));
    T(155, y, ':');
    ls.forEach((s, i) => T(162, y + i * LH, s));
    y += Math.max(1, la.length, ls.length) * LH;
  });
  y += 10;

  const headTable = () => {
    C.push('0.85 g ' + f(X0) + ' ' + f(PH - y - 16) + ' ' + f(X3 - X0) + ' 16 re f 0 g');
    T((X0 + X1) / 2, y + 3, 'Hari/Tanggal', 1, 10, true); T((X1 + X2) / 2, y + 3, 'Jam', 1, 10, true); T((X2 + X3) / 2, y + 3, 'Uraian Kegiatan', 1, 10, true);
    L(X0, y, X3, y); L(X0, y + 16, X3, y + 16); [X0, X1, X2, X3].forEach(x => L(x, y, x, y + 16));
    y += 16;
  };
  headTable();
  const rows = d.uraian.length ? d.uraian : [{ jam: '', teks: '-' }];
  rows.forEach((r, i) => {
    let text = wrap(r.teks, X3 - X2 - 12);
    let date = i === 0 ? wrap(d.hari + ',\n' + d.tgl, X1 - X0 - 8) : [];
    do {
      let room = Math.floor((BOTTOM - y - 10) / LH);
      if (room < 3) { newPage(); headTable(); room = Math.floor((BOTTOM - y - 10) / LH); }
      const part = text.slice(0, room);
      text = text.slice(room);
      const h = Math.max(2, part.length, date.length) * LH + 10;
      date.forEach((s, k) => T((X0 + X1) / 2, y + 5 + k * LH, s, 0, 10, true));
      wrap(r.jam, X2 - X1 - 8).forEach((s, k) => T((X1 + X2) / 2, y + 5 + k * LH, s, 0, 10, true));
      part.forEach((s, k) => T(X2 + 6, y + 5 + k * LH, s));
      L(X0, y + h, X3, y + h); [X0, X1, X2, X3].forEach(x => L(x, y, x, y + h));
      y += h; date = []; r = { jam: '', teks: '' };
    } while (text.length);
  });

  let saran = wrap(d.saran || '-', X3 - X0 - 12), first = true;
  do {
    let room = Math.floor((BOTTOM - y - 24) / LH);
    if (room < 3) { newPage(); L(X0, y, X3, y); room = Math.floor((BOTTOM - y - 24) / LH); }
    const part = saran.slice(0, room);
    saran = saran.slice(room);
    const h = Math.max(5, part.length) * LH + 24;
    T(50, y + 4, first ? 'Kendala/Solusi dan Rencana Tindak Lanjut :' : 'Kendala/Solusi dan Rencana Tindak Lanjut (lanjutan) :', 1);
    part.forEach((s, k) => T(50, y + 18 + k * LH, s));
    L(X0, y + h, X3, y + h); L(X0, y, X0, y + h); L(X3, y, X3, y + h);
    y += h; first = false;
  } while (saran.length);

  imgs.forEach((im, i) => {
    if (i % 2 === 0) { newPage(); T(43, 40, 'Dokumentasi', 1); }
    const top = i % 2 === 0 ? 60 : 404, x = (PW - 247.5) / 2;
    C.push('q 247.5 0 0 330 ' + f(x) + ' ' + f(PH - top - 330) + ' cm /Im' + i + ' Do Q');
    C.push('0.5 w 0.6 G ' + f(x) + ' ' + f(PH - top - 330) + ' 247.5 330 re S 0 G');
    pages[pages.length - 1].im.push(i);
  });

  const parts = [], offs = [];
  let len = 0;
  const enc = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
  const push = u => { parts.push(u); len += u.length; };
  const obj = (n, body) => { offs[n] = len; push(enc(n + ' 0 obj\n')); body.forEach(x => push(typeof x === 'string' ? enc(x) : x)); push(enc('\nendobj\n')); };
  // objek: 1 katalog, 2 daftar halaman, 3-4 huruf, lalu foto, lalu (halaman, isi)
  const imN = i => 5 + i, pgN = i => 5 + imgs.length + i * 2, total = 5 + imgs.length + pages.length * 2;
  push(enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
  obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
  obj(2, ['<< /Type /Pages /Kids [' + pages.map((p, i) => pgN(i) + ' 0 R').join(' ') + '] /Count ' + pages.length + ' >>']);
  obj(3, ['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>']);
  obj(4, ['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>']);
  imgs.forEach((m, i) => obj(imN(i), ['<< /Type /XObject /Subtype /Image /Width ' + m.w + ' /Height ' + m.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + m.b.length + ' >>\nstream\n', m.b, '\nendstream']));
  pages.forEach((p, i) => {
    const xo = p.im.length ? ' /XObject << ' + p.im.map(k => '/Im' + k + ' ' + imN(k) + ' 0 R').join(' ') + ' >>' : '';
    const body = p.C.join('\n');
    obj(pgN(i), ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>' + xo + ' >> /Contents ' + (pgN(i) + 1) + ' 0 R >>']);
    obj(pgN(i) + 1, ['<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream']);
  });
  const xr = len;
  let x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
  for (let n = 1; n < total; n++) x += String(offs[n]).padStart(10, '0') + ' 00000 n \n';
  push(enc(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF'));
  const o = new Uint8Array(len);
  let at = 0;
  parts.forEach(u => { o.set(u, at); at += u.length; });
  return o;
}
