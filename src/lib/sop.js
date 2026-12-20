// Tutorial & SOP: file Markdown di folder content/sop/<departemen>/.
// Nama file "NN-slug.md" menentukan urutan bab. Baris "title:" di bagian atas = judul bab.
// Gambar ada di content/sop/<departemen>/img/ dan hanya bisa dibuka setelah login.
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const ROOT = path.join(__dirname, '..', '..', 'content', 'sop');

// Daftar folder SOP. Tambahkan departemen lain di sini saat SOP-nya sudah ada.
const sections = {
  umum: { name: 'Umum', intro: 'Untuk semua karyawan: software yang dipakai di Zupa.', everyone: true },
  operasional: { name: 'SOP Operasional', intro: 'Tutorial dan SOP tim Operasional: purchasing, merchandising, stok, gudang, Accurate, Desty, packing.' },
  hrd: { name: 'SOP HRD', intro: 'Panduan serah terima HR & GA: rekrutmen, onboarding, kontrak, absensi & payroll, benefit, offboarding, General Affairs, host live.' },
  finance_ga: { name: 'Finance & Accounting', intro: 'SOP Finance & Accounting (ISO 9001:2015) dan panduan Accurate Online: checklist, approval, kas & bank, penjualan, pembelian, HPP, aset, pajak.' },
};

const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'bagian';
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function loadSection(key) {
  const dir = path.join(ROOT, key);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => /^\d+-.+\.md$/.test(f))
    .sort()
    .map((file) => {
      const raw = fs.readFileSync(path.join(dir, file), 'utf8');
      const fm = raw.match(/^---\n([\s\S]*?)\n---\n/);
      const title = fm && (fm[1].match(/^title:\s*(.+)$/m) || [])[1];
      const body = fm ? raw.slice(fm[0].length) : raw;
      const slug = file.replace(/^\d+-/, '').replace(/\.md$/, '');
      // Subjudul untuk daftar isi + id anchor.
      const toc = [];
      const seen = {};
      const renderer = new marked.Renderer();
      renderer.heading = function ({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        let id = slugify(text);
        seen[id] = (seen[id] || 0) + 1;
        if (seen[id] > 1) id += '-' + seen[id];
        if (depth <= 3) toc.push({ id, text: text.replace(/<[^>]+>/g, '') });
        return `<h${depth} id="${id}">${text}</h${depth}>\n`;
      };
      renderer.link = function ({ href, title: t, tokens }) {
        const text = this.parser.parseInline(tokens);
        const ext = /^https?:/.test(href);
        return `<a href="${escapeHtml(href)}"${t ? ` title="${escapeHtml(t)}"` : ''}${ext ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
      };
      let html = marked.parse(body, { renderer, gfm: true, breaks: false });
      // Tabel: beri label kolom di tiap sel supaya di HP bisa tampil sebagai kartu.
      html = html.replace(/<table>([\s\S]*?)<\/table>/g, (t, inner) => {
        const heads = [...inner.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/"/g, '').trim());
        let row = inner.replace(/<tr>([\s\S]*?)<\/tr>/g, (r, cells) => {
          let i = 0;
          return '<tr>' + cells.replace(/<td([^>]*)>/g, (m0, attrs) => `<td${attrs} data-label="${heads[i++] || ''}">`) + '</tr>';
        });
        return `<div class="table-wrap"><table class="sop-table">${row}</table></div>`;
      });
      // Gambar lewat route yang butuh login.
      html = html.replace(/src="img\/([A-Za-z0-9._-]+)"/g, `src="/sop/${key}/img/$1"`);
      const text = body.replace(/<[^>]+>/g, ' ').replace(/[#*>\[\]()]/g, ' ').replace(/\s+/g, ' ').toLowerCase();
      return { file, slug, title: title || slug, html, toc, text };
    });
}

let cache = null;
function all() {
  if (!cache || process.env.NODE_ENV !== 'production') {
    cache = Object.fromEntries(Object.keys(sections).map((k) => [k, loadSection(k)]));
  }
  return cache;
}

function search(q) {
  const term = String(q || '').trim().toLowerCase();
  if (term.length < 2) return [];
  const out = [];
  for (const [key, chapters] of Object.entries(all())) {
    for (const c of chapters) {
      const i = c.text.indexOf(term);
      if (i === -1 && !c.title.toLowerCase().includes(term)) continue;
      const start = Math.max(0, i - 60);
      out.push({ key, section: sections[key].name, slug: c.slug, title: c.title, snippet: i === -1 ? '' : (start ? '…' : '') + c.text.slice(start, i + term.length + 90) + '…' });
    }
  }
  return out;
}

// Boleh dibuka: bagian 'everyone' untuk semua yang login; bagian departemen untuk departemennya + direksi.
const canOpen = (user, key, canOpenDept) => !!sections[key] && (sections[key].everyone || canOpenDept(user, key));

module.exports = { sections, all, search, ROOT, canOpen };
