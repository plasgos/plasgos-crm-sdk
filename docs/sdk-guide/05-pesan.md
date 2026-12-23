# 5. Pesan

Satu pintu untuk semua channel: WhatsApp resmi & tidak resmi, Instagram, Messenger. Pesan yang dikirim
lewat API muncul di inbox Plasgos CRM seperti pesan agen.

## Titik kirim & template

```ts
const endpoints = await client.endpoints.list();                       // Node
for (const e of endpoints) console.log(e.id, e.channel, e.transport, e.status, e.capabilities);
const templates = await client.endpoints.templates("6281100000001");   // WhatsApp resmi saja
const globals = await client.templateVariables.list();                 // {{full_name}}, dst.
```

```php
$endpoints = $client->endpoints->list();
$templates = $client->endpoints->templates('6281100000001');
$globals = $client->templateVariables->list();
```

```python
endpoints = client.endpoints.list()
templates = client.endpoints.templates("6281100000001")
globals_ = client.template_variables.list()
```

`status` titik kirim: `ready`, `not_ready`, `disconnected`. `capabilities` menyebut jenis isi yang
didukung, apakah butuh template di luar jendela 24 jam, dan apakah bisa broadcast.

## Cek penerima dulu (`send-options`)

Sebelum mengirim ke nomor/kontak, tanyakan titik kirim mana yang bisa dipakai dan apakah wajib template:

```ts
const options = await client.messages.sendOptions({ phone_number: "081234567890" });
for (const o of options.data.options) console.log(o.endpoint.id, o.can_send, o.requires_template, o.reason_label);
```

```php
$options = $client->messages->sendOptions(['phone_number' => '081234567890']);
```

```python
options = client.messages.send_options(phone_number="081234567890")
```

Kontak: tepat satu dari `contact_id`, `phone_number`, `channel` + `external_id`, atau `email` (opsional
`endpoint_id`). `data.contact` = `null` bila penerima belum terdaftar.

## Kirim

Badan permintaan:

| Field | Isi |
|---|---|
| `endpoint_id` | titik kirim |
| `contact` | penerima — `{id}`, `{phone_number}` (WhatsApp), `{channel, external_id}` (Instagram/Messenger: pelanggan harus pernah menghubungi akun ini), atau `{email}` (kontak yang sudah ada; ke kotak masuk email alamat baru menjadi kontak baru — `{channel: "email", external_id}` sama dengan `{email}`). Field profil (`name`, `email`, `company_name`, `tags`, `lifecycle_stage`, `locale`, `timezone`) hanya mengisi kontak WhatsApp / email yang BARU dibuat |
| `channel_options` | opsional, per channel — email: `subject` (**wajib**), `cc`, `bcc`, `include_signature` (lihat [Email](#email)) |
| `content` | dari builder `Content` |
| `client_reference` | opsional: rujukan Anda (mis. nomor pesanan), ikut kembali di pesan & webhook |

Builder isi:

| Node / PHP / Python | Hasil |
|---|---|
| `Content.text("Halo")` | teks |
| `Content.image(url, caption?)`, `Content.video(…)`, `Content.document(url, fileName?, caption?)` | media (URL https publik) |
| `Content.template(templateId).dynamic("name", "{{full_name}}").custom("order", "INV-1")` | template WhatsApp |
| `….location(lat, lng, name?, address?)` | template berheader lokasi |

`dynamic` = variabel global yang diisi CRM saat kirim; `custom` = nilai tetap.

```ts
const sent = await client.messages.send({
  endpoint_id: "6281100000001",
  contact: { phone_number: "081234567890", name: "Budi Santoso", tags: ["toko"] },
  content: Content.template("66f1a2b3c4d5e6f708192a3b").dynamic("name", "{{full_name}}").custom("order", "INV-1001"),
  client_reference: "INV-1001",
}, "inv-1001-dikirim");
```

```php
$sent = $client->messages->send([
    'endpoint_id' => '6281100000001',
    'contact' => ['phone_number' => '081234567890'],
    'content' => Content::template('66f1a2b3c4d5e6f708192a3b')->dynamic('name', '{{full_name}}')->custom('order', 'INV-1001'),
    'client_reference' => 'INV-1001',
], idempotencyKey: 'inv-1001-dikirim');
```

```python
sent = client.messages.send({
    "endpoint_id": "6281100000001",
    "contact": {"phone_number": "081234567890"},
    "content": Content.template("66f1a2b3c4d5e6f708192a3b").dynamic("name", "{{full_name}}").custom("order", "INV-1001"),
    "client_reference": "INV-1001",
}, idempotency_key="inv-1001-dikirim")
```

Jawabannya **202** dengan `Message`. Pesan yang ditolak channel tetap 202 dengan `data.status = "failed"`
dan `data.error` — periksa keduanya. `meta.created` selalu `true`; `meta.conversation_created` / `meta.contact_created` memberi tahu
apakah percakapan/kontak baru dibuat.

Galat khas: `requires_template`, `endpoint_not_found`, `template_not_found`, `template_not_approved`,
`template_variables_missing`, `invalid_phone_number`, `media_url_rejected` (URL privat/lokal),
`invalid_contact_draft`, `awaiting_customer` (Instagram/Messenger: pelanggan belum menghubungi / jendela 24 jam tertutup),
`identity_not_on_endpoint`, `contact_not_found` (mis. `email` tak dikenal ke titik kirim non-email),
`channel_options_invalid` / `channel_options_unsupported`, `recipient_suppressed` / `recipient_address_invalid` (email).

Instagram & Messenger:

```ts
await client.messages.send({ endpoint_id: "17841400000000001", contact: { channel: "instagram", external_id: "9876543210" }, content: Content.text("Hai kak!") }, "ig-reply-0001");
```

## Email

Kotak masuk email tenant adalah titik kirim `channel: "email"` (`endpoint_id` = `mbx_…`, dari `endpoints.list()`).
Setiap kiriman = **email baru** bersubjek (thread baru di percakapan pelanggan; balasan pelanggan masuk ke thread yang
sama). Isi teks memakai Markdown sederhana (`**tebal**`, daftar, tautan) yang dirender menjadi HTML. Lampiran belum
tersedia lewat API.

```ts
await client.messages.send({
  endpoint_id: "mbx_66f1a2b3c4d5e6f708192a3b",
  contact: { email: "purchasing@pt-sejahtera.co.id", name: "Bagian Pembelian PT Sejahtera" },
  content: Content.text("Yth. Bapak/Ibu,\n\nBerikut penawaran **seragam 250 pcs**.\n\nSalam,\nToko Maju"),
  channel_options: { subject: "Penawaran seragam 250 pcs", cc: ["manager@pt-sejahtera.co.id"] },
  client_reference: "quote-2026-1031",
}, "quote-2026-1031-email");
```

```php
$client->messages->send([
    'endpoint_id' => 'mbx_66f1a2b3c4d5e6f708192a3b',
    'contact' => ['email' => 'purchasing@pt-sejahtera.co.id'],
    'content' => Content::text('Penawaran terlampir.'),
    'channel_options' => ['subject' => 'Penawaran seragam 250 pcs'],
], 'quote-2026-1031-email');
```

```python
client.messages.send({
    "endpoint_id": "mbx_66f1a2b3c4d5e6f708192a3b",
    "contact": {"email": "purchasing@pt-sejahtera.co.id"},
    "content": Content.text("Penawaran terlampir."),
    "channel_options": {"subject": "Penawaran seragam 250 pcs"},
}, idempotency_key="quote-2026-1031-email")
```

- Tanpa `subject` / alamat Cc salah → `422 channel_options_invalid`; `error.fields[].field` menyebut opsinya
  (`channel_options.subject`, `channel_options.cc`).
- Alamat yang pernah ditolak permanen (bounce) atau menandai spam → `422 recipient_suppressed`.
- `send_options(email=…)` untuk alamat baru: `contact` = `null`, kotak masuk email tetap ditawarkan.
- `Message.email` (pesan channel email): `subject`, `thread_key`, `from`, `to`, `cc`, `sender_verified` (email
  masuk: `false` = pengirim bisa dipalsukan — jangan memproses perubahan pesanan tanpa konfirmasi),
  `auto_submitted`. Untuk channel lain `null`.
- Bounce permanen → `message.status_updated` (`failed`, kode `email_bounced`) dan webhook `email.message.bounced`.

## Baca pesan

```ts
const msg = await client.messages.get("wamid.HBgM…");   // id channel (wamid, dsb.) atau id dokumen
console.log(msg.data.status);                            // pending | sent | delivered | read | failed
```

Perubahan status juga dikirim lewat webhook `message.status_updated` — lebih hemat daripada bertanya
berulang.

## Riwayat pesan

`messages.list` membaca pesan satu titik kirim dari semua percakapannya, tertua dulu, paling lama 30 hari ke
belakang. Pakai untuk menyusul pesan yang terlewat, bukan sebagai pengganti webhook.

```ts
for await (const m of (await client.messages.list({ endpoint_id: endpointId, since: lastSync })).autoPaging()) console.log(m.id);
```

```php
$messages = $client->messages->list(['endpoint_id' => $endpointId, 'since' => $lastSync]);
```

```python
messages = client.messages.list(endpoint_id=endpoint_id, since=last_sync)
```

Aturan lengkap dan contoh menyusul pesan ada di [Instagram & Messenger](./15-instagram-messenger.md#riwayat-pesan).
