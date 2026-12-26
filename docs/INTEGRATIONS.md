# Integration setup guide

Set values in Vercel environment variables and a local `.env.local`. Names
are in `.env.example`. Never commit real secret values.

- PostgreSQL: DATABASE_URL.
- Auth: AUTH_SECRET, AUTH_URL, confirmed users, roles, branches.
- Meta Ads: META_ACCESS_TOKEN, META_AD_ACCOUNT_ID, META_APP_ID,
  META_APP_SECRET, ad account access granted.
- Google Ads: GOOGLE_ADS_DEVELOPER_TOKEN, GOOGLE_ADS_CLIENT_ID,
  GOOGLE_ADS_CLIENT_SECRET, GOOGLE_ADS_REFRESH_TOKEN, GOOGLE_ADS_CUSTOMER_ID.
- WhatsApp Business: verified numbers, WHATSAPP_ACCESS_TOKEN,
  WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_BUSINESS_ACCOUNT_ID,
  WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET. Webhook signature verification
  and WhatsApp policy compliance are required before outbound automation.
- Website forms: WEBSITE_WEBHOOK_SECRET, WEBSITE_ALLOWED_ORIGINS.
- Telephony: TELEPHONY_PROVIDER, TELEPHONY_API_KEY, TELEPHONY_API_SECRET,
  TELEPHONY_WEBHOOK_SECRET. Recording and transcription only where legal.
- LLM: LLM_PROVIDER, LLM_API_KEY, LLM_MODEL. Governed tools only.
- Speech: SPEECH_TO_TEXT_API_KEY, TEXT_TO_SPEECH_API_KEY if browser voice
  is not enough.
- Redis: REDIS_URL. Storage: S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID,
  S3_SECRET_ACCESS_KEY, S3_REGION.

Sync design: webhooks where supported, scheduled sync otherwise, retry with
exponential backoff (5 attempts), dedupe on provider plus external ID,
reconciliation counts, failure alerts, last sync shown everywhere.
