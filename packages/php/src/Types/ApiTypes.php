<?php

// Dibangkitkan dari openapi/openapi-v3.json oleh scripts/generate-types.mjs — jangan diubah manual.
// API 3.0.0-rc.4

declare(strict_types=1);

namespace Plasgos\CrmSdk\Types;

/**
 * Tipe API v3 sebagai alias PHPStan/Psalm: format kabel (snake_case), sama dengan `Response::$data`.
 * Per operasi: `…Query`, `…Body`, `…Data`, `…Item` (daftar) dan `…Meta`.
 * Pakai di docblock kelas Anda: `@phpstan-import-type Contact from \Plasgos\CrmSdk\Types\ApiTypes`.
 *
 * @phpstan-type Meta array{
 *   request_id: string,
 * }
 * @phpstan-type Pagination array{
 *   page: int,
 *   per_page: int,
 *   total: int,
 *   total_pages: int,
 *   has_next_page: bool,
 *   has_prev_page: bool,
 * }
 * @phpstan-type CursorPagination array{
 *   next_cursor: string|null,
 *   has_next_page: bool,
 * }
 * @phpstan-type ErrorObject array{
 *   code: string,
 *   type: 'invalid_request'|'authentication_error'|'permission_error'|'not_found'|'conflict'|'rate_limit_error'|'api_error'|'channel_error'|'service_unavailable',
 *   details: array<string, mixed>|null,
 *   fields: list<array{
 *     field: string,
 *     code: string,
 *     message: string,
 *   }>,
 *   doc_url: string,
 * }
 * @phpstan-type Me array{
 *   tenant: array{
 *     id: string,
 *     name: string,
 *   },
 *   api_key: array{
 *     prefix: string,
 *     status: 'active',
 *     approved_at?: string|null,
 *   },
 *   scopes: list<Scope>,
 *   quota: array{
 *     daily_limit: int|null,
 *     used_today: int,
 *     resets_at: string,
 *     per_minute_limit: int,
 *   },
 *   webhooks: array{
 *     count?: int,
 *   },
 * }
 * @phpstan-type Scope 'account:read'|'channels:read'|'channels:write'|'messages:read'|'messages:write'|'contacts:read'|'contacts:write'|'leads:read'|'leads:write'|'broadcasts:read'|'broadcasts:write'|'followups:read'|'followups:write'|'automations:read'|'automations:write'|'webhooks:manage'
 * @phpstan-type ChannelName 'whatsapp'|'instagram'|'messenger'|'webchat'|'email'
 * @phpstan-type Transport 'official'|'unofficial'
 * @phpstan-type Channel array{
 *   name: ChannelName,
 *   label: string,
 *   transports: list<Transport>,
 *   entitled: bool,
 *   operational: bool,
 * }
 * @phpstan-type Endpoint array{
 *   id: string,
 *   channel: ChannelName,
 *   transport: Transport|null,
 *   label: string,
 *   address: string|null,
 *   status: 'ready'|'not_ready'|'disconnected',
 *   capabilities: array{
 *     can_initiate: bool,
 *     requires_template_outside_window: bool,
 *     content_types: list<ContentType>,
 *     broadcast: bool,
 *   },
 *   name: string|null,
 *   status_detail: string|null,
 *   created_at: string|null,
 *   frozen_at: string|null,
 *   picture_url: string|null,
 *   scopes: list<string>,
 * }
 * @phpstan-type ConnectableChannel 'instagram'|'messenger'
 * @phpstan-type ChannelConnectRequest array{
 *   flow: ConnectableChannel,
 *   return_url: string,
 * }
 * @phpstan-type ChannelConnectResponse array{
 *   authorize_url: string,
 *   state_expires_at: string|null,
 * }
 * @phpstan-type PendingChannelAccount array{
 *   id: string,
 *   name: string|null,
 *   picture_url: string|null,
 * }
 * @phpstan-type ChannelSelectRequest array{
 *   flow: ConnectableChannel,
 *   account_id: string,
 * }
 * @phpstan-type ChannelDisconnectedEvent array{
 *   endpoint_id: string,
 *   channel: ChannelName,
 *   reason: string|null,
 * }
 * @phpstan-type ChannelFrozenEvent array{
 *   endpoint_id: string,
 *   channel: ChannelName,
 *   frozen_at: string|null,
 * }
 * @phpstan-type ChannelUnfrozenEvent array{
 *   endpoint_id: string,
 *   channel: ChannelName,
 * }
 * @phpstan-type Template array{
 *   id: string,
 *   meta_template_id: string|null,
 *   name: string,
 *   language: string|null,
 *   category: 'marketing'|'utility'|'authentication'|null,
 *   status: 'approved',
 *   preview: string|null,
 *   parameters: list<array{
 *     param: string,
 *     component: 'header'|'body'|'button',
 *     example?: string|null,
 *   }>,
 *   header: array{
 *     format?: 'text'|'image'|'video'|'document'|'location',
 *   }|null,
 *   parameter_format: 'named'|'positional',
 * }
 * @phpstan-type TemplateVariable array{
 *   key: string,
 *   placeholder: string,
 *   label: string,
 *   example?: string|null,
 * }
 * @phpstan-type ContentType 'text'|'image'|'video'|'audio'|'document'|'template'
 * @phpstan-type MessageStatus 'pending'|'sent'|'delivered'|'read'|'failed'
 * @phpstan-type TemplateVariableValue array{
 *   param: string,
 *   type: 'dynamic'|'custom',
 *   value: string,
 * }
 * @phpstan-type Content array{
 *   type: 'text',
 *   text: array{
 *     body: string,
 *     preview_url?: bool,
 *   },
 * }|array{
 *   type: 'image'|'video'|'audio'|'document',
 *   media: array{
 *     url: string,
 *     caption?: string|null,
 *     file_name?: string|null,
 *     mime_type?: string|null,
 *   },
 * }|array{
 *   type: 'template',
 *   template: array{
 *     template_id: string,
 *     variables?: list<TemplateVariableValue>,
 *     location?: array{
 *       latitude: float|int,
 *       longitude: float|int,
 *       name?: string|null,
 *       address?: string|null,
 *     }|null,
 *   },
 * }
 * @phpstan-type SendMessageRequest array{
 *   endpoint_id: string,
 *   contact: ContactRef,
 *   content: Content|\Plasgos\CrmSdk\TemplateContent,
 *   client_reference?: string|null,
 *   channel_options?: EmailChannelOptions|null,
 * }
 * @phpstan-type SendOptions array{
 *   contact: null|array{
 *     id: string,
 *     name: string|null,
 *     phone_number: string|null,
 *   },
 *   options: list<array{
 *     endpoint: EndpointSummary,
 *     can_send: bool,
 *     requires_template: bool,
 *     content_types: list<string>,
 *     reason: string|null,
 *     reason_label: string|null,
 *     existing_conversation_id: string|null,
 *   }>,
 * }
 * @phpstan-type Message array{
 *   id: string,
 *   conversation_id: string,
 *   contact_id: string|null,
 *   endpoint_id: string|null,
 *   channel: ChannelName,
 *   direction: 'inbound'|'outbound',
 *   content: array<string, mixed>,
 *   status: MessageStatus,
 *   error: array{
 *     code?: string,
 *     message?: string,
 *   }|null,
 *   client_reference: string|null,
 *   created_at: string,
 *   timestamp: string|null,
 *   email: MessageEmail,
 *   customer: MessageCustomer,
 * }
 * @phpstan-type ContactInput array{
 *   name?: string|null,
 *   phone_number?: string|null,
 *   email?: string|null,
 *   company_name?: string|null,
 *   tags?: list<string>,
 *   group_ids?: list<string>,
 *   lifecycle_stage?: string|null,
 *   locale?: string|null,
 *   timezone?: string|null,
 *   custom_fields?: array<string, mixed>,
 * }
 * @phpstan-type ContactPatch array{
 *   name?: string|null,
 *   phone_number?: string,
 *   email?: string|null,
 *   company_name?: string|null,
 *   lifecycle_stage?: string|null,
 *   custom_fields?: array<string, mixed>,
 *   tags?: AddRemove,
 *   group_ids?: AddRemove,
 *   locale?: string|null,
 *   timezone?: string|null,
 * }
 * @phpstan-type AddRemove array{
 *   add?: list<string>,
 *   remove?: list<string>,
 * }
 * @phpstan-type Contact array{
 *   id: string,
 *   name: string|null,
 *   phone_number: string|null,
 *   email: string|null,
 *   company_name: string|null,
 *   tags: list<string>,
 *   group_ids: list<string>,
 *   lifecycle_stage: string|null,
 *   custom_fields: array<string, mixed>,
 *   source: string,
 *   created_at: string,
 *   updated_at: string,
 *   locale: string|null,
 *   timezone: string|null,
 * }
 * @phpstan-type ContactGroup array{
 *   id: string,
 *   name: string,
 *   total_contacts: int,
 * }
 * @phpstan-type Pipeline array{
 *   id: string,
 *   name: string,
 *   is_default: bool,
 *   stages: list<array{
 *     id: string,
 *     name: string,
 *     order: int,
 *     kind: 'open'|'won'|'lost',
 *   }>,
 * }
 * @phpstan-type CreateLeadRequest array{
 *   contact: ContactRef,
 *   pipeline_id: string,
 *   stage_id?: string|null,
 *   score?: int|null,
 *   tags?: list<string>,
 *   note?: string|null,
 *   source_detail?: string|null,
 * }
 * @phpstan-type Lead array{
 *   id: string,
 *   contact_id: string,
 *   pipeline_id: string,
 *   stage: array{
 *     id: string,
 *     name: string,
 *   },
 *   status: 'open'|'converted'|'lost',
 *   score: int|null,
 *   tags: list<string>,
 *   source: string,
 *   source_detail: string|null,
 *   created_at: string,
 *   updated_at: string,
 * }
 * @phpstan-type BroadcastStatus 'scheduled'|'processing'|'paused'|'completed'|'cancelled'|'failed'
 * @phpstan-type CreateBroadcastRequest array{
 *   name: string,
 *   description?: string|null,
 *   endpoint_id: string,
 *   content: array{
 *     type: 'template',
 *     template: array{
 *       template_id: string,
 *       variables?: list<TemplateVariableValue>,
 *       location?: array{
 *         latitude: float|int,
 *         longitude: float|int,
 *         name?: string|null,
 *         address?: string|null,
 *       }|null,
 *     },
 *   }|\Plasgos\CrmSdk\TemplateContent,
 *   audience: array{
 *     contact_ids?: list<string>,
 *     group_ids?: list<string>,
 *     recipients?: list<array{
 *       phone_number: string,
 *       name?: string|null,
 *     }>,
 *   },
 *   scheduled_at?: string|null,
 * }
 * @phpstan-type Broadcast array{
 *   id: string,
 *   name: string,
 *   description: string|null,
 *   endpoint_id: string,
 *   channel: ChannelName,
 *   transport: Transport,
 *   status: BroadcastStatus,
 *   scheduled_at: string,
 *   summary: array{
 *     total: int,
 *     pending: int,
 *     sent: int,
 *     delivered: int,
 *     read: int,
 *     failed: int,
 *     cancelled: int,
 *   },
 *   created_at: string,
 *   completed_at: string|null,
 * }
 * @phpstan-type BroadcastRecipient array{
 *   contact_id: string|null,
 *   phone_number: string,
 *   status: BroadcastRecipientStatus,
 *   message_id: string|null,
 *   error: array{
 *     code?: string,
 *     message?: string,
 *   }|null,
 *   updated_at: string|null,
 * }
 * @phpstan-type Followup array{
 *   id: string,
 *   title: string,
 *   category?: string|null,
 *   status: 'draft'|'active'|'stopped',
 *   endpoint: array{
 *     id: string|null,
 *     channel: ChannelName,
 *     transport: string|null,
 *   },
 *   steps: list<array{
 *     order: int,
 *     name: string,
 *     delay: array{
 *       value?: int,
 *       unit?: 'minutes'|'day'|'month',
 *     },
 *     messages?: int,
 *   }>,
 *   created_at: string,
 * }
 * @phpstan-type EnrollmentStatus 'active'|'completed'|'stopped'
 * @phpstan-type EnrollRequest array{
 *   contact: ContactRef,
 *   start_at?: string|null,
 *   client_reference?: string|null,
 * }
 * @phpstan-type Enrollment array{
 *   followup_id: string,
 *   contact_id: string,
 *   status: EnrollmentStatus,
 *   current_step: int|null,
 *   next_run_at: string|null,
 *   started_at: string,
 *   stopped_at: string|null,
 *   stop_reason: string|null,
 *   client_reference: string|null,
 * }
 * @phpstan-type WebhookEventType 'message.received'|'message.status_updated'|'contact.created'|'contact.updated'|'lead.created'|'lead.stage_changed'|'deal.won'|'deal.lost'|'broadcast.completed'|'followup.enrollment.completed'|'followup.enrollment.stopped'|'webchat.visitor.identified'|'email.message.bounced'|'email.broadcast.completed'|'email.broadcast.unsubscribed'|'channel.connected'|'channel.disconnected'|'channel.frozen'|'channel.unfrozen'|'instagram.comment_replied'|'instagram.comment_reply_failed'|'webhook.test'
 * @phpstan-type WebhookInput array{
 *   url: string,
 *   events: list<WebhookSubscribableEvent>,
 *   description?: string|null,
 * }
 * @phpstan-type WebhookSubscription array{
 *   id: string,
 *   url: string,
 *   events: list<WebhookEventType>,
 *   description: string|null,
 *   enabled: bool,
 *   disabled_reason?: string|null,
 *   last_delivery: array{
 *     at?: string,
 *     response_status?: int|null,
 *     succeeded?: bool,
 *   }|null,
 *   created_at: string,
 * }
 * @phpstan-type WebhookEvent array{
 *   id: string,
 *   type: WebhookEventType,
 *   api_version: 'v3',
 *   created_at: string,
 *   data: array<string, mixed>,
 * }
 * @phpstan-type EndpointSummary array{
 *   id: string,
 *   channel: ChannelName,
 *   transport: string|null,
 *   label: string,
 *   status: 'ready'|'not_ready'|'disconnected',
 * }
 * @phpstan-type BroadcastRecipientStatus 'pending'|'sent'|'delivered'|'read'|'failed'|'cancelled'
 * @phpstan-type RejectedRecipient array{
 *   contact_id: string|null,
 *   phone_number: string|null,
 *   code: string,
 *   message: string,
 * }
 * @phpstan-type WebhookSubscribableEvent 'message.received'|'message.status_updated'|'contact.created'|'contact.updated'|'lead.created'|'lead.stage_changed'|'deal.won'|'deal.lost'|'broadcast.completed'|'followup.enrollment.completed'|'followup.enrollment.stopped'|'webchat.visitor.identified'|'email.message.bounced'|'email.broadcast.completed'|'email.broadcast.unsubscribed'|'channel.connected'|'channel.disconnected'|'channel.frozen'|'channel.unfrozen'|'instagram.comment_replied'|'instagram.comment_reply_failed'
 * @phpstan-type DealEvent array{
 *   id?: string,
 *   title?: string|null,
 *   contact_id?: string|null,
 *   pipeline_id?: string|null,
 *   stage?: array{
 *     id?: string,
 *     name?: string|null,
 *   }|null,
 *   status?: string|null,
 *   value?: float|int|null,
 *   currency?: string|null,
 *   occurred_at?: string|null,
 * }
 * @phpstan-type ContactRef array{
 *   id?: string,
 *   phone_number?: string,
 *   channel?: ChannelName,
 *   external_id?: string,
 *   email?: string,
 *   name?: string|null,
 *   company_name?: string|null,
 *   tags?: list<string>,
 *   lifecycle_stage?: string|null,
 *   locale?: string|null,
 *   timezone?: string|null,
 * }
 * @phpstan-type WebchatVisitorIdentified array{
 *   visitor_id: string,
 *   channel: 'webchat',
 *   endpoint_id: string,
 *   contact_id?: string|null,
 *   trust_level: 'contact_provided'|'verified',
 *   method: 'prechat'|'identity_token'|'otp_email',
 *   external_user_id?: string|null,
 *   email_domain?: string|null,
 *   identified_at: string,
 * }
 * @phpstan-type EmailChannelOptions array{
 *   subject?: string,
 *   cc?: list<string>,
 *   bcc?: list<string>,
 *   include_signature?: bool,
 * }
 * @phpstan-type MessageCustomer array{
 *   external_id: string,
 *   name: string|null,
 *   username: string|null,
 *   picture_url: string|null,
 * }|null
 * @phpstan-type MessageEmail array{
 *   subject: string|null,
 *   thread_key: string|null,
 *   from: EmailParty|null,
 *   to: list<EmailParty>,
 *   cc: list<EmailParty>,
 *   sender_verified: bool|null,
 *   auto_submitted: bool,
 * }|null
 * @phpstan-type EmailParty array{
 *   address: string,
 *   name: string|null,
 * }
 * @phpstan-type EmailMessageBounced array{
 *   message_id: string,
 *   conversation_id: string,
 *   contact_id: string|null,
 *   endpoint_id: string,
 *   channel: 'email',
 *   bounce_type: 'permanent',
 *   recipients: list<array{
 *     address: string,
 *     detail: string|null,
 *   }>,
 *   suppressed: true,
 *   occurred_at: string|null,
 * }
 * @phpstan-type EmailBroadcastStatus 'draft'|'scheduled'|'sending'|'paused'|'completed'|'cancelled'|'failed'
 * @phpstan-type EmailBroadcastAudience array{
 *   type: 'groups'|'labels'|'segment'|'contacts'|'all',
 *   ids?: list<string>,
 *   segment_id?: string|null,
 *   exclude_group_ids?: list<string>,
 * }
 * @phpstan-type EmailBroadcastStats array{
 *   total?: int,
 *   pending?: int,
 *   sent?: int,
 *   delivered?: int,
 *   failed?: int,
 *   bounced?: int,
 *   complained?: int,
 *   skipped?: int,
 *   opened?: int,
 *   clicked?: int,
 *   unsubscribed?: int,
 *   open_rate?: float|int,
 *   click_rate?: float|int,
 *   bounce_rate?: float|int,
 *   unsubscribe_rate?: float|int,
 * }
 * @phpstan-type EmailBroadcastInput array{
 *   name?: string,
 *   endpoint_id?: string|null,
 *   subject?: string,
 *   preheader?: string,
 *   body?: string,
 *   audience?: EmailBroadcastAudience|null,
 *   tracking?: array{
 *     opens?: bool,
 *     clicks?: bool,
 *   },
 * }
 * @phpstan-type CreateEmailBroadcastRequest array{
 *   name?: string,
 *   endpoint_id?: string|null,
 *   subject?: string,
 *   preheader?: string,
 *   body?: string,
 *   audience?: EmailBroadcastAudience|null,
 *   tracking?: array{
 *     opens?: bool,
 *     clicks?: bool,
 *   },
 * }
 * @phpstan-type EmailBroadcast array{
 *   id?: string,
 *   name?: string,
 *   status?: EmailBroadcastStatus,
 *   status_reason?: null|'manual'|'bounce_rate'|'complaint_rate'|'sender_unavailable'|'audience_empty'|'prepare_failed'|'not_entitled'|'audience_truncated',
 *   waiting?: array{
 *     reason?: 'sender_minute_limit'|'sender_daily_limit'|'provider_daily_limit'|'plan_daily_limit'|'platform_paused'|'retry',
 *     until?: string|null,
 *   }|null,
 *   endpoint_id?: string|null,
 *   sender?: array{
 *     address?: string,
 *     name?: string|null,
 *   }|null,
 *   subject?: string,
 *   tracking?: array{
 *     opens?: bool,
 *     clicks?: bool,
 *   },
 *   stats?: EmailBroadcastStats,
 *   source?: 'dashboard'|'api',
 *   scheduled_at?: string|null,
 *   started_at?: string|null,
 *   completed_at?: string|null,
 *   cancelled_at?: string|null,
 *   created_at?: string,
 *   updated_at?: string,
 *   preheader?: string,
 *   body?: string,
 *   audience?: EmailBroadcastAudience|null,
 * }
 * @phpstan-type EmailBroadcastSummary array{
 *   id?: string,
 *   name?: string,
 *   status?: EmailBroadcastStatus,
 *   status_reason?: null|'manual'|'bounce_rate'|'complaint_rate'|'sender_unavailable'|'audience_empty'|'prepare_failed'|'not_entitled'|'audience_truncated',
 *   waiting?: array{
 *     reason?: 'sender_minute_limit'|'sender_daily_limit'|'provider_daily_limit'|'plan_daily_limit'|'platform_paused'|'retry',
 *     until?: string|null,
 *   }|null,
 *   endpoint_id?: string|null,
 *   sender?: array{
 *     address?: string,
 *     name?: string|null,
 *   }|null,
 *   subject?: string,
 *   tracking?: array{
 *     opens?: bool,
 *     clicks?: bool,
 *   },
 *   stats?: EmailBroadcastStats,
 *   source?: 'dashboard'|'api',
 *   scheduled_at?: string|null,
 *   started_at?: string|null,
 *   completed_at?: string|null,
 *   cancelled_at?: string|null,
 *   created_at?: string,
 *   updated_at?: string,
 *   audience_type?: string|null,
 * }
 * @phpstan-type EmailBroadcastRecipient array{
 *   id?: string,
 *   contact_id?: string|null,
 *   email?: string,
 *   name?: string|null,
 *   status?: 'pending'|'sending'|'sent'|'delivered'|'bounced'|'complained'|'failed'|'skipped',
 *   skip_reason?: null|'no_email'|'invalid_email'|'duplicate'|'not_contactable'|'blocked'|'unsubscribed'|'excluded'|'cancelled',
 *   error?: array{
 *     code?: string,
 *     detail?: string|null,
 *   }|null,
 *   sent_at?: string|null,
 *   delivered_at?: string|null,
 *   opened_at?: string|null,
 *   clicked_at?: string|null,
 *   unsubscribed_at?: string|null,
 *   open_count?: int,
 *   click_count?: int,
 * }
 * @phpstan-type EmailBroadcastSender array{
 *   endpoint_id?: string,
 *   address?: string,
 *   display_name?: string|null,
 *   kind?: 'platform'|'forwarding'|'gmail'|'microsoft365',
 *   eligible?: bool,
 *   reason?: null|'mailbox_inactive'|'platform_address'|'domain_unverified'|'provider_unavailable'|'reauth_required'|'mailbox_paused',
 *   reason_message?: string|null,
 *   limits?: array{
 *     per_day?: int,
 *     per_minute?: int,
 *   }|null,
 * }
 * @phpstan-type EmailBroadcastSuppression array{
 *   id?: string,
 *   email?: string,
 *   reason?: 'unsubscribe'|'complaint'|'manual',
 *   broadcast_id?: string|null,
 *   contact_id?: string|null,
 *   created_at?: string,
 * }
 * @phpstan-type EmailBroadcastUnsubscribed array{
 *   broadcast_id?: string,
 *   contact_id?: string|null,
 *   channel?: 'email',
 *   email_domain?: string|null,
 *   unsubscribed_at?: string,
 * }
 * @phpstan-type MediaItem array{
 *   id: string,
 *   media_type: string|null,
 *   caption: string|null,
 *   permalink: string|null,
 *   thumbnail_url: string|null,
 *   timestamp: string|null,
 * }
 * @phpstan-type CommentKeyword array{
 *   match: 'contains'|'equals',
 *   keyword: string,
 * }
 * @phpstan-type CommentButton array{
 *   title: string,
 *   url: string,
 * }
 * @phpstan-type CommentRuleInput array{
 *   endpoint_id: string,
 *   name: string,
 *   enabled?: bool,
 *   media_scope?: 'all'|'selected',
 *   media_ids?: list<string>,
 *   keywords: list<CommentKeyword>,
 *   dm: array{
 *     text: string,
 *     button?: CommentButton|null,
 *   },
 *   public_reply?: array{
 *     variants: list<string>,
 *   },
 *   once_per_user_per_media?: bool,
 *   ignore_replies_in_thread?: bool,
 *   metadata?: array<string, mixed>,
 * }
 * @phpstan-type CommentRulePatch array{
 *   name?: string,
 *   enabled?: bool,
 *   media_scope?: 'all'|'selected',
 *   media_ids?: list<string>,
 *   keywords?: list<CommentKeyword>,
 *   dm?: array{
 *     text?: string,
 *     button?: CommentButton|null,
 *   },
 *   public_reply?: array{
 *     variants: list<string>,
 *   },
 *   once_per_user_per_media?: bool,
 *   ignore_replies_in_thread?: bool,
 *   metadata?: array<string, mixed>,
 * }
 * @phpstan-type CommentRule array{
 *   id: string,
 *   endpoint_id: string,
 *   name: string,
 *   enabled: bool,
 *   media_scope: 'all'|'selected',
 *   media_ids: list<string>,
 *   keywords: list<CommentKeyword>,
 *   dm: array{
 *     text: string,
 *     button: CommentButton|null,
 *   },
 *   public_reply: array{
 *     variants: list<string>,
 *   },
 *   once_per_user_per_media: bool,
 *   ignore_replies_in_thread: bool,
 *   metadata: array<string, mixed>,
 *   stats: array{
 *     matched: int,
 *     sent: int,
 *     failed: int,
 *     last_sent_at: string|null,
 *   },
 *   created_at: string,
 *   updated_at: string,
 * }
 * @phpstan-type InstagramCommentReplied array{
 *   rule_id: string,
 *   endpoint_id: string,
 *   media_id: string|null,
 *   comment_id: string,
 *   commenter: array{
 *     id: string|null,
 *     username: string|null,
 *   },
 *   message_id: string|null,
 *   public_reply_id: string|null,
 *   metadata: array<string, mixed>,
 *   sent_at: string|null,
 * }
 * @phpstan-type InstagramCommentReplyFailed array{
 *   rule_id: string,
 *   endpoint_id: string,
 *   media_id: string|null,
 *   comment_id: string,
 *   reason: 'window_expired'|'quota'|'frozen'|'meta_error',
 *   meta_error: string|null,
 * }
 * @phpstan-type GetMeQuery array<string, never>
 * @phpstan-type GetMeData Me
 * @phpstan-type GetMeMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListChannelsQuery array<string, never>
 * @phpstan-type ListChannelsData list<Channel>
 * @phpstan-type ListChannelsMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ConnectChannelQuery array<string, never>
 * @phpstan-type ConnectChannelBody ChannelConnectRequest
 * @phpstan-type ConnectChannelData ChannelConnectResponse
 * @phpstan-type ConnectChannelMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListPendingChannelAccountsQuery array{
 *   flow?: ConnectableChannel,
 * }
 * @phpstan-type ListPendingChannelAccountsData array{
 *   flow: ConnectableChannel,
 *   accounts: list<PendingChannelAccount>,
 * }
 * @phpstan-type ListPendingChannelAccountsMeta array{
 *   request_id: string,
 * }
 * @phpstan-type SelectChannelAccountQuery array<string, never>
 * @phpstan-type SelectChannelAccountBody ChannelSelectRequest
 * @phpstan-type SelectChannelAccountData array{
 *   endpoint: Endpoint,
 * }
 * @phpstan-type SelectChannelAccountMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListEndpointsQuery array{
 *   channel?: ChannelName,
 *   transport?: Transport,
 *   ready?: bool,
 *   page?: int,
 *   per_page?: int,
 * }
 * @phpstan-type ListEndpointsData list<Endpoint>
 * @phpstan-type ListEndpointsItem Endpoint
 * @phpstan-type ListEndpointsMeta array{
 *   request_id: string,
 *   pagination: Pagination,
 * }
 * @phpstan-type GetEndpointQuery array<string, never>
 * @phpstan-type GetEndpointData Endpoint
 * @phpstan-type GetEndpointMeta array{
 *   request_id: string,
 * }
 * @phpstan-type DisconnectEndpointQuery array<string, never>
 * @phpstan-type DisconnectEndpointData mixed
 * @phpstan-type DisconnectEndpointMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListEndpointTemplatesQuery array{
 *   category?: 'marketing'|'utility'|'authentication',
 *   search?: string,
 *   page?: int,
 *   per_page?: int,
 * }
 * @phpstan-type ListEndpointTemplatesData list<Template>
 * @phpstan-type ListEndpointTemplatesItem Template
 * @phpstan-type ListEndpointTemplatesMeta array{
 *   request_id: string,
 *   pagination: Pagination,
 * }
 * @phpstan-type ListEndpointMediaQuery array{
 *   cursor?: string,
 *   limit?: int,
 * }
 * @phpstan-type ListEndpointMediaData list<MediaItem>
 * @phpstan-type ListEndpointMediaItem MediaItem
 * @phpstan-type ListEndpointMediaMeta array{
 *   request_id: string,
 *   pagination: CursorPagination,
 * }
 * @phpstan-type ListTemplateVariablesQuery array<string, never>
 * @phpstan-type ListTemplateVariablesData list<TemplateVariable>
 * @phpstan-type ListTemplateVariablesMeta array{
 *   request_id: string,
 * }
 * @phpstan-type GetMessageSendOptionsQuery array{
 *   contact_id?: string,
 *   phone_number?: string,
 *   channel?: ChannelName,
 *   external_id?: string,
 *   email?: string,
 *   endpoint_id?: string,
 * }
 * @phpstan-type GetMessageSendOptionsData SendOptions
 * @phpstan-type GetMessageSendOptionsMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListMessagesQuery array{
 *   endpoint_id?: string,
 *   contact?: string,
 *   since?: string,
 *   cursor?: string,
 *   limit?: int,
 * }
 * @phpstan-type ListMessagesData list<Message>
 * @phpstan-type ListMessagesItem Message
 * @phpstan-type ListMessagesMeta array{
 *   request_id: string,
 *   pagination: CursorPagination,
 * }
 * @phpstan-type SendMessageQuery array<string, never>
 * @phpstan-type SendMessageBody SendMessageRequest
 * @phpstan-type SendMessageData Message
 * @phpstan-type SendMessageMeta array{
 *   request_id: string,
 *   created: true,
 *   conversation_created: bool,
 *   contact_created: bool,
 * }
 * @phpstan-type GetMessageQuery array<string, never>
 * @phpstan-type GetMessageData Message
 * @phpstan-type GetMessageMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListCommentRulesQuery array{
 *   endpoint_id?: string,
 *   cursor?: string,
 *   limit?: int,
 * }
 * @phpstan-type ListCommentRulesData list<CommentRule>
 * @phpstan-type ListCommentRulesItem CommentRule
 * @phpstan-type ListCommentRulesMeta array{
 *   request_id: string,
 *   pagination: CursorPagination,
 * }
 * @phpstan-type CreateCommentRuleQuery array<string, never>
 * @phpstan-type CreateCommentRuleBody CommentRuleInput
 * @phpstan-type CreateCommentRuleData CommentRule
 * @phpstan-type CreateCommentRuleMeta array{
 *   request_id: string,
 * }
 * @phpstan-type GetCommentRuleQuery array<string, never>
 * @phpstan-type GetCommentRuleData CommentRule
 * @phpstan-type GetCommentRuleMeta array{
 *   request_id: string,
 * }
 * @phpstan-type UpdateCommentRuleQuery array<string, never>
 * @phpstan-type UpdateCommentRuleBody CommentRulePatch
 * @phpstan-type UpdateCommentRuleData CommentRule
 * @phpstan-type UpdateCommentRuleMeta array{
 *   request_id: string,
 * }
 * @phpstan-type DeleteCommentRuleQuery array<string, never>
 * @phpstan-type DeleteCommentRuleData mixed
 * @phpstan-type DeleteCommentRuleMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListContactsQuery array{
 *   search?: string,
 *   group_id?: string,
 *   tag?: string,
 *   updated_from?: string,
 *   page?: int,
 *   per_page?: int,
 * }
 * @phpstan-type ListContactsData list<Contact>
 * @phpstan-type ListContactsItem Contact
 * @phpstan-type ListContactsMeta array{
 *   request_id: string,
 *   pagination: Pagination,
 * }
 * @phpstan-type CreateContactQuery array<string, never>
 * @phpstan-type CreateContactBody ContactInput
 * @phpstan-type CreateContactData Contact
 * @phpstan-type CreateContactMeta array{
 *   request_id: string,
 * }
 * @phpstan-type UpsertContactQuery array<string, never>
 * @phpstan-type UpsertContactBody array{
 *   name?: string|null,
 *   phone_number?: string|null,
 *   email?: string|null,
 *   company_name?: string|null,
 *   tags?: list<string>,
 *   group_ids?: list<string>,
 *   lifecycle_stage?: string|null,
 *   locale?: string|null,
 *   timezone?: string|null,
 *   custom_fields?: array<string, mixed>,
 *   match_on?: 'phone_number'|'email',
 * }
 * @phpstan-type UpsertContactData Contact
 * @phpstan-type UpsertContactMeta array{
 *   request_id: string,
 *   created: bool,
 *   redirected_from?: string|null,
 * }
 * @phpstan-type LookupContactQuery array{
 *   phone_number?: string,
 *   email?: string,
 *   channel?: ChannelName,
 *   external_id?: string,
 *   endpoint_id?: string,
 * }
 * @phpstan-type LookupContactData Contact
 * @phpstan-type LookupContactMeta array{
 *   request_id: string,
 *   redirected_from?: string|null,
 *   matched_by?: 'phone_number'|'email'|'identity',
 * }
 * @phpstan-type GetContactQuery array<string, never>
 * @phpstan-type GetContactData Contact
 * @phpstan-type GetContactMeta array{
 *   request_id: string,
 *   redirected_from?: string|null,
 * }
 * @phpstan-type UpdateContactQuery array<string, never>
 * @phpstan-type UpdateContactBody ContactPatch
 * @phpstan-type UpdateContactData Contact
 * @phpstan-type UpdateContactMeta array{
 *   request_id: string,
 *   redirected_from?: string|null,
 * }
 * @phpstan-type ListContactGroupsQuery array{
 *   search?: string,
 *   page?: int,
 *   per_page?: int,
 * }
 * @phpstan-type ListContactGroupsData list<ContactGroup>
 * @phpstan-type ListContactGroupsItem ContactGroup
 * @phpstan-type ListContactGroupsMeta array{
 *   request_id: string,
 *   pagination: Pagination,
 * }
 * @phpstan-type ListPipelinesQuery array<string, never>
 * @phpstan-type ListPipelinesData list<Pipeline>
 * @phpstan-type ListPipelinesMeta array{
 *   request_id: string,
 * }
 * @phpstan-type CreateLeadQuery array<string, never>
 * @phpstan-type CreateLeadBody CreateLeadRequest
 * @phpstan-type CreateLeadData Lead
 * @phpstan-type CreateLeadMeta array{
 *   request_id: string,
 *   created: bool,
 *   contact_created: bool,
 * }
 * @phpstan-type GetLeadQuery array<string, never>
 * @phpstan-type GetLeadData Lead
 * @phpstan-type GetLeadMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListBroadcastsQuery array{
 *   status?: BroadcastStatus,
 *   endpoint_id?: string,
 *   page?: int,
 *   per_page?: int,
 * }
 * @phpstan-type ListBroadcastsData list<Broadcast>
 * @phpstan-type ListBroadcastsItem Broadcast
 * @phpstan-type ListBroadcastsMeta array{
 *   request_id: string,
 *   pagination: Pagination,
 * }
 * @phpstan-type CreateBroadcastQuery array<string, never>
 * @phpstan-type CreateBroadcastBody CreateBroadcastRequest
 * @phpstan-type CreateBroadcastData Broadcast
 * @phpstan-type CreateBroadcastMeta array{
 *   request_id: string,
 *   accepted_recipients: int,
 *   rejected_count: int,
 *   rejected_recipients: list<RejectedRecipient>,
 * }
 * @phpstan-type GetBroadcastQuery array<string, never>
 * @phpstan-type GetBroadcastData Broadcast
 * @phpstan-type GetBroadcastMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListBroadcastRecipientsQuery array{
 *   status?: BroadcastRecipientStatus,
 *   page?: int,
 *   per_page?: int,
 * }
 * @phpstan-type ListBroadcastRecipientsData list<BroadcastRecipient>
 * @phpstan-type ListBroadcastRecipientsItem BroadcastRecipient
 * @phpstan-type ListBroadcastRecipientsMeta array{
 *   request_id: string,
 *   pagination: Pagination,
 * }
 * @phpstan-type CancelBroadcastQuery array<string, never>
 * @phpstan-type CancelBroadcastData Broadcast
 * @phpstan-type CancelBroadcastMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListFollowupsQuery array{
 *   status?: 'draft'|'active'|'stopped',
 *   page?: int,
 *   per_page?: int,
 * }
 * @phpstan-type ListFollowupsData list<Followup>
 * @phpstan-type ListFollowupsItem Followup
 * @phpstan-type ListFollowupsMeta array{
 *   request_id: string,
 *   pagination: Pagination,
 * }
 * @phpstan-type GetFollowupQuery array<string, never>
 * @phpstan-type GetFollowupData Followup
 * @phpstan-type GetFollowupMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListFollowupEnrollmentsQuery array{
 *   status?: EnrollmentStatus,
 *   contact_id?: string,
 *   page?: int,
 *   per_page?: int,
 * }
 * @phpstan-type ListFollowupEnrollmentsData list<Enrollment>
 * @phpstan-type ListFollowupEnrollmentsItem Enrollment
 * @phpstan-type ListFollowupEnrollmentsMeta array{
 *   request_id: string,
 *   pagination: Pagination,
 * }
 * @phpstan-type EnrollFollowupQuery array<string, never>
 * @phpstan-type EnrollFollowupBody EnrollRequest
 * @phpstan-type EnrollFollowupData Enrollment
 * @phpstan-type EnrollFollowupMeta array{
 *   request_id: string,
 *   created: bool,
 *   contact_created: bool,
 * }
 * @phpstan-type UnenrollFollowupQuery array<string, never>
 * @phpstan-type UnenrollFollowupData Enrollment
 * @phpstan-type UnenrollFollowupMeta array{
 *   request_id: string,
 *   stopped_messages?: int,
 * }
 * @phpstan-type ListWebhooksQuery array<string, never>
 * @phpstan-type ListWebhooksData list<WebhookSubscription>
 * @phpstan-type ListWebhooksMeta array{
 *   request_id: string,
 * }
 * @phpstan-type CreateWebhookQuery array<string, never>
 * @phpstan-type CreateWebhookBody WebhookInput
 * @phpstan-type CreateWebhookData array{
 *   id: string,
 *   url: string,
 *   events: list<WebhookEventType>,
 *   description: string|null,
 *   enabled: bool,
 *   disabled_reason?: string|null,
 *   last_delivery: array{
 *     at?: string,
 *     response_status?: int|null,
 *     succeeded?: bool,
 *   }|null,
 *   created_at: string,
 *   signing_secret: string,
 * }
 * @phpstan-type CreateWebhookMeta array{
 *   request_id: string,
 * }
 * @phpstan-type UpdateWebhookQuery array<string, never>
 * @phpstan-type UpdateWebhookBody array{
 *   url?: string,
 *   events?: list<WebhookSubscribableEvent>,
 *   description?: string|null,
 *   enabled?: bool,
 * }
 * @phpstan-type UpdateWebhookData WebhookSubscription
 * @phpstan-type UpdateWebhookMeta array{
 *   request_id: string,
 * }
 * @phpstan-type DeleteWebhookQuery array<string, never>
 * @phpstan-type DeleteWebhookData array{
 *   id?: string,
 *   deleted?: true,
 * }
 * @phpstan-type DeleteWebhookMeta array{
 *   request_id: string,
 * }
 * @phpstan-type TestWebhookQuery array<string, never>
 * @phpstan-type TestWebhookData array{
 *   delivered: bool,
 *   response_status: int|null,
 *   duration_ms: int,
 *   error?: string|null,
 * }
 * @phpstan-type TestWebhookMeta array{
 *   request_id: string,
 * }
 * @phpstan-type RotateWebhookSecretQuery array<string, never>
 * @phpstan-type RotateWebhookSecretData array{
 *   signing_secret: string,
 *   previous_secret_expires_at: string,
 * }
 * @phpstan-type RotateWebhookSecretMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListEmailBroadcastsQuery array{
 *   status?: EmailBroadcastStatus,
 *   search?: string,
 *   page?: int,
 *   per_page?: int,
 * }
 * @phpstan-type ListEmailBroadcastsData list<EmailBroadcastSummary>
 * @phpstan-type ListEmailBroadcastsItem EmailBroadcastSummary
 * @phpstan-type ListEmailBroadcastsMeta array{
 *   request_id: string,
 *   pagination: Pagination,
 * }
 * @phpstan-type CreateEmailBroadcastQuery array<string, never>
 * @phpstan-type CreateEmailBroadcastBody CreateEmailBroadcastRequest
 * @phpstan-type CreateEmailBroadcastData EmailBroadcast
 * @phpstan-type CreateEmailBroadcastMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListEmailBroadcastSendersQuery array<string, never>
 * @phpstan-type ListEmailBroadcastSendersData list<EmailBroadcastSender>
 * @phpstan-type ListEmailBroadcastSendersMeta array{
 *   request_id: string,
 * }
 * @phpstan-type EstimateEmailBroadcastAudienceQuery array<string, never>
 * @phpstan-type EstimateEmailBroadcastAudienceBody array{
 *   audience: EmailBroadcastAudience,
 * }
 * @phpstan-type EstimateEmailBroadcastAudienceData array{
 *   estimated_total?: int,
 *   max_recipients?: int,
 * }
 * @phpstan-type EstimateEmailBroadcastAudienceMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListEmailBroadcastSuppressionsQuery array{
 *   search?: string,
 *   page?: int,
 *   per_page?: int,
 * }
 * @phpstan-type ListEmailBroadcastSuppressionsData list<EmailBroadcastSuppression>
 * @phpstan-type ListEmailBroadcastSuppressionsItem EmailBroadcastSuppression
 * @phpstan-type ListEmailBroadcastSuppressionsMeta array{
 *   request_id: string,
 *   pagination: Pagination,
 * }
 * @phpstan-type AddEmailBroadcastSuppressionQuery array<string, never>
 * @phpstan-type AddEmailBroadcastSuppressionBody array{
 *   email: string,
 * }
 * @phpstan-type AddEmailBroadcastSuppressionData EmailBroadcastSuppression
 * @phpstan-type AddEmailBroadcastSuppressionMeta array{
 *   request_id: string,
 * }
 * @phpstan-type RemoveEmailBroadcastSuppressionQuery array<string, never>
 * @phpstan-type RemoveEmailBroadcastSuppressionData array{
 *   id?: string,
 *   email?: string,
 *   removed?: bool,
 * }
 * @phpstan-type RemoveEmailBroadcastSuppressionMeta array{
 *   request_id: string,
 * }
 * @phpstan-type GetEmailBroadcastQuery array<string, never>
 * @phpstan-type GetEmailBroadcastData EmailBroadcast
 * @phpstan-type GetEmailBroadcastMeta array{
 *   request_id: string,
 * }
 * @phpstan-type UpdateEmailBroadcastQuery array<string, never>
 * @phpstan-type UpdateEmailBroadcastBody EmailBroadcastInput
 * @phpstan-type UpdateEmailBroadcastData EmailBroadcast
 * @phpstan-type UpdateEmailBroadcastMeta array{
 *   request_id: string,
 * }
 * @phpstan-type DeleteEmailBroadcastQuery array<string, never>
 * @phpstan-type DeleteEmailBroadcastData array{
 *   id?: string,
 *   deleted?: bool,
 * }
 * @phpstan-type DeleteEmailBroadcastMeta array{
 *   request_id: string,
 * }
 * @phpstan-type SendEmailBroadcastTestQuery array<string, never>
 * @phpstan-type SendEmailBroadcastTestBody array{
 *   emails: list<string>,
 * }
 * @phpstan-type SendEmailBroadcastTestData array{
 *   results?: list<array{
 *     email?: string,
 *     sent?: bool,
 *     error?: string|null,
 *   }>,
 * }
 * @phpstan-type SendEmailBroadcastTestMeta array{
 *   request_id: string,
 * }
 * @phpstan-type SendEmailBroadcastQuery array<string, never>
 * @phpstan-type SendEmailBroadcastBody array{
 *   scheduled_at?: string|null,
 * }
 * @phpstan-type SendEmailBroadcastData EmailBroadcast
 * @phpstan-type SendEmailBroadcastMeta array{
 *   request_id: string,
 * }
 * @phpstan-type UnscheduleEmailBroadcastQuery array<string, never>
 * @phpstan-type UnscheduleEmailBroadcastData EmailBroadcast
 * @phpstan-type UnscheduleEmailBroadcastMeta array{
 *   request_id: string,
 * }
 * @phpstan-type PauseEmailBroadcastQuery array<string, never>
 * @phpstan-type PauseEmailBroadcastData EmailBroadcast
 * @phpstan-type PauseEmailBroadcastMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ResumeEmailBroadcastQuery array<string, never>
 * @phpstan-type ResumeEmailBroadcastData EmailBroadcast
 * @phpstan-type ResumeEmailBroadcastMeta array{
 *   request_id: string,
 * }
 * @phpstan-type CancelEmailBroadcastQuery array<string, never>
 * @phpstan-type CancelEmailBroadcastData EmailBroadcast
 * @phpstan-type CancelEmailBroadcastMeta array{
 *   request_id: string,
 * }
 * @phpstan-type ListEmailBroadcastRecipientsQuery array{
 *   status?: 'pending'|'sending'|'sent'|'delivered'|'bounced'|'complained'|'failed'|'skipped',
 *   search?: string,
 *   page?: int,
 *   per_page?: int,
 * }
 * @phpstan-type ListEmailBroadcastRecipientsData list<EmailBroadcastRecipient>
 * @phpstan-type ListEmailBroadcastRecipientsItem EmailBroadcastRecipient
 * @phpstan-type ListEmailBroadcastRecipientsMeta array{
 *   request_id: string,
 *   pagination: Pagination,
 * }
 */
final class ApiTypes
{
    private function __construct()
    {
    }
}
