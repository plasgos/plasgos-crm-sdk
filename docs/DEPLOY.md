# Deploy SDK Plasgos CRM — npm · Packagist · PyPI

Panduan menerbitkan SDK ke tiga registry dari repo ini. Referensi teknis singkat ada di
[RELEASING.md](./RELEASING.md); panduan npm lengkap di [PUBLISHING_NPM.md](./PUBLISHING_NPM.md).

> **Rilis berjalan otomatis setelah push ke `main`.** Tidak ada lagi push tag manual. Versi yang sudah
> terbit di npm, PyPI, dan Packagist **tidak bisa ditimpa atau dipakai ulang** — memberi tanggal di
> CHANGELOG sama dengan menekan tombol rilis.

---

## Ringkasan

| | Node.js | PHP | Python |
|---|---|---|---|
| Registry | [npm](https://www.npmjs.com/package/plasgos-crm-sdk) | [Packagist](https://packagist.org/packages/plasgos/crm-sdk) | [PyPI](https://pypi.org/project/plasgos-crm-sdk/) |
| Nama paket | `plasgos-crm-sdk` | `plasgos/crm-sdk` | `plasgos-crm-sdk` (modul `plasgos_crm`) |
| Pasang | `npm install plasgos-crm-sdk` | `composer require plasgos/crm-sdk` | `pip install plasgos-crm-sdk` |
| Workflow | [`release-node.yml`](../.github/workflows/release-node.yml) | [`release-php.yml`](../.github/workflows/release-php.yml) | [`release-python.yml`](../.github/workflows/release-python.yml) |
| Tag yang dibuat otomatis | `node-vX.Y.Z` | `php-vX.Y.Z` (+ `vX.Y.Z` di repo mirror) | `python-vX.Y.Z` |
| Login ke registry | npm Trusted Publishing (OIDC, tanpa token) | deploy key ke repo mirror `plasgos/crm-sdk-php` | PyPI Trusted Publishing (OIDC, tanpa token) |

### Cara kerja

Setiap push ke `main` yang menyentuh sebuah paket menjalankan workflow rilis paket itu. Langkah pertama
adalah **gerbang rilis** ([`scripts/release-gate.mjs`](../scripts/release-gate.mjs)):

```
push ke main
   │
   ▼
gerbang rilis ──► CHANGELOG punya "## [X.Y.Z] - YYYY-MM-DD" untuk versi di kode?
   │                 tidak ─► selesai, tidak ada yang terbit (versi boleh "Unreleased" di main)
   │                 ya
   ├──► semua berkas versi sama?          tidak ─► run MERAH (perbaiki berkas versi)
   ├──► X.Y.Z sudah ada di registry?      ya    ─► selesai (rilis ulang tidak mungkin)
   ▼
test · lint · build · cek tipe ──► publish ──► tag otomatis node-vX.Y.Z / php-vX.Y.Z / python-vX.Y.Z
   (gagal di sini = tidak ada yang terbit)
```

Jadi:

- **Menaikkan versi saja tidak merilis.** Entri CHANGELOG yang masih `## [Unreleased]` atau tanpa
  tanggal membuat gerbang berhenti dengan hijau.
- **Rilis = memberi tanggal.** Commit yang mengubah `## [Unreleased]` menjadi `## [X.Y.Z] - YYYY-MM-DD`
  (bersama kenaikan versi) lalu masuk `main` langsung menerbitkan paket itu.
- **Aman diulang.** Versi yang sudah ada di registry dilewati; push berikutnya ke `main` tidak menerbitkan
  ulang. Bila registry tidak bisa dicek, gerbang gagal (merah) dan tidak menebak.
- **Per paket.** Node, PHP, dan Python punya gerbang sendiri. Tanggal hanya di CHANGELOG Node = hanya npm
  yang terbit.

---

## 1. Persiapan sekali

Dikerjakan sekali per registry. Butuh akses **admin** ke organisasi GitHub `plasgos` (untuk secret,
variable, environment, dan repo mirror) serta akun di masing-masing registry.

### 1.0 GitHub (semua paket)

1. **Izin tag.** Job `tag` mendorong tag rilis dengan `GITHUB_TOKEN` (izin `contents: write` diminta di
   workflow). Bila repo atau organisasi memakai **Rulesets / Tag protection** untuk pola `node-v*`,
   `php-v*`, `python-v*`, tambahkan **GitHub Actions** ke *bypass list*. Tanpa itu publish tetap berhasil,
   hanya job `tag` yang merah (lihat [§4](#4-bila-ada-masalah)).
2. **Perlindungan `main`** (disarankan): Settings → Branches/Rulesets → `main` → wajib lewat pull request
   + status check `node`, `php`, `python`, `release-gate`. Karena merge ke `main` = rilis, review di PR
   adalah tempat terakhir untuk menghentikan rilis yang salah.

### 1.1 npm

1. Login ke npmjs.com dengan akun pemilik paket (`plasgos`, 2FA aktif).
2. Paket **`plasgos-crm-sdk` → Settings → Trusted Publisher → GitHub Actions**, isi persis:

   | Field | Isi |
   |---|---|
   | Organization or user | `plasgos` |
   | Repository | `plasgos-crm-sdk` |
   | Workflow filename | `release-node.yml` |
   | Environment name | *(kosong)* |
   | Allowed actions | centang **`npm publish`** |

   Konfigurasi yang dibuat setelah 3 September 2026 bawaannya hanya mengizinkan `npm stage publish`.
   Tanpa centang `npm publish`, job gagal di langkah terakhir dengan
   `E403 … OIDC permission denied for this action`.

3. Trusted publisher yang baru dibuat **harus dipakai publish dalam 2 hari**, atau kedaluwarsa dan harus
   dibuat ulang.
4. Setelah publish pertama lewat CI berhasil: **Settings → Publishing access → Require two-factor
   authentication and disallow tokens**.

Catatan:
- Nama berkas workflow **jangan diganti**: trusted publisher terikat ke `release-node.yml`. Pemicu
  (tag → push `main`) boleh berubah tanpa mengubah pengaturan di npm.
- Tidak ada `NPM_TOKEN`. npm mencabut semua token klasik pada 9 Desember 2025.
- Trusted Publishing butuh Node ≥ 22.14 dan npm CLI ≥ 11.5.1 — workflow memakai Node 24 dan memperbarui
  npm sebelum publish. Provenance ("Built and signed on GitHub Actions") terpasang otomatis.

### 1.2 Packagist (PHP)

Packagist hanya membaca `composer.json` di **root** repo, sedangkan di sini paketnya ada di
`packages/php`. Workflow `release-php` memecah `packages/php` (beserta riwayatnya) ke repo mirror
`plasgos/crm-sdk-php`, dan repo mirror itulah yang terdaftar di Packagist.

1. **Repo mirror.** GitHub → New repository → owner `plasgos`, nama `crm-sdk-php`, **Public**,
   **tanpa** README / .gitignore / license (harus benar-benar kosong; push pertama dari workflow ditolak
   bila sudah ada commit).

2. **Deploy key.** Di laptop, di folder sementara (jangan di dalam repo):

   ```bash
   mkdir -p ~/kunci-sementara && cd ~/kunci-sementara
   ssh-keygen -t ed25519 -f crm-sdk-php-deploy -N "" -C "release-php"
   cat crm-sdk-php-deploy.pub   # kunci publik
   cat crm-sdk-php-deploy       # kunci privat (BEGIN … END)
   ```

   | Isi | Dipasang di |
   |---|---|
   | `crm-sdk-php-deploy.pub` | repo `plasgos/crm-sdk-php` → Settings → **Deploy keys** → Add, judul `release-php`, centang **Allow write access** |
   | `crm-sdk-php-deploy` (seluruh teks) | repo `plasgos/plasgos-crm-sdk` → Settings → Secrets and variables → Actions → **Secrets** → `PHP_MIRROR_DEPLOY_KEY` |

   Lalu di halaman yang sama, tab **Variables** → `PHP_MIRROR_REPO` = `plasgos/crm-sdk-php`.
   Hapus kunci dari laptop: `cd ~ && rm -rf ~/kunci-sementara`.

3. **Rilis PHP pertama** (lihat [§2](#2-rilis-versi-baru)) supaya mirror berisi `composer.json` dan tag `vX.Y.Z`.
   Variable `PHP_MIRROR_REPO` juga dipakai gerbang rilis untuk mengecek apakah tag `vX.Y.Z` sudah ada di
   mirror; tanpa variable ini gerbang PHP selalu merah.

4. **Daftarkan di Packagist** (setelah langkah 3): packagist.org → **Submit** →
   `https://github.com/plasgos/crm-sdk-php` → Check → Submit. Nama `plasgos/crm-sdk` dibaca dari
   `composer.json`, versi dari tag mirror.

5. **Update otomatis** — tanpa ini rilis berikutnya tidak muncul di Packagist sampai tombol *Update*
   diklik manual. Pilih salah satu:
   - Packagist → Profile → Settings → **Connect GitHub**, izinkan akses ke organisasi `plasgos`
     (admin organisasi mungkin perlu menyetujui aplikasi Packagist).
   - Webhook manual di repo `plasgos/crm-sdk-php` → Settings → Webhooks → Add:
     Payload URL `https://packagist.org/api/github?username=<username-packagist>`, content type
     `application/json`, Secret = API Token Packagist (Profile → Show API Token), event *Just the push
     event*.

   Peringatan *"This package is not auto-updated"* di halaman paket Packagist hilang bila sudah benar.

6. *(Opsional)* Secret `PACKAGIST_USERNAME` + `PACKAGIST_TOKEN` di `plasgos/plasgos-crm-sdk` agar
   workflow meminta Packagist memperbarui seketika. Pasang **hanya setelah** paket terdaftar — sebelum
   itu step tersebut gagal dan job ikut merah.

**Jangan pernah commit langsung ke repo mirror**: setiap rilis menimpa `main` di sana dengan hasil
pemecahan dari monorepo.

### 1.3 PyPI

1. Akun di pypi.org dengan **2FA** aktif (wajib di PyPI).
2. **Pending publisher** (selama proyek belum ada di PyPI): Account → **Publishing** → *Add a new
   pending publisher* → tab GitHub, isi persis:

   | Field | Isi |
   |---|---|
   | PyPI Project Name | `plasgos-crm-sdk` |
   | Owner | `plasgos` |
   | Repository name | `plasgos-crm-sdk` |
   | Workflow name | `release-python.yml` |
   | Environment name | `pypi` |

   Pending publisher belum mengunci nama — lakukan rilis pertama tidak lama setelahnya. Setelah rilis
   pertama ia otomatis menjadi trusted publisher proyek.

3. **Environment GitHub `pypi`**: repo `plasgos/plasgos-crm-sdk` → Settings → Environments → New
   environment `pypi`:
   - **Deployment branches and tags** → Selected branches and tags → Add rule → Ref type **Branch**,
     pola `main`. Wajib: PyPI mencocokkan nama workflow dan environment saja, bukan branch — tanpa aturan
     ini, workflow yang diubah di branch lain bisa ikut mengunggah.
   - **Bila environment `pypi` sudah ada dari cara lama** (aturan Tag `python-v*`): hapus aturan tag itu
     dan ganti dengan Branch `main`. Selama aturan lama masih ada, job `publish` Python menunggu dan
     akhirnya gagal karena rilis kini berjalan dari branch `main`, bukan dari tag.
   - **Required reviewers** *(disarankan bila lebih dari satu orang punya akses write)*: publish menunggu
     persetujuan. Bila hanya satu reviewer, jangan centang *Prevent self-review*. Tanpa reviewer, merge ke `main` dengan
     CHANGELOG bertanggal = langsung terbit.

---

## 2. Rilis versi baru

### 2.1 Siapkan (boleh jauh sebelum rilis)

Kerjakan perubahan seperti biasa lewat PR ke `main`. Selama CHANGELOG masih `## [Unreleased]`, tidak ada
yang terbit, walau versi di kode sudah dinaikkan.

Checklist sebelum memberi tanggal:

- [ ] Endpoint api-crm yang dipakai metode baru **sudah live di produksi** (SDK jangan mendahului API).
- [ ] `openapi/openapi-v3.json` (salinan dari api-crm) dan `docs/SDK_SPEC.md` mencerminkan perubahan;
      `node scripts/generate-types.mjs` sudah dijalankan.
- [ ] Ketiga suite test hijau di CI.
- [ ] `docs/vectors.json` / `docs/vectors-v3.json` tidak berubah (atau sengaja diganti dan semua suite
      ikut diperbarui).
- [ ] README diperbarui untuk metode baru.

**Penomoran.** Semver. Ketiga paket menyamakan `MAJOR.MINOR` selama melacak kontrak API yang sama;
`PATCH` boleh berbeda per paket. Perubahan yang merusak = major baru.

### 2.2 Rilis: naikkan versi + beri tanggal, satu commit per paket atau sekaligus

Buat branch `release/sdk-X.Y.Z`, ubah berkas di bawah, buka PR ke `main`, merge. Merge itulah rilisnya.

**Node → npm** (gerbang menolak bila keempat nilai berbeda):

| Berkas | Isi |
|---|---|
| `packages/node/package.json` | `"version": "X.Y.Z"` |
| `packages/node/package-lock.json` | `"version": "X.Y.Z"` di akar dan di `packages[""]` |
| `packages/node/src/version.ts` | `export const SDK_VERSION = "X.Y.Z";` |
| `packages/node/CHANGELOG.md` | `## [Unreleased]` → `## [X.Y.Z] - YYYY-MM-DD` |

Cara cepat untuk dua berkas pertama: `cd packages/node && npm version X.Y.Z --no-git-tag-version`.

**PHP → Packagist** (Packagist membaca versi dari tag mirror, bukan `composer.json` — jangan tambahkan
field `version` di sana):

| Berkas | Isi |
|---|---|
| `packages/php/src/Http/Transport.php` | `public const VERSION = 'X.Y.Z';` |
| `packages/php/tests/ClientTest.php` | User-Agent `plasgos-crm-sdk-php/X\.Y\.Z` (test mengunci versi; lupa = job verify merah) |
| `packages/php/CHANGELOG.md` | `## [Unreleased]` → `## [X.Y.Z] - YYYY-MM-DD` |

**Python → PyPI**:

| Berkas | Isi |
|---|---|
| `packages/python/pyproject.toml` | `version = "X.Y.Z"` |
| `packages/python/src/plasgos_crm/_version.py` | `__version__ = "X.Y.Z"` |
| `packages/python/tests/test_v3_client.py` | User-Agent `plasgos-crm-sdk-python/X.Y.Z` (test mengunci versi; lupa = job build merah) |
| `packages/python/CHANGELOG.md` | `## [Unreleased]` → `## [X.Y.Z] - YYYY-MM-DD` |

Cek gerbang di laptop sebelum push (membaca berkas lokal, menanyai registry):

```bash
node scripts/release-gate.mjs node
node scripts/release-gate.mjs python
PHP_MIRROR_REPO=plasgos/crm-sdk-php node scripts/release-gate.mjs php
# contoh keluaran: "[node] releasing 2.2.0 (CHANGELOG 2026-12-30)"
```

Uji lokal tambahan (opsional): `cd packages/node && npm ci && npm test && npm run build && npm publish --dry-run`;
`cd packages/python && python -m build && twine check --strict dist/*`.

### 2.3 Yang terjadi setelah merge

Buka tab **Actions**. Untuk setiap paket yang berubah ada satu run `release-node` / `release-php` /
`release-python`:

| Job | Isi |
|---|---|
| `gate` | test script gerbang, lalu keputusan rilis (lihat ringkasan run: "releasing X.Y.Z" atau alasan dilewati) |
| `publish` / `build`+`publish` / `verify`+`mirror` | test, lint, build, cek tipe, cek versi hasil build = versi gerbang, lalu publish |
| `tag` | dorong tag `node-vX.Y.Z` / `python-vX.Y.Z` / `php-vX.Y.Z` ke commit yang dirilis |

- **Python dengan Required reviewers:** run berhenti di `publish` → **Review deployments** → centang
  `pypi` → **Approve and deploy**.
- **Menjalankan ulang secara manual:** Actions → workflow → **Run workflow** (branch `main`). Gerbang
  tetap memutuskan; versi yang sudah terbit dilewati.

### 2.4 Jangan

- Jangan push tag rilis manual. Tag kini hanya penanda yang dibuat workflow; push tag tidak memicu apa pun.
- Jangan memberi tanggal di CHANGELOG di branch yang akan di-merge sebelum API-nya live.
- Jangan mengganti nama berkas `release-*.yml` (trusted publisher npm dan PyPI terikat ke nama itu).

---

## 3. Verifikasi setelah rilis

Tag `node-vX.Y.Z` / `php-vX.Y.Z` / `python-vX.Y.Z` muncul di repo setelah job `tag` selesai.

```bash
npm view plasgos-crm-sdk version                       # X.Y.Z
composer show -a plasgos/crm-sdk | grep versions       # memuat vX.Y.Z
pip index versions plasgos-crm-sdk                     # memuat X.Y.Z
```

Uji pasang di folder/venv kosong:

```bash
mkdir /tmp/cek-node && cd /tmp/cek-node && npm init -y >/dev/null && npm install plasgos-crm-sdk@X.Y.Z
mkdir /tmp/cek-php && cd /tmp/cek-php && composer require plasgos/crm-sdk:X.Y.Z
python3 -m venv /tmp/cek-py && /tmp/cek-py/bin/pip install plasgos-crm-sdk==X.Y.Z \
  && /tmp/cek-py/bin/python -c "import plasgos_crm; print(plasgos_crm.__version__)"
```

Halaman npm menampilkan lencana provenance; halaman Packagist tanpa peringatan "not auto-updated".

---

## 4. Bila ada masalah

### Gerbang merah atau test gagal sebelum publish

Tidak ada yang terbit, jadi nomor versi yang sama masih boleh dipakai. Perbaiki lewat PR ke `main`; merge
berikutnya menjalankan gerbang lagi.

### Publish berhasil tetapi job `tag` merah

Paket sudah terbit; hanya tag penanda yang belum ada. Penyebab paling umum: ruleset tag tidak mengizinkan
GitHub Actions ([§1.0](#10-github-semua-paket)). Perbaiki izinnya, lalu buka run itu → **Re-run failed
jobs** (hanya job `tag` yang diulang, publish tidak terulang).

### PHP: mirror sudah menerima `vX.Y.Z` tetapi run gagal sesudahnya

Gerbang menganggap versi itu sudah terbit. Bila isinya salah, naikkan versi patch.

### Versi yang sudah terbit ternyata bermasalah

Versi terbit tidak bisa ditimpa. Terbitkan perbaikan sebagai **versi patch baru**, lalu tandai versi
yang buruk:

| Registry | Cara menandai |
|---|---|
| npm | `npm deprecate plasgos-crm-sdk@X.Y.Z "Pakai X.Y.Z+1: <alasan>"` (login akun pemilik) |
| PyPI | pypi.org → proyek → Manage → Releases → versi → Options → **Yank** (pip berhenti memilihnya kecuali diminta persis) |
| Packagist | terbitkan patch baru; jangan menghapus atau memindah tag di mirror |

### Pesan galat yang umum

| Registry | Pesan | Penyebab / perbaikan |
|---|---|---|
| semua | `CHANGELOG dates X.Y.Z but versions disagree: …` | salah satu berkas versi belum dinaikkan — pesan menyebut berkasnya |
| semua | `Registry check … returned HTTP 5xx` / galat jaringan | registry sedang bermasalah; jalankan ulang run nanti (Run workflow / Re-run) |
| semua | `dist SDK_VERSION … != …` / `Gate version … does not match …` | hasil build berbeda dari berkas sumber (mis. lockfile lama) — jalankan build lokal, cek berkas versi |
| semua | job `tag` merah `Permission denied` / `refusing to allow` | ruleset tag — tambahkan GitHub Actions ke bypass list ([§1.0](#10-github-semua-paket)), Re-run failed jobs |
| npm | `ENEEDAUTH` / `404` saat publish | trusted publisher belum dibuat atau kedaluwarsa (2 hari), atau isiannya tidak persis `plasgos` / `plasgos-crm-sdk` / `release-node.yml` |
| npm | `E403 … OIDC permission denied for this action` | trusted publisher belum mencentang `npm publish` ([§1.1](#11-npm)) |
| npm | `You cannot publish over the previously published versions` | versi sudah ada di npm — naikkan versi (seharusnya sudah dicegah gerbang) |
| PHP | `PHP_MIRROR_REPO is not set` (gerbang) / `PHP_MIRROR_DEPLOY_KEY / PHP_MIRROR_REPO not configured` (mirror) | variable atau secret belum dipasang ([§1.2](#12-packagist-php) langkah 2) |
| PHP | `Permission denied (publickey)` / `… marked as read only` | deploy key tidak terpasang di repo mirror atau *Allow write access* tidak dicentang |
| PHP | push ke mirror ditolak `non-fast-forward` | repo mirror pernah di-commit manual — kosongkan lagi atau timpa `main` mirror dari hasil split |
| PHP | step "Ask Packagist to update now" gagal | secret Packagist dipasang sebelum paket terdaftar, atau token salah |
| PyPI | `invalid-publisher: valid token, but no corresponding publisher` | isian pending/trusted publisher tidak persis (nama workflow, environment `pypi`) |
| PyPI | `Non-user identities cannot create new projects` | pending publisher belum dibuat atau untuk nama proyek lain |
| PyPI | job publish menunggu lalu gagal / tidak pernah mulai | environment `pypi` masih memakai aturan Tag `python-v*` — ganti ke Branch `main` ([§1.3](#13-pypi)) |
| PyPI | `File already exists` | versi sudah pernah diunggah — naikkan versi |
