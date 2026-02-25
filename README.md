# IVR Admin Console

A production-quality web application for managing IVR (Interactive Voice Response) configurations including messages, hours of operation, phone numbers, and promotion workflows.

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│                    Browser (React + MUI)                  │
│  Dashboard | Messages | HOO | Phones | Approvals | Audit  │
└─────────────────────┬────────────────────────────────────┘
                      │ OIDC (Keycloak JWT)
┌─────────────────────▼────────────────────────────────────┐
│              NestJS Backend (REST + Swagger)               │
│  Messages | HOO | Phones | Approvals | Audit | Active API  │
└──────┬────────────────────────────────────────┬──────────┘
       │ Prisma ORM                             │ JWT Validation
┌──────▼────────┐                    ┌──────────▼──────────┐
│  PostgreSQL   │                    │     Keycloak        │
│  (Primary DB) │                    │  (Auth/RBAC/OIDC)   │
└───────────────┘                    └─────────────────────┘
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Material UI (MUI) |
| Backend | NestJS, TypeScript |
| Database | PostgreSQL 15 |
| ORM | Prisma |
| Auth | Keycloak 22 (OIDC/JWT) |
| Validation | class-validator (backend), react-hook-form + zod (frontend) |
| Background Jobs | BullMQ + Redis (ready) |
| API Docs | Swagger/OpenAPI |
| Testing | Jest + Vitest + Testing Library |

## Quick Start

### Prerequisites
- Docker Desktop (or Docker Engine + Compose)
- Node.js 20+ (for local development)
- `make` (optional but recommended)

### 1. Clone and Start

```bash
git clone <repo-url>
cd ivr-admin-console

# Start all services with Docker
make up
# OR: docker compose up -d --build
```

Wait ~60 seconds for Keycloak to fully initialize.

### 2. Access the Application

| Service | URL | Default Credentials |
|---------|-----|-------------------|
| **Frontend** | http://localhost:3000 | See Keycloak users below |
| **Backend API** | http://localhost:3001/api | – |
| **Swagger Docs** | http://localhost:3001/api/docs | – |
| **Keycloak Admin** | http://localhost:8080 | admin / admin |

### 3. Login Credentials

| User | Email | Password | Role |
|------|-------|----------|------|
| System Admin | admin@company.com | admin123 | ivr-admin (full access) |
| Business Editor | editor@company.com | editor123 | ivr-editor (create/edit) |
| Content Approver | approver@company.com | approver123 | ivr-approver (approve) |
| Read Only | viewer@company.com | viewer123 | ivr-readonly |

## Development (Local, No Docker)

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your local Postgres/Redis/Keycloak URLs

npm install
npx prisma generate
npx prisma migrate deploy
npx ts-node prisma/seed.ts
npm run start:dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Make Commands

```bash
make up          # Build and start all services
make down        # Stop all services
make clean       # Stop and remove all volumes (fresh start)
make logs        # Tail all service logs
make test        # Run all tests
make test-backend  # Backend tests only
make test-frontend # Frontend tests only
make seed        # Re-run database seed
make migrate     # Run database migrations
make prisma-studio # Open Prisma Studio (database browser)
make format      # Format all code
make lint        # Lint all code
```

## API Reference

### Core Endpoints

```
# Active Config (IVR System Integration)
GET  /api/active-config?state=CA&queueId=xxx&datetime=2024-12-25T10:00:00Z

# Messages
GET  /api/messages?status=PROD&state=CA&type=BROADCAST
POST /api/messages
GET  /api/messages/:id
PUT  /api/messages/:id
POST /api/messages/:id/promote   { targetStatus: "TEST", changeNote: "..." }
POST /api/messages/:id/rollback  { targetVersion: 2 }
GET  /api/messages/:id/versions

# Hours of Operation
GET  /api/hoo?queueId=xxx&type=HOLIDAY
POST /api/hoo
GET  /api/hoo/:id
PUT  /api/hoo/:id
POST /api/hoo/:id/rollback

# Phone Numbers
GET  /api/phone-numbers?category=ENERGY_ASSISTANCE&state=CA
POST /api/phone-numbers
GET  /api/phone-numbers/:id
PUT  /api/phone-numbers/:id

# Approvals
GET  /api/approvals?status=PENDING
POST /api/approvals
POST /api/approvals/:id/approve
POST /api/approvals/:id/reject

# Audit
GET  /api/audit?entityType=Message&from=2024-01-01&to=2024-12-31
GET  /api/audit/:entityType/:entityId

# Queues
GET  /api/queues
POST /api/queues

# States
GET  /api/states

# Health
GET  /api/health
GET  /api/active-config/health
```

Full interactive documentation: http://localhost:3001/api/docs

## Functional Features

### A. Messages
- Create/edit messages with type (Broadcast/State-Local), language, channel, content
- Optional audio file upload (stored locally in /uploads)
- Priority-based override: highest priority PROD message wins
- Date/time scheduling with timezone support
- Tags for categorization
- Full-text search

### B. Hours of Operation
- Regular weekly hours per queue
- Holiday exceptions (full-day closure or modified hours)
- Special event windows
- Timezone-aware
- Conflict detection for duplicate regular hours

### C. Phone Numbers
- CRUD with category (Energy Assistance, Home Solutions, etc.)
- State-specific or national
- Active date range
- "Read to customer" flag for IVR inclusion

### D. Promotion Workflow
```
DRAFT → TEST → PROD
             ↗ (requires Approver role OR approved ApprovalRequest)
```
- Editors request approval: TEST → PROD
- Approvers/Admins can promote directly
- Every transition is audit-logged with actor + change note
- Demotion back to DRAFT always allowed

### E. Audit Trail
- Every create/update/delete/promote logged
- Before/after JSON diff with field-level changes
- Actor email, IP address, environment, timestamp
- Filterable by entity type, action, actor, date range

### F. Version History & Rollback
- Every save creates a version snapshot
- View full version history with diffs
- Rollback to any prior version (creates new DRAFT from snapshot)

### G. Active Config API (IVR Integration)
```
GET /api/active-config?state=CA&queueId=xxx
```
Returns:
```json
{
  "activeMessage": { "content": "...", "priority": 10 },
  "hoursOfOperation": { "open": true },
  "phoneNumbers": [{ "number": "1-800-555-0100", "label": "..." }]
}
```

## RBAC Roles

| Role | Create/Edit | Promote DRAFT→TEST | Promote TEST→PROD | Approve Requests | Delete |
|------|-------------|-------------------|-------------------|------------------|--------|
| ivr-admin | ✅ | ✅ | ✅ | ✅ | ✅ |
| ivr-editor | ✅ | ✅ | Request only | ❌ | ❌ |
| ivr-approver | ❌ | ❌ | ✅ | ✅ | ❌ |
| ivr-readonly | ❌ | ❌ | ❌ | ❌ | ❌ |

## Database Schema

Key tables: `Message`, `MessageVersion`, `Queue`, `HoursOfOperation`, `HoursOfOperationVersion`, `PhoneNumber`, `ApprovalRequest`, `AuditLog`, `State`

View schema: `backend/prisma/schema.prisma`
Run Prisma Studio: `make prisma-studio`

## Testing

```bash
# All tests
make test

# Backend unit tests
cd backend && npm test

# Backend with coverage
cd backend && npm run test:cov

# Frontend tests
cd frontend && npm test
```

## Assumptions & Gaps

1. **Audio Storage**: Audio files stored on local filesystem (`/uploads`). Next enhancement: S3/MinIO.
2. **Keycloak Init**: The keycloak realm auto-imports from `infra/keycloak/realm-export.json` on first start. Takes ~60s.
3. **Scheduling/BullMQ**: Redis and BullMQ are configured but scheduled activation (auto-promote at a datetime) is a future enhancement. Current activation is date-range based at query time.
4. **HOO State Filtering**: The `state` field on HOO links to a queue already scoped by state, providing state-level filtering.
5. **Multi-tenant**: Single tenant implementation. Multi-tenant would require workspace scoping.
6. **Email Notifications**: Approval request emails are not sent (no SMTP configured). Next: integrate with SMTP or SendGrid.

## Next Enhancements

1. **S3/MinIO**: Replace local file storage for audio uploads
2. **Scheduled Promotion**: BullMQ job to auto-promote at a scheduled datetime
3. **Email Notifications**: Notify approvers when request is submitted
4. **CI/CD Pipeline**: GitHub Actions with Docker build + test
5. **Monitoring**: Prometheus metrics + Grafana dashboard
6. **Rate Limiting**: Per-user API rate limiting
7. **Caching**: Redis cache for active-config endpoint (high read)
8. **Bulk Operations**: CSV import for messages/phone numbers
9. **SSO Integration**: Corporate SSO via SAML federation in Keycloak
10. **Mobile App**: React Native companion for field teams
