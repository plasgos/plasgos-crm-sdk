# Dibangkitkan dari openapi/openapi-v3.json oleh scripts/generate-types.mjs — jangan diubah manual.
# API 3.0.0-rc.4
"""Tipe API v3 (TypedDict) — format kabel (snake_case), sama dengan `ApiResponse.data`."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, Dict, List, Literal, Optional, TypedDict, Union

if TYPE_CHECKING:
    from .content import TemplateContent


class Meta(TypedDict):
    request_id: str


class Pagination(TypedDict):
    page: int
    per_page: int
    total: int
    total_pages: int
    has_next_page: bool
    has_prev_page: bool


class CursorPagination(TypedDict):
    next_cursor: Optional[str]
    has_next_page: bool


class ErrorObjectFieldsItem(TypedDict):
    field: str
    code: str
    message: str


class ErrorObject(TypedDict):
    #: Kode mesin yang stabil — bercabanglah dengan ini. Katalog lengkap (status HTTP & arti) ada di `components.x-error-codes`; kode baru bisa bertambah.
    code: str
    type: Literal["invalid_request", "authentication_error", "permission_error", "not_found", "conflict", "rate_limit_error", "api_error", "channel_error", "service_unavailable"]
    details: Optional[Dict[str, Any]]
    fields: List[ErrorObjectFieldsItem]
    doc_url: str


class MeTenant(TypedDict):
    id: str
    name: str


class _MeApiKeyRequired(TypedDict):
    #: 6 karakter awal untuk identifikasi
    prefix: str
    status: Literal["active"]


class MeApiKey(_MeApiKeyRequired, total=False):
    approved_at: Optional[str]


class MeQuota(TypedDict):
    #: null = tak terbatas
    daily_limit: Optional[int]
    used_today: int
    resets_at: str
    per_minute_limit: int


class MeWebhooks(TypedDict, total=False):
    count: int


class Me(TypedDict):
    tenant: MeTenant
    api_key: MeApiKey
    scopes: List[Scope]
    quota: MeQuota
    webhooks: MeWebhooks


class Channel(TypedDict):
    name: ChannelName
    label: str
    transports: List[Transport]
    #: Termasuk paket langganan tenant
    entitled: bool
    #: Channel benar-benar bisa dipakai mengirim saat ini
    operational: bool


class EndpointCapabilities(TypedDict):
    #: Bisnis boleh memulai percakapan: WhatsApp resmi (dengan template) & WhatsApp perangkat
    can_initiate: bool
    requires_template_outside_window: bool
    content_types: List[ContentType]
    #: Bisa dipakai `POST /broadcasts`. v3.0: hanya WhatsApp resmi.
    broadcast: bool


class Endpoint(TypedDict):
    #: endpoint_id
    id: str
    channel: ChannelName
    #: null untuk channel tanpa transport (Instagram, Messenger)
    transport: Optional[Transport]
    #: Nama tampilan; bisa diganti tenant di dashboard
    label: str
    #: Alamat asli: nomor E.164 (WhatsApp) atau @username (Instagram) — tidak ikut berubah bila label diganti
    address: Optional[str]
    status: Literal["ready", "not_ready", "disconnected"]
    capabilities: EndpointCapabilities
    #: Nama terverifikasi/akun di channel
    name: Optional[str]
    #: Status mentah dari penyedia (mis. connected, active, disconnected), atau `frozen` = beku karena langganan CRM berakhir (`status: not_ready`)
    status_detail: Optional[str]
    created_at: Optional[str]
    #: Terisi selama titik kirim beku karena langganan CRM berakhir
    frozen_at: Optional[str]
    picture_url: Optional[str]
    #: Izin Meta yang diberikan (Instagram, Messenger); kosong untuk channel lain
    scopes: List[str]


class ChannelConnectRequest(TypedDict):
    flow: ConnectableChannel
    return_url: str


class ChannelConnectResponse(TypedDict):
    authorize_url: str
    #: Batas menyelesaikan login
    state_expires_at: Optional[str]


class PendingChannelAccount(TypedDict):
    id: str
    name: Optional[str]
    picture_url: Optional[str]


class ChannelSelectRequest(TypedDict):
    flow: ConnectableChannel
    account_id: str


class ChannelDisconnectedEvent(TypedDict):
    """Data event `channel.disconnected`."""

    endpoint_id: str
    channel: ChannelName
    #: `user` (diputus tenant), `deauthorized` / `revoked` (izin dicabut di Meta), `freeze_expired` (beku terlalu lama). Daftar terbuka.
    reason: Optional[str]


class ChannelFrozenEvent(TypedDict):
    """Data event `channel.frozen`: langganan CRM berakhir."""

    endpoint_id: str
    channel: ChannelName
    frozen_at: Optional[str]


class ChannelUnfrozenEvent(TypedDict):
    """Data event `channel.unfrozen`: titik kirim bisa dipakai lagi tanpa dihubungkan ulang."""

    endpoint_id: str
    channel: ChannelName


class _TemplateParametersItemRequired(TypedDict):
    param: str
    component: Literal["header", "body", "button"]


class TemplateParametersItem(_TemplateParametersItemRequired, total=False):
    example: Optional[str]


class TemplateHeader(TypedDict, total=False):
    """Format header; media/lokasi bukan variabel"""

    format: Literal["text", "image", "video", "document", "location"]


class Template(TypedDict):
    #: Dipakai sebagai content.template.template_id
    id: str
    #: Id template di Meta; juga diterima sebagai template_id
    meta_template_id: Optional[str]
    name: str
    language: Optional[str]
    category: Literal["marketing", "utility", "authentication", None]
    status: Literal["approved"]
    #: Teks body dengan placeholder
    preview: Optional[str]
    #: Variabel yang wajib dipetakan di content.template.variables (kunci param persis: named, header.N, button.N)
    parameters: List[TemplateParametersItem]
    #: Format header; media/lokasi bukan variabel
    header: Optional[TemplateHeader]
    parameter_format: Literal["named", "positional"]


class _TemplateVariableRequired(TypedDict):
    key: str
    placeholder: str
    label: str


class TemplateVariable(_TemplateVariableRequired, total=False):
    example: Optional[str]


class TemplateVariableValue(TypedDict):
    #: Nama/nomor parameter template
    param: str
    #: `dynamic` = placeholder global (mis. `{{full_name}}`) diisi saat kirim; `custom` = nilai apa adanya.
    type: Literal["dynamic", "custom"]
    value: str


class _ContentTextTextRequired(TypedDict):
    body: str


class ContentTextText(_ContentTextTextRequired, total=False):
    preview_url: bool


class ContentText(TypedDict):
    type: Literal["text"]
    text: ContentTextText


class _ContentMediaMediaRequired(TypedDict):
    #: URL https yang bisa diunduh publik
    url: str


class ContentMediaMedia(_ContentMediaMediaRequired, total=False):
    """URL diunduh oleh channel/server — wajib alamat publik (alamat privat/lokal ditolak `media_url_rejected`)."""

    caption: Optional[str]
    file_name: Optional[str]
    mime_type: Optional[str]


class ContentMedia(TypedDict):
    type: Literal["image", "video", "audio", "document"]
    #: URL diunduh oleh channel/server — wajib alamat publik (alamat privat/lokal ditolak `media_url_rejected`).
    media: ContentMediaMedia


class _ContentTemplateTemplateLocationRequired(TypedDict):
    latitude: float
    longitude: float


class ContentTemplateTemplateLocation(_ContentTemplateTemplateLocationRequired, total=False):
    """Wajib hanya untuk template berheader LOKASI. Header gambar/video/dokumen memakai media template yang disetujui."""

    name: Optional[str]
    address: Optional[str]


class _ContentTemplateTemplateRequired(TypedDict):
    template_id: str


class ContentTemplateTemplate(_ContentTemplateTemplateRequired, total=False):
    variables: List[TemplateVariableValue]
    #: Wajib hanya untuk template berheader LOKASI. Header gambar/video/dokumen memakai media template yang disetujui.
    location: Optional[ContentTemplateTemplateLocation]


class ContentTemplate(TypedDict):
    type: Literal["template"]
    template: ContentTemplateTemplate


class _SendMessageRequestRequired(TypedDict):
    endpoint_id: str
    #: Penerima. Instagram/Messenger: `channel` + `external_id` (pelanggan harus pernah menghubungi akun ini). Email: `email` atau `channel: email` + `external_id` — ke kotak masuk email, alamat baru menjadi kontak baru; ke channel lain hanya kontak yang sudah ada. Kontak BARU dibuat untuk WhatsApp (dari `phone_number`, memakai field profil) dan email.
    contact: ContactRef
    content: Union[Content, TemplateContent]


class SendMessageRequest(_SendMessageRequestRequired, total=False):
    #: Rujukan bebas dari klien (mis. id pesanan); dikembalikan di `Message.client_reference`.
    client_reference: Optional[str]
    #: Opsi kirim per channel. Saat ini hanya email (`subject` wajib).
    channel_options: Optional[EmailChannelOptions]


class SendOptionsContactId(TypedDict):
    id: str
    name: Optional[str]
    #: E.164
    phone_number: Optional[str]


class SendOptionsOptionsItem(TypedDict):
    endpoint: EndpointSummary
    #: Ada format pesan yang sah ke penerima ini lewat titik kirim ini.
    can_send: bool
    #: Hanya template yang sah (mis. di luar jendela 24 jam WhatsApp resmi).
    requires_template: bool
    content_types: List[str]
    reason: Optional[str]
    reason_label: Optional[str]
    existing_conversation_id: Optional[str]


class SendOptions(TypedDict):
    #: Null bila penerima belum terdaftar sebagai kontak.
    contact: Optional[SendOptionsContactId]
    options: List[SendOptionsOptionsItem]


class MessageError(TypedDict, total=False):
    code: str
    message: str


class Message(TypedDict):
    id: str
    conversation_id: str
    contact_id: Optional[str]
    endpoint_id: Optional[str]
    channel: ChannelName
    direction: Literal["inbound", "outbound"]
    #: Bentuk sama dengan `Content`. Template diringkas: `template_id`, `name`, `language`, `category`, `preview`. Jenis lain (lokasi, interaktif, …) dikirim apa adanya di bawah kuncinya.
    content: Dict[str, Any]
    status: MessageStatus
    error: Optional[MessageError]
    client_reference: Optional[str]
    created_at: str
    #: Waktu perubahan status terakhir yang tercatat.
    timestamp: Optional[str]
    email: Optional[MessageEmail]
    customer: Optional[MessageCustomer]


class ContactInput(TypedDict, total=False):
    """Minimal salah satu dari phone_number atau email."""

    name: Optional[str]
    phone_number: Optional[str]
    #: Disimpan huruf kecil
    email: Optional[str]
    company_name: Optional[str]
    tags: List[str]
    group_ids: List[str]
    lifecycle_stage: Optional[str]
    locale: Optional[str]
    timezone: Optional[str]
    #: Digabung per kunci; nilai null menghapus kunci. Kunci yang punya definisi field kustom divalidasi tipenya (`invalid_custom_field`).
    custom_fields: Dict[str, Any]


class ContactPatch(TypedDict, total=False):
    """Hanya field yang dikirim yang diubah. `tags` & `group_ids` berbentuk `{add, remove}` (tak pernah menimpa seluruh daftar)."""

    name: Optional[str]
    #: Dinormalisasi; nomor milik kontak lain → `identity_taken`
    phone_number: str
    email: Optional[str]
    company_name: Optional[str]
    lifecycle_stage: Optional[str]
    #: Digabung per kunci; nilai null menghapus kunci
    custom_fields: Dict[str, Any]
    tags: AddRemove
    group_ids: AddRemove
    locale: Optional[str]
    timezone: Optional[str]


class AddRemove(TypedDict, total=False):
    add: List[str]
    remove: List[str]


class Contact(TypedDict):
    id: str
    name: Optional[str]
    #: E.164
    phone_number: Optional[str]
    email: Optional[str]
    company_name: Optional[str]
    tags: List[str]
    group_ids: List[str]
    lifecycle_stage: Optional[str]
    custom_fields: Dict[str, Any]
    source: str
    created_at: str
    updated_at: str
    locale: Optional[str]
    timezone: Optional[str]


class ContactGroup(TypedDict):
    id: str
    name: str
    total_contacts: int


class PipelineStagesItem(TypedDict):
    id: str
    name: str
    order: int
    kind: Literal["open", "won", "lost"]


class Pipeline(TypedDict):
    id: str
    name: str
    is_default: bool
    stages: List[PipelineStagesItem]


class _CreateLeadRequestRequired(TypedDict):
    #: Kontak; dicari, atau DIBUAT bila belum ada dan penandanya `phone_number`/`email` (profil hanya untuk kontak baru). Identitas channel harus sudah dikenal.
    contact: ContactRef
    pipeline_id: str


class CreateLeadRequest(_CreateLeadRequestRequired, total=False):
    #: Bawaan = stage pertama
    stage_id: Optional[str]
    score: Optional[int]
    tags: List[str]
    #: Catatan pertama lead.
    note: Optional[str]
    #: Asal lead, mis. wordpress:cf7:12
    source_detail: Optional[str]


class LeadStage(TypedDict):
    id: str
    name: str


class Lead(TypedDict):
    id: str
    contact_id: str
    pipeline_id: str
    stage: LeadStage
    status: Literal["open", "converted", "lost"]
    score: Optional[int]
    tags: List[str]
    source: str
    source_detail: Optional[str]
    created_at: str
    updated_at: str


class _CreateBroadcastRequestContentTemplateLocationRequired(TypedDict):
    latitude: float
    longitude: float


class CreateBroadcastRequestContentTemplateLocation(_CreateBroadcastRequestContentTemplateLocationRequired, total=False):
    """Wajib hanya untuk template berheader LOKASI. Header gambar/video/dokumen memakai media template yang disetujui."""

    name: Optional[str]
    address: Optional[str]


class _CreateBroadcastRequestContentTemplateRequired(TypedDict):
    template_id: str


class CreateBroadcastRequestContentTemplate(_CreateBroadcastRequestContentTemplateRequired, total=False):
    variables: List[TemplateVariableValue]
    #: Wajib hanya untuk template berheader LOKASI. Header gambar/video/dokumen memakai media template yang disetujui.
    location: Optional[CreateBroadcastRequestContentTemplateLocation]


class CreateBroadcastRequestContent(TypedDict):
    """Broadcast WhatsApp resmi wajib template."""

    type: Literal["template"]
    template: CreateBroadcastRequestContentTemplate


class _CreateBroadcastRequestAudienceRecipientsItemRequired(TypedDict):
    phone_number: str


class CreateBroadcastRequestAudienceRecipientsItem(_CreateBroadcastRequestAudienceRecipientsItemRequired, total=False):
    name: Optional[str]


class CreateBroadcastRequestAudience(TypedDict, total=False):
    """TEPAT SATU dari contact_ids, group_ids, recipients. Maks. 1000 penerima setelah diurai (sama dengan kuota harian integrasi)."""

    contact_ids: List[str]
    #: Anggota grup diurai saat permintaan diterima.
    group_ids: List[str]
    recipients: List[CreateBroadcastRequestAudienceRecipientsItem]


class _CreateBroadcastRequestRequired(TypedDict):
    name: str
    #: Titik kirim WhatsApp resmi (`phone_number_id`). v3.0 hanya broadcast resmi.
    endpoint_id: str
    #: Broadcast WhatsApp resmi wajib template.
    content: Union[CreateBroadcastRequestContent, TemplateContent]
    #: TEPAT SATU dari contact_ids, group_ids, recipients. Maks. 1000 penerima setelah diurai (sama dengan kuota harian integrasi).
    audience: CreateBroadcastRequestAudience


class CreateBroadcastRequest(_CreateBroadcastRequestRequired, total=False):
    description: Optional[str]
    #: ISO 8601 dengan zona waktu; null = sekarang.
    scheduled_at: Optional[str]


class BroadcastSummary(TypedDict):
    """Hitungan penerima per status publik (antrean/jeda = pending, ditolak = failed)."""

    total: int
    pending: int
    sent: int
    delivered: int
    read: int
    failed: int
    cancelled: int


class Broadcast(TypedDict):
    id: str
    name: str
    description: Optional[str]
    endpoint_id: str
    channel: ChannelName
    transport: Transport
    status: BroadcastStatus
    scheduled_at: str
    #: Hitungan penerima per status publik (antrean/jeda = pending, ditolak = failed).
    summary: BroadcastSummary
    created_at: str
    completed_at: Optional[str]


class BroadcastRecipientError(TypedDict, total=False):
    code: str
    message: str


class BroadcastRecipient(TypedDict):
    contact_id: Optional[str]
    phone_number: str
    status: BroadcastRecipientStatus
    message_id: Optional[str]
    error: Optional[BroadcastRecipientError]
    updated_at: Optional[str]


class FollowupEndpoint(TypedDict):
    id: Optional[str]
    channel: ChannelName
    transport: Optional[str]


class FollowupStepsItemDelay(TypedDict, total=False):
    value: int
    unit: Literal["minutes", "day", "month"]


class _FollowupStepsItemRequired(TypedDict):
    order: int
    name: str
    delay: FollowupStepsItemDelay


class FollowupStepsItem(_FollowupStepsItemRequired, total=False):
    #: Jumlah pesan di langkah ini
    messages: int


class _FollowupRequired(TypedDict):
    id: str
    title: str
    #: draft = belum aktif; active = menerima pendaftaran; stopped = dijeda/dibatalkan di dashboard.
    status: Literal["draft", "active", "stopped"]
    endpoint: FollowupEndpoint
    steps: List[FollowupStepsItem]
    created_at: str


class Followup(_FollowupRequired, total=False):
    category: Optional[str]


class _EnrollRequestRequired(TypedDict):
    #: Kontak; dicari, atau DIBUAT bila belum ada dan penandanya `phone_number`/`email` (profil hanya untuk kontak baru). Identitas channel harus sudah dikenal.
    contact: ContactRef


class EnrollRequest(_EnrollRequestRequired, total=False):
    #: ISO 8601 dengan zona waktu; null = sekarang. Langkah pertama dijadwalkan sesuai jedanya dari waktu ini.
    start_at: Optional[str]
    client_reference: Optional[str]


class Enrollment(TypedDict):
    followup_id: str
    contact_id: str
    status: EnrollmentStatus
    current_step: Optional[int]
    next_run_at: Optional[str]
    started_at: str
    stopped_at: Optional[str]
    stop_reason: Optional[str]
    client_reference: Optional[str]


class _WebhookInputRequired(TypedDict):
    #: Wajib https dan alamat publik (IP privat, localhost, `::ffff:`, CGNAT, dan hasil DNS ke alamat privat ditolak). Diperiksa lagi saat kirim.
    url: str
    #: Duplikat dibuang. `webhook.test` hanya dikirim lewat `POST /webhooks/{id}/test`.
    events: List[WebhookSubscribableEvent]


class WebhookInput(_WebhookInputRequired, total=False):
    description: Optional[str]


class WebhookSubscriptionLastDelivery(TypedDict, total=False):
    at: str
    response_status: Optional[int]
    succeeded: bool


class _WebhookSubscriptionRequired(TypedDict):
    id: str
    url: str
    events: List[WebhookEventType]
    description: Optional[str]
    enabled: bool
    last_delivery: Optional[WebhookSubscriptionLastDelivery]
    created_at: str


class WebhookSubscription(_WebhookSubscriptionRequired, total=False):
    disabled_reason: Optional[str]


class WebhookEvent(TypedDict):
    id: str
    type: WebhookEventType
    api_version: Literal["v3"]
    created_at: str
    #: Objek sumber daya, bentuknya sama dengan GET di API (Message, Contact, Lead, Broadcast, Enrollment, DealEvent, WebchatVisitorIdentified, EmailMessageBounced, EmailBroadcast, EmailBroadcastUnsubscribed, Endpoint, ChannelDisconnectedEvent, ChannelFrozenEvent, ChannelUnfrozenEvent, InstagramCommentReplied, InstagramCommentReplyFailed).
    data: Dict[str, Any]


class EndpointSummary(TypedDict):
    id: str
    channel: ChannelName
    transport: Optional[str]
    label: str
    status: Literal["ready", "not_ready", "disconnected"]


class RejectedRecipient(TypedDict):
    contact_id: Optional[str]
    phone_number: Optional[str]
    code: str
    message: str


class DealEventStage(TypedDict, total=False):
    id: str
    name: Optional[str]


class DealEvent(TypedDict, total=False):
    """Data event `deal.won` / `deal.lost` (v3.0 belum punya endpoint deal)."""

    id: str
    title: Optional[str]
    contact_id: Optional[str]
    pipeline_id: Optional[str]
    stage: Optional[DealEventStage]
    status: Optional[str]
    value: Optional[float]
    currency: Optional[str]
    occurred_at: Optional[str]


class ContactRef(TypedDict, total=False):
    """SATU cara menyebut "siapa" di seluruh API v3 (pesan, lead, followup). Penanda utama: `id` (kontak yang sudah ada; tak boleh digabung field lain), atau `phone_number`, atau `channel` + `external_id`, atau `email` — bila beberapa diisi, dipilih berurutan `phone_number` → `channel`/`external_id` → `email`. Field profil (`name`, `email`, `company_name`, `tags`, `lifecycle_stage`, `locale`, `timezone`) HANYA mengisi kontak yang BARU dibuat; kontak yang sudah ada tidak diubah (pakai `POST /contacts/upsert`). Kueri `GET /messages/send-options` & `GET /contacts/lookup` memakai kunci yang sama secara datar (`contact_id` untuk `id`). Bentuk salah → `422 validation_failed` dengan `fields`. Channel `email`: `{ "channel": "email", "external_id": "<alamat>" }` sama dengan `{ "email": "<alamat>" }` — dicari di field email kontak lalu identitas email; ke kotak masuk email, alamat yang belum terdaftar dibuat menjadi kontak baru."""

    #: Id kontak yang sudah ada (kontak gabungan diikuti ke tujuannya).
    id: str
    #: Nomor WhatsApp, format bebas (`0812…`, `62812…`, `+62 812…`).
    phone_number: str
    channel: ChannelName
    #: Id pelanggan di channel (IGSID/PSID; WhatsApp = nomor; webchat = `vis_…`; email = alamat email). Berpasangan dengan `channel`.
    external_id: str
    #: Alamat email. Kirim pesan: kontak yang sudah ada (field email / identitas email); ke kotak masuk email, alamat yang belum terdaftar menjadi kontak baru. Lead & followup: dicari, dibuat bila belum ada.
    email: str
    name: Optional[str]
    company_name: Optional[str]
    tags: List[str]
    lifecycle_stage: Optional[str]
    locale: Optional[str]
    timezone: Optional[str]


class _WebchatVisitorIdentifiedRequired(TypedDict):
    #: Id pengunjung (`vis_…`) — juga `external_id` identitas webchat kontak.
    visitor_id: str
    channel: Literal["webchat"]
    #: Id widget (`wgt_…`).
    endpoint_id: str
    trust_level: Literal["contact_provided", "verified"]
    method: Literal["prechat", "identity_token", "otp_email"]
    identified_at: str


class WebchatVisitorIdentified(_WebchatVisitorIdentifiedRequired, total=False):
    """Data event `webchat.visitor.identified`: pengunjung widget website naik tingkat kepercayaan — mengisi formulir perkenalan (`contact_provided`) atau terbukti lewat login website / kode email (`verified`). Tanpa email/nama: ambil lewat `GET /contacts/{contact_id}`."""

    #: Kontak pengunjung; null bila pengunjung belum pernah menulis/mengisi formulir.
    contact_id: Optional[str]
    #: `sub` identity token (pengguna website) bila `method: identity_token`.
    external_user_id: Optional[str]
    #: Domain email pengunjung (mis. `perusahaan.co.id`) untuk segmentasi B2B; alamat lengkap tak dikirim.
    email_domain: Optional[str]


class EmailChannelOptions(TypedDict, total=False):
    """Opsi kirim channel email (E7c). Setiap `POST /messages` ke kotak masuk email = **email baru** dengan subjek ini (thread baru di percakapan pelanggan; balasan pelanggan masuk ke thread yang sama). Aturan rinci diperiksa channel email → `422 channel_options_invalid` dengan `fields` (`channel_options.<field>`). Lampiran email belum tersedia lewat API. Channel lain menolak opsi apa pun (`422 channel_options_unsupported`)."""

    #: WAJIB untuk kotak masuk email. Satu baris.
    subject: str
    #: Penerima Cc (maks. 20, tanpa ganda).
    cc: List[str]
    #: Penerima Bcc (maks. 20) — tak terlihat penerima lain.
    bcc: List[str]
    #: `false` = tanpa tanda tangan bawaan kotak masuk.
    include_signature: bool


class MessageCustomer(TypedDict):
    """Lawan bicara di Instagram & Messenger, sama untuk pesan masuk dan keluar. `null` untuk channel lain (ambil lewat `GET /contacts/{contact_id}`) dan di jawaban `POST /messages`."""

    #: Id pelanggan di akun ini (IGSID atau PSID). Pakai sebagai `contact.external_id` untuk membalas.
    external_id: str
    name: Optional[str]
    #: Username Instagram tanpa `@`; selalu `null` di Messenger.
    username: Optional[str]
    #: Foto profil dari Meta. Tautannya bisa kedaluwarsa.
    picture_url: Optional[str]


_MessageEmailRequired = TypedDict(
    "_MessageEmailRequired",
    {
        "subject": "Optional[str]",
        #: Kelompok email per subjek di dalam percakapan (`thr_…`).
        "thread_key": "Optional[str]",
        "from": "Optional[EmailParty]",
        "to": "List[EmailParty]",
        "cc": "List[EmailParty]",
        #: Email MASUK: `true` = pengirim terverifikasi (DMARC lolos, atau tanpa DMARC & DKIM/SPF lolos); `false` = alamat pengirim bisa dipalsukan — jangan memproses perubahan pesanan/data pribadi tanpa konfirmasi. `null` untuk email keluar.
        "sender_verified": "Optional[bool]",
        #: Email otomatis (balasan otomatis, cuti, milis).
        "auto_submitted": "bool",
    },
)


class MessageEmail(_MessageEmailRequired):
    """Ringkasan email untuk pesan channel `email` (E7c); `null` untuk channel lain. Isi email ada di `content.text.body` (teks bersih, kutipan balasan sudah dipotong)."""


class EmailParty(TypedDict):
    address: str
    name: Optional[str]


class EmailMessageBouncedRecipientsItem(TypedDict):
    address: str
    #: Alasan dari server penerima (mis. `550 5.1.1 user unknown`).
    detail: Optional[str]


class EmailMessageBounced(TypedDict):
    """Data event `email.message.bounced` (E7c): email keluar ditolak PERMANEN oleh server penerima (alamat tidak ada / domain mati). Pesannya sudah `status: failed` (`GET /messages/{message_id}`), dan alamat yang ditolak masuk daftar blokir — kiriman berikutnya ke alamat itu dijawab `422 recipient_suppressed`. Perbaiki alamat kontak sebelum mengirim lagi."""

    #: Id pesan (sama dengan `Message.id`).
    message_id: str
    conversation_id: str
    contact_id: Optional[str]
    #: Id kotak masuk email pengirim (`mbx_…`).
    endpoint_id: str
    channel: Literal["email"]
    bounce_type: Literal["permanent"]
    recipients: List[EmailMessageBouncedRecipientsItem]
    #: Alamat sudah masuk daftar blokir.
    suppressed: Literal[True]
    occurred_at: Optional[str]


class _EmailBroadcastAudienceRequired(TypedDict):
    type: Literal["groups", "labels", "segment", "contacts", "all"]


class EmailBroadcastAudience(_EmailBroadcastAudienceRequired, total=False):
    #: id grup/label (≤ 20) atau kontak (≤ 1000) sesuai `type`
    ids: List[str]
    segment_id: Optional[str]
    #: anggota grup ini tidak dikirimi
    exclude_group_ids: List[str]


class EmailBroadcastStats(TypedDict, total=False):
    """`sent` = diterima penyedia (termasuk yang kemudian delivered/bounced/complained). `opened` bisa lebih tinggi dari sebenarnya karena pemuat gambar otomatis (Apple Mail Privacy Protection)."""

    total: int
    pending: int
    sent: int
    delivered: int
    failed: int
    bounced: int
    complained: int
    skipped: int
    opened: int
    clicked: int
    unsubscribed: int
    #: persen terhadap `sent` (2 desimal)
    open_rate: float
    #: persen terhadap `sent` (2 desimal)
    click_rate: float
    #: persen terhadap `sent` (2 desimal)
    bounce_rate: float
    #: persen terhadap `sent` (2 desimal)
    unsubscribe_rate: float


class EmailBroadcastInputTracking(TypedDict, total=False):
    """bawaan keduanya aktif"""

    opens: bool
    clicks: bool


class EmailBroadcastInput(TypedDict, total=False):
    name: str
    #: kotak masuk pengirim (`mbx_…`) yang layak — lihat `GET /email-broadcasts/senders`
    endpoint_id: Optional[str]
    #: satu baris; personalisasi `{{first_name}}` / `{{first_name | "Kak"}}`
    subject: str
    preheader: str
    #: Markdown (tebal, miring, daftar, tautan https), maks. 64 KB. Kunci personalisasi: first_name, name, email, phone_number, company.
    body: str
    audience: Optional[EmailBroadcastAudience]
    #: bawaan keduanya aktif
    tracking: EmailBroadcastInputTracking


class EmailBroadcastWaiting(TypedDict, total=False):
    """Saat `sending`: pengiriman menunggu & lanjut otomatis pada `until`."""

    reason: Literal["sender_minute_limit", "sender_daily_limit", "provider_daily_limit", "plan_daily_limit", "platform_paused", "retry"]
    until: Optional[str]


class EmailBroadcastSender2(TypedDict, total=False):
    """dibekukan saat kirim"""

    address: str
    name: Optional[str]


class EmailBroadcastTracking(TypedDict, total=False):
    opens: bool
    clicks: bool


class EmailBroadcast(TypedDict, total=False):
    id: str
    name: str
    status: EmailBroadcastStatus
    status_reason: Literal[None, "manual", "bounce_rate", "complaint_rate", "sender_unavailable", "audience_empty", "prepare_failed", "not_entitled", "audience_truncated"]
    #: Saat `sending`: pengiriman menunggu & lanjut otomatis pada `until`.
    waiting: Optional[EmailBroadcastWaiting]
    endpoint_id: Optional[str]
    #: dibekukan saat kirim
    sender: Optional[EmailBroadcastSender2]
    subject: str
    tracking: EmailBroadcastTracking
    stats: EmailBroadcastStats
    source: Literal["dashboard", "api"]
    scheduled_at: Optional[str]
    started_at: Optional[str]
    completed_at: Optional[str]
    cancelled_at: Optional[str]
    created_at: str
    updated_at: str
    preheader: str
    body: str
    audience: Optional[EmailBroadcastAudience]


class EmailBroadcastSummaryWaiting(TypedDict, total=False):
    """Saat `sending`: pengiriman menunggu & lanjut otomatis pada `until`."""

    reason: Literal["sender_minute_limit", "sender_daily_limit", "provider_daily_limit", "plan_daily_limit", "platform_paused", "retry"]
    until: Optional[str]


class EmailBroadcastSummarySender(TypedDict, total=False):
    """dibekukan saat kirim"""

    address: str
    name: Optional[str]


class EmailBroadcastSummaryTracking(TypedDict, total=False):
    opens: bool
    clicks: bool


class EmailBroadcastSummary(TypedDict, total=False):
    """Bentuk daftar — tanpa preheader, isi, dan audiens lengkap."""

    id: str
    name: str
    status: EmailBroadcastStatus
    status_reason: Literal[None, "manual", "bounce_rate", "complaint_rate", "sender_unavailable", "audience_empty", "prepare_failed", "not_entitled", "audience_truncated"]
    #: Saat `sending`: pengiriman menunggu & lanjut otomatis pada `until`.
    waiting: Optional[EmailBroadcastSummaryWaiting]
    endpoint_id: Optional[str]
    #: dibekukan saat kirim
    sender: Optional[EmailBroadcastSummarySender]
    subject: str
    tracking: EmailBroadcastSummaryTracking
    stats: EmailBroadcastStats
    source: Literal["dashboard", "api"]
    scheduled_at: Optional[str]
    started_at: Optional[str]
    completed_at: Optional[str]
    cancelled_at: Optional[str]
    created_at: str
    updated_at: str
    audience_type: Optional[str]


class EmailBroadcastRecipientError(TypedDict, total=False):
    code: str
    detail: Optional[str]


class EmailBroadcastRecipient(TypedDict, total=False):
    id: str
    contact_id: Optional[str]
    email: str
    name: Optional[str]
    status: Literal["pending", "sending", "sent", "delivered", "bounced", "complained", "failed", "skipped"]
    skip_reason: Literal[None, "no_email", "invalid_email", "duplicate", "not_contactable", "blocked", "unsubscribed", "excluded", "cancelled"]
    error: Optional[EmailBroadcastRecipientError]
    sent_at: Optional[str]
    delivered_at: Optional[str]
    opened_at: Optional[str]
    clicked_at: Optional[str]
    unsubscribed_at: Optional[str]
    open_count: int
    click_count: int


class EmailBroadcastSenderLimits(TypedDict, total=False):
    """batas kirim broadcast kotak masuk ini"""

    per_day: int
    per_minute: int


class EmailBroadcastSender(TypedDict, total=False):
    endpoint_id: str
    address: str
    display_name: Optional[str]
    kind: Literal["platform", "forwarding", "gmail", "microsoft365"]
    eligible: bool
    reason: Literal[None, "mailbox_inactive", "platform_address", "domain_unverified", "provider_unavailable", "reauth_required", "mailbox_paused"]
    #: penjelasan siap tampil bila tidak layak
    reason_message: Optional[str]
    #: batas kirim broadcast kotak masuk ini
    limits: Optional[EmailBroadcastSenderLimits]


class EmailBroadcastSuppression(TypedDict, total=False):
    id: str
    email: str
    reason: Literal["unsubscribe", "complaint", "manual"]
    broadcast_id: Optional[str]
    contact_id: Optional[str]
    created_at: str


class EmailBroadcastUnsubscribed(TypedDict, total=False):
    """Tanpa alamat email — ambil lewat `GET /contacts/{contact_id}`."""

    broadcast_id: str
    contact_id: Optional[str]
    channel: Literal["email"]
    email_domain: Optional[str]
    unsubscribed_at: str


class MediaItem(TypedDict):
    id: str
    #: `IMAGE`, `VIDEO`, `CAROUSEL_ALBUM`
    media_type: Optional[str]
    caption: Optional[str]
    permalink: Optional[str]
    #: Tautan CDN Meta, kedaluwarsa. Jangan disimpan.
    thumbnail_url: Optional[str]
    timestamp: Optional[str]


class CommentKeyword(TypedDict):
    #: `contains`: teks ini ada di mana pun dalam komentar ("harga" juga cocok dengan "berharga"). `equals`: seluruh komentar.
    match: Literal["contains", "equals"]
    #: Huruf besar/kecil dan spasi ganda diabaikan.
    keyword: str


class CommentButton(TypedDict):
    title: str
    url: str


class _CommentRuleInputDmRequired(TypedDict):
    #: Tanpa tombol ≤ 1000 karakter dan ≤ 1000 byte UTF-8 (emoji memakai lebih dari satu byte); dengan tombol ≤ 640 karakter.
    text: str


class CommentRuleInputDm(_CommentRuleInputDmRequired, total=False):
    #: Bila Instagram menolak bentuk tombol, dikirim sekali lagi sebagai teks + URL.
    button: Optional[CommentButton]


class CommentRuleInputPublicReply(TypedDict):
    """Balasan publik di bawah komentar setelah DM terkirim; satu variasi dipilih acak. Kosong = tidak membalas."""

    variants: List[str]


class _CommentRuleInputRequired(TypedDict):
    #: Akun Instagram (id dari `GET /endpoints`)
    endpoint_id: str
    name: str
    #: Cukup salah satu yang cocok.
    keywords: List[CommentKeyword]
    dm: CommentRuleInputDm


class CommentRuleInput(_CommentRuleInputRequired, total=False):
    enabled: bool
    media_scope: Literal["all", "selected"]
    #: Wajib minimal satu bila `selected`; dikosongkan bila `all`. Id dari `GET /endpoints/{endpoint_id}/media`.
    media_ids: List[str]
    #: Balasan publik di bawah komentar setelah DM terkirim; satu variasi dipilih acak. Kosong = tidak membalas.
    public_reply: CommentRuleInputPublicReply
    #: Satu DM per orang per post untuk aturan ini.
    once_per_user_per_media: bool
    #: Abaikan komentar yang membalas komentar lain.
    ignore_replies_in_thread: bool
    #: Milik Anda, ≤ 1024 byte JSON; disimpan apa adanya dan dikembalikan di `instagram.comment_replied`.
    metadata: Dict[str, Any]


class CommentRulePatchDm(TypedDict, total=False):
    #: Tanpa tombol ≤ 1000 karakter dan ≤ 1000 byte UTF-8 (emoji memakai lebih dari satu byte); dengan tombol ≤ 640 karakter.
    text: str
    #: Bila Instagram menolak bentuk tombol, dikirim sekali lagi sebagai teks + URL.
    button: Optional[CommentButton]


class CommentRulePatchPublicReply(TypedDict):
    """Balasan publik di bawah komentar setelah DM terkirim; satu variasi dipilih acak. Kosong = tidak membalas."""

    variants: List[str]


class CommentRulePatch(TypedDict, total=False):
    """`endpoint_id` tidak bisa diubah; buat aturan baru untuk akun lain."""

    name: str
    enabled: bool
    media_scope: Literal["all", "selected"]
    #: Wajib minimal satu bila `selected`; dikosongkan bila `all`. Id dari `GET /endpoints/{endpoint_id}/media`.
    media_ids: List[str]
    #: Cukup salah satu yang cocok.
    keywords: List[CommentKeyword]
    dm: CommentRulePatchDm
    #: Balasan publik di bawah komentar setelah DM terkirim; satu variasi dipilih acak. Kosong = tidak membalas.
    public_reply: CommentRulePatchPublicReply
    #: Satu DM per orang per post untuk aturan ini.
    once_per_user_per_media: bool
    #: Abaikan komentar yang membalas komentar lain.
    ignore_replies_in_thread: bool
    #: Milik Anda, ≤ 1024 byte JSON; disimpan apa adanya dan dikembalikan di `instagram.comment_replied`.
    metadata: Dict[str, Any]


class CommentRuleDm(TypedDict):
    #: Tanpa tombol ≤ 1000 karakter dan ≤ 1000 byte UTF-8 (emoji memakai lebih dari satu byte); dengan tombol ≤ 640 karakter.
    text: str
    #: Bila Instagram menolak bentuk tombol, dikirim sekali lagi sebagai teks + URL.
    button: Optional[CommentButton]


class CommentRulePublicReply(TypedDict):
    """Balasan publik di bawah komentar setelah DM terkirim; satu variasi dipilih acak. Kosong = tidak membalas."""

    variants: List[str]


class CommentRuleStats(TypedDict):
    #: Komentar yang cocok, termasuk yang dilewati karena orangnya sudah menerima DM
    matched: int
    sent: int
    failed: int
    last_sent_at: Optional[str]


class CommentRule(TypedDict):
    id: str
    endpoint_id: str
    name: str
    enabled: bool
    media_scope: Literal["all", "selected"]
    #: Wajib minimal satu bila `selected`; dikosongkan bila `all`. Id dari `GET /endpoints/{endpoint_id}/media`.
    media_ids: List[str]
    #: Cukup salah satu yang cocok.
    keywords: List[CommentKeyword]
    dm: CommentRuleDm
    #: Balasan publik di bawah komentar setelah DM terkirim; satu variasi dipilih acak. Kosong = tidak membalas.
    public_reply: CommentRulePublicReply
    #: Satu DM per orang per post untuk aturan ini.
    once_per_user_per_media: bool
    #: Abaikan komentar yang membalas komentar lain.
    ignore_replies_in_thread: bool
    #: Milik Anda, ≤ 1024 byte JSON; disimpan apa adanya dan dikembalikan di `instagram.comment_replied`.
    metadata: Dict[str, Any]
    stats: CommentRuleStats
    created_at: str
    updated_at: str


class InstagramCommentRepliedCommenter(TypedDict):
    id: Optional[str]
    username: Optional[str]


class InstagramCommentReplied(TypedDict):
    """Data event `instagram.comment_replied`: DM untuk komentar terkirim."""

    rule_id: str
    endpoint_id: str
    media_id: Optional[str]
    comment_id: str
    commenter: InstagramCommentRepliedCommenter
    message_id: Optional[str]
    #: null bila tidak diatur atau gagal
    public_reply_id: Optional[str]
    metadata: Dict[str, Any]
    sent_at: Optional[str]


class InstagramCommentReplyFailed(TypedDict):
    """Data event `instagram.comment_reply_failed`: komentar cocok tetapi DM tidak terkirim. Tidak dicoba lagi otomatis."""

    rule_id: str
    endpoint_id: str
    media_id: Optional[str]
    comment_id: str
    #: `window_expired`: lewat 7 hari. `quota`: batas harian habis atau fitur di luar paket. `frozen`: akun beku. `meta_error`: Meta menolak, lihat `meta_error`.
    reason: Literal["window_expired", "quota", "frozen", "meta_error"]
    meta_error: Optional[str]


class GetMeMeta(Meta):
    """meta GET /me"""

    pass


class ListChannelsMeta(Meta):
    """meta GET /channels"""

    pass


class ConnectChannelMeta(Meta):
    """meta POST /channels/connect"""

    pass


class ListPendingChannelAccountsQuery(TypedDict, total=False):
    """Query GET /channels/connect/pending"""

    flow: ConnectableChannel


class ListPendingChannelAccountsData(TypedDict):
    flow: ConnectableChannel
    accounts: List[PendingChannelAccount]


class ListPendingChannelAccountsMeta(Meta):
    """meta GET /channels/connect/pending"""

    pass


class SelectChannelAccountData(TypedDict):
    endpoint: Endpoint


class SelectChannelAccountMeta(Meta):
    """meta POST /channels/connect/select"""

    pass


class ListEndpointsQuery(TypedDict, total=False):
    """Query GET /endpoints"""

    channel: ChannelName
    transport: Transport
    #: Hanya yang siap mengirim
    ready: bool
    page: int
    per_page: int


class ListEndpointsMeta(Meta):
    """meta GET /endpoints"""

    pagination: Pagination


class GetEndpointMeta(Meta):
    """meta GET /endpoints/{endpoint_id}"""

    pass


class DisconnectEndpointMeta(Meta):
    """meta DELETE /endpoints/{endpoint_id}"""

    pass


class ListEndpointTemplatesQuery(TypedDict, total=False):
    """Query GET /endpoints/{endpoint_id}/templates"""

    category: Literal["marketing", "utility", "authentication"]
    search: str
    page: int
    per_page: int


class ListEndpointTemplatesMeta(Meta):
    """meta GET /endpoints/{endpoint_id}/templates"""

    pagination: Pagination


class ListEndpointMediaQuery(TypedDict, total=False):
    """Query GET /endpoints/{endpoint_id}/media"""

    #: `next_cursor` dari halaman sebelumnya (jangan diurai).
    cursor: str
    limit: int


class ListEndpointMediaMeta(Meta):
    """meta GET /endpoints/{endpoint_id}/media"""

    pagination: CursorPagination


class ListTemplateVariablesMeta(Meta):
    """meta GET /template-variables"""

    pass


class GetMessageSendOptionsQuery(TypedDict, total=False):
    """Query GET /messages/send-options"""

    contact_id: str
    phone_number: str
    channel: ChannelName
    external_id: str
    #: Kontak dengan email ini (field email / identitas email). Belum terdaftar → `contact: null`, dan kotak masuk email tetap ditawarkan (email baru ke alamat itu membuat kontak).
    email: str
    #: Akun tempat identitas Instagram/Messenger dikenal (bersama `channel` + `external_id`).
    endpoint_id: str


class GetMessageSendOptionsMeta(Meta):
    """meta GET /messages/send-options"""

    pass


class ListMessagesQuery(TypedDict, total=False):
    """Query GET /messages"""

    endpoint_id: str
    #: `<channel>:<external_id>` — batasi ke satu pelanggan. Tak dikenal → daftar kosong.
    contact: str
    #: ISO 8601. Bawaan dan paling lama 30 hari ke belakang; lebih lama → `422 validation_failed`.
    since: str
    #: `next_cursor` dari halaman sebelumnya (jangan diurai).
    cursor: str
    limit: int


class ListMessagesMeta(Meta):
    """meta GET /messages"""

    pagination: CursorPagination


class SendMessageMeta(Meta):
    """meta POST /messages"""

    #: Pesan selalu dibuat (202).
    created: Literal[True]
    conversation_created: bool
    contact_created: bool


class GetMessageMeta(Meta):
    """meta GET /messages/{message_id}"""

    pass


class ListCommentRulesQuery(TypedDict, total=False):
    """Query GET /comment-rules"""

    #: Batasi ke satu akun Instagram
    endpoint_id: str
    #: `next_cursor` dari halaman sebelumnya (jangan diurai).
    cursor: str
    limit: int


class ListCommentRulesMeta(Meta):
    """meta GET /comment-rules"""

    pagination: CursorPagination


class CreateCommentRuleMeta(Meta):
    """meta POST /comment-rules"""

    pass


class GetCommentRuleMeta(Meta):
    """meta GET /comment-rules/{rule_id}"""

    pass


class UpdateCommentRuleMeta(Meta):
    """meta PATCH /comment-rules/{rule_id}"""

    pass


class DeleteCommentRuleMeta(Meta):
    """meta DELETE /comment-rules/{rule_id}"""

    pass


class ListContactsQuery(TypedDict, total=False):
    """Query GET /contacts"""

    #: Nama, nomor, email, atau perusahaan (maks. 100 karakter).
    search: str
    group_id: str
    #: Satu tag.
    tag: str
    #: Hanya kontak yang berubah sejak waktu ini (ISO 8601). Urutan menjadi `updated_at` naik — untuk sinkron bertahap; tanpa parameter ini urutannya terbaru dibuat.
    updated_from: str
    page: int
    per_page: int


class ListContactsMeta(Meta):
    """meta GET /contacts"""

    pagination: Pagination


class CreateContactMeta(Meta):
    """meta POST /contacts"""

    pass


class UpsertContactBody(ContactInput, total=False):
    match_on: Literal["phone_number", "email"]


class _UpsertContactMetaRequired(Meta):
    #: `true` = kontak dibuat (201), `false` = kontak yang ada diperbarui (200).
    created: bool


class UpsertContactMeta(_UpsertContactMetaRequired, total=False):
    """meta POST /contacts/upsert"""

    #: Id kontak sumber gabungan yang diminta, bila kontak itu sudah digabung ke kontak ini.
    redirected_from: Optional[str]


class LookupContactQuery(TypedDict, total=False):
    """Query GET /contacts/lookup"""

    phone_number: str
    email: str
    channel: ChannelName
    external_id: str
    #: Akun tempat identitas Instagram/Messenger dikenal (bersama `channel` + `external_id`).
    endpoint_id: str


class LookupContactMeta(Meta, total=False):
    """meta GET /contacts/lookup"""

    #: Id kontak sumber gabungan yang diminta, bila kontak itu sudah digabung ke kontak ini.
    redirected_from: Optional[str]
    matched_by: Literal["phone_number", "email", "identity"]


class GetContactMeta(Meta, total=False):
    """meta GET /contacts/{contact_id}"""

    #: Id kontak sumber gabungan yang diminta, bila kontak itu sudah digabung ke kontak ini.
    redirected_from: Optional[str]


class UpdateContactMeta(Meta, total=False):
    """meta PATCH /contacts/{contact_id}"""

    #: Id kontak sumber gabungan yang diminta, bila kontak itu sudah digabung ke kontak ini.
    redirected_from: Optional[str]


class ListContactGroupsQuery(TypedDict, total=False):
    """Query GET /contact-groups"""

    search: str
    page: int
    per_page: int


class ListContactGroupsMeta(Meta):
    """meta GET /contact-groups"""

    pagination: Pagination


class ListPipelinesMeta(Meta):
    """meta GET /pipelines"""

    pass


class CreateLeadMeta(Meta):
    """meta POST /leads"""

    #: false = kontak sudah punya lead aktif; lead itu dikembalikan apa adanya
    created: bool
    contact_created: bool


class GetLeadMeta(Meta):
    """meta GET /leads/{lead_id}"""

    pass


class ListBroadcastsQuery(TypedDict, total=False):
    """Query GET /broadcasts"""

    status: BroadcastStatus
    endpoint_id: str
    page: int
    per_page: int


class ListBroadcastsMeta(Meta):
    """meta GET /broadcasts"""

    pagination: Pagination


class CreateBroadcastMeta(Meta):
    """meta POST /broadcasts"""

    accepted_recipients: int
    rejected_count: int
    rejected_recipients: List[RejectedRecipient]


class GetBroadcastMeta(Meta):
    """meta GET /broadcasts/{broadcast_id}"""

    pass


class ListBroadcastRecipientsQuery(TypedDict, total=False):
    """Query GET /broadcasts/{broadcast_id}/recipients"""

    status: BroadcastRecipientStatus
    page: int
    per_page: int


class ListBroadcastRecipientsMeta(Meta):
    """meta GET /broadcasts/{broadcast_id}/recipients"""

    pagination: Pagination


class CancelBroadcastMeta(Meta):
    """meta POST /broadcasts/{broadcast_id}/cancel"""

    pass


class ListFollowupsQuery(TypedDict, total=False):
    """Query GET /followups"""

    status: Literal["draft", "active", "stopped"]
    page: int
    per_page: int


class ListFollowupsMeta(Meta):
    """meta GET /followups"""

    pagination: Pagination


class GetFollowupMeta(Meta):
    """meta GET /followups/{followup_id}"""

    pass


class ListFollowupEnrollmentsQuery(TypedDict, total=False):
    """Query GET /followups/{followup_id}/enrollments"""

    status: EnrollmentStatus
    contact_id: str
    page: int
    per_page: int


class ListFollowupEnrollmentsMeta(Meta):
    """meta GET /followups/{followup_id}/enrollments"""

    pagination: Pagination


class EnrollFollowupMeta(Meta):
    """meta POST /followups/{followup_id}/enrollments"""

    created: bool
    contact_created: bool


class UnenrollFollowupMeta(Meta, total=False):
    """meta DELETE /followups/{followup_id}/enrollments/{contact_id}"""

    stopped_messages: int


class ListWebhooksMeta(Meta):
    """meta GET /webhooks"""

    pass


class CreateWebhookData(WebhookSubscription):
    signing_secret: str


class CreateWebhookMeta(Meta):
    """meta POST /webhooks"""

    pass


class UpdateWebhookBody(TypedDict, total=False):
    url: str
    events: List[WebhookSubscribableEvent]
    description: Optional[str]
    #: `true` pada langganan yang dinonaktifkan otomatis menghidupkannya lagi dari nol.
    enabled: bool


class UpdateWebhookMeta(Meta):
    """meta PATCH /webhooks/{webhook_id}"""

    pass


class DeleteWebhookData(TypedDict, total=False):
    id: str
    deleted: Literal[True]


class DeleteWebhookMeta(Meta):
    """meta DELETE /webhooks/{webhook_id}"""

    pass


class _TestWebhookDataRequired(TypedDict):
    delivered: bool
    response_status: Optional[int]
    duration_ms: int


class TestWebhookData(_TestWebhookDataRequired, total=False):
    error: Optional[str]


class TestWebhookMeta(Meta):
    """meta POST /webhooks/{webhook_id}/test"""

    pass


class RotateWebhookSecretData(TypedDict):
    signing_secret: str
    previous_secret_expires_at: str


class RotateWebhookSecretMeta(Meta):
    """meta POST /webhooks/{webhook_id}/rotate-secret"""

    pass


class ListEmailBroadcastsQuery(TypedDict, total=False):
    """Query GET /email-broadcasts"""

    status: EmailBroadcastStatus
    #: cari nama
    search: str
    page: int
    per_page: int


class ListEmailBroadcastsMeta(Meta):
    """meta GET /email-broadcasts"""

    pagination: Pagination


class CreateEmailBroadcastMeta(Meta):
    """meta POST /email-broadcasts"""

    pass


class ListEmailBroadcastSendersMeta(Meta):
    """meta GET /email-broadcasts/senders"""

    pass


class EstimateEmailBroadcastAudienceBody(TypedDict):
    audience: EmailBroadcastAudience


class EstimateEmailBroadcastAudienceData(TypedDict, total=False):
    estimated_total: int
    max_recipients: int


class EstimateEmailBroadcastAudienceMeta(Meta):
    """meta POST /email-broadcasts/audience/estimate"""

    pass


class ListEmailBroadcastSuppressionsQuery(TypedDict, total=False):
    """Query GET /email-broadcasts/suppressions"""

    #: cari alamat
    search: str
    page: int
    per_page: int


class ListEmailBroadcastSuppressionsMeta(Meta):
    """meta GET /email-broadcasts/suppressions"""

    pagination: Pagination


class AddEmailBroadcastSuppressionBody(TypedDict):
    email: str


class AddEmailBroadcastSuppressionMeta(Meta):
    """meta POST /email-broadcasts/suppressions"""

    pass


class RemoveEmailBroadcastSuppressionData(TypedDict, total=False):
    id: str
    email: str
    removed: bool


class RemoveEmailBroadcastSuppressionMeta(Meta):
    """meta DELETE /email-broadcasts/suppressions/{suppression_id}"""

    pass


class GetEmailBroadcastMeta(Meta):
    """meta GET /email-broadcasts/{broadcast_id}"""

    pass


class UpdateEmailBroadcastMeta(Meta):
    """meta PATCH /email-broadcasts/{broadcast_id}"""

    pass


class DeleteEmailBroadcastData(TypedDict, total=False):
    id: str
    deleted: bool


class DeleteEmailBroadcastMeta(Meta):
    """meta DELETE /email-broadcasts/{broadcast_id}"""

    pass


class SendEmailBroadcastTestBody(TypedDict):
    emails: List[str]


class SendEmailBroadcastTestDataResultsItem(TypedDict, total=False):
    email: str
    sent: bool
    error: Optional[str]


class SendEmailBroadcastTestData(TypedDict, total=False):
    results: List[SendEmailBroadcastTestDataResultsItem]


class SendEmailBroadcastTestMeta(Meta):
    """meta POST /email-broadcasts/{broadcast_id}/test"""

    pass


class SendEmailBroadcastBody(TypedDict, total=False):
    scheduled_at: Optional[str]


class SendEmailBroadcastMeta(Meta):
    """meta POST /email-broadcasts/{broadcast_id}/send"""

    pass


class UnscheduleEmailBroadcastMeta(Meta):
    """meta POST /email-broadcasts/{broadcast_id}/unschedule"""

    pass


class PauseEmailBroadcastMeta(Meta):
    """meta POST /email-broadcasts/{broadcast_id}/pause"""

    pass


class ResumeEmailBroadcastMeta(Meta):
    """meta POST /email-broadcasts/{broadcast_id}/resume"""

    pass


class CancelEmailBroadcastMeta(Meta):
    """meta POST /email-broadcasts/{broadcast_id}/cancel"""

    pass


class ListEmailBroadcastRecipientsQuery(TypedDict, total=False):
    """Query GET /email-broadcasts/{broadcast_id}/recipients"""

    status: Literal["pending", "sending", "sent", "delivered", "bounced", "complained", "failed", "skipped"]
    search: str
    page: int
    per_page: int


class ListEmailBroadcastRecipientsMeta(Meta):
    """meta GET /email-broadcasts/{broadcast_id}/recipients"""

    pagination: Pagination


Scope = Literal["account:read", "channels:read", "channels:write", "messages:read", "messages:write", "contacts:read", "contacts:write", "leads:read", "leads:write", "broadcasts:read", "broadcasts:write", "followups:read", "followups:write", "automations:read", "automations:write", "webhooks:manage"]
ChannelName = Literal["whatsapp", "instagram", "messenger", "webchat", "email"]
Transport = Literal["official", "unofficial"]
ConnectableChannel = Literal["instagram", "messenger"]
ContentType = Literal["text", "image", "video", "audio", "document", "template"]
MessageStatus = Literal["pending", "sent", "delivered", "read", "failed"]
Content = Union[ContentText, ContentMedia, ContentTemplate]
BroadcastStatus = Literal["scheduled", "processing", "paused", "completed", "cancelled", "failed"]
EnrollmentStatus = Literal["active", "completed", "stopped"]
WebhookEventType = Literal["message.received", "message.status_updated", "contact.created", "contact.updated", "lead.created", "lead.stage_changed", "deal.won", "deal.lost", "broadcast.completed", "followup.enrollment.completed", "followup.enrollment.stopped", "webchat.visitor.identified", "email.message.bounced", "email.broadcast.completed", "email.broadcast.unsubscribed", "channel.connected", "channel.disconnected", "channel.frozen", "channel.unfrozen", "instagram.comment_replied", "instagram.comment_reply_failed", "webhook.test"]
BroadcastRecipientStatus = Literal["pending", "sent", "delivered", "read", "failed", "cancelled"]
WebhookSubscribableEvent = Literal["message.received", "message.status_updated", "contact.created", "contact.updated", "lead.created", "lead.stage_changed", "deal.won", "deal.lost", "broadcast.completed", "followup.enrollment.completed", "followup.enrollment.stopped", "webchat.visitor.identified", "email.message.bounced", "email.broadcast.completed", "email.broadcast.unsubscribed", "channel.connected", "channel.disconnected", "channel.frozen", "channel.unfrozen", "instagram.comment_replied", "instagram.comment_reply_failed"]
EmailBroadcastStatus = Literal["draft", "scheduled", "sending", "paused", "completed", "cancelled", "failed"]
CreateEmailBroadcastRequest = EmailBroadcastInput
GetMeData = Me
ListChannelsData = List[Channel]
ConnectChannelBody = ChannelConnectRequest
ConnectChannelData = ChannelConnectResponse
SelectChannelAccountBody = ChannelSelectRequest
ListEndpointsData = List[Endpoint]
ListEndpointsItem = Endpoint
GetEndpointData = Endpoint
DisconnectEndpointData = Any
ListEndpointTemplatesData = List[Template]
ListEndpointTemplatesItem = Template
ListEndpointMediaData = List[MediaItem]
ListEndpointMediaItem = MediaItem
ListTemplateVariablesData = List[TemplateVariable]
GetMessageSendOptionsData = SendOptions
ListMessagesData = List[Message]
ListMessagesItem = Message
SendMessageBody = SendMessageRequest
SendMessageData = Message
GetMessageData = Message
ListCommentRulesData = List[CommentRule]
ListCommentRulesItem = CommentRule
CreateCommentRuleBody = CommentRuleInput
CreateCommentRuleData = CommentRule
GetCommentRuleData = CommentRule
UpdateCommentRuleBody = CommentRulePatch
UpdateCommentRuleData = CommentRule
DeleteCommentRuleData = Any
ListContactsData = List[Contact]
ListContactsItem = Contact
CreateContactBody = ContactInput
CreateContactData = Contact
UpsertContactData = Contact
LookupContactData = Contact
GetContactData = Contact
UpdateContactBody = ContactPatch
UpdateContactData = Contact
ListContactGroupsData = List[ContactGroup]
ListContactGroupsItem = ContactGroup
ListPipelinesData = List[Pipeline]
CreateLeadBody = CreateLeadRequest
CreateLeadData = Lead
GetLeadData = Lead
ListBroadcastsData = List[Broadcast]
ListBroadcastsItem = Broadcast
CreateBroadcastBody = CreateBroadcastRequest
CreateBroadcastData = Broadcast
GetBroadcastData = Broadcast
ListBroadcastRecipientsData = List[BroadcastRecipient]
ListBroadcastRecipientsItem = BroadcastRecipient
CancelBroadcastData = Broadcast
ListFollowupsData = List[Followup]
ListFollowupsItem = Followup
GetFollowupData = Followup
ListFollowupEnrollmentsData = List[Enrollment]
ListFollowupEnrollmentsItem = Enrollment
EnrollFollowupBody = EnrollRequest
EnrollFollowupData = Enrollment
UnenrollFollowupData = Enrollment
ListWebhooksData = List[WebhookSubscription]
CreateWebhookBody = WebhookInput
UpdateWebhookData = WebhookSubscription
ListEmailBroadcastsData = List[EmailBroadcastSummary]
ListEmailBroadcastsItem = EmailBroadcastSummary
CreateEmailBroadcastBody = CreateEmailBroadcastRequest
CreateEmailBroadcastData = EmailBroadcast
ListEmailBroadcastSendersData = List[EmailBroadcastSender]
ListEmailBroadcastSuppressionsData = List[EmailBroadcastSuppression]
ListEmailBroadcastSuppressionsItem = EmailBroadcastSuppression
AddEmailBroadcastSuppressionData = EmailBroadcastSuppression
GetEmailBroadcastData = EmailBroadcast
UpdateEmailBroadcastBody = EmailBroadcastInput
UpdateEmailBroadcastData = EmailBroadcast
SendEmailBroadcastData = EmailBroadcast
UnscheduleEmailBroadcastData = EmailBroadcast
PauseEmailBroadcastData = EmailBroadcast
ResumeEmailBroadcastData = EmailBroadcast
CancelEmailBroadcastData = EmailBroadcast
ListEmailBroadcastRecipientsData = List[EmailBroadcastRecipient]
ListEmailBroadcastRecipientsItem = EmailBroadcastRecipient
