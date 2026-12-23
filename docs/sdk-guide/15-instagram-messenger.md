# 15. Instagram & Messenger

Hubungkan akun Instagram atau Halaman Facebook pengguna **dari produk Anda sendiri**, balas DM-nya, dan kirim DM
otomatis ke orang yang berkomentar di Instagram. Tersedia mulai SDK 2.3.0.

- Resource: `channels`, `endpoints`, `messages`, `commentRules` (Python `comment_rules`; semuanya tersedia juga di
  `AsyncClient`).
- Scope: menghubungkan & memutus = `channels:write`; daftar akun & post = `channels:read`; aturan komentar =
  `automations:read` / `automations:write`; riwayat = `messages:read`; membalas = `messages:write`.
- Server yang belum memuat fitur ini menjawab `NotFoundError` `route_not_found`.

Alur: **hubungkan akun → simpan `endpoint_id` → terima webhook & balas pesan → buat aturan komentar**.

## Hubungkan akun

```ts
const connect = await client.channels.connect({
  flow: "instagram",                                   // atau "messenger"
  return_url: "https://app.example/instagram/selesai?attempt=a1",
}, "connect-a1");
res.redirect(connect.data.authorize_url);
```

```php
$connect = $client->channels->connect([
    'flow' => 'instagram',
    'return_url' => 'https://app.example/instagram/selesai?attempt=a1',
], 'connect-a1');
header('Location: ' . $connect->data['authorize_url']);
```

```python
connect = client.channels.connect(
    {"flow": "instagram", "return_url": "https://app.example/instagram/selesai?attempt=a1"},
    idempotency_key="connect-a1",
)
return redirect(connect.data["authorize_url"])
```

- Buka `authorize_url` sebagai **halaman penuh**. Halaman izin Meta tidak bisa dimuat di dalam iframe.
- Selesaikan sebelum `state_expires_at`. Lewat dari itu, panggil `connect` lagi.
- Origin `return_url` harus sudah didaftarkan untuk kunci Anda; bila belum → `BadRequestError`
  `return_url_not_allowed`. Hubungi Plasgos untuk mendaftarkannya.
- Channel di luar paket → `PlanError` `not_entitled`.
- Halaman izin menampilkan nama **Plasgos CRM**. Akun Instagram harus bertipe Bisnis atau Kreator.

Setelah selesai, pengguna kembali ke `return_url` dengan tambahan query berikut:

| Query | Arti | Langkah berikutnya |
|---|---|---|
| `meta_connected=1&endpoint_id=…` | terhubung | simpan `endpoint_id` |
| `meta_connected=1&meta_pending=select_account&accounts=<n>` | ada beberapa akun | minta pengguna memilih, lihat di bawah |
| `meta_error=…` | batal atau gagal | tampilkan pesan, tawarkan coba lagi |

Query ini datang lewat browser dan bisa diubah pengguna. Pastikan dulu akunnya lewat `endpoints.get(endpoint_id)`
sebelum menyimpannya.

### Pilih akun

Sering terjadi pada Messenger, saat pengguna mengelola lebih dari satu Halaman.

```ts
const pending = await client.channels.pendingAccounts({ flow: "messenger" });
for (const account of pending.data.accounts) console.log(account.id, account.name, account.picture_url);
const chosen = await client.channels.selectAccount({ flow: "messenger", account_id: pending.data.accounts[0].id }, "select-a1");
console.log(chosen.data.endpoint.id);
```

```php
$pending = $client->channels->pendingAccounts(['flow' => 'messenger']);
$chosen = $client->channels->selectAccount(['flow' => 'messenger', 'account_id' => $accountId], 'select-a1');
```

```python
pending = client.channels.pending_accounts(flow="messenger")
chosen = client.channels.select_account({"flow": "messenger", "account_id": account_id}, "select-a1")
```

- Tidak ada pilihan tertunda → `accounts` kosong, bukan galat.
- `account_id` di luar daftar → `ValidationError` `validation_failed`.
- Batas akun tercapai → `ConflictError` `channel_limit_reached`. Kuota paket CRM dan kuota Plaslink dihitung terpisah.
- Meta menolak → `ChannelError` `channel_provider_error`.

## Daftar akun & statusnya

Akun yang terhubung adalah titik kirim biasa:

```ts
const accounts = await client.endpoints.list({ channel: "instagram" });
for (const e of accounts) {
  const frozen = e.status_detail === "frozen";
  const canReadComments = e.scopes.includes("instagram_business_manage_comments");
  console.log(e.id, e.address, e.status, frozen, canReadComments);
}
```

```php
$accounts = $client->endpoints->list(['channel' => 'instagram']);
```

```python
accounts = client.endpoints.list(channel="instagram")
```

| Keadaan | Tanda | Yang terjadi |
|---|---|---|
| Siap | `status: "ready"` | bisa membalas dan menjalankan aturan |
| Beku | `status: "not_ready"`, `status_detail: "frozen"`, `frozen_at` terisi | langganan CRM berakhir; mengirim → `ConflictError` `channel_frozen` (tidak dicoba ulang), aturan komentar berhenti |
| Terputus | `status: "disconnected"` | hubungkan lagi lewat `connect` |

Akun beku hidup lagi tanpa dihubungkan ulang begitu langganan aktif (event `channel.unfrozen`). Bila terlalu lama beku,
akun diputus otomatis (event `channel.disconnected`, `reason: "freeze_expired"`).

`scopes` berisi izin Meta yang diberikan pengguna. Pengguna bisa mematikan sebagian izin di halaman Meta; tanpa izin
mengelola komentar, aturan komentar tidak bisa berjalan.

Kunci yang diterbitkan lewat Plaslink hanya melihat akun yang dihubungkan dari Plaslink.

## Putuskan akun

```ts
await client.endpoints.disconnect(endpointId);   // 204, data = null
```

```php
$client->endpoints->disconnect($endpointId);
```

```python
client.endpoints.disconnect(endpoint_id)
```

- Riwayat percakapan tetap ada. Event `channel.disconnected` dikirim dengan `reason: "user"`.
- Hanya untuk Instagram & Messenger; channel lain → `ValidationError` `unsupported_channel`.
- Akun yang dihubungkan dari Plaslink tidak bisa diputus dengan kunci tenant → `ConflictError` `managed_by_plaslink`.
- Akun yang dipakai CRM **dan** Plaslink sekaligus hanya dilepas dari pihak Anda: jawabannya tetap 204, **tanpa** event,
  dan akun tetap jalan untuk pihak lain.

## Balas pesan

```ts
await client.messages.send({
  endpoint_id: endpointId,
  contact: { channel: "instagram", external_id: message.customer.external_id },
  content: Content.text("Masih ada kak, siap kirim hari ini"),
}, "reply-" + message.id);
```

```php
$client->messages->send([
    'endpoint_id' => $endpointId,
    'contact' => ['channel' => 'instagram', 'external_id' => $message['customer']['external_id']],
    'content' => Content::text('Masih ada kak, siap kirim hari ini'),
], 'reply-' . $message['id']);
```

```python
client.messages.send({
    "endpoint_id": endpoint_id,
    "contact": {"channel": "instagram", "external_id": message["customer"]["external_id"]},
    "content": Content.text("Masih ada kak, siap kirim hari ini"),
}, "reply-" + message["id"])
```

Bisnis tidak bisa memulai percakapan di Instagram & Messenger. Balasan hanya bisa dikirim dalam 24 jam setelah pesan
terakhir pelanggan; di luar itu → `ConflictError` `awaiting_customer`.

`Message.customer` berisi `external_id`, `name`, `username` (selalu `null` di Messenger), dan `picture_url` (tautan dari
Meta, bisa kedaluwarsa). Nilainya `null` untuk channel lain dan di jawaban `messages.send`.

## Riwayat pesan

Baca pesan satu titik kirim, **tertua dulu**, tanpa catatan internal. Gunanya menyusul pesan yang masuk saat akun beku
atau saat webhook tidak sampai.

```ts
const page = await client.messages.list({
  endpoint_id: endpointId,             // wajib
  contact: "instagram:9876543210",     // opsional, <channel>:<external_id>
  since: "2026-12-01T00:00:00Z",       // opsional, paling lama 30 hari ke belakang
  limit: 100,                          // 1–100, bawaan 20
});
for await (const m of page.autoPaging()) await saveOnce(m.id, m);
```

```php
$page = $client->messages->list(['endpoint_id' => $endpointId, 'since' => '2026-12-01T00:00:00Z', 'limit' => 100]);
foreach ($page->autoPaging() as $m) { saveOnce($m['id'], $m); }
```

```python
for m in client.messages.list(endpoint_id=endpoint_id, since="2026-12-01T00:00:00Z", limit=100).auto_paging():
    save_once(m["id"], m)
```

- `since` lebih dari 30 hari → `ValidationError`. Kontak yang tidak dikenal → daftar kosong.
- Hasilnya `CursorPage`: simpan `nextCursor` bila ingin melanjutkan di lain waktu (lihat
  [Respons & galat](./04-respons-dan-galat.md)).
- Pesan yang sama bisa datang dari webhook dan dari riwayat. Simpan berdasarkan `id`.

## Komentar jadi DM

Aturan komentar mengirim **satu DM** ke orang yang menulis kata kunci di komentar Instagram, dan bila diisi, satu balasan
publik di bawah komentarnya. Fitur ini hanya untuk Instagram.

### Pilih post

```ts
const media = await client.endpoints.media(endpointId, { limit: 25 });
for (const post of media) console.log(post.id, post.caption, post.permalink, post.thumbnail_url);
```

```php
$media = $client->endpoints->media($endpointId, ['limit' => 25]);
```

```python
media = client.endpoints.media(endpoint_id, limit=25)
```

Terbaru dulu. Bukan akun Instagram → `ValidationError` `unsupported_channel`.

### Buat aturan

```ts
const rule = await client.commentRules.create({
  endpoint_id: endpointId,
  name: "Promo tas rajut",
  media_scope: "selected",
  media_ids: ["18000000000000001"],
  keywords: [{ keyword: "saya mau", match: "contains" }, { keyword: "info", match: "equals" }],
  dm: { text: "Hai kak, ini link yang kakak minta ya", button: { title: "Lihat produk", url: "https://toko.contoh.id/tas" } },
  public_reply: { variants: ["Sudah kami kirim lewat DM ya kak", "Cek DM ya kak"] },
  metadata: { product_id: "prd_1" },
}, "rule-promo-tas");
```

```php
$rule = $client->commentRules->create([
    'endpoint_id' => $endpointId,
    'name' => 'Promo tas rajut',
    'keywords' => [['keyword' => 'saya mau', 'match' => 'contains']],
    'dm' => ['text' => 'Hai kak, ini link yang kakak minta ya', 'button' => ['title' => 'Lihat produk', 'url' => 'https://toko.contoh.id/tas']],
    'public_reply' => ['variants' => ['Sudah kami kirim lewat DM ya kak']],
], 'rule-promo-tas');
```

```python
rule = client.comment_rules.create({
    "endpoint_id": endpoint_id,
    "name": "Promo tas rajut",
    "keywords": [{"keyword": "saya mau", "match": "contains"}],
    "dm": {"text": "Hai kak, ini link yang kakak minta ya", "button": {"title": "Lihat produk", "url": "https://toko.contoh.id/tas"}},
}, idempotency_key="rule-promo-tas")
```

| Field | Isi |
|---|---|
| `endpoint_id` | **wajib**, akun Instagram. Tidak bisa diubah; buat aturan baru untuk akun lain |
| `name` | **wajib**, 1–120 karakter, tidak terlihat pelanggan |
| `keywords` | **wajib**, 1–20 kata kunci, masing-masing maks. 100 karakter. Cukup salah satu yang cocok; huruf besar/kecil dan spasi ganda diabaikan |
| `keywords[].match` | `contains`: ada di mana pun dalam komentar ("harga" juga cocok dengan "berharga"). `equals`: seluruh komentar |
| `dm.text` | **wajib**. Tanpa tombol maks. 1000 karakter dan 1000 byte UTF-8 (emoji memakai lebih dari satu byte); dengan tombol maks. 640 karakter |
| `dm.button` | `title` maks. 20 karakter, `url` https maks. 800 karakter. Bila Instagram menolak bentuk tombol, DM dikirim sekali lagi sebagai teks + URL |
| `media_scope` | `all` (bawaan, termasuk post yang diunggah nanti) atau `selected` |
| `media_ids` | maks. 50 id dari `endpoints.media`; wajib minimal satu bila `selected`, kosong bila `all` |
| `public_reply.variants` | 0–5 variasi, masing-masing maks. 300 karakter; satu dipilih acak. Kosong = tidak membalas |
| `once_per_user_per_media` | bawaan `true`: satu DM per orang per post |
| `ignore_replies_in_thread` | bawaan `true`: komentar yang membalas komentar lain diabaikan |
| `metadata` | milik Anda, maks. 1024 byte JSON; kembali apa adanya di `instagram.comment_replied` |
| `enabled` | bawaan `true` |

Cara kerjanya:

- Instagram hanya mengizinkan satu DM per komentar, paling lambat 7 hari setelah komentar dibuat.
- Beberapa aturan cocok pada satu komentar → hanya aturan **tertua** yang berjalan.
- DM otomatis tidak membuka jendela 24 jam. Anda baru bisa membalas bebas setelah orangnya menjawab DM itu.
- Batas aturan aktif diperiksa saat aturan **menjadi aktif** (dibuat aktif atau dinyalakan lagi) → `PermissionError`
  `limit_reached`, dengan `details.used` dan `details.limit`. Fitur di luar paket → `PlanError` `not_entitled`.

### Lihat, ubah, hapus

```ts
for await (const r of (await client.commentRules.list({ endpoint_id: endpointId })).autoPaging()) console.log(r.name, r.enabled);
const { data } = await client.commentRules.get(rule.data.id);
console.log(data.stats);                                                       // matched, sent, failed, last_sent_at sejak aturan dibuat
await client.commentRules.update(rule.data.id, { enabled: false });            // matikan
await client.commentRules.update(rule.data.id, { dm: { button: null } });      // hapus tombol, teks tetap
await client.commentRules.delete(rule.data.id);                                // berhenti saat itu juga
```

```php
$rules = $client->commentRules->list(['endpoint_id' => $endpointId]);
$client->commentRules->update($ruleId, ['enabled' => false]);
$client->commentRules->update($ruleId, ['dm' => ['button' => null]]);
$client->commentRules->delete($ruleId);
```

```python
rules = client.comment_rules.list(endpoint_id=endpoint_id)
client.comment_rules.update(rule_id, {"enabled": False})
client.comment_rules.update(rule_id, {"dm": {"button": None}})
client.comment_rules.delete(rule_id)
```

`update` hanya mengubah field yang dikirim. `dm` boleh sebagian, sedangkan `keywords`, `media_ids`, `public_reply`, dan
`metadata` **diganti utuh**: kirim daftar lengkapnya, bukan tambahannya saja.

Aturan hanya terlihat oleh penerbit kunci yang membuatnya. Aturan milik penerbit lain → `NotFoundError`
`comment_rule_not_found`.

## Event

Langganan webhook dan verifikasinya sama dengan [Webhook](./10-webhook.md).

| Event | Konstanta | `data` |
|---|---|---|
| `channel.connected` | `CHANNEL_CONNECTED` | bentuk `endpoints.get` |
| `channel.disconnected` | `CHANNEL_DISCONNECTED` | `endpoint_id`, `channel`, `reason` |
| `channel.frozen` | `CHANNEL_FROZEN` | `endpoint_id`, `channel`, `frozen_at` |
| `channel.unfrozen` | `CHANNEL_UNFROZEN` | `endpoint_id`, `channel` |
| `instagram.comment_replied` | `INSTAGRAM_COMMENT_REPLIED` | `rule_id`, `endpoint_id`, `media_id`, `comment_id`, `commenter`, `message_id`, `public_reply_id`, `metadata`, `sent_at` |
| `instagram.comment_reply_failed` | `INSTAGRAM_COMMENT_REPLY_FAILED` | `rule_id`, `endpoint_id`, `media_id`, `comment_id`, `reason`, `meta_error` |

`reason` pada `channel.disconnected`: `user` (diputus tenant), `deauthorized` / `revoked` (izin dicabut di Meta),
`freeze_expired` (terlalu lama beku). Daftarnya bisa bertambah, jadi perlakukan nilai yang tidak dikenal sebagai terputus.

`reason` pada `instagram.comment_reply_failed`:

| Nilai | Arti |
|---|---|
| `window_expired` | lewat 7 hari sejak komentar dibuat |
| `quota` | batas harian habis, atau fitur di luar paket |
| `frozen` | akun beku |
| `meta_error` | Meta menolak; lihat `meta_error` |

DM yang gagal **tidak** dicoba lagi otomatis. `public_reply_id` = `null` bila balasan publik tidak diatur atau gagal; DM-nya
tetap terkirim.

## Galat

| Kode | Status | Galat (Node / Python) | Yang perlu dilakukan |
|---|---|---|---|
| `return_url_not_allowed` | 400 | `BadRequestError` | daftarkan origin `return_url` ke Plasgos |
| `not_entitled` | 403 | `PlanError` | paket belum mencakup channel atau aturan komentar |
| `limit_reached` | 403 | `PermissionError` | matikan aturan lain atau naikkan paket |
| `comment_rule_not_found` | 404 | `NotFoundError` | aturan sudah dihapus atau milik penerbit lain |
| `channel_frozen` | 409 | `ConflictError` | aktifkan lagi langganan CRM |
| `channel_limit_reached` | 409 | `ConflictError` | putuskan akun lain atau naikkan paket |
| `managed_by_plaslink` | 409 | `ConflictError` | putuskan dari Plaslink |
| `awaiting_customer` | 409 | `ConflictError` | tunggu pelanggan mengirim pesan |
| `unsupported_channel` | 422 | `ValidationError` | aksi ini tidak berlaku untuk channel tersebut |
| `channel_provider_error` | 502 | `ChannelError` | Meta menolak atau tidak bisa dihubungi; dicoba ulang otomatis, lalu dilempar |

Di PHP namanya berakhiran `Exception`. Semua galat 4xx di atas tidak dicoba ulang otomatis.
