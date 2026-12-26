# API

Base: same origin, `/api/`. Every response uses one envelope: status,
resource, data, total, source, freshness, lastSync, recordsAnalyzed,
missingSources, message, retrievedAt. Totals and recordsAnalyzed are null
while sources are disconnected, never zero dressed as a figure.

## Endpoints
- GET, POST `/api/leads/`, `/api/customers/`, `/api/employees/`,
  `/api/bookings/`, `/api/finance/`, `/api/marketing/`, `/api/calling/`,
  `/api/whatsapp/`, `/api/sales/`, `/api/branches/`, `/api/hr/`,
  `/api/knowledge/`, `/api/communication/`, `/api/automation/`,
  `/api/notifications/`, `/api/reports/`, `/api/audit/`, `/api/tasks/`
- GET `/api/health/`, `/api/integrations/`, `/api/intelligence/`,
  `/api/security/`, `/api/search/?q=`
- GET, POST `/api/assistant/` with JSON body `{ "command": "..." }`

## Behaviour while disconnected
- GET list: 200, status not_connected, empty data, total null.
- POST invalid: 422 with field errors. Secrets in payloads are rejected.
- POST valid: 503, persisted false, audit preview. Nothing is saved.
- Pagination: `?page=` and `?pageSize=` (max 100) are parsed and echoed.
