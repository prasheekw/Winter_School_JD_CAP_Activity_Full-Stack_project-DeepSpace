# DeepSpace — API Documentation

## 1. Introduction

DeepSpace provides a RESTful API developed using FastAPI. The API enables clients to interact with the application's authentication system, research paper discovery services, AI research assistant, and personalized saved-paper libraries.

The backend communicates with PostgreSQL for persistent data storage and integrates with external services such as arXiv, Groq, and Google Gemini.

### 1.1 API Conventions

- **Architecture:** RESTful API
- **Backend Framework:** FastAPI
- **Data Format:** JSON
- **Authentication:** JWT tokens stored in HTTP cookies
- **Database:** PostgreSQL
- **External Research Source:** arXiv API

### 1.2 Base URL

Local development:

```text
http://localhost:8000
```

The deployed base URL depends on the deployment environment.

### 1.3 Authentication Requirements

DeepSpace uses application-managed JWT access and refresh tokens stored in HTTP cookies.

- `access_token`: Used to authenticate protected API requests.
- `refresh_token`: Used to obtain a new access token when the existing one expires.

Both cookies are configured as HttpOnly, preventing direct JavaScript access to their values.

Protected endpoints automatically validate the access-token cookie through the application's authentication dependency.

Clients should send cookies with requests. A browser-based frontend hosted on a different origin must be configured to send credentials with API requests.

## 2. Authentication API

Authentication endpoints are defined under:

```text
/auth
```

### 2.1 Initiate Google Login

**Endpoint:** `GET /auth/login`

**Authentication:** Not required.

**Description:**

Initiates the Google OAuth authentication process. The backend redirects the user to Google's authorization page and requests account selection.

**Request Parameters:** None.

**Successful Behavior:**

- Redirects the user to Google's OAuth authorization page.
- Requests the user to select a Google account.

**Possible Errors:**

- OAuth configuration or authorization initiation errors.

### 2.2 Google OAuth Callback

**Endpoint:** `GET /auth/google/callback`

**Authentication:** Not required.

**Description:**

Handles the callback from Google after the user completes authentication.

The backend retrieves the user's Google account information, verifies the account, and identifies or creates the corresponding user record.

It then generates application-managed JWT tokens and stores the refresh-token hash in the database.

**Successful Response — HTTP 200**

```json
{
  "message": "Google authentication successful.",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "name": "Example User",
    "profile_picture": "https://example.com/profile.jpg"
  }
}
```

**Response Cookies:**

- `access_token`
- `refresh_token`

Both tokens are issued through HttpOnly cookies.

**Possible Errors:**

| Status Code | Description |
|---|---|
| 400 | Google authentication failed. |
| 400 | Google user information could not be retrieved. |
| 400 | Google account information is incomplete or unverified. |

### 2.3 Get Current User

**Endpoint:** `GET /auth/me`

**Authentication:** Required.

**Description:**

Returns the information of the currently authenticated user.

**Successful Response — HTTP 200**

```json
{
  "id": 1,
  "email": "user@example.com",
  "name": "Example User",
  "profile_picture": "https://example.com/profile.jpg",
  "email_verified": true
}
```

**Possible Errors:**

| Status Code | Description |
|---|---|
| 401 | Authentication required. |
| 401 | Invalid or expired access token. |

### 2.4 Refresh Authentication Tokens

**Endpoint:** `POST /auth/refresh`

**Authentication:** Valid refresh-token cookie required.

**Description:**

Generates a new access token and refresh token using the existing refresh-token cookie.

The backend:

1. Validates the refresh token.
2. Checks its expiration and revocation status.
3. Generates a replacement token pair.
4. Revokes the previous refresh token.
5. Links the previous token to its replacement.
6. Updates the browser cookies.

The implementation also detects refresh-token reuse and revokes the affected token family.

**Successful Response — HTTP 200**

```json
{
  "message": "Tokens refreshed successfully."
}
```

**Response Cookies:**

- Updated `access_token`
- Updated `refresh_token`

**Possible Errors:**

| Status Code | Description |
|---|---|
| 401 | Refresh token missing. |
| 401 | Invalid refresh token. |
| 401 | Refresh token expired. |
| 401 | Refresh token reuse detected. |
| 401 | User account not found. |

### 2.5 Logout

**Endpoint:** `POST /auth/logout`

**Authentication:** No access-token dependency is enforced by this endpoint.

**Description:**

Logs out the current session by revoking the associated refresh token when it exists and clearing the authentication cookies.

**Successful Response — HTTP 200**

```json
{
  "message": "Logged out successfully."
}
```

**Response Behavior:**

- Revokes the active refresh token associated with the supplied cookie.
- Deletes the `access_token` cookie.
- Deletes the `refresh_token` cookie.

## 3. Research Paper API

Research paper endpoints are defined under:

```text
/papers
```

**Authentication:** Required for all endpoints in this router.

### 3.1 List Stored Research Papers

**Endpoint:** `GET /papers`

**Authentication:** Required.

**Description:**

Retrieves research papers currently stored in the application's database.

Results are ordered by publication date, with the newest papers appearing first.

**Query Parameters:**

| Parameter | Type | Default | Validation |
|---|---|---:|---|
| `page` | Integer | 1 | Minimum 1 |
| `page_size` | Integer | 10 | Between 1 and 100 |

**Example Request:**

```http
GET /papers?page=1&page_size=10
```

**Successful Response — HTTP 200**

Returns a paginated `PaperSearchResponse` containing:

- `total_results`: Total number of stored papers.
- `page`: Current page number.
- `page_size`: Number of results per page.
- `total_pages`: Total number of available pages.
- `papers`: List of paper records validated using the `PaperRead` schema.

The exact fields inside each paper object are defined by the `PaperRead` Pydantic schema.

### 3.2 Discover Research Papers

**Endpoint:** `GET /papers/discover`

**Authentication:** Required.

**Description:**

Searches for scientific research papers through the arXiv API.

Unlike the stored-paper listing endpoint, discovery retrieves research results directly through the arXiv integration and does not require papers to exist in the local database.

**Query Parameters:**

| Parameter | Type | Default | Validation |
|---|---|---:|---|
| `q` | String | Required | 1–300 characters |
| `page_size` | Integer | 10 | Between 1 and 100 |
| `max_results` | Integer | 100 | Between 1 and 500 |

**Example Request:**

```http
GET /papers/discover?q=black%20holes&page_size=10&max_results=100
```

**Successful Response — HTTP 200**

Returns the discovery result generated by the paper discovery service, containing the retrieved research results and associated discovery information.

**Possible Errors:**

| Status Code | Description |
|---|---|
| 401 | Authentication required. |
| 422 | Invalid query parameters or blank search query. |
| Service-dependent | Errors returned by the arXiv integration. |

### 3.3 Retrieve a Stored Paper

**Endpoint:** `GET /papers/{arxiv_id}`

**Authentication:** Required.

**Description:**

Retrieves a research paper stored in the local database using its canonical arXiv identifier.

**Path Parameter:**

| Parameter | Type | Description |
|---|---|---|
| `arxiv_id` | String | Canonical arXiv paper identifier. |

**Example Request:**

```http
GET /papers/2401.12345
```

**Successful Response — HTTP 200**

Returns the requested paper using the `PaperRead` response schema.

**Possible Errors:**

| Status Code | Description |
|---|---|
| 401 | Authentication required. |
| 404 | Paper not found. |

## 4. AI Research Assistant API

The AI research assistant endpoint is defined under:

```text
/assistant
```

### 4.1 Ask the AI Research Assistant

**Endpoint:** `POST /assistant/ask`

**Authentication:** Required.

**Description:**

Processes a natural-language research question and generates an AI-assisted research report based on relevant papers retrieved from arXiv.

**Request Body:**

```json
{
  "query": "Tell me about Saturn"
}
```

**Request Validation:**

| Field | Type | Validation |
|---|---|---|
| `query` | String | Minimum 1 character, maximum 200 characters |

**Processing Workflow:**

1. Receives the user's research question.
2. Attempts to understand and transform the question into a suitable arXiv search query.
3. Uses the original question if query understanding fails.
4. Searches arXiv for up to five research papers.
5. Generates a research report using Groq.
6. Falls back to Google Gemini when supported Groq API failures occur.
7. Returns the generated report and relevant paper links.

**Successful Response — HTTP 200**

```json
{
  "query": "Tell me about Saturn",
  "report": "Saturn is a gas giant with a complex ring system...",
  "papers": [
    {
      "title": "Example Research Paper",
      "abstract_url": "https://arxiv.org/abs/2401.12345",
      "pdf_url": "https://arxiv.org/pdf/2401.12345"
    }
  ]
}
```

**Possible Errors and Alternative Responses:**

| Status Code | Description |
|---|---|
| 401 | Authentication required. |
| 422 | Invalid request body or query validation failure. |
| Service-dependent | arXiv service errors are forwarded using their service status code. |

Additional behavior:

- If query understanding fails, the original question is used for paper discovery.
- If no relevant papers are found, the API returns an informational message and an empty papers list.
- If report generation fails after papers have been retrieved, the API returns the papers along with a message indicating that report generation is temporarily unavailable.

## 5. Saved Papers API

Saved-paper endpoints are defined under:

```text
/saved-papers
```

All endpoints in this router require authentication.

The saved-paper system uses a shared canonical paper record and separate user-specific saved-paper relationships.

### 5.1 Save a Research Paper

**Endpoint:** `POST /saved-papers/`

**Authentication:** Required.

**Description:**

Adds a research paper to the authenticated user's personal library.

The request uses the canonical arXiv identifier.

**Request Body:**

```json
{
  "canonical_arxiv_id": "2401.12345"
}
```

**Processing Workflow:**

1. Checks whether the canonical paper metadata already exists in the `papers` table.
2. If it does not exist, retrieves its metadata from arXiv.
3. Creates a canonical Paper record.
4. If the paper already exists, reuses the existing record.
5. Checks whether the authenticated user has already saved the paper.
6. Creates a new SavedPaper relationship.
7. Returns the saved-paper information.

A unique database constraint on `(user_id, paper_id)` prevents duplicate saves by the same user.

**Successful Response — HTTP 200**

```json
{
  "message": "Paper saved successfully.",
  "saved_paper_id": 1,
  "paper_id": 101,
  "arxiv_id": "2401.12345",
  "canonical_arxiv_id": "2401.12345",
  "saved_at": "2026-12-10T10:30:00Z"
}
```

**Possible Errors:**

| Status Code | Description |
|---|---|
| 401 | Authentication required. |
| 400 | Returned paper identifier does not match the requested identifier. |
| 409 | Paper already saved by the authenticated user. |
| Service-dependent | Errors returned by the arXiv integration. |
| 500 | Could not save paper metadata. |

### 5.2 List Saved Papers

**Endpoint:** `GET /saved-papers/list_saved_papers`

**Authentication:** Required.

**Description:**

Retrieves the research papers saved by the currently authenticated user.

The endpoint joins the `saved_papers` and `papers` tables and filters the results using the authenticated user's ID.

Results are ordered by the time they were saved, newest first.

**Successful Response — HTTP 200**

```json
{
  "count": 1,
  "saved_papers": [
    {
      "saved_paper_id": 1,
      "saved_at": "2026-12-10T10:30:00Z",
      "paper": {
        "paper_id": 101,
        "arxiv_id": "2401.12345",
        "canonical_arxiv_id": "2401.12345",
        "versioned_id": "2401.12345v2",
        "version_number": 2,
        "title": "Example Research Paper",
        "abstract": "This paper explores...",
        "authors": ["Author One", "Author Two"],
        "published": "2024-01-15T00:00:00Z",
        "updated": "2024-02-01T00:00:00Z",
        "categories": ["astro-ph.CO"],
        "primary_category": "astro-ph.CO",
        "abstract_url": "https://arxiv.org/abs/2401.12345",
        "pdf_url": "https://arxiv.org/pdf/2401.12345"
      }
    }
  ]
}
```

The response includes paper metadata along with the identifier and timestamp of the user's saved-paper relationship.

### 5.3 Remove a Saved Paper

**Endpoint:** `DELETE /saved-papers/{saved_paper_id}`

**Authentication:** Required.

**Description:**

Removes a research paper from the authenticated user's personal library.

The endpoint identifies the saved-paper relationship using both the saved-paper ID and the authenticated user's ID.

**Path Parameter:**

| Parameter | Type | Description |
|---|---|---|
| `saved_paper_id` | Integer | ID of the saved-paper relationship to remove. |

**Example Request:**

```http
DELETE /saved-papers/1
```

**Processing Workflow:**

1. Finds the saved-paper relationship belonging to the authenticated user.
2. Deletes only that user's relationship.
3. Checks whether another user still references the same paper.
4. Retains the canonical paper metadata if other saved relationships exist.
5. Deletes the canonical paper metadata if no saved relationships remain.

**Successful Response — HTTP 200**

```json
{
  "message": "Paper removed from your library.",
  "saved_paper_id": 1,
  "paper_id": 101,
  "metadata_deleted": false
}
```

`metadata_deleted` indicates whether the canonical Paper record was deleted after removing the user's saved-paper relationship.

**Possible Errors:**

| Status Code | Description |
|---|---|
| 401 | Authentication required. |
| 404 | Saved paper not found in the authenticated user's library. |

## 6. API Endpoint Summary

The following table provides a consolidated list of the implemented endpoints.

| HTTP Method | Endpoint | Authentication |
|---|---|---|
| GET | `/auth/login` | No |
| GET | `/auth/google/callback` | No |
| GET | `/auth/me` | Yes |
| POST | `/auth/refresh` | Refresh cookie |
| POST | `/auth/logout` | No |
| GET | `/papers` | Yes |
| GET | `/papers/discover` | Yes |
| GET | `/papers/{arxiv_id}` | Yes |
| POST | `/assistant/ask` | Yes |
| POST | `/saved-papers/` | Yes |
| GET | `/saved-papers/list_saved_papers` | Yes |
| DELETE | `/saved-papers/{saved_paper_id}` | Yes |

## 7. HTTP Status Codes and Error Handling

DeepSpace uses standard HTTP status codes to communicate the result of API operations.

| Status Code | Meaning | Common Usage |
|---|---|---|
| 200 | OK | Successful API requests |
| 400 | Bad Request | Invalid Google account information or paper identifier mismatch |
| 401 | Unauthorized | Missing, invalid, or expired authentication credentials |
| 404 | Not Found | Requested paper or saved-paper relationship does not exist |
| 409 | Conflict | Duplicate saved-paper operation |
| 422 | Unprocessable Entity | Request validation errors |
| 500 | Internal Server Error | Unexpected application or database failure |

The application returns structured JSON error responses, typically containing a `detail` field.

Example:

```json
{
  "detail": "Authentication required."
}
```

## 8. Frontend Integration Guidelines

The frontend application should follow these guidelines when communicating with the backend.

### 8.1 Cookie-Based Authentication

The frontend should allow the browser to manage authentication cookies rather than manually storing JWT values.

For cross-origin frontend requests, the HTTP client must be configured to include credentials.

For example, with Axios:

```javascript
const api = axios.create({
    baseURL: "http://localhost:8000",
    withCredentials: true
});
```

### 8.2 Authentication Handling

- Redirect users to `/auth/login` to initiate Google authentication.
- Use `/auth/me` to check the current authentication state.
- Use `/auth/refresh` when the access token expires.
- Use `/auth/logout` to terminate the session.
- Handle `401 Unauthorized` responses by refreshing the session or redirecting to login.

### 8.3 Research Paper Management

- Use `/papers/discover` to search arXiv for new research papers.
- Use `/papers` to retrieve papers stored in the local database.
- Use `/assistant/ask` to generate AI-assisted research reports.
- Use `/saved-papers/` to save papers.
- Use `/saved-papers/list_saved_papers` to retrieve the user's personal library.
- Use `/saved-papers/{saved_paper_id}` to remove a saved-paper relationship.

### 8.4 API Documentation Through Swagger UI

FastAPI automatically generates interactive API documentation.

During local development, the API documentation can be accessed at:

```text
http://localhost:8000/docs
```

The OpenAPI schema is available at:

```text
http://localhost:8000/openapi.json
```

These resources can be used to inspect endpoints, request schemas, response schemas, and authentication behavior.

## 9. Conclusion

The DeepSpace API provides the communication layer between the client application, database, research services, and AI providers.

Its modular endpoints support authentication, scientific paper discovery, AI-assisted research report generation, and personalized paper management.

The API is designed to support the integration of a frontend application and the future extension of the platform with a RAG-based research assistant.