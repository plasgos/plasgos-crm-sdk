# 14. Broadcast email

Kirim email massal dari **kotak masuk email yang tersambung** di Plasgos CRM (Gmail, Microsoft 365, atau domain
sendiri yang terverifikasi) ke grup, label, segmen, kontak pilihan, atau semua kontak. Berbeda dengan
[Broadcast](./08-broadcast.md) (template WhatsApp resmi), broadcast email dibuat sebagai **draf** lebih dulu, lalu
diuji, lalu dikirim atau dijadwalkan.

- Resource: `emailBroadcasts` (Node / PHP), `email_broadcasts` (Python; tersedia juga di `AsyncClient`).
- Scope: membaca = `broadcasts:read`; membuat, mengubah, mengirim, menjeda, membatalkan, dan mengelola daftar
  berhenti langganan = `broadcasts:write`.
- Paket: fitur `broadcast.send`. Paket tanpa fitur ini → `list` mengembalikan daftar kosong dengan
  `meta.entitled = false`; aksi tulis → `PlanError` `email_broadcast_not_entitled` (403).

Alur: **pilih pengirim → buat draf → kirim uji → kirim / jadwalkan → pantau**.

## Pilih kotak masuk pengirim

```ts
const senders = await client.emailBroadcasts.senders();
const sender = senders.data.find((s) => s.eligible);   // endpoint_id "mbx_…", reason/reason_message bila tak bisa dipakai, limits harian/menit
```

```php
$senders = $client->emailBroadcasts->senders();
```

```python
senders = client.email_broadcasts.senders()
```

`endpoint_id` sama dengan yang tampil di `client.endpoints.list()`. Batas kirim mengikuti jenis kotak masuk
(Gmail pribadi, Google Workspace, Microsoft 365, domain sendiri). Pengiriman diatur otomatis agar tidak melewatinya.

## Buat draf

| Field | Isi |
|---|---|
| `name` | **wajib**, maks. 120 karakter (nama internal, tidak terlihat penerima) |
| `endpoint_id` | kotak masuk pengirim (`mbx_…`) |
| `subject` | subjek, satu baris, maks. 200 karakter |
| `preheader` | teks pratinjau di kotak masuk, satu baris, maks. 150 karakter |
| `body` | isi dalam **Markdown** (sama dengan pesan email biasa), maks. 64 KB. HTML ditampilkan sebagai teks, tidak dirender |
| `audience` | `{ type, ids, segment_id, exclude_group_ids }` — lihat tabel audiens |
| `tracking` | `{ opens, clicks }` — pelacakan buka & klik, **aktif bawaan**; kirim `false` untuk mematikan |

Personalisasi di subjek, preheader, dan isi: `{{first_name}}`, `{{name}}`, `{{email}}`, `{{phone_number}}`,
`{{company}}`. Tambahkan nilai cadangan bila data kontak kosong: `{{first_name | "Kak"}}`. Kunci yang tidak dikenal
ditolak saat mengirim.

| `audience.type` | Isi |
|---|---|
| `groups` | `ids` = id grup kontak (maks. 20) |
| `labels` | `ids` = id label (maks. 20) |
| `segment` | `segment_id` = id segmen dinamis |
| `contacts` | `ids` = id kontak (maks. 1000) |
| `all` | semua kontak |

`exclude_group_ids` (maks. 20) mengecualikan anggota grup tertentu. Satu broadcast maksimal 50.000 penerima.

```ts
const draft = await client.emailBroadcasts.create({
  name: "Promo Desember",
  endpoint_id: "mbx_7c2e41d09a8b3f5e6d1c0a91",
  subject: "Diskon akhir tahun untuk {{first_name | \"Kakak\"}}",
  preheader: "Hanya sampai 31 Desember",
  body: "Halo {{first_name | \"Kak\"}},\n\nDiskon **20%** untuk semua produk. Lihat [katalog](https://toko.contoh.id/katalog).",
  audience: { type: "groups", ids: ["66f1a2b3c4d5e6f708192a3b"], exclude_group_ids: [] },
}, "promo-desember-2026");
console.log(draft.data.id, draft.data.status);   // "draft"
```

```php
$draft = $client->emailBroadcasts->create([
    'name' => 'Promo Desember',
    'endpoint_id' => 'mbx_7c2e41d09a8b3f5e6d1c0a91',
    'subject' => 'Diskon akhir tahun untuk {{first_name | "Kakak"}}',
    'body' => "Halo {{first_name | \"Kak\"}},\n\nDiskon **20%** untuk semua produk.",
    'audience' => ['type' => 'labels', 'ids' => ['66f1a2b3c4d5e6f708192a3c']],
    'tracking' => ['opens' => true, 'clicks' => false],
], 'promo-desember-2026');
```

```python
draft = client.email_broadcasts.create({
    "name": "Promo Desember",
    "endpoint_id": "mbx_7c2e41d09a8b3f5e6d1c0a91",
    "subject": 'Diskon akhir tahun untuk {{first_name | "Kakak"}}',
    "body": 'Halo {{first_name | "Kak"}},\n\nDiskon **20%** untuk semua produk.',
    "audience": {"type": "all"},
}, idempotency_key="promo-desember-2026")
```

Draf dan broadcast terjadwal bisa diubah dengan `update(id, changes)` (hanya field yang dikirim yang berubah) dan
draf bisa dihapus dengan `delete(id)`. Status lain → `ConflictError` `email_broadcast_not_editable`.

Perkirakan jumlah penerima sebelum mengirim. Angkanya dihitung **sebelum** penyaringan; kontak tanpa email, ganda,
atau berhenti berlangganan dilewati saat dikirim.

```ts
const estimate = await client.emailBroadcasts.estimateAudience({ type: "groups", ids: ["66f1a2b3c4d5e6f708192a3b"] });
console.log(estimate.data.estimated_total, estimate.data.max_recipients);
```

```python
estimate = client.email_broadcasts.estimate_audience({"type": "all"})
```

## Kirim uji

Kirim draf apa adanya ke 1–5 alamat (dengan contoh data sisipan) sebelum mengirim ke audiens. Kiriman uji **tidak**
memotong kuota harian.

```ts
const test = await client.emailBroadcasts.sendTest(draft.data.id, ["tim@toko.contoh.id"]);
```

```php
$client->emailBroadcasts->sendTest($broadcastId, ['tim@toko.contoh.id']);
```

```python
client.email_broadcasts.send_test(broadcast_id, ["tim@toko.contoh.id"])
```

Gagal dikirim oleh penyedia email → `ChannelError` `email_broadcast_test_failed` (502).

## Kirim atau jadwalkan

```ts
await client.emailBroadcasts.send(id, {}, "promo-desember-kirim");                                              // sekarang
await client.emailBroadcasts.send(id, { scheduled_at: "2026-12-10T09:00:00+07:00" }, "promo-desember-jadwal"); // terjadwal
```

```php
$client->emailBroadcasts->send($broadcastId, ['scheduled_at' => '2026-12-10T09:00:00+07:00'], 'promo-desember-jadwal');
```

```python
client.email_broadcasts.send(broadcast_id, {"scheduled_at": "2026-12-10T09:00:00+07:00"}, "promo-desember-jadwal")
```

Jawaban **202**: penerima dibekukan dan email dikirim bertahap di latar belakang. Sebelum mengirim, CRM memeriksa
kelengkapan draf, kelayakan pengirim, audiens, dan kuota harian penerima paket.

Galat khas:

| Kode | Status | Arti |
|---|---|---|
| `email_broadcast_incomplete` | 422 | draf belum lengkap (pengirim, subjek, isi, atau audiens kosong) |
| `email_broadcast_sender_not_found` / `email_broadcast_sender_not_eligible` | 404 / 422 | kotak masuk hilang atau belum bisa mengirim (`details`) |
| `email_broadcast_audience_empty` / `email_broadcast_audience_too_large` | 422 | tidak ada penerima / lebih dari 50.000 |
| `email_broadcast_schedule_invalid` | 422 | `scheduled_at` sudah lewat atau lebih dari 90 hari ke depan |
| `email_broadcast_daily_limit_reached` | 429 | kuota harian penerima paket habis — **tidak** dicoba ulang otomatis |
| `email_broadcast_invalid_transition` | 409 | aksi tidak berlaku untuk status saat ini (mis. mengirim ulang) |

## Pantau, jeda, batalkan

```ts
const b = await client.emailBroadcasts.get(id);
console.log(b.data.status, b.data.stats);   // total, sent, delivered, bounced, opened, clicked, unsubscribed, open_rate, …

for await (const r of (await client.emailBroadcasts.recipients(id, { status: "bounced" })).autoPaging()) {
  console.log(r.email, r.status, r.skip_reason);
}

await client.emailBroadcasts.pause(id);       // sending → paused
await client.emailBroadcasts.resume(id);      // paused → sending
await client.emailBroadcasts.cancel(id);      // penerima yang belum terkirim dilewati
await client.emailBroadcasts.unschedule(id);  // scheduled → draft
```

```php
$b = $client->emailBroadcasts->get($broadcastId);
$client->emailBroadcasts->pause($broadcastId);
```

```python
b = client.email_broadcasts.get(broadcast_id)
for r in client.email_broadcasts.recipients(broadcast_id, status="skipped").auto_paging():
    print(r["email"], r["skip_reason"])
```

`status` broadcast: `draft`, `scheduled`, `sending`, `paused`, `completed`, `cancelled`, `failed`. CRM bisa
menjeda sendiri bila tingkat pantulan atau aduan spam terlalu tinggi (lihat `status_reason`).

`status` penerima: `pending`, `sending`, `sent`, `delivered`, `bounced`, `complained`, `failed`, `skipped`.
Alasan `skipped`: `no_email`, `invalid_email`, `duplicate`, `not_contactable`, `blocked`, `unsubscribed`,
`excluded`, `cancelled`.

Selesainya broadcast dikirim lewat webhook `email.broadcast.completed` (data = bentuk `get`), dan setiap penerima yang
berhenti berlangganan lewat `email.broadcast.unsubscribed` (tanpa alamat email; ambil kontaknya lewat
`contacts.get(contact_id)`). Lihat [Webhook](./10-webhook.md).

## Daftar berhenti langganan

Setiap email broadcast membawa tautan berhenti langganan (wajib menurut aturan Gmail/Yahoo untuk pengirim massal).
Alamat yang berhenti berlangganan, mengadukan spam, atau ditambahkan manual tidak akan menerima broadcast email lagi
(email 1:1 tetap bisa).

```ts
const list = await client.emailBroadcasts.suppressions({ search: "contoh.id" });
const added = await client.emailBroadcasts.suppress("tidak-mau@contoh.id");   // 201 baru, 200 sudah ada
await client.emailBroadcasts.unsuppress(added.data.id);                        // hanya atas permintaan pemilik alamat
```

```php
$client->emailBroadcasts->suppress('tidak-mau@contoh.id');
```

```python
client.email_broadcasts.suppress("tidak-mau@contoh.id")
```
