require('./lib/env');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cookieSession = require('cookie-session');
const { migrate } = require('./migrate');
const { loadUser, checkCsrf } = require('./lib/auth');
const brands = require('./config/brands');
const { departments } = require('./config/departments');

function createApp() {
  const app = express();
  const prod = process.env.NODE_ENV === 'production';

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));
  app.set('trust proxy', 1);

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
      },
    },
  }));
  app.use(express.urlencoded({ extended: false, limit: '50kb' }));
  app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: prod ? '1d' : 0 }));

  const secret = process.env.SESSION_SECRET;
  if (prod && (!secret || secret.length < 32)) {
    throw new Error('SESSION_SECRET wajib diisi (minimal 32 karakter).');
  }
  app.use(cookieSession({
    name: 'zupa',
    keys: [secret || 'dev-only-secret-ganti-di-production-123456'],
    maxAge: 12 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: 'lax',
    secure: prod,
  }));

  app.use(loadUser);
  app.use(require('./routes/onboarding').gate);

  // Menu Tutorial & SOP hanya muncul untuk departemen yang punya SOP (dan direksi).

  app.use((req, res, next) => {

    const { sections, canOpen } = require('./lib/sop');

    const { canOpenDept } = require('./lib/auth');

    res.locals.hasSop = !!req.user && Object.keys(sections).some((k) => canOpen(req.user, k, canOpenDept));

    next();

  });
  app.use(checkCsrf);
  app.use((req, res, next) => {
    res.locals.departments = departments;
    res.locals.path = req.path;
    next();
  });

  app.get('/', (req, res) => res.render('home', { brands }));
  app.use(require('./routes/auth'));
  app.use(require('./routes/financehr'));
  app.use(require('./routes/ops').router);
  app.use(require('./routes/sales'));
  app.use(require('./routes/sop'));
  app.use(require('./routes/marketing').router);
  app.use(require('./routes/dept').router);
  app.use(require('./routes/onboarding').router);
  app.use(require('./routes/akun'));
  app.use(require('./routes/rekap').router);
  app.use(require('./routes/direksi'));
  app.get('/health', (req, res) => res.json({ ok: true }));

  app.use((req, res) => res.status(404).render('error', { title: 'Halaman tidak ditemukan', message: 'Cek lagi alamatnya.' }));
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).render('error', { title: 'Terjadi kesalahan', message: 'Coba lagi beberapa saat lagi.' });
  });
  return app;
}

async function start() {
  await migrate();
  const app = createApp();
  const port = process.env.PORT || 3000;
  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      console.log(`Zupa ekosistem jalan di port ${port}`);
      resolve(server);
    });
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { createApp, start };
