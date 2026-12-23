// Dibangkitkan dari openapi/openapi-v3.json oleh scripts/generate-types.mjs — jangan diubah manual.
// API 3.0.0-rc.4

import type { TemplateContent } from "./content.js";

export type Meta = {
  request_id: string;
};

export type Pagination = {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_next_page: boolean;
  has_prev_page: boolean;
};

export type CursorPagination = {
  next_cursor: string | null;
  has_next_page: boolean;
};

export type ErrorObject = {
  /** Kode mesin yang stabil — bercabanglah dengan ini. Katalog lengkap (status HTTP & arti) ada di `components.x-error-codes`; kode baru bisa bertambah. */
  code: string;
  type: "invalid_request" | "authentication_error" | "permission_error" | "not_found" | "conflict" | "rate_limit_error" | "api_error" | "channel_error" | "service_unavailable";
  details: Record<string, unknown> | null;
  fields: Array<{
    field: string;
    code: string;
    message: string;
  }>;
  doc_url: string;
};

export type Me = {
  tenant: {
    id: string;
    name: string;
  };
  api_key: {
    /** 6 karakter awal untuk identifikasi */
    prefix: string;
    status: "active";
    approved_at?: string | null;
  };
  scopes: Array<Scope>;
  quota: {
    /** null = tak terbatas */
    daily_limit: number | null;
    used_today: number;
    resets_at: string;
    per_minute_limit: number;
  };
  webhooks: {
    count?: number;
  };
};

export type Scope = "account:read" | "channels:read" | "channels:write" | "messages:read" | "messages:write" | "contacts:read" | "contacts:write" | "leads:read" | "leads:write" | "broadcasts:read" | "broadcasts:write" | "followups:read" | "followups:write" | "automations:read" | "automations:write" | "webhooks:manage";

/** Daftar terbuka; channel baru bisa bertambah — perlakukan nilai yang belum dikenal sebagai channel lain, jangan gagal. `webchat` = widget chat di website tenant (identitas `external_id`: id pengunjung `vis_…` atau `uid:<widget_id>:<sub>` bila pengunjung login di website; berskop widget → sebut `endpoint_id`). `email` = kotak masuk email tenant (E7c): `external_id` = alamat email (huruf kecil) — berlaku di kotak masuk mana pun (tidak berskop), sama dengan penanda `email` di `ContactRef`. */
export type ChannelName = "whatsapp" | "instagram" | "messenger" | "webchat" | "email";

/** `official` = WhatsApp Business Platform / Meta Graph; `unofficial` = WhatsApp Web (perangkat tersambung). */
export type Transport = "official" | "unofficial";

export type Channel = {
  name: ChannelName;
  label: string;
  transports: Array<Transport>;
  /** Termasuk paket langganan tenant */
  entitled: boolean;
  /** Channel benar-benar bisa dipakai mengirim saat ini */
  operational: boolean;
};

export type Endpoint = {
  /** endpoint_id */
  id: string;
  channel: ChannelName;
  /** null untuk channel tanpa transport (Instagram, Messenger) */
  transport: Transport | null;
  /** Nama tampilan; bisa diganti tenant di dashboard */
  label: string;
  /** Alamat asli: nomor E.164 (WhatsApp) atau @username (Instagram) — tidak ikut berubah bila label diganti */
  address: string | null;
  status: "ready" | "not_ready" | "disconnected";
  capabilities: {
    /** Bisnis boleh memulai percakapan: WhatsApp resmi (dengan template) & WhatsApp perangkat */
    can_initiate: boolean;
    requires_template_outside_window: boolean;
    content_types: Array<ContentType>;
    /** Bisa dipakai `POST /broadcasts`. v3.0: hanya WhatsApp resmi. */
    broadcast: boolean;
  };
  /** Nama terverifikasi/akun di channel */
  name: string | null;
  /** Status mentah dari penyedia (mis. connected, active, disconnected), atau `frozen` = beku karena langganan CRM berakhir (`status: not_ready`) */
  status_detail: string | null;
  created_at: string | null;
  /** Terisi selama titik kirim beku karena langganan CRM berakhir */
  frozen_at: string | null;
  picture_url: string | null;
  /** Izin Meta yang diberikan (Instagram, Messenger); kosong untuk channel lain */
  scopes: Array<string>;
};

/** Channel yang bisa dihubungkan lewat API */
export type ConnectableChannel = "instagram" | "messenger";

export type ChannelConnectRequest = {
  flow: ConnectableChannel;
  return_url: string;
};

export type ChannelConnectResponse = {
  authorize_url: string;
  /** Batas menyelesaikan login */
  state_expires_at: string | null;
};

export type PendingChannelAccount = {
  id: string;
  name: string | null;
  picture_url: string | null;
};

export type ChannelSelectRequest = {
  flow: ConnectableChannel;
  account_id: string;
};

/** Data event `channel.disconnected`. */
export type ChannelDisconnectedEvent = {
  endpoint_id: string;
  channel: ChannelName;
  /** `user` (diputus tenant), `deauthorized` / `revoked` (izin dicabut di Meta), `freeze_expired` (beku terlalu lama). Daftar terbuka. */
  reason: string | null;
};

/** Data event `channel.frozen`: langganan CRM berakhir. */
export type ChannelFrozenEvent = {
  endpoint_id: string;
  channel: ChannelName;
  frozen_at: string | null;
};

/** Data event `channel.unfrozen`: titik kirim bisa dipakai lagi tanpa dihubungkan ulang. */
export type ChannelUnfrozenEvent = {
  endpoint_id: string;
  channel: ChannelName;
};

export type Template = {
  /** Dipakai sebagai content.template.template_id */
  id: string;
  /** Id template di Meta; juga diterima sebagai template_id */
  meta_template_id: string | null;
  name: string;
  language: string | null;
  category: "marketing" | "utility" | "authentication" | null;
  status: "approved";
  /** Teks body dengan placeholder */
  preview: string | null;
  /** Variabel yang wajib dipetakan di content.template.variables (kunci param persis: named, header.N, button.N) */
  parameters: Array<{
    param: string;
    component: "header" | "body" | "button";
    example?: string | null;
  }>;
  /** Format header; media/lokasi bukan variabel */
  header: {
    format?: "text" | "image" | "video" | "document" | "location";
  } | null;
  parameter_format: "named" | "positional";
};

export type TemplateVariable = {
  key: string;
  placeholder: string;
  label: string;
  example?: string | null;
};

export type ContentType = "text" | "image" | "video" | "audio" | "document" | "template";

export type MessageStatus = "pending" | "sent" | "delivered" | "read" | "failed";

export type TemplateVariableValue = {
  /** Nama/nomor parameter template */
  param: string;
  /** `dynamic` = placeholder global (mis. `{{full_name}}`) diisi saat kirim; `custom` = nilai apa adanya. */
  type: "dynamic" | "custom";
  value: string;
};

/** Tepat satu kunci isi sesuai `type` (text | media | template). */
export type Content = {
  type: "text";
  text: {
    body: string;
    preview_url?: boolean;
  };
} | {
  type: "image" | "video" | "audio" | "document";
  /** URL diunduh oleh channel/server — wajib alamat publik (alamat privat/lokal ditolak `media_url_rejected`). */
  media: {
    /** URL https yang bisa diunduh publik */
    url: string;
    caption?: string | null;
    file_name?: string | null;
    mime_type?: string | null;
  };
} | {
  type: "template";
  template: {
    template_id: string;
    variables?: Array<TemplateVariableValue>;
    /** Wajib hanya untuk template berheader LOKASI. Header gambar/video/dokumen memakai media template yang disetujui. */
    location?: {
      latitude: number;
      longitude: number;
      name?: string | null;
      address?: string | null;
    } | null;
  };
};

export type SendMessageRequest = {
  endpoint_id: string;
  /** Penerima. Instagram/Messenger: `channel` + `external_id` (pelanggan harus pernah menghubungi akun ini). Email: `email` atau `channel: email` + `external_id` — ke kotak masuk email, alamat baru menjadi kontak baru; ke channel lain hanya kontak yang sudah ada. Kontak BARU dibuat untuk WhatsApp (dari `phone_number`, memakai field profil) dan email. */
  contact: ContactRef;
  content: Content | TemplateContent;
  /** Rujukan bebas dari klien (mis. id pesanan); dikembalikan di `Message.client_reference`. */
  client_reference?: string | null;
  /** Opsi kirim per channel. Saat ini hanya email (`subject` wajib). */
  channel_options?: EmailChannelOptions | null;
};

export type SendOptions = {
  /** Null bila penerima belum terdaftar sebagai kontak. */
  contact: null | {
    id: string;
    name: string | null;
    /** E.164 */
    phone_number: string | null;
  };
  options: Array<{
    endpoint: EndpointSummary;
    /** Ada format pesan yang sah ke penerima ini lewat titik kirim ini. */
    can_send: boolean;
    /** Hanya template yang sah (mis. di luar jendela 24 jam WhatsApp resmi). */
    requires_template: boolean;
    content_types: Array<string>;
    reason: string | null;
    reason_label: string | null;
    existing_conversation_id: string | null;
  }>;
};

export type Message = {
  id: string;
  conversation_id: string;
  contact_id: string | null;
  endpoint_id: string | null;
  channel: ChannelName;
  direction: "inbound" | "outbound";
  /** Bentuk sama dengan `Content`. Template diringkas: `template_id`, `name`, `language`, `category`, `preview`. Jenis lain (lokasi, interaktif, …) dikirim apa adanya di bawah kuncinya. */
  content: Record<string, unknown>;
  status: MessageStatus;
  error: {
    code?: string;
    message?: string;
  } | null;
  client_reference: string | null;
  created_at: string;
  /** Waktu perubahan status terakhir yang tercatat. */
  timestamp: string | null;
  email: MessageEmail;
  customer: MessageCustomer;
};

/** Minimal salah satu dari phone_number atau email. */
export type ContactInput = {
  name?: string | null;
  phone_number?: string | null;
  /** Disimpan huruf kecil */
  email?: string | null;
  company_name?: string | null;
  tags?: Array<string>;
  group_ids?: Array<string>;
  lifecycle_stage?: string | null;
  locale?: string | null;
  timezone?: string | null;
  /** Digabung per kunci; nilai null menghapus kunci. Kunci yang punya definisi field kustom divalidasi tipenya (`invalid_custom_field`). */
  custom_fields?: Record<string, unknown>;
};

/** Hanya field yang dikirim yang diubah. `tags` & `group_ids` berbentuk `{add, remove}` (tak pernah menimpa seluruh daftar). */
export type ContactPatch = {
  name?: string | null;
  /** Dinormalisasi; nomor milik kontak lain → `identity_taken` */
  phone_number?: string;
  email?: string | null;
  company_name?: string | null;
  lifecycle_stage?: string | null;
  /** Digabung per kunci; nilai null menghapus kunci */
  custom_fields?: Record<string, unknown>;
  tags?: AddRemove;
  group_ids?: AddRemove;
  locale?: string | null;
  timezone?: string | null;
};

export type AddRemove = {
  add?: Array<string>;
  remove?: Array<string>;
};

export type Contact = {
  id: string;
  name: string | null;
  /** E.164 */
  phone_number: string | null;
  email: string | null;
  company_name: string | null;
  tags: Array<string>;
  group_ids: Array<string>;
  lifecycle_stage: string | null;
  custom_fields: Record<string, unknown>;
  source: string;
  created_at: string;
  updated_at: string;
  locale: string | null;
  timezone: string | null;
};

export type ContactGroup = {
  id: string;
  name: string;
  total_contacts: number;
};

export type Pipeline = {
  id: string;
  name: string;
  is_default: boolean;
  stages: Array<{
    id: string;
    name: string;
    order: number;
    kind: "open" | "won" | "lost";
  }>;
};

export type CreateLeadRequest = {
  /** Kontak; dicari, atau DIBUAT bila belum ada dan penandanya `phone_number`/`email` (profil hanya untuk kontak baru). Identitas channel harus sudah dikenal. */
  contact: ContactRef;
  pipeline_id: string;
  /** Bawaan = stage pertama */
  stage_id?: string | null;
  score?: number | null;
  tags?: Array<string>;
  /** Catatan pertama lead. */
  note?: string | null;
  /** Asal lead, mis. wordpress:cf7:12 */
  source_detail?: string | null;
};

export type Lead = {
  id: string;
  contact_id: string;
  pipeline_id: string;
  stage: {
    id: string;
    name: string;
  };
  status: "open" | "converted" | "lost";
  score: number | null;
  tags: Array<string>;
  source: string;
  source_detail: string | null;
  created_at: string;
  updated_at: string;
};

export type BroadcastStatus = "scheduled" | "processing" | "paused" | "completed" | "cancelled" | "failed";

export type CreateBroadcastRequest = {
  name: string;
  description?: string | null;
  /** Titik kirim WhatsApp resmi (`phone_number_id`). v3.0 hanya broadcast resmi. */
  endpoint_id: string;
  /** Broadcast WhatsApp resmi wajib template. */
  content: {
    type: "template";
    template: {
      template_id: string;
      variables?: Array<TemplateVariableValue>;
      /** Wajib hanya untuk template berheader LOKASI. Header gambar/video/dokumen memakai media template yang disetujui. */
      location?: {
        latitude: number;
        longitude: number;
        name?: string | null;
        address?: string | null;
      } | null;
    };
  } | TemplateContent;
  /** TEPAT SATU dari contact_ids, group_ids, recipients. Maks. 1000 penerima setelah diurai (sama dengan kuota harian integrasi). */
  audience: {
    contact_ids?: Array<string>;
    /** Anggota grup diurai saat permintaan diterima. */
    group_ids?: Array<string>;
    recipients?: Array<{
      phone_number: string;
      name?: string | null;
    }>;
  };
  /** ISO 8601 dengan zona waktu; null = sekarang. */
  scheduled_at?: string | null;
};

export type Broadcast = {
  id: string;
  name: string;
  description: string | null;
  endpoint_id: string;
  channel: ChannelName;
  transport: Transport;
  status: BroadcastStatus;
  scheduled_at: string;
  /** Hitungan penerima per status publik (antrean/jeda = pending, ditolak = failed). */
  summary: {
    total: number;
    pending: number;
    sent: number;
    delivered: number;
    read: number;
    failed: number;
    cancelled: number;
  };
  created_at: string;
  completed_at: string | null;
};

export type BroadcastRecipient = {
  contact_id: string | null;
  phone_number: string;
  status: BroadcastRecipientStatus;
  message_id: string | null;
  error: {
    code?: string;
    message?: string;
  } | null;
  updated_at: string | null;
};

export type Followup = {
  id: string;
  title: string;
  category?: string | null;
  /** draft = belum aktif; active = menerima pendaftaran; stopped = dijeda/dibatalkan di dashboard. */
  status: "draft" | "active" | "stopped";
  endpoint: {
    id: string | null;
    channel: ChannelName;
    transport: string | null;
  };
  steps: Array<{
    order: number;
    name: string;
    delay: {
      value?: number;
      unit?: "minutes" | "day" | "month";
    };
    /** Jumlah pesan di langkah ini */
    messages?: number;
  }>;
  created_at: string;
};

export type EnrollmentStatus = "active" | "completed" | "stopped";

export type EnrollRequest = {
  /** Kontak; dicari, atau DIBUAT bila belum ada dan penandanya `phone_number`/`email` (profil hanya untuk kontak baru). Identitas channel harus sudah dikenal. */
  contact: ContactRef;
  /** ISO 8601 dengan zona waktu; null = sekarang. Langkah pertama dijadwalkan sesuai jedanya dari waktu ini. */
  start_at?: string | null;
  client_reference?: string | null;
};

export type Enrollment = {
  followup_id: string;
  contact_id: string;
  status: EnrollmentStatus;
  current_step: number | null;
  next_run_at: string | null;
  started_at: string;
  stopped_at: string | null;
  stop_reason: string | null;
  client_reference: string | null;
};

export type WebhookEventType = "message.received" | "message.status_updated" | "contact.created" | "contact.updated" | "lead.created" | "lead.stage_changed" | "deal.won" | "deal.lost" | "broadcast.completed" | "followup.enrollment.completed" | "followup.enrollment.stopped" | "webchat.visitor.identified" | "email.message.bounced" | "email.broadcast.completed" | "email.broadcast.unsubscribed" | "channel.connected" | "channel.disconnected" | "channel.frozen" | "channel.unfrozen" | "instagram.comment_replied" | "instagram.comment_reply_failed" | "webhook.test";

export type WebhookInput = {
  /** Wajib https dan alamat publik (IP privat, localhost, `::ffff:`, CGNAT, dan hasil DNS ke alamat privat ditolak). Diperiksa lagi saat kirim. */
  url: string;
  /** Duplikat dibuang. `webhook.test` hanya dikirim lewat `POST /webhooks/{id}/test`. */
  events: Array<WebhookSubscribableEvent>;
  description?: string | null;
};

export type WebhookSubscription = {
  id: string;
  url: string;
  events: Array<WebhookEventType>;
  description: string | null;
  enabled: boolean;
  disabled_reason?: string | null;
  last_delivery: {
    at?: string;
    response_status?: number | null;
    succeeded?: boolean;
  } | null;
  created_at: string;
};

export type WebhookEvent = {
  id: string;
  type: WebhookEventType;
  api_version: "v3";
  created_at: string;
  /** Objek sumber daya, bentuknya sama dengan GET di API (Message, Contact, Lead, Broadcast, Enrollment, DealEvent, WebchatVisitorIdentified, EmailMessageBounced, EmailBroadcast, EmailBroadcastUnsubscribed, Endpoint, ChannelDisconnectedEvent, ChannelFrozenEvent, ChannelUnfrozenEvent, InstagramCommentReplied, InstagramCommentReplyFailed). */
  data: Record<string, unknown>;
};

export type EndpointSummary = {
  id: string;
  channel: ChannelName;
  transport: string | null;
  label: string;
  status: "ready" | "not_ready" | "disconnected";
};

export type BroadcastRecipientStatus = "pending" | "sent" | "delivered" | "read" | "failed" | "cancelled";

export type RejectedRecipient = {
  contact_id: string | null;
  phone_number: string | null;
  code: string;
  message: string;
};

export type WebhookSubscribableEvent = "message.received" | "message.status_updated" | "contact.created" | "contact.updated" | "lead.created" | "lead.stage_changed" | "deal.won" | "deal.lost" | "broadcast.completed" | "followup.enrollment.completed" | "followup.enrollment.stopped" | "webchat.visitor.identified" | "email.message.bounced" | "email.broadcast.completed" | "email.broadcast.unsubscribed" | "channel.connected" | "channel.disconnected" | "channel.frozen" | "channel.unfrozen" | "instagram.comment_replied" | "instagram.comment_reply_failed";

/** Data event `deal.won` / `deal.lost` (v3.0 belum punya endpoint deal). */
export type DealEvent = {
  id?: string;
  title?: string | null;
  contact_id?: string | null;
  pipeline_id?: string | null;
  stage?: {
    id?: string;
    name?: string | null;
  } | null;
  status?: string | null;
  value?: number | null;
  currency?: string | null;
  occurred_at?: string | null;
};

/** SATU cara menyebut "siapa" di seluruh API v3 (pesan, lead, followup). Penanda utama: `id` (kontak yang sudah ada; tak boleh digabung field lain), atau `phone_number`, atau `channel` + `external_id`, atau `email` — bila beberapa diisi, dipilih berurutan `phone_number` → `channel`/`external_id` → `email`. Field profil (`name`, `email`, `company_name`, `tags`, `lifecycle_stage`, `locale`, `timezone`) HANYA mengisi kontak yang BARU dibuat; kontak yang sudah ada tidak diubah (pakai `POST /contacts/upsert`). Kueri `GET /messages/send-options` & `GET /contacts/lookup` memakai kunci yang sama secara datar (`contact_id` untuk `id`). Bentuk salah → `422 validation_failed` dengan `fields`. Channel `email`: `{ "channel": "email", "external_id": "<alamat>" }` sama dengan `{ "email": "<alamat>" }` — dicari di field email kontak lalu identitas email; ke kotak masuk email, alamat yang belum terdaftar dibuat menjadi kontak baru. */
export type ContactRef = {
  /** Id kontak yang sudah ada (kontak gabungan diikuti ke tujuannya). */
  id?: string;
  /** Nomor WhatsApp, format bebas (`0812…`, `62812…`, `+62 812…`). */
  phone_number?: string;
  channel?: ChannelName;
  /** Id pelanggan di channel (IGSID/PSID; WhatsApp = nomor; webchat = `vis_…`; email = alamat email). Berpasangan dengan `channel`. */
  external_id?: string;
  /** Alamat email. Kirim pesan: kontak yang sudah ada (field email / identitas email); ke kotak masuk email, alamat yang belum terdaftar menjadi kontak baru. Lead & followup: dicari, dibuat bila belum ada. */
  email?: string;
  name?: string | null;
  company_name?: string | null;
  tags?: Array<string>;
  lifecycle_stage?: string | null;
  locale?: string | null;
  timezone?: string | null;
};

/** Data event `webchat.visitor.identified`: pengunjung widget website naik tingkat kepercayaan — mengisi formulir perkenalan (`contact_provided`) atau terbukti lewat login website / kode email (`verified`). Tanpa email/nama: ambil lewat `GET /contacts/{contact_id}`. */
export type WebchatVisitorIdentified = {
  /** Id pengunjung (`vis_…`) — juga `external_id` identitas webchat kontak. */
  visitor_id: string;
  channel: "webchat";
  /** Id widget (`wgt_…`). */
  endpoint_id: string;
  /** Kontak pengunjung; null bila pengunjung belum pernah menulis/mengisi formulir. */
  contact_id?: string | null;
  trust_level: "contact_provided" | "verified";
  method: "prechat" | "identity_token" | "otp_email";
  /** `sub` identity token (pengguna website) bila `method: identity_token`. */
  external_user_id?: string | null;
  /** Domain email pengunjung (mis. `perusahaan.co.id`) untuk segmentasi B2B; alamat lengkap tak dikirim. */
  email_domain?: string | null;
  identified_at: string;
};

/** Opsi kirim channel email (E7c). Setiap `POST /messages` ke kotak masuk email = **email baru** dengan subjek ini (thread baru di percakapan pelanggan; balasan pelanggan masuk ke thread yang sama). Aturan rinci diperiksa channel email → `422 channel_options_invalid` dengan `fields` (`channel_options.<field>`). Lampiran email belum tersedia lewat API. Channel lain menolak opsi apa pun (`422 channel_options_unsupported`). */
export type EmailChannelOptions = {
  /** WAJIB untuk kotak masuk email. Satu baris. */
  subject?: string;
  /** Penerima Cc (maks. 20, tanpa ganda). */
  cc?: Array<string>;
  /** Penerima Bcc (maks. 20) — tak terlihat penerima lain. */
  bcc?: Array<string>;
  /** `false` = tanpa tanda tangan bawaan kotak masuk. */
  include_signature?: boolean;
};

/** Lawan bicara di Instagram & Messenger, sama untuk pesan masuk dan keluar. `null` untuk channel lain (ambil lewat `GET /contacts/{contact_id}`) dan di jawaban `POST /messages`. */
export type MessageCustomer = {
  /** Id pelanggan di akun ini (IGSID atau PSID). Pakai sebagai `contact.external_id` untuk membalas. */
  external_id: string;
  name: string | null;
  /** Username Instagram tanpa `@`; selalu `null` di Messenger. */
  username: string | null;
  /** Foto profil dari Meta. Tautannya bisa kedaluwarsa. */
  picture_url: string | null;
} | null;

/** Ringkasan email untuk pesan channel `email` (E7c); `null` untuk channel lain. Isi email ada di `content.text.body` (teks bersih, kutipan balasan sudah dipotong). */
export type MessageEmail = {
  subject: string | null;
  /** Kelompok email per subjek di dalam percakapan (`thr_…`). */
  thread_key: string | null;
  from: EmailParty | null;
  to: Array<EmailParty>;
  cc: Array<EmailParty>;
  /** Email MASUK: `true` = pengirim terverifikasi (DMARC lolos, atau tanpa DMARC & DKIM/SPF lolos); `false` = alamat pengirim bisa dipalsukan — jangan memproses perubahan pesanan/data pribadi tanpa konfirmasi. `null` untuk email keluar. */
  sender_verified: boolean | null;
  /** Email otomatis (balasan otomatis, cuti, milis). */
  auto_submitted: boolean;
} | null;

export type EmailParty = {
  address: string;
  name: string | null;
};

/** Data event `email.message.bounced` (E7c): email keluar ditolak PERMANEN oleh server penerima (alamat tidak ada / domain mati). Pesannya sudah `status: failed` (`GET /messages/{message_id}`), dan alamat yang ditolak masuk daftar blokir — kiriman berikutnya ke alamat itu dijawab `422 recipient_suppressed`. Perbaiki alamat kontak sebelum mengirim lagi. */
export type EmailMessageBounced = {
  /** Id pesan (sama dengan `Message.id`). */
  message_id: string;
  conversation_id: string;
  contact_id: string | null;
  /** Id kotak masuk email pengirim (`mbx_…`). */
  endpoint_id: string;
  channel: "email";
  bounce_type: "permanent";
  recipients: Array<{
    address: string;
    /** Alasan dari server penerima (mis. `550 5.1.1 user unknown`). */
    detail: string | null;
  }>;
  /** Alamat sudah masuk daftar blokir. */
  suppressed: true;
  occurred_at: string | null;
};

/** `sending` bisa sedang menunggu (lihat `waiting`); `paused` = dijeda manual atau otomatis (lihat `status_reason`). */
export type EmailBroadcastStatus = "draft" | "scheduled" | "sending" | "paused" | "completed" | "cancelled" | "failed";

export type EmailBroadcastAudience = {
  type: "groups" | "labels" | "segment" | "contacts" | "all";
  /** id grup/label (≤ 20) atau kontak (≤ 1000) sesuai `type` */
  ids?: Array<string>;
  segment_id?: string | null;
  /** anggota grup ini tidak dikirimi */
  exclude_group_ids?: Array<string>;
};

/** `sent` = diterima penyedia (termasuk yang kemudian delivered/bounced/complained). `opened` bisa lebih tinggi dari sebenarnya karena pemuat gambar otomatis (Apple Mail Privacy Protection). */
export type EmailBroadcastStats = {
  total?: number;
  pending?: number;
  sent?: number;
  delivered?: number;
  failed?: number;
  bounced?: number;
  complained?: number;
  skipped?: number;
  opened?: number;
  clicked?: number;
  unsubscribed?: number;
  /** persen terhadap `sent` (2 desimal) */
  open_rate?: number;
  /** persen terhadap `sent` (2 desimal) */
  click_rate?: number;
  /** persen terhadap `sent` (2 desimal) */
  bounce_rate?: number;
  /** persen terhadap `sent` (2 desimal) */
  unsubscribe_rate?: number;
};

export type EmailBroadcastInput = {
  name?: string;
  /** kotak masuk pengirim (`mbx_…`) yang layak — lihat `GET /email-broadcasts/senders` */
  endpoint_id?: string | null;
  /** satu baris; personalisasi `{{first_name}}` / `{{first_name | "Kak"}}` */
  subject?: string;
  preheader?: string;
  /** Markdown (tebal, miring, daftar, tautan https), maks. 64 KB. Kunci personalisasi: first_name, name, email, phone_number, company. */
  body?: string;
  audience?: EmailBroadcastAudience | null;
  /** bawaan keduanya aktif */
  tracking?: {
    opens?: boolean;
    clicks?: boolean;
  };
};

export type CreateEmailBroadcastRequest = EmailBroadcastInput & unknown;

export type EmailBroadcast = {
  id?: string;
  name?: string;
  status?: EmailBroadcastStatus;
  status_reason?: null | "manual" | "bounce_rate" | "complaint_rate" | "sender_unavailable" | "audience_empty" | "prepare_failed" | "not_entitled" | "audience_truncated";
  /** Saat `sending`: pengiriman menunggu & lanjut otomatis pada `until`. */
  waiting?: {
    reason?: "sender_minute_limit" | "sender_daily_limit" | "provider_daily_limit" | "plan_daily_limit" | "platform_paused" | "retry";
    until?: string | null;
  } | null;
  endpoint_id?: string | null;
  /** dibekukan saat kirim */
  sender?: {
    address?: string;
    name?: string | null;
  } | null;
  subject?: string;
  tracking?: {
    opens?: boolean;
    clicks?: boolean;
  };
  stats?: EmailBroadcastStats;
  source?: "dashboard" | "api";
  scheduled_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  cancelled_at?: string | null;
  created_at?: string;
  updated_at?: string;
  preheader?: string;
  body?: string;
  audience?: EmailBroadcastAudience | null;
};

/** Bentuk daftar — tanpa preheader, isi, dan audiens lengkap. */
export type EmailBroadcastSummary = {
  id?: string;
  name?: string;
  status?: EmailBroadcastStatus;
  status_reason?: null | "manual" | "bounce_rate" | "complaint_rate" | "sender_unavailable" | "audience_empty" | "prepare_failed" | "not_entitled" | "audience_truncated";
  /** Saat `sending`: pengiriman menunggu & lanjut otomatis pada `until`. */
  waiting?: {
    reason?: "sender_minute_limit" | "sender_daily_limit" | "provider_daily_limit" | "plan_daily_limit" | "platform_paused" | "retry";
    until?: string | null;
  } | null;
  endpoint_id?: string | null;
  /** dibekukan saat kirim */
  sender?: {
    address?: string;
    name?: string | null;
  } | null;
  subject?: string;
  tracking?: {
    opens?: boolean;
    clicks?: boolean;
  };
  stats?: EmailBroadcastStats;
  source?: "dashboard" | "api";
  scheduled_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  cancelled_at?: string | null;
  created_at?: string;
  updated_at?: string;
  audience_type?: string | null;
};

export type EmailBroadcastRecipient = {
  id?: string;
  contact_id?: string | null;
  email?: string;
  name?: string | null;
  status?: "pending" | "sending" | "sent" | "delivered" | "bounced" | "complained" | "failed" | "skipped";
  skip_reason?: null | "no_email" | "invalid_email" | "duplicate" | "not_contactable" | "blocked" | "unsubscribed" | "excluded" | "cancelled";
  error?: {
    code?: string;
    detail?: string | null;
  } | null;
  sent_at?: string | null;
  delivered_at?: string | null;
  opened_at?: string | null;
  clicked_at?: string | null;
  unsubscribed_at?: string | null;
  open_count?: number;
  click_count?: number;
};

export type EmailBroadcastSender = {
  endpoint_id?: string;
  address?: string;
  display_name?: string | null;
  kind?: "platform" | "forwarding" | "gmail" | "microsoft365";
  eligible?: boolean;
  reason?: null | "mailbox_inactive" | "platform_address" | "domain_unverified" | "provider_unavailable" | "reauth_required" | "mailbox_paused";
  /** penjelasan siap tampil bila tidak layak */
  reason_message?: string | null;
  /** batas kirim broadcast kotak masuk ini */
  limits?: {
    per_day?: number;
    per_minute?: number;
  } | null;
};

export type EmailBroadcastSuppression = {
  id?: string;
  email?: string;
  reason?: "unsubscribe" | "complaint" | "manual";
  broadcast_id?: string | null;
  contact_id?: string | null;
  created_at?: string;
};

/** Tanpa alamat email — ambil lewat `GET /contacts/{contact_id}`. */
export type EmailBroadcastUnsubscribed = {
  broadcast_id?: string;
  contact_id?: string | null;
  channel?: "email";
  email_domain?: string | null;
  unsubscribed_at?: string;
};

export type MediaItem = {
  id: string;
  /** `IMAGE`, `VIDEO`, `CAROUSEL_ALBUM` */
  media_type: string | null;
  caption: string | null;
  permalink: string | null;
  /** Tautan CDN Meta, kedaluwarsa. Jangan disimpan. */
  thumbnail_url: string | null;
  timestamp: string | null;
};

export type CommentKeyword = {
  /** `contains`: teks ini ada di mana pun dalam komentar ("harga" juga cocok dengan "berharga"). `equals`: seluruh komentar. */
  match: "contains" | "equals";
  /** Huruf besar/kecil dan spasi ganda diabaikan. */
  keyword: string;
};

export type CommentButton = {
  title: string;
  url: string;
};

export type CommentRuleInput = {
  /** Akun Instagram (id dari `GET /endpoints`) */
  endpoint_id: string;
  name: string;
  enabled?: boolean;
  media_scope?: "all" | "selected";
  /** Wajib minimal satu bila `selected`; dikosongkan bila `all`. Id dari `GET /endpoints/{endpoint_id}/media`. */
  media_ids?: Array<string>;
  /** Cukup salah satu yang cocok. */
  keywords: Array<CommentKeyword>;
  dm: {
    /** Tanpa tombol ≤ 1000 karakter dan ≤ 1000 byte UTF-8 (emoji memakai lebih dari satu byte); dengan tombol ≤ 640 karakter. */
    text: string;
    /** Bila Instagram menolak bentuk tombol, dikirim sekali lagi sebagai teks + URL. */
    button?: CommentButton | null;
  };
  /** Balasan publik di bawah komentar setelah DM terkirim; satu variasi dipilih acak. Kosong = tidak membalas. */
  public_reply?: {
    variants: Array<string>;
  };
  /** Satu DM per orang per post untuk aturan ini. */
  once_per_user_per_media?: boolean;
  /** Abaikan komentar yang membalas komentar lain. */
  ignore_replies_in_thread?: boolean;
  /** Milik Anda, ≤ 1024 byte JSON; disimpan apa adanya dan dikembalikan di `instagram.comment_replied`. */
  metadata?: Record<string, unknown>;
};

/** `endpoint_id` tidak bisa diubah; buat aturan baru untuk akun lain. */
export type CommentRulePatch = {
  name?: string;
  enabled?: boolean;
  media_scope?: "all" | "selected";
  /** Wajib minimal satu bila `selected`; dikosongkan bila `all`. Id dari `GET /endpoints/{endpoint_id}/media`. */
  media_ids?: Array<string>;
  /** Cukup salah satu yang cocok. */
  keywords?: Array<CommentKeyword>;
  dm?: {
    /** Tanpa tombol ≤ 1000 karakter dan ≤ 1000 byte UTF-8 (emoji memakai lebih dari satu byte); dengan tombol ≤ 640 karakter. */
    text?: string;
    /** Bila Instagram menolak bentuk tombol, dikirim sekali lagi sebagai teks + URL. */
    button?: CommentButton | null;
  };
  /** Balasan publik di bawah komentar setelah DM terkirim; satu variasi dipilih acak. Kosong = tidak membalas. */
  public_reply?: {
    variants: Array<string>;
  };
  /** Satu DM per orang per post untuk aturan ini. */
  once_per_user_per_media?: boolean;
  /** Abaikan komentar yang membalas komentar lain. */
  ignore_replies_in_thread?: boolean;
  /** Milik Anda, ≤ 1024 byte JSON; disimpan apa adanya dan dikembalikan di `instagram.comment_replied`. */
  metadata?: Record<string, unknown>;
};

export type CommentRule = {
  id: string;
  endpoint_id: string;
  name: string;
  enabled: boolean;
  media_scope: "all" | "selected";
  /** Wajib minimal satu bila `selected`; dikosongkan bila `all`. Id dari `GET /endpoints/{endpoint_id}/media`. */
  media_ids: Array<string>;
  /** Cukup salah satu yang cocok. */
  keywords: Array<CommentKeyword>;
  dm: {
    /** Tanpa tombol ≤ 1000 karakter dan ≤ 1000 byte UTF-8 (emoji memakai lebih dari satu byte); dengan tombol ≤ 640 karakter. */
    text: string;
    /** Bila Instagram menolak bentuk tombol, dikirim sekali lagi sebagai teks + URL. */
    button: CommentButton | null;
  };
  /** Balasan publik di bawah komentar setelah DM terkirim; satu variasi dipilih acak. Kosong = tidak membalas. */
  public_reply: {
    variants: Array<string>;
  };
  /** Satu DM per orang per post untuk aturan ini. */
  once_per_user_per_media: boolean;
  /** Abaikan komentar yang membalas komentar lain. */
  ignore_replies_in_thread: boolean;
  /** Milik Anda, ≤ 1024 byte JSON; disimpan apa adanya dan dikembalikan di `instagram.comment_replied`. */
  metadata: Record<string, unknown>;
  stats: {
    /** Komentar yang cocok, termasuk yang dilewati karena orangnya sudah menerima DM */
    matched: number;
    sent: number;
    failed: number;
    last_sent_at: string | null;
  };
  created_at: string;
  updated_at: string;
};

/** Data event `instagram.comment_replied`: DM untuk komentar terkirim. */
export type InstagramCommentReplied = {
  rule_id: string;
  endpoint_id: string;
  media_id: string | null;
  comment_id: string;
  commenter: {
    id: string | null;
    username: string | null;
  };
  message_id: string | null;
  /** null bila tidak diatur atau gagal */
  public_reply_id: string | null;
  metadata: Record<string, unknown>;
  sent_at: string | null;
};

/** Data event `instagram.comment_reply_failed`: komentar cocok tetapi DM tidak terkirim. Tidak dicoba lagi otomatis. */
export type InstagramCommentReplyFailed = {
  rule_id: string;
  endpoint_id: string;
  media_id: string | null;
  comment_id: string;
  /** `window_expired`: lewat 7 hari. `quota`: batas harian habis atau fitur di luar paket. `frozen`: akun beku. `meta_error`: Meta menolak, lihat `meta_error`. */
  reason: "window_expired" | "quota" | "frozen" | "meta_error";
  meta_error: string | null;
};

/** Query, body, `data` dan `meta` respons sukses per operasi (operationId OpenAPI). */
export interface Operations {
  /** GET /me */
  getMe: {
    query: Record<string, never>;
    body: never;
    data: Me;
    meta: Meta;
  };
  /** GET /channels */
  listChannels: {
    query: Record<string, never>;
    body: never;
    data: Array<Channel>;
    meta: Meta;
  };
  /** POST /channels/connect */
  connectChannel: {
    query: Record<string, never>;
    body: ChannelConnectRequest;
    data: ChannelConnectResponse;
    meta: Meta;
  };
  /** GET /channels/connect/pending */
  listPendingChannelAccounts: {
    query: {
      flow?: ConnectableChannel;
    };
    body: never;
    data: {
      flow: ConnectableChannel;
      accounts: Array<PendingChannelAccount>;
    };
    meta: Meta;
  };
  /** POST /channels/connect/select */
  selectChannelAccount: {
    query: Record<string, never>;
    body: ChannelSelectRequest;
    data: {
      endpoint: Endpoint;
    };
    meta: Meta;
  };
  /** GET /endpoints */
  listEndpoints: {
    query: {
      channel?: ChannelName;
      transport?: Transport;
      /** Hanya yang siap mengirim */
      ready?: boolean;
      page?: number;
      per_page?: number;
    };
    body: never;
    data: Array<Endpoint>;
    item: Endpoint;
    meta: Meta & {
      pagination: Pagination;
    };
  };
  /** GET /endpoints/{endpoint_id} */
  getEndpoint: {
    query: Record<string, never>;
    body: never;
    data: Endpoint;
    meta: Meta;
  };
  /** DELETE /endpoints/{endpoint_id} */
  disconnectEndpoint: {
    query: Record<string, never>;
    body: never;
    data: unknown;
    meta: Meta;
  };
  /** GET /endpoints/{endpoint_id}/templates */
  listEndpointTemplates: {
    query: {
      category?: "marketing" | "utility" | "authentication";
      search?: string;
      page?: number;
      per_page?: number;
    };
    body: never;
    data: Array<Template>;
    item: Template;
    meta: Meta & {
      pagination: Pagination;
    };
  };
  /** GET /endpoints/{endpoint_id}/media */
  listEndpointMedia: {
    query: {
      /** `next_cursor` dari halaman sebelumnya (jangan diurai). */
      cursor?: string;
      limit?: number;
    };
    body: never;
    data: Array<MediaItem>;
    item: MediaItem;
    meta: Meta & {
      pagination: CursorPagination;
    };
  };
  /** GET /template-variables */
  listTemplateVariables: {
    query: Record<string, never>;
    body: never;
    data: Array<TemplateVariable>;
    meta: Meta;
  };
  /** GET /messages/send-options */
  getMessageSendOptions: {
    query: {
      contact_id?: string;
      phone_number?: string;
      channel?: ChannelName;
      external_id?: string;
      /** Kontak dengan email ini (field email / identitas email). Belum terdaftar → `contact: null`, dan kotak masuk email tetap ditawarkan (email baru ke alamat itu membuat kontak). */
      email?: string;
      /** Akun tempat identitas Instagram/Messenger dikenal (bersama `channel` + `external_id`). */
      endpoint_id?: string;
    };
    body: never;
    data: SendOptions;
    meta: Meta;
  };
  /** GET /messages */
  listMessages: {
    query: {
      endpoint_id?: string;
      /** `<channel>:<external_id>` — batasi ke satu pelanggan. Tak dikenal → daftar kosong. */
      contact?: string;
      /** ISO 8601. Bawaan dan paling lama 30 hari ke belakang; lebih lama → `422 validation_failed`. */
      since?: string;
      /** `next_cursor` dari halaman sebelumnya (jangan diurai). */
      cursor?: string;
      limit?: number;
    };
    body: never;
    data: Array<Message>;
    item: Message;
    meta: Meta & {
      pagination: CursorPagination;
    };
  };
  /** POST /messages */
  sendMessage: {
    query: Record<string, never>;
    body: SendMessageRequest;
    data: Message;
    meta: Meta & {
      created: true;
      conversation_created: boolean;
      contact_created: boolean;
    };
  };
  /** GET /messages/{message_id} */
  getMessage: {
    query: Record<string, never>;
    body: never;
    data: Message;
    meta: Meta;
  };
  /** GET /comment-rules */
  listCommentRules: {
    query: {
      /** Batasi ke satu akun Instagram */
      endpoint_id?: string;
      /** `next_cursor` dari halaman sebelumnya (jangan diurai). */
      cursor?: string;
      limit?: number;
    };
    body: never;
    data: Array<CommentRule>;
    item: CommentRule;
    meta: Meta & {
      pagination: CursorPagination;
    };
  };
  /** POST /comment-rules */
  createCommentRule: {
    query: Record<string, never>;
    body: CommentRuleInput;
    data: CommentRule;
    meta: Meta;
  };
  /** GET /comment-rules/{rule_id} */
  getCommentRule: {
    query: Record<string, never>;
    body: never;
    data: CommentRule;
    meta: Meta;
  };
  /** PATCH /comment-rules/{rule_id} */
  updateCommentRule: {
    query: Record<string, never>;
    body: CommentRulePatch;
    data: CommentRule;
    meta: Meta;
  };
  /** DELETE /comment-rules/{rule_id} */
  deleteCommentRule: {
    query: Record<string, never>;
    body: never;
    data: unknown;
    meta: Meta;
  };
  /** GET /contacts */
  listContacts: {
    query: {
      /** Nama, nomor, email, atau perusahaan (maks. 100 karakter). */
      search?: string;
      group_id?: string;
      /** Satu tag. */
      tag?: string;
      /** Hanya kontak yang berubah sejak waktu ini (ISO 8601). Urutan menjadi `updated_at` naik — untuk sinkron bertahap; tanpa parameter ini urutannya terbaru dibuat. */
      updated_from?: string;
      page?: number;
      per_page?: number;
    };
    body: never;
    data: Array<Contact>;
    item: Contact;
    meta: Meta & {
      pagination: Pagination;
    };
  };
  /** POST /contacts */
  createContact: {
    query: Record<string, never>;
    body: ContactInput;
    data: Contact;
    meta: Meta;
  };
  /** POST /contacts/upsert */
  upsertContact: {
    query: Record<string, never>;
    body: ContactInput & {
      match_on?: "phone_number" | "email";
    };
    data: Contact;
    meta: Meta & {
      created: boolean;
      redirected_from?: string | null;
    };
  };
  /** GET /contacts/lookup */
  lookupContact: {
    query: {
      phone_number?: string;
      email?: string;
      channel?: ChannelName;
      external_id?: string;
      /** Akun tempat identitas Instagram/Messenger dikenal (bersama `channel` + `external_id`). */
      endpoint_id?: string;
    };
    body: never;
    data: Contact;
    meta: Meta & {
      redirected_from?: string | null;
      matched_by?: "phone_number" | "email" | "identity";
    };
  };
  /** GET /contacts/{contact_id} */
  getContact: {
    query: Record<string, never>;
    body: never;
    data: Contact;
    meta: Meta & {
      redirected_from?: string | null;
    };
  };
  /** PATCH /contacts/{contact_id} */
  updateContact: {
    query: Record<string, never>;
    body: ContactPatch;
    data: Contact;
    meta: Meta & {
      redirected_from?: string | null;
    };
  };
  /** GET /contact-groups */
  listContactGroups: {
    query: {
      search?: string;
      page?: number;
      per_page?: number;
    };
    body: never;
    data: Array<ContactGroup>;
    item: ContactGroup;
    meta: Meta & {
      pagination: Pagination;
    };
  };
  /** GET /pipelines */
  listPipelines: {
    query: Record<string, never>;
    body: never;
    data: Array<Pipeline>;
    meta: Meta;
  };
  /** POST /leads */
  createLead: {
    query: Record<string, never>;
    body: CreateLeadRequest;
    data: Lead;
    meta: Meta & {
      created: boolean;
      contact_created: boolean;
    };
  };
  /** GET /leads/{lead_id} */
  getLead: {
    query: Record<string, never>;
    body: never;
    data: Lead;
    meta: Meta;
  };
  /** GET /broadcasts */
  listBroadcasts: {
    query: {
      status?: BroadcastStatus;
      endpoint_id?: string;
      page?: number;
      per_page?: number;
    };
    body: never;
    data: Array<Broadcast>;
    item: Broadcast;
    meta: Meta & {
      pagination: Pagination;
    };
  };
  /** POST /broadcasts */
  createBroadcast: {
    query: Record<string, never>;
    body: CreateBroadcastRequest;
    data: Broadcast;
    meta: Meta & {
      accepted_recipients: number;
      rejected_count: number;
      rejected_recipients: Array<RejectedRecipient>;
    };
  };
  /** GET /broadcasts/{broadcast_id} */
  getBroadcast: {
    query: Record<string, never>;
    body: never;
    data: Broadcast;
    meta: Meta;
  };
  /** GET /broadcasts/{broadcast_id}/recipients */
  listBroadcastRecipients: {
    query: {
      status?: BroadcastRecipientStatus;
      page?: number;
      per_page?: number;
    };
    body: never;
    data: Array<BroadcastRecipient>;
    item: BroadcastRecipient;
    meta: Meta & {
      pagination: Pagination;
    };
  };
  /** POST /broadcasts/{broadcast_id}/cancel */
  cancelBroadcast: {
    query: Record<string, never>;
    body: never;
    data: Broadcast;
    meta: Meta;
  };
  /** GET /followups */
  listFollowups: {
    query: {
      status?: "draft" | "active" | "stopped";
      page?: number;
      per_page?: number;
    };
    body: never;
    data: Array<Followup>;
    item: Followup;
    meta: Meta & {
      pagination: Pagination;
    };
  };
  /** GET /followups/{followup_id} */
  getFollowup: {
    query: Record<string, never>;
    body: never;
    data: Followup;
    meta: Meta;
  };
  /** GET /followups/{followup_id}/enrollments */
  listFollowupEnrollments: {
    query: {
      status?: EnrollmentStatus;
      contact_id?: string;
      page?: number;
      per_page?: number;
    };
    body: never;
    data: Array<Enrollment>;
    item: Enrollment;
    meta: Meta & {
      pagination: Pagination;
    };
  };
  /** POST /followups/{followup_id}/enrollments */
  enrollFollowup: {
    query: Record<string, never>;
    body: EnrollRequest;
    data: Enrollment;
    meta: Meta & {
      created: boolean;
      contact_created: boolean;
    };
  };
  /** DELETE /followups/{followup_id}/enrollments/{contact_id} */
  unenrollFollowup: {
    query: Record<string, never>;
    body: never;
    data: Enrollment;
    meta: Meta & {
      stopped_messages?: number;
    };
  };
  /** GET /webhooks */
  listWebhooks: {
    query: Record<string, never>;
    body: never;
    data: Array<WebhookSubscription>;
    meta: Meta;
  };
  /** POST /webhooks */
  createWebhook: {
    query: Record<string, never>;
    body: WebhookInput;
    data: WebhookSubscription & {
      signing_secret: string;
    };
    meta: Meta;
  };
  /** PATCH /webhooks/{webhook_id} */
  updateWebhook: {
    query: Record<string, never>;
    body: {
      url?: string;
      events?: Array<WebhookSubscribableEvent>;
      description?: string | null;
      /** `true` pada langganan yang dinonaktifkan otomatis menghidupkannya lagi dari nol. */
      enabled?: boolean;
    };
    data: WebhookSubscription;
    meta: Meta;
  };
  /** DELETE /webhooks/{webhook_id} */
  deleteWebhook: {
    query: Record<string, never>;
    body: never;
    data: {
      id?: string;
      deleted?: true;
    };
    meta: Meta;
  };
  /** POST /webhooks/{webhook_id}/test */
  testWebhook: {
    query: Record<string, never>;
    body: never;
    data: {
      delivered: boolean;
      response_status: number | null;
      duration_ms: number;
      error?: string | null;
    };
    meta: Meta;
  };
  /** POST /webhooks/{webhook_id}/rotate-secret */
  rotateWebhookSecret: {
    query: Record<string, never>;
    body: never;
    data: {
      signing_secret: string;
      previous_secret_expires_at: string;
    };
    meta: Meta;
  };
  /** GET /email-broadcasts */
  listEmailBroadcasts: {
    query: {
      status?: EmailBroadcastStatus;
      /** cari nama */
      search?: string;
      page?: number;
      per_page?: number;
    };
    body: never;
    data: Array<EmailBroadcastSummary>;
    item: EmailBroadcastSummary;
    meta: Meta & {
      pagination: Pagination;
    };
  };
  /** POST /email-broadcasts */
  createEmailBroadcast: {
    query: Record<string, never>;
    body: CreateEmailBroadcastRequest;
    data: EmailBroadcast;
    meta: Meta;
  };
  /** GET /email-broadcasts/senders */
  listEmailBroadcastSenders: {
    query: Record<string, never>;
    body: never;
    data: Array<EmailBroadcastSender>;
    meta: Meta;
  };
  /** POST /email-broadcasts/audience/estimate */
  estimateEmailBroadcastAudience: {
    query: Record<string, never>;
    body: {
      audience: EmailBroadcastAudience;
    };
    data: {
      estimated_total?: number;
      max_recipients?: number;
    };
    meta: Meta;
  };
  /** GET /email-broadcasts/suppressions */
  listEmailBroadcastSuppressions: {
    query: {
      /** cari alamat */
      search?: string;
      page?: number;
      per_page?: number;
    };
    body: never;
    data: Array<EmailBroadcastSuppression>;
    item: EmailBroadcastSuppression;
    meta: Meta & {
      pagination: Pagination;
    };
  };
  /** POST /email-broadcasts/suppressions */
  addEmailBroadcastSuppression: {
    query: Record<string, never>;
    body: {
      email: string;
    };
    data: EmailBroadcastSuppression;
    meta: Meta;
  };
  /** DELETE /email-broadcasts/suppressions/{suppression_id} */
  removeEmailBroadcastSuppression: {
    query: Record<string, never>;
    body: never;
    data: {
      id?: string;
      email?: string;
      removed?: boolean;
    };
    meta: Meta;
  };
  /** GET /email-broadcasts/{broadcast_id} */
  getEmailBroadcast: {
    query: Record<string, never>;
    body: never;
    data: EmailBroadcast;
    meta: Meta;
  };
  /** PATCH /email-broadcasts/{broadcast_id} */
  updateEmailBroadcast: {
    query: Record<string, never>;
    body: EmailBroadcastInput;
    data: EmailBroadcast;
    meta: Meta;
  };
  /** DELETE /email-broadcasts/{broadcast_id} */
  deleteEmailBroadcast: {
    query: Record<string, never>;
    body: never;
    data: {
      id?: string;
      deleted?: boolean;
    };
    meta: Meta;
  };
  /** POST /email-broadcasts/{broadcast_id}/test */
  sendEmailBroadcastTest: {
    query: Record<string, never>;
    body: {
      emails: Array<string>;
    };
    data: {
      results?: Array<{
        email?: string;
        sent?: boolean;
        error?: string | null;
      }>;
    };
    meta: Meta;
  };
  /** POST /email-broadcasts/{broadcast_id}/send */
  sendEmailBroadcast: {
    query: Record<string, never>;
    body: {
      scheduled_at?: string | null;
    };
    data: EmailBroadcast;
    meta: Meta;
  };
  /** POST /email-broadcasts/{broadcast_id}/unschedule */
  unscheduleEmailBroadcast: {
    query: Record<string, never>;
    body: never;
    data: EmailBroadcast;
    meta: Meta;
  };
  /** POST /email-broadcasts/{broadcast_id}/pause */
  pauseEmailBroadcast: {
    query: Record<string, never>;
    body: never;
    data: EmailBroadcast;
    meta: Meta;
  };
  /** POST /email-broadcasts/{broadcast_id}/resume */
  resumeEmailBroadcast: {
    query: Record<string, never>;
    body: never;
    data: EmailBroadcast;
    meta: Meta;
  };
  /** POST /email-broadcasts/{broadcast_id}/cancel */
  cancelEmailBroadcast: {
    query: Record<string, never>;
    body: never;
    data: EmailBroadcast;
    meta: Meta;
  };
  /** GET /email-broadcasts/{broadcast_id}/recipients */
  listEmailBroadcastRecipients: {
    query: {
      status?: "pending" | "sending" | "sent" | "delivered" | "bounced" | "complained" | "failed" | "skipped";
      search?: string;
      page?: number;
      per_page?: number;
    };
    body: never;
    data: Array<EmailBroadcastRecipient>;
    item: EmailBroadcastRecipient;
    meta: Meta & {
      pagination: Pagination;
    };
  };
}
