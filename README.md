# IssueFlow

Smart IT Incident & SLA Management System

## Overview

IssueFlow is a full-stack MERN application designed to help employees
report IT incidents and administrators manage support requests,
prioritize issues and monitor service-level agreement (SLA) deadlines.

Developed by Vinjam Vineela for the Frigga Cloud Labs Software
Developer Intern technical assessment.

## Features

- Employee registration and JWT authentication
- Secure password hashing using bcrypt
- Employee and administrator access controls
- Incident creation, viewing, editing and deletion
- Ticket search, filtering and pagination
- Category, priority and status management
- Automatic SLA deadline calculation
- Dynamic overdue incident detection
- Ticket activity timeline
- Dashboard statistics
- Responsive React interface

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, CSS |
| API | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Validation | Zod |
| Data fetching | Axios, TanStack React Query |
| Testing | Jest, Supertest, MongoDB Memory Server |
| AI development | Frigga CodeZero (Code0), ChatGPT |

## Application Architecture

```mermaid
flowchart TD
    A[React Frontend] --> B[Express REST API]
    B --> C[Authentication and Validation]
    C --> D[Controllers]
    D --> E[Mongoose Models]
    E --> F[(MongoDB)]
```

The client handles user interaction and communicates with the backend
through REST APIs. The backend performs authentication, authorization,
validation and business logic. MongoDB stores users, tickets and
activity records.

## SLA Rules

| Priority | Resolution Deadline |
|---|---:|
| Critical | 2 hours |
| High | 8 hours |
| Medium | 24 hours |
| Low | 72 hours |

Deadlines are calculated using the original ticket creation time.
Changing priority recalculates the current deadline while preserving
the original deadline.

## Installation

### Prerequisites

- Node.js and npm
- MongoDB
- Git

The application was developed and tested on macOS using Node.js 26.5.0
and MongoDB 7.0.14.

### Install dependencies

```bash
npm ci
npm --prefix client ci
```

### Configure environment variables

```bash
cp .env.example .env
cp client/.env.example client/.env
```

Set MONGO_URI to your running MongoDB instance and replace JWT_SECRET
with a securely generated random value.

Never commit actual credentials or environment files.

### Start backend

```bash
npm run dev
```

### Start frontend

In a separate terminal:

```bash
cd client
npm run dev
```

Open localhost:5173 in a web browser.

### Create an administrator

From the project root, set ADMIN_EMAIL, ADMIN_PASSWORD and optionally
ADMIN_NAME as environment variables, then run:

```bash
npm run seed:admin
```

The administrator password must contain at least 12 characters.
Public registration creates employee accounts only.

## Testing

```bash
npm run build
npm test
npm audit
npm --prefix client run build
```

Verification results during development:

- Authentication tests: 5 passed
- Ticket integration tests: 8 passed
- Total: 13 automated tests passed
- Backend and frontend builds passed
- Backend npm audit reported zero known vulnerabilities

Integration tests use an isolated temporary MongoDB instance.

## AI Development Experience

### 1. Architecture planning using CodeZero

CodeZero proposed the application architecture, MongoDB schemas, REST
endpoints and testing strategy.

I reviewed the proposed architecture and reduced its complexity by
using three database collections, two user roles and dynamic overdue
detection instead of scheduled background jobs.

### 2. Project foundation using CodeZero

CodeZero assisted with the initial project setup, dependency selection
and TypeScript configuration.

I inspected the generated project files, corrected configuration
issues and verified the TypeScript build.

### 3. Backend development using CodeZero

CodeZero assisted with the initial backend foundation, database models,
authentication controllers and ticket API structure.

The generated code was subsequently reviewed, corrected and tested.
The final backend passed 13 automated authentication and ticket tests.

Additional development and debugging assistance was provided by
ChatGPT, including frontend implementation, password hashing fixes,
authorization fixes, dependency migration and integration testing.

## Known Limitations

- SLA calculations use continuous hours rather than business hours.
- Automated email notifications are not implemented.
- Ticket assignment is available through the backend API but does
  not currently have a dedicated frontend workflow.
- The application is currently configured for local execution.
- Additional frontend automated testing and production security
  hardening are future improvements.

## Author

Vinjam Vineela

## Application Screenshots

### Login
![Login](docs/screenshots/login.png)

### Incident Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Ticket Details and Activity Timeline
![Ticket Details](docs/screenshots/ticket-details.png)
