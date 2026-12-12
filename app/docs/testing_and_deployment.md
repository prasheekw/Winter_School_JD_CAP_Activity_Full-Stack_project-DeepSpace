# 6. Testing and Deployment

## 6.1 Introduction

Testing is an important part of DeepSpace development. The backend uses automated tests to verify authentication, research paper discovery, saved-paper management, AI assistant functionality, and Retrieval-Augmented Generation (RAG).

The project uses `pytest` for automated testing and Postman for manual API testing.

This document describes the testing environment, test coverage, execution commands, deployment architecture, and production configuration.

## 6.2 Testing Technologies

| Technology | Purpose |
|---|---|
| pytest | Automated testing framework |
| pytest-asyncio | Testing asynchronous Python functions |
| HTTPX | Sending HTTP requests to the FastAPI application during tests |
| SQLAlchemy | Database operations in the test environment |
| AsyncMock | Mocking asynchronous service functions |
| Monkeypatch | Replacing dependencies and external service calls during tests |
| Postman | Manual API testing |

## 6.3 Automated Testing Architecture

The automated tests use a dedicated test database configured through the `TEST_DATABASE_URL` environment variable.

The test environment uses:

- An asynchronous SQLAlchemy engine.
- An asynchronous session factory.
- FastAPI dependency overrides for database access.
- HTTPX's `AsyncClient` and `ASGITransport` for API requests.
- Mocked external services where appropriate.

A separate test database is important because the test setup creates and drops database tables. The test database must never point to the production database.

External services such as Google OAuth, arXiv, and AI providers are mocked where appropriate, allowing automated tests to run without depending on live external services.

## 6.4 Automated Test Coverage

The project has **20 passing automated tests**, covering the major backend functionalities.

### Authentication Tests — 8

File: `tests/test_auth.py`

These tests verify:

1. Unauthenticated users cannot access protected user information.
2. Authenticated users can access their account information.
3. Refresh tokens can be rotated successfully.
4. Reusing a previously rotated refresh token revokes the token family.
5. Missing refresh tokens are handled correctly.
6. Invalid refresh tokens are rejected.
7. Logout revokes the refresh token.
8. Expired access tokens are rejected.

### Saved Paper Tests — 6

File: `tests/test_saved_papers.py`

These tests verify:

1. A user can save a new research paper.
2. Duplicate saves by the same user are rejected.
3. Users can only view papers saved in their own libraries.
4. Unsaving a paper does not delete its canonical metadata.
5. Paper metadata is shared across users rather than duplicated for each saved-paper relationship.
6. Unauthenticated users cannot access saved-paper functionality.

### Research Discovery Tests — 2

File: `tests/test_discovery.py`

These tests verify:

1. The research discovery endpoint returns the expected result when paper discovery succeeds.
2. arXiv service failures are handled correctly.

### AI Assistant Tests — 2

File: `tests/test_assistant.py`

These tests verify:

1. Authenticated users can receive a research report through the AI assistant when the relevant services succeed.
2. Unauthenticated users cannot access the AI assistant endpoint.

### RAG Tests — 2

File: `tests/test_rag.py`

These tests cover the RAG functionality, including its retrieval and response-generation workflow.

## 6.5 Running Automated Tests

Activate the project's Python virtual environment and execute the following commands.

Run the complete test suite:

```bash
pytest -v
```

Run tests for individual modules:

```bash
pytest -v tests/test_auth.py
pytest -v tests/test_saved_papers.py
pytest -v tests/test_discovery.py
pytest -v tests/test_assistant.py
pytest -v tests/test_rag.py
```

The `-v` option enables verbose output, showing individual test results.

**Recorded test result: 20 tests passed.**

## 6.6 Manual API Testing

Postman is used to manually test the backend API endpoints.

Manual testing helps verify request and response structures, authentication behavior, API status codes, and integration between different backend components.

The following functionality can be tested through Postman:

- Google authentication and authenticated user information.
- Access-token and refresh-token behavior.
- Research paper discovery through arXiv.
- Retrieving stored research paper information.
- Saving and listing research papers.
- Removing saved papers.
- AI research assistant requests.
- RAG-based questions over saved research papers.

The FastAPI application also provides interactive API documentation through Swagger UI.

**Local Swagger UI:**

```text
http://localhost:8000/docs
```

**Production Swagger UI:**

```text
https://deepspace-backend.onrender.com/docs
```

**Production OpenAPI specification:**

```text
https://deepspace-backend.onrender.com/openapi.json
```

## 6.7 Manual AI Provider Testing

The project also contains a separate manual test file:

```text
tests/test_fallback_model.py
```

This file is used for manually checking Gemini API connectivity and model fallback behavior.

It is not part of the regular automated pytest suite.

Automated AI assistant tests use mocked service responses so that they do not depend on live AI provider availability.

## 6.8 Production Deployment Architecture

DeepSpace is deployed as a client-server application consisting of a React frontend, FastAPI backend, and PostgreSQL database.

The production deployment uses the following services:

| Component | Hosting Platform | Plan |
|---|---|---|
| Frontend | Vercel | Hobby |
| Backend | Render | Free |
| Database | Neon PostgreSQL with pgvector | Free |
| Source Code | GitHub | Repository hosting |

### 6.8.1 Backend Deployment — Render

The FastAPI backend is deployed on Render.

**Production backend URL:**

https://deepspace-backend.onrender.com

**API documentation:**

https://deepspace-backend.onrender.com/docs

The backend runs using Uvicorn and connects to the production PostgreSQL database hosted on Neon.

Render environment variables are used to configure database access, AI providers, authentication secrets, and Google OAuth credentials.

**Free-tier consideration:** Render Free services may enter an idle state and require a cold start when accessed after inactivity.

### 6.8.2 Database Deployment — Neon

DeepSpace uses Neon PostgreSQL as its production database.

The production database includes the PostgreSQL `vector` extension required for vector storage and semantic similarity search.

The database schema is managed through Alembic migrations.

The production migrations were successfully applied using:

```bash
alembic upgrade head
```

The latest successfully applied migration revision at deployment was:

```text
70f7910caf9d
```

The production database contains the application's relational data and vector embeddings used by the RAG functionality.

The automated test environment uses a separate database URL and must never use the production database.

### 6.8.3 Frontend Deployment — Vercel

The React, TypeScript, and Vite frontend is deployed on Vercel.

**Production frontend URL:**

https://deepspace-ruby.vercel.app/

The frontend communicates with the deployed FastAPI backend through the configured API base URL.

Production frontend environment configuration:

```text
VITE_API_BASE_URL=https://deepspace-backend.onrender.com
```

The frontend is built using:

```bash
npm run build
```

The Vite production build output directory is:

```text
dist
```

The frontend and backend are maintained in separate GitHub branches for deployment.

## 6.9 Production Environment Configuration

Sensitive configuration values are supplied through environment variables rather than hardcoded into the source code.

The production backend uses the following configuration:

- `DB_CONNECTION`
- `GROQ_API_KEY`
- `GROQ_MODEL`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `GEMINI_FALLBACK_MODEL`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`
- `SESSION_SECRET_KEY`
- `JWT_SECRET_KEY`

The frontend uses:

- `VITE_API_BASE_URL`

Actual secret values must never be included in source code, documentation, or public GitHub repositories.

The local `.env` file is excluded from version control.

## 6.10 Production Security and Integration

The application uses the following production configuration considerations:

### Authentication

- Google OAuth credentials and redirect URLs are configured for the deployed backend.
- HTTPS is used for production access.
- JWT secrets and OAuth credentials are kept private.
- Protected endpoints validate the authenticated user.
- Access-token refresh and logout functionality are implemented.

### Cross-Origin Resource Sharing (CORS)

The backend is configured to support communication from the frontend origin.

For cookie-based authentication:

- The frontend origin must be allowed.
- Credential support must be enabled.
- Frontend requests must include credentials.
- Cookie `Secure` and `SameSite` attributes must be configured appropriately for the deployed domains.

### Database

- The production database uses Neon PostgreSQL.
- Schema changes are managed through Alembic migrations.
- Test and production database configurations remain separate.

### AI Services

- Groq and Gemini credentials are configured through environment variables.
- AI model configuration supports fallback behavior.
- Embedding generation and vector retrieval support the RAG pipeline.
- Provider availability and usage limits are considered during operation.

## 6.11 Deployment and Implementation Status

| Component or Activity | Status |
|---|---|
| Backend implementation | Complete |
| Frontend implementation | Complete |
| Frontend-backend API integration | Implemented |
| Authentication implementation | Complete |
| RAG implementation | Complete |
| Automated backend testing | Complete |
| 20 automated tests | Passed |
| Production Neon database provisioning | Complete |
| PostgreSQL vector extension | Enabled |
| Production database migrations | Successful |
| Backend deployment on Render | Complete |
| Frontend deployment on Vercel | Complete |
| Production API documentation | Accessible |
| Production environment configuration | Configured |

## 6.12 Production Verification

The application has been deployed successfully. The following end-to-end checks are part of final production verification:

- [x] Create the production Neon database.
- [x] Enable the PostgreSQL vector extension.
- [x] Apply Alembic migrations to the production database.
- [x] Deploy the FastAPI backend on Render.
- [x] Verify that the backend Swagger UI loads.
- [x] Deploy the frontend on Vercel.
- [ ] Verify production Google OAuth login.
- [ ] Verify cookie-based authentication across deployed domains.
- [ ] Verify research paper discovery through the deployed application.
- [ ] Verify saving, listing, and unsaving research papers.
- [ ] Verify AI research assistant responses using production AI services.
- [ ] Verify RAG responses using saved research papers.
- [ ] Perform a complete end-to-end application workflow.

## 6.13 Conclusion

DeepSpace has been developed and deployed as a full-stack research platform using React, TypeScript, FastAPI, PostgreSQL, and pgvector.

The backend includes automated tests covering authentication, research discovery, saved-paper management, AI-assisted research generation, and RAG functionality, with 20 recorded passing tests.

The application is hosted using Vercel, Render, and Neon. Its production database has been provisioned, configured with pgvector, and successfully migrated using Alembic.

The frontend and backend implementations are integrated, and both have been deployed successfully. Final end-to-end production verification is the remaining step to confirm that all application workflows operate correctly together.