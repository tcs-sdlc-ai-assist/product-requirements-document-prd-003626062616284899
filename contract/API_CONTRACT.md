# API Contract — Compliance Management Platform

> **Single source of truth** for both the ASP.NET Core Web API backend and the Vite + React (TypeScript) frontend.
> Every frontend API call and every backend route declaration MUST match this document exactly.

---

## Base URL & Conventions

| Concern | Value |
|---|---|
| **Versioned base path** | `/api/v1` |
| **Trailing slashes** | **None** — no trailing slash on any path |
| **Health check** | `GET /api/health` (unversioned, `[AllowAnonymous]`) — returns `200 OK` |
| **Frontend env var** | `VITE_API_URL` — dev value: `http://localhost:5000` |
| **Auth header** | `Authorization: Bearer <token>` |
| **Token storage key** | `authToken` (`localStorage`) |
| **JSON casing** | `camelCase` (System.Text.Json default) |
| **Enum serialization** | String values via `JsonStringEnumConverter` |

### Pagination Wrapper

All list endpoints return a **body wrapper** (never a bare array):

```json
{
  "items": [],
  "total": 0,
  "page": 1,
  "pageSize": 10
}
```

- **Page index**: 1-based (`page=1` is the first page)
- **Max `pageSize`**: **50** — the backend rejects any request with `pageSize > 50` with `422 Unprocessable Entity`
- **Default `pageSize`**: 10 (unless otherwise noted per endpoint)
- **Frontend** MUST default list state to `[]` and guard with `arr?.length` / `?.map`

---

## Authentication

### Token Issuing

| | |
|---|---|
| **Endpoint** | `POST /api/v1/auth/login` |
| **Auth** | `[AllowAnonymous]` |
| **Algorithm** | `HmacSha256` (HS256) — symmetric key ≥ 32 characters |
| **Signing secret** | Read from `Jwt:Secret` in `appsettings.json` / env — **same** key signs and validates |
| **Issuer / Audience** | Read from `Jwt:Issuer` / `Jwt:Audience` — **same** values in signer and validator |

### JWT Claims

| Claim | Maps to | Description |
|---|---|---|
| `sub` | `ClaimTypes.NameIdentifier` | User ID (integer, as string) |
| `email` | `ClaimTypes.Email` | User email |
| `role` | `ClaimTypes.Role` | One of the role enum values |

### Roles

```
Admin | ComplianceManager | Auditor | Viewer
```

### Public Routes (no auth required)

- `POST /api/v1/auth/login`
- `GET /api/health`

**All other routes require `[Authorize]`.**

### Frontend Auth Behavior

- On successful login → store token in `localStorage` under key `authToken`
- Attach `Authorization: Bearer <token>` to every subsequent request
- **Global 401 interceptor MUST skip auth endpoints** (`/auth/login`) — a `401` from login means "wrong credentials" (show inline error), NOT an expired session
- On `401` from any **non-auth** endpoint → clear token, redirect to `/login`

---

## Seeded Users

| Email | Password | Role |
|---|---|---|
| `admin@example.com` | `Admin123!` | Admin |
| `manager@example.com` | `Manager123!` | ComplianceManager |

Passwords are stored as BCrypt hashes. The plaintext above matches exactly what was hashed in the seed.

---

## Endpoints

### Auth

#### `POST /api/v1/auth/login`

- **Auth**: `[AllowAnonymous]`
- **Request body**:
  ```json
  {
    "email": "string",       // [Required, EmailAddress]
    "password": "string"     // [Required, MinLength(6)]
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "token": "string"
  }
  ```
- **Error `401`**: `{ "status": 401, "message": "Invalid email or password" }`

---

### Programs

All endpoints require `[Authorize]`.

#### `GET /api/v1/programs?page=1&pageSize=10&search=`

- **Query params**: `page` (int, default 1), `pageSize` (int, default 10, max 50), `search` (string, optional — filters by name)
- **Response `200 OK`**:
  ```json
  {
    "items": [ProgramResponse],
    "total": 0,
    "page": 1,
    "pageSize": 10
  }
  ```

#### `GET /api/v1/programs/{id}`

- **Route param**: `id` (int)
- **Response `200 OK`**: `ProgramResponse`
- **Error `404`**: `{ "status": 404, "message": "Program not found" }`

#### `POST /api/v1/programs`

- **Request body**:
  ```json
  {
    "name": "string",           // [Required, StringLength(200)]
    "description": "string",    // optional
    "startDate": "2025-01-01",  // [Required] ISO 8601 date
    "endDate": "2025-12-31"     // [Required] ISO 8601 date
  }
  ```
- **Response `201 Created`**: `ProgramResponse`

#### `PUT /api/v1/programs/{id}`

- **Route param**: `id` (int)
- **Request body**: same as POST
- **Response `200 OK`**: `ProgramResponse`
- **Error `404`**: `{ "status": 404, "message": "Program not found" }`

#### `DELETE /api/v1/programs/{id}`

- **Route param**: `id` (int)
- **Response `204 No Content`**
- **Error `404`**: `{ "status": 404, "message": "Program not found" }`

#### `ProgramResponse`

```json
{
  "id": 1,
  "name": "string",
  "description": "string",
  "startDate": "2025-01-01T00:00:00Z",
  "endDate": "2025-12-31T00:00:00Z",
  "createdBy": "string",
  "createdAt": "2025-01-01T00:00:00Z",
  "updatedBy": "string",
  "updatedAt": "2025-01-01T00:00:00Z"
}
```

---

### Policies

All endpoints require `[Authorize]`.

#### `GET /api/v1/policies?page=1&pageSize=10&programId=&search=`

- **Query params**: `page` (int, default 1), `pageSize` (int, default 10, max 50), `programId` (int, optional), `search` (string, optional — filters by name)
- **Response `200 OK`**:
  ```json
  {
    "items": [PolicyResponse],
    "total": 0,
    "page": 1,
    "pageSize": 10
  }
  ```

#### `GET /api/v1/policies/{id}`

- **Route param**: `id` (int)
- **Response `200 OK`**: `PolicyResponse`
- **Error `404`**: `{ "status": 404, "message": "Policy not found" }`

#### `POST /api/v1/policies`

- **Request body**:
  ```json
  {
    "name": "string",           // [Required, StringLength(200)]
    "description": "string",    // optional
    "programId": 1,             // [Required] — must reference an existing Program
    "content": "string"         // [Required] — policy content text
  }
  ```
- **Response `201 Created`**: `PolicyResponse`

#### `PUT /api/v1/policies/{id}`

- **Route param**: `id` (int)
- **Request body**:
  ```json
  {
    "name": "string",           // [Required, StringLength(200)]
    "description": "string",    // optional
    "content": "string"         // [Required] — creates a new version
  }
  ```
- **Response `200 OK`**: `PolicyResponse`
- **Error `404`**: `{ "status": 404, "message": "Policy not found" }`

#### `DELETE /api/v1/policies/{id}`

- **Route param**: `id` (int)
- **Response `204 No Content`**
- **Error `404`**: `{ "status": 404, "message": "Policy not found" }`

#### `GET /api/v1/policies/{id}/versions`

- **Route param**: `id` (int)
- **Response `200 OK`**: `PolicyVersionResponse[]` (bare array — this is a sub-resource, not paginated)

#### `PolicyResponse`

```json
{
  "id": 1,
  "name": "string",
  "description": "string",
  "programId": 1,
  "programName": "string",
  "createdBy": "string",
  "createdAt": "2025-01-01T00:00:00Z",
  "updatedBy": "string",
  "updatedAt": "2025-01-01T00:00:00Z",
  "currentVersion": 1
}
```

#### `PolicyVersionResponse`

```json
{
  "id": 1,
  "version": 1,
  "content": "string",
  "createdBy": "string",
  "createdAt": "2025-01-01T00:00:00Z"
}
```

---

### Evidence

All endpoints require `[Authorize]`.

#### `GET /api/v1/evidence?page=1&pageSize=10&programId=&policyId=&validated=`

- **Query params**: `page` (int, default 1), `pageSize` (int, default 10, max 50), `programId` (int, optional), `policyId` (int, optional), `validated` (bool, optional)
- **Response `200 OK`**:
  ```json
  {
    "items": [EvidenceResponse],
    "total": 0,
    "page": 1,
    "pageSize": 10
  }
  ```

#### `GET /api/v1/evidence/{id}`

- **Route param**: `id` (int)
- **Response `200 OK`**: `EvidenceResponse`
- **Error `404`**: `{ "status": 404, "message": "Evidence not found" }`

#### `POST /api/v1/evidence/upload`

- **Request body**:
  ```json
  {
    "programId": 1,       // [Required]
    "policyId": 1,        // [Required]
    "csvData": "string"   // [Required] — raw CSV content
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "uploaded": 10,
    "duplicates": 2,
    "evidenceIds": [1, 2, 3]
  }
  ```

#### `POST /api/v1/evidence/validate`

- **Request body**:
  ```json
  {
    "evidenceIds": [1, 2, 3]   // [Required] — array of evidence IDs
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "validated": 8,
    "exceptionsCreated": 2
  }
  ```

#### `EvidenceResponse`

```json
{
  "id": 1,
  "evidenceKey": "string",
  "programId": 1,
  "policyId": 1,
  "fields": {},
  "uploadedBy": "string",
  "uploadedAt": "2025-01-01T00:00:00Z",
  "validated": false,
  "validationScore": 0.95,
  "exceptionId": null
}
```

> `fields` is a dynamic JSON object containing the parsed CSV columns as key-value pairs.
> `validationScore` is a nullable decimal (null if not yet validated).
> `exceptionId` is a nullable int (null if no exception was created).

---

### Exceptions

All endpoints require `[Authorize]`.

#### `GET /api/v1/exceptions?page=1&pageSize=10&status=`

- **Query params**: `page` (int, default 1), `pageSize` (int, default 10, max 50), `status` (string, optional — one of `ExceptionStatus` values)
- **Response `200 OK`**:
  ```json
  {
    "items": [ExceptionResponse],
    "total": 0,
    "page": 1,
    "pageSize": 10
  }
  ```

#### `GET /api/v1/exceptions/{id}`

- **Route param**: `id` (int)
- **Response `200 OK`**: `ExceptionResponse`
- **Error `404`**: `{ "status": 404, "message": "Exception not found" }`

#### `PUT /api/v1/exceptions/{id}/approve`

- **Route param**: `id` (int)
- **Request body**: none
- **Response `200 OK`**: `ExceptionResponse` (status → `Approved`)
- **Error `404`**: `{ "status": 404, "message": "Exception not found" }`
- **Error `409`**: `{ "status": 409, "message": "Exception is not in Pending status" }`

#### `PUT /api/v1/exceptions/{id}/override`

- **Route param**: `id` (int)
- **Request body**:
  ```json
  {
    "justification": "string"   // [Required, MinLength(10)]
  }
  ```
- **Response `200 OK`**: `ExceptionResponse` (status → `Overridden`)
- **Error `404`**: `{ "status": 404, "message": "Exception not found" }`
- **Error `409`**: `{ "status": 409, "message": "Exception is not in Pending status" }`

#### `PUT /api/v1/exceptions/{id}/reject`

- **Route param**: `id` (int)
- **Request body**:
  ```json
  {
    "reason": "string"   // [Required, MinLength(10)]
  }
  ```
- **Response `200 OK`**: `ExceptionResponse` (status → `Rejected`)
- **Error `404`**: `{ "status": 404, "message": "Exception not found" }`
- **Error `409`**: `{ "status": 409, "message": "Exception is not in Pending status" }`

#### `ExceptionResponse`

```json
{
  "id": 1,
  "evidenceId": 1,
  "evidenceKey": "string",
  "exceptionType": "string",
  "status": "Pending",
  "reviewerId": null,
  "justification": null,
  "reason": null,
  "createdAt": "2025-01-01T00:00:00Z",
  "resolvedAt": null,
  "slaDeadline": "2025-01-08T00:00:00Z",
  "isOverdue": false
}
```

> `reviewerId` is a nullable int (null until reviewed).
> `justification` is populated on `Overridden` status.
> `reason` is populated on `Rejected` status.
> `resolvedAt` is null until the exception is resolved.
> `isOverdue` is a computed boolean: `true` when `status == Pending && DateTime.UtcNow > slaDeadline`.

---

### Dashboard

All endpoints require `[Authorize]`.

#### `GET /api/v1/dashboard/metrics`

- **Response `200 OK`**:
  ```json
  {
    "complianceRate": 92.5,
    "totalEvidence": 150,
    "validatedEvidence": 140,
    "pendingExceptions": 5,
    "slaBreaches": 2,
    "exceptionTrends": [
      { "month": "2025-01", "count": 3 },
      { "month": "2025-02", "count": 5 }
    ]
  }
  ```

> `complianceRate` is a decimal percentage (0–100).
> `exceptionTrends` returns the last 6 months of exception counts.

#### `GET /api/v1/dashboard/backlog`

- **Response `200 OK`**:
  ```json
  {
    "items": [
      {
        "id": 1,
        "evidenceKey": "string",
        "exceptionType": "string",
        "status": "Pending",
        "createdAt": "2025-01-01T00:00:00Z",
        "slaDeadline": "2025-01-08T00:00:00Z",
        "isOverdue": false
      }
    ],
    "total": 5
  }
  ```

---

### Notifications

All endpoints require `[Authorize]`.

#### `GET /api/v1/notifications?page=1&pageSize=20`

- **Query params**: `page` (int, default 1), `pageSize` (int, default 20, max 50)
- **Response `200 OK`**:
  ```json
  {
    "items": [AlertResponse],
    "total": 0,
    "page": 1,
    "pageSize": 20
  }
  ```

#### `POST /api/v1/notifications/read`

- **Request body**:
  ```json
  {
    "alertIds": [1, 2, 3]   // [Required]
  }
  ```
- **Response `204 No Content`**

#### SignalR Hub

- **Hub URL**: `/notificationHub`
- **Client method**: `ReceiveAlert(alert)` — receives an `AlertResponse` object
- **Auth**: Bearer token passed as query param `?access_token=<token>` (SignalR convention)

#### `AlertResponse`

```json
{
  "id": 1,
  "type": "string",
  "message": "string",
  "createdAt": "2025-01-01T00:00:00Z",
  "isRead": false,
  "relatedEntityId": 1
}
```

> `relatedEntityId` is a nullable int — links to the relevant entity (exception, evidence, etc.).

---

### Export

Requires `[Authorize]`.

#### `POST /api/v1/export`

- **Request body**:
  ```json
  {
    "entity": "string",   // [Required] — one of: programs, policies, evidence, exceptions, auditlogs
    "format": "string"    // [Required] — one of: csv, json
  }
  ```
- **Response `200 OK`**: File download
  - Content-Type: `text/csv` or `application/json`
  - Content-Disposition: `attachment; filename="{entity}_{timestamp}.{format}"`

---

### Audit Logs

Requires `[Authorize]`.

#### `GET /api/v1/auditlogs?page=1&pageSize=20&entity=`

- **Query params**: `page` (int, default 1), `pageSize` (int, default 20, max 50), `entity` (string, optional — filters by entity type)
- **Response `200 OK`**:
  ```json
  {
    "items": [AuditLogResponse],
    "total": 0,
    "page": 1,
    "pageSize": 20
  }
  ```

#### `AuditLogResponse`

```json
{
  "id": 1,
  "entity": "string",
  "entityId": 1,
  "action": "string",
  "timestamp": "2025-01-01T00:00:00Z",
  "userId": 1,
  "details": "string"
}
```

---

## Status Enums

### `ExceptionStatus`

```
Pending | Approved | Overridden | Rejected
```

Serialized as **string** values in JSON (via `JsonStringEnumConverter`).

### `Roles`

```
Admin | ComplianceManager | Auditor | Viewer
```

---

## Error Responses

All error responses follow a consistent shape:

```json
{
  "status": 400,
  "message": "Human-readable error description"
}
```

| HTTP Status | Meaning | When |
|---|---|---|
| `400 Bad Request` | Validation failure or malformed request | Missing/invalid fields |
| `401 Unauthorized` | Authentication failure | Wrong credentials (login) or expired/missing token |
| `404 Not Found` | Resource does not exist | GET/PUT/DELETE with unknown ID |
| `409 Conflict` | State conflict | Action on exception not in `Pending` status |
| `422 Unprocessable Entity` | Semantic validation failure | `pageSize > 50`, business rule violation |
| `500 Internal Server Error` | Unexpected server error | Unhandled exception |

### Frontend Error Handling

- **Login `401`**: Show inline error "Invalid email or password" — do NOT redirect
- **Non-auth `401`**: Clear `authToken` from `localStorage`, redirect to `/login`
- **`404`**: Show "not found" UI
- **`400` / `422`**: Show validation messages inline
- **`500`**: Show generic error toast

---

## Complete Route Table

| Method | Path | Auth | Request Body | Response |
|---|---|---|---|---|
| `GET` | `/api/health` | No | — | `200 OK` |
| `POST` | `/api/v1/auth/login` | No | `LoginRequest` | `200` `{ token }` |
| `GET` | `/api/v1/programs` | Yes | — | `200` `PagedResponse<ProgramResponse>` |
| `GET` | `/api/v1/programs/{id}` | Yes | — | `200` `ProgramResponse` |
| `POST` | `/api/v1/programs` | Yes | `CreateProgramRequest` | `201` `ProgramResponse` |
| `PUT` | `/api/v1/programs/{id}` | Yes | `UpdateProgramRequest` | `200` `ProgramResponse` |
| `DELETE` | `/api/v1/programs/{id}` | Yes | — | `204` |
| `GET` | `/api/v1/policies` | Yes | — | `200` `PagedResponse<PolicyResponse>` |
| `GET` | `/api/v1/policies/{id}` | Yes | — | `200` `PolicyResponse` |
| `POST` | `/api/v1/policies` | Yes | `CreatePolicyRequest` | `201` `PolicyResponse` |
| `PUT` | `/api/v1/policies/{id}` | Yes | `UpdatePolicyRequest` | `200` `PolicyResponse` |
| `DELETE` | `/api/v1/policies/{id}` | Yes | — | `204` |
| `GET` | `/api/v1/policies/{id}/versions` | Yes | — | `200` `PolicyVersionResponse[]` |
| `GET` | `/api/v1/evidence` | Yes | — | `200` `PagedResponse<EvidenceResponse>` |
| `GET` | `/api/v1/evidence/{id}` | Yes | — | `200` `EvidenceResponse` |
| `POST` | `/api/v1/evidence/upload` | Yes | `UploadEvidenceRequest` | `200` `UploadResult` |
| `POST` | `/api/v1/evidence/validate` | Yes | `ValidateEvidenceRequest` | `200` `ValidationResult` |
| `GET` | `/api/v1/exceptions` | Yes | — | `200` `PagedResponse<ExceptionResponse>` |
| `GET` | `/api/v1/exceptions/{id}` | Yes | — | `200` `ExceptionResponse` |
| `PUT` | `/api/v1/exceptions/{id}/approve` | Yes | — | `200` `ExceptionResponse` |
| `PUT` | `/api/v1/exceptions/{id}/override` | Yes | `OverrideRequest` | `200` `ExceptionResponse` |
| `PUT` | `/api/v1/exceptions/{id}/reject` | Yes | `RejectRequest` | `200` `ExceptionResponse` |
| `GET` | `/api/v1/dashboard/metrics` | Yes | — | `200` `DashboardMetricsResponse` |
| `GET` | `/api/v1/dashboard/backlog` | Yes | — | `200` `BacklogResponse` |
| `GET` | `/api/v1/notifications` | Yes | — | `200` `PagedResponse<AlertResponse>` |
| `POST` | `/api/v1/notifications/read` | Yes | `MarkReadRequest` | `204` |
| `POST` | `/api/v1/export` | Yes | `ExportRequest` | `200` file download |
| `GET` | `/api/v1/auditlogs` | Yes | — | `200` `PagedResponse<AuditLogResponse>` |

---

## CORS Configuration

- Backend reads allowed origins from `Cors:AllowedOrigins` in `appsettings.json` / env
- Dev default: `http://localhost:5173` (Vite dev server port)
- Credentials: enabled (`AllowCredentials`)
- Methods: `GET, POST, PUT, DELETE, OPTIONS`
- Headers: `Content-Type, Authorization`

---

## Middleware Order (Program.cs)

```
app.UseCors(...)
app.UseAuthentication()
app.UseAuthorization()
app.MapControllers() / app.MapHub<NotificationHub>(...)
```

This order is **mandatory** — CORS before auth, auth before authorization, authorization before endpoint mapping.
