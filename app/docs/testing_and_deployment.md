# 6. Testing and Deployment

## 6.1 Introduction

Testing is an important part of DeepSpace development. The backend uses automated tests to verify authentication, research paper discovery, saved-paper management, and AI assistant functionality.

The project uses `pytest` for automated testing and Postman for manual API testing.

This document describes the testing environment, test coverage, execution commands, and deployment considerations.

## 6.2 Testing Technologies

| Technology     | Purpose                                                        |
| -------------- | -------------------------------------------------------------- |
| pytest         | Automated testing framework                                    |
| pytest-asyncio | Testing asynchronous Python functions                          |
| HTTPX          | Sending HTTP requests to the FastAPI application during tests  |
| SQLAlchemy     | Database operations in the test environment                    |
| AsyncMock      | Mocking asynchronous service functions                         |
| Monkeypatch    | Replacing dependencies and external service calls during tests |
| Postman        | Manual API testing                                             |

## 6.3 Automated Testing Architecture

The automated tests use a dedicated test database configured through the `TEST_DATABASE_URL` environment variable.

The test environment uses:

- An asynchronous SQLAlchemy engine.
- An asynchronous session factory.
- FastAPI dependency overrides for database access.
- HTTPX's `AsyncClient` and `ASGITransport` for API requests.
- Mocked external services where appropriate.

A separate test database is important because the test setup creates and drops database tables. The test database must never point to the production database.

External services such as Google OAuth, arXiv, and AI providers are not required to be available for the relevant automated tests because their interactions are mocked where appropriate.

## 6.4 Automated Test Coverage

The backend currently has **18 passing automated tests**.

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
4. Unsaving a paper does not delete shared metadata while another user still has it saved.
5. Orphaned paper metadata is deleted when no saved-paper relationships remain.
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

## 6.5 Running Automated Tests

Activate the project's Python virtual environment and execute the following commands.

Run the complete test suite:

```bash
pytest -v
```

Run tests for a specific module:

```bash
pytest -v tests/test_auth.py
pytest -v tests/test_saved_papers.py
pytest -v tests/test_discovery.py
pytest -v tests/test_assistant.py
```

The `-v` option enables verbose output, showing individual test results.

**Current test result:** 18 automated tests passed.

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

The FastAPI application also provides interactive API documentation through Swagger UI.

**Swagger UI:**

```text
http://localhost:8000/docs
```

**OpenAPI specification:**

```text
http://localhost:8000/openapi.json
```

## 6.7 Manual AI Provider Testing

The project also contains a separate manual test file:

```text
tests/test_fallback_model.py
```

This file is used for manually checking Gemini API connectivity and model fallback behavior.

It is not part of the regular automated pytest suite.

Automated AI assistant tests use mocked service responses so that they do not depend on live AI provider availability.

## 6.8 Deployment Considerations

DeepSpace is designed as a client-server application with a FastAPI backend and PostgreSQL database.

The following considerations apply when preparing the application for production deployment.

### Environment Configuration

Sensitive configuration values should be supplied through environment variables rather than hardcoded into the source code.

These include:

- Database connection URL.
- Google OAuth client credentials.
- Gemini API key and model configuration.
- Groq API key and model configuration.
- JWT secret keys and authentication settings.
- OAuth redirect URL and application-specific configuration.

The `.env` file containing local secrets should not be committed to the public GitHub repository.

### Database

PostgreSQL is used for persistent application data.

Database migrations are managed using Alembic. Production database schema changes should be applied through migrations rather than manually recreating tables.

### Authentication and Security

Before production deployment:

- Enable secure cookies over HTTPS using `Secure=True`.
- Configure the correct OAuth redirect URI.
- Configure CORS to allow only the intended frontend origin.
- Enable credential support where cookie-based authentication is used.
- Keep JWT secrets and API keys private.
- Ensure protected endpoints validate the authenticated user.

The current local development configuration may differ from production security settings.

### Frontend and Backend Integration

The frontend communicates with the FastAPI backend through HTTP API endpoints.

For cookie-based authentication, the frontend must send requests with credentials enabled, and the backend must configure CORS accordingly.

The frontend should use the backend's OpenAPI specification as the reference for API request and response structures.

### Production Deployment Checklist

- [ ] Configure production environment variables.
- [ ] Provision a production PostgreSQL database.
- [ ] Apply Alembic database migrations.
- [ ] Configure Google OAuth credentials and redirect URLs.
- [ ] Enable secure cookie settings.
- [ ] Configure frontend and backend CORS origins.
- [ ] Deploy the FastAPI backend.
- [ ] Deploy the frontend.
- [ ] Verify authentication and protected endpoints.
- [ ] Test paper discovery and saved-paper operations.
- [ ] Test AI provider integration.
- [ ] Verify the complete application workflow.

## 6.9 Current Testing and Deployment Status

| Area                              | Status                            |
| --------------------------------- | --------------------------------- |
| Automated backend tests           | 18 tests passing                  |
| Authentication testing            | Completed                         |
| Saved-paper testing               | Completed                         |
| Research discovery testing        | Completed                         |
| AI assistant testing              | Completed                         |
| Manual AI provider smoke test     | Available separately              |
| Postman API testing               | Manual testing workflow available |
| Production deployment             | To be verified                    |
| Full frontend-backend integration | Pending                           |
| RAG testing                       | Pending implementation            |

## 6.10 Conclusion

The DeepSpace backend has an automated testing suite covering its major implemented features, including authentication, research discovery, saved-paper management, and AI-assisted research generation.

The combination of automated tests, mocked external services, and manual API testing helps improve reliability and makes the backend easier to maintain.

The remaining deployment and integration work will prepare the application for complete end-to-end usage.
