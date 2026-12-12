# DeepSpace 🚀
### AI-Powered Space Research Explorer and Personal Research Assistant

DeepSpace is a completed full-stack AI-powered research platform with a React frontend and FastAPI backend. It helps users discover astronomical research papers, understand scientific publications, and build their own personal research libraries.

The platform integrates the **arXiv research repository**, **large language models (LLMs)**, and a **PostgreSQL database** to support research discovery and AI-assisted scientific exploration.

Its AI Research Assistant interprets natural-language questions, retrieves relevant research papers, and generates research reports. The platform also includes a Retrieval-Augmented Generation (RAG) pipeline that processes saved research paper PDFs and enables users to ask questions grounded in their papers' contents.

---

## 🎯 Project Objectives

- Simplify the discovery of astronomical and space-related research papers.
- Make complex scientific research easier to explore and understand.
- Provide AI-assisted query understanding and research report generation.
- Allow users to maintain their own personal research libraries.
- Implement secure authentication and user-specific data access.
- Enable document-based question answering through Retrieval-Augmented Generation (RAG).

## ✨ Key Features

### Implemented

- **arXiv Research Discovery:** Search and retrieve astronomical research papers directly from the arXiv API.
- **AI Research Assistant:** Process natural-language questions, retrieve relevant papers, and generate AI-assisted research reports.
- **AI Provider Integration:** Use Gemini for primary query understanding, Groq for query-understanding fallback and primary report generation, and Gemini for supported report-generation fallback.
- **Google Authentication:** Authenticate users through Google OpenID Connect.
- **JWT-Based Authentication:** Issue access and refresh tokens through HttpOnly cookies, with refresh-token rotation and revocation.
- **Personal Research Library:** Save, list, and remove research papers associated with individual users.
- **Shared Paper Metadata:** Maintain one canonical paper record while allowing multiple users to save it independently.
- **PDF Processing:** Download and extract text from on-demand ingested saved-paper PDFs using `pypdf`.
- **Text Chunking:** Split extracted paper content into 1,000-character chunks with 200-character overlap while retaining page information.
- **Embedding Generation:** Generate 768-dimensional embeddings using Google's `gemini-embedding-001` model.
- **Vector Storage:** Store paper embeddings in PostgreSQL using the pgvector extension.
- **Semantic Retrieval:** Retrieve relevant paper passages using cosine-distance similarity.
- **RAG-Based Research Assistant:** Generate Groq answers grounded in relevant passages from the authenticated user's saved and processed papers.
- **Source References:** Return paper metadata and page numbers associated with retrieved passages.
- **User-Specific RAG Access:** Restrict paper ingestion and semantic retrieval to the authenticated user's saved library.
- **Database Migrations:** Manage database schema changes using Alembic.
- **Automated Backend Tests:** 20 automated tests covering authentication, discovery, saved papers, AI assistant functionality, and RAG access.

### Pending

- **End-to-End Deployment Validation:** Complete production deployment validation and deployment-specific end-to-end testing.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Frontend | React, Vite, TypeScript |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migrations | Alembic |
| Data Validation | Pydantic |
| Research Data Source | arXiv API |
| AI Integration | Groq API, Google Gemini API |
| Embeddings | Gemini Embedding API |
| Vector Search | PostgreSQL, pgvector |
| Authentication | Google OpenID Connect, JWT |
| PDF Processing | `pypdf` |
| HTTP Client | HTTPX |
| Testing | Pytest, pytest-asyncio, Postman |
| Version Control | Git, GitHub |

## 🏗️ System Architecture

DeepSpace follows a modular client-server architecture. The FastAPI backend coordinates authentication, research discovery, AI-assisted report generation, personal research libraries, and document-based question answering.

```text
                         User
                           |
                           v
               React + TypeScript + Vite
                           |
                           v
                    FastAPI Application
                           |
          +----------------+----------------+
          |                |                |
          v                v                v
   Authentication      Research       AI Assistant
      Module            Module           Module
          |                |                |
          v                v                +----> Groq API
     Google OAuth      arXiv API           |
          |                |                +----> Gemini API
          |                |                |
          +----------------+----------------+
                           |
                           v
                 PostgreSQL + pgvector
                           |
       +-------------------+-------------------+
       |                   |                   |
       v                   v                   v
   Users and           Papers and         Paper Chunks
 Refresh Tokens       Saved Papers        + Embeddings
                                               |
                                               v
                                          RAG Module
                                               |
                                     +---------+---------+
                                     |                   |
                                     v                   v
                               pypdf + Chunking    Semantic Retrieval
                                     |                   |
                                     v                   v
                         Gemini Embeddings       Groq Answer
```

### Main Components

1. **Authentication Module:** Handles Google OAuth, JWT issuance, refresh-token rotation, and logout.
2. **Research Module:** Communicates with arXiv to discover papers and manages stored paper metadata.
3. **AI Assistant Module:** Understands research queries, retrieves relevant papers, and generates research reports.
4. **Personal Library Module:** Manages user-specific saved-paper relationships while reusing shared paper metadata.
5. **RAG Module:** Processes saved PDFs, generates embeddings, stores chunks, retrieves relevant passages, and generates context-grounded answers.
6. **Database Layer:** Uses PostgreSQL and SQLAlchemy to manage users, papers, saved-paper relationships, authentication tokens, and paper chunks.
7. **External AI Services:** Uses Groq for AI-generated reports and RAG answers, while Google Gemini supports fallback report generation and embedding generation.

## 🔄 AI Research Assistant Workflow

The AI Research Assistant follows this workflow:

1. The user submits a natural-language research question.
2. The query-understanding service attempts to convert the question into a suitable arXiv search query.
3. Gemini is attempted first for query understanding.
4. If Gemini fails, Groq is used as the query-understanding fallback.
5. If both understanding attempts fail or produce an unusable result, the original question is used.
6. The processed or original query is sent to the arXiv API.
7. Up to five relevant research papers are retrieved.
8. The retrieved paper metadata is passed to the report-generation service.
9. Groq generates the primary research report.
10. If Groq encounters supported connection, timeout, or retriable API failures, Gemini is used as the report-generation fallback.
11. The API returns the generated report and relevant paper links.

## 📚 Personal Research Library Architecture

One important design decision in DeepSpace is the separation of shared research-paper metadata from individual users' saved-paper records.

The database uses two related tables:

- **Papers:** Stores canonical research-paper metadata. Each arXiv paper is stored once.
- **Saved Papers:** Stores the relationship between a user and a paper they have saved.

### How It Works

1. When a user saves a paper, the backend checks whether its canonical arXiv identifier already exists in the `papers` table.
2. If the paper does not exist, its metadata is fetched from arXiv and stored.
3. If the canonical paper metadata already exists, the backend reuses that `papers` record.
4. A new user-specific relationship is created in `saved_papers`.
5. If another user saves the same paper, the existing `papers` record is reused.
6. When a user unsaves a paper, only their authenticated user's `saved_papers` relationship is removed.

Canonical paper metadata is not deleted solely because it has no remaining SavedPaper relationship.

This design avoids duplicate paper metadata while keeping every user's personal research library independent.

## 🧠 Retrieval-Augmented Generation (RAG) Architecture

DeepSpace includes a RAG pipeline that allows users to ask questions about the contents of their saved research papers.

The system uses PDF text extraction, overlapping text chunks, Gemini embeddings, PostgreSQL pgvector, semantic retrieval, and Groq-based answer generation.

### 1. Paper Ingestion Workflow

A user first saves a research paper. The backend then allows that saved paper to be processed through the ingestion endpoint.

```text
              User's Saved Paper
                       |
                       v
                 PDF Download
                       |
                       v
                Text Extraction
                       |
                       v
                 Text Chunking
              (Page Information)
                       |
                       v
               Gemini Embeddings
                       |
                       v
             PostgreSQL + pgvector
                       |
                       v
                 Stored Chunks
```

The ingestion process:

1. Verifies that the saved paper belongs to the authenticated user.
2. Downloads the paper PDF from its arXiv PDF URL.
3. Extracts text and page information using `pypdf`.
4. Divides the extracted content into 1,000-character chunks with 200-character overlap.
5. Generates 768-dimensional embeddings using Gemini `gemini-embedding-001`.
6. Stores the chunks, page numbers, and embeddings in the `paper_chunks` table.
7. Avoids reprocessing papers that already have stored chunks.

### 2. Question Answering Workflow

Once papers have been processed, users can ask questions about their saved research library.

```text
                 User Question
                       |
                       v
              Query Embedding
                       |
                       v
              PostgreSQL pgvector
                       |
                       v
              Semantic Retrieval
                       |
                       v
             Relevant Paper Chunks
                       |
                       v
              Groq Answer Generation
                       |
                       v
                Grounded Answer
                       |
                       v
              Paper Source References
```

The question-answering process:

1. Verifies that the user is authenticated and has saved research papers.
2. Generates an embedding for the submitted question.
3. Performs cosine-distance similarity search against stored paper embeddings.
4. Restricts retrieval to papers saved by the authenticated user.
5. Retrieves the five most relevant passages.
6. Sends the question and retrieved passages to Groq.
7. Generates an answer using the supplied paper passages as context.
8. Returns the answer along with relevant paper titles, arXiv identifiers, and page references.

**Important design decision:** RAG ingestion is performed on demand rather than automatically whenever a paper is saved. Users must process their saved papers before asking questions about their full contents.

## 🚀 Getting Started

### Prerequisites

- Python 3.14 is the workspace's verified virtual-environment version; use a compatible Python version for the dependencies in `requirements.txt`.
- PostgreSQL.
- PostgreSQL pgvector extension.
- Git.
- Google Cloud OAuth credentials.
- Groq API key.
- Google Gemini API key.

### 1. Clone the Repository

```bash
git clone https://github.com/prasheekw/DeepSpace.git
cd DeepSpace
```

### 2. Create a Virtual Environment

```bash
python -m venv env
```

Activate it:

**Windows:**

```powershell
env\Scripts\activate
```

**Linux/macOS:**

```bash
source env/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure PostgreSQL and pgvector

Create a PostgreSQL database for DeepSpace.

Install the pgvector extension for your PostgreSQL installation and enable it in the application database:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

The extension provides the `VECTOR` data type used to store and query paper embeddings.

### 5. Configure Environment Variables

Create a `.env` file in the project root.

Configure the settings expected by `app/core/config.py`, including:

- PostgreSQL database connection.
- Groq API key and model.
- Gemini API key and model configuration.
- Google OAuth client ID and client secret.
- Google OAuth redirect URI.
- Session secret key.
- JWT secret key and authentication settings.
- Test database connection for automated tests.

The configured environment names are:

- `DB_CONNECTION`
- `TEST_DATABASE_URL`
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

Example of the database and AI provider configuration:

```env
DB_CONNECTION=your_postgresql_connection_string

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_groq_model

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_gemini_model
GEMINI_FALLBACK_MODEL=your_gemini_fallback_model

GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback

SESSION_SECRET_KEY=your_session_secret
JWT_SECRET_KEY=your_jwt_secret

TEST_DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/deepspace_test
```

Configure the remaining authentication and test database settings according to the project's configuration class.

**Important:** Do not commit your `.env` file or expose API keys, OAuth credentials, or secret keys in the repository.

### 6. Apply Database Migrations

```bash
alembic upgrade head
```

This creates or updates the database schema using the project's Alembic migrations.

### 7. Start the Backend

```bash
uvicorn app.main:app --reload
```

The backend will run locally at:

`http://127.0.0.1:8000`

### 8. Explore the API

FastAPI Swagger UI:

`http://127.0.0.1:8000/docs`

OpenAPI specification:

`http://127.0.0.1:8000/openapi.json`

The OpenAPI specification can be used as a reference for frontend-backend integration.

## 📡 Main API Endpoints

Public paper discovery and paper viewing do not require authentication. The AI assistant, personal-library operations, and RAG operations require the authenticated access-token cookie.

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| GET | `/auth/login` | No | Initiate Google authentication |
| GET | `/auth/google/callback` | No | Handle Google OAuth callback |
| GET | `/auth/me` | Yes | Retrieve authenticated user information |
| POST | `/auth/refresh` | Refresh cookie | Rotate refresh and access tokens |
| POST | `/auth/logout` | No access dependency | Revoke an applicable refresh token and clear cookies |
| GET | `/papers` | No | Browse locally stored papers |
| GET | `/papers/discover` | No | Discover papers through arXiv |
| GET | `/papers/{arxiv_id}` | No | Retrieve a stored paper |
| POST | `/assistant/ask` | Yes | Generate an AI-assisted research report |
| POST | `/saved-papers/` | Yes | Save a research paper |
| GET | `/saved-papers/list_saved_papers` | Yes | List the authenticated user's saved papers |
| DELETE | `/saved-papers/{saved_paper_id}` | Yes | Remove a saved paper relationship |
| POST | `/rag/ingest/{saved_paper_id}` | Yes | Process a saved paper and store its chunks and embeddings |
| POST | `/rag/ask` | Yes | Ask questions about the user's processed saved papers |

For request parameters, response schemas, authentication details, and error handling, refer to the interactive Swagger documentation or `app/docs/api_documentation.md`.

## 🧪 Testing

DeepSpace uses automated backend tests and manual API testing to validate application functionality.

### Automated Tests

The project currently has **20 automated tests**.

| Test Module | Number of Tests | Coverage |
|---|---:|---|
| `test_auth.py` | 8 | Authentication and token lifecycle |
| `test_saved_papers.py` | 6 | Personal libraries and shared paper metadata |
| `test_discovery.py` | 2 | arXiv discovery and error handling |
| `test_assistant.py` | 2 | AI assistant access and report generation |
| `test_rag.py` | 2 | RAG authentication and user-specific access |
| **Total** | **20** | |

Run the complete test suite:

```bash
pytest -v
```

Run an individual test module:

```bash
pytest -v tests/test_auth.py
```

The tests use a dedicated test database configured through `TEST_DATABASE_URL`. The pgvector extension must also be enabled in this database before tests run.

**Important:** Never point `TEST_DATABASE_URL` to a production database. The test setup creates and drops database tables.

External service interactions are mocked where appropriate, allowing automated tests to run without depending on live third-party API availability.

### Manual Testing

Postman is used for manual API testing.

A separate `tests/test_fallback_model.py` file is available for manual Gemini API smoke testing and is not part of the regular automated test suite.

## 📖 Technical Documentation

Detailed technical documentation is available in the `app/docs/` directory.

| Document | Description |
|---|---|
| [Project Overview](app/docs/project_overview.md) | Problem statement, objectives, features, and scope |
| [System Architecture](app/docs/system_architecture.md) | Application architecture and data flows |
| [Database Design](app/docs/database_design.md) | Database schema, relationships, and saved-paper architecture |
| [API Documentation](app/docs/api_documentation.md) | API endpoints, request/response structures, and authentication |
| [AI and RAG Documentation](app/docs/ai_and_rag_documentation.md) | AI integration, embeddings, vector search, and RAG pipeline |
| [Testing and Deployment](app/docs/testing_and_deployment.md) | Automated testing, manual testing, and deployment considerations |

## 🗺️ Development Roadmap

| Phase | Work | Status |
|---|---|---|
| 1 | Backend foundation and arXiv integration | Completed |
| 2 | AI query understanding and research report generation | Completed |
| 3 | Google authentication and JWT token management | Completed |
| 4 | Personal research library and shared paper metadata | Completed |
| 5 | PDF processing and text chunking | Completed |
| 6 | Embedding generation and pgvector integration | Completed |
| 7 | RAG-based research assistant | Completed |
| 8 | React frontend and backend integration | Completed |
| 9 | Automated backend testing and technical documentation | Completed |
| 10 | Production deployment and end-to-end validation | Pending |

## 🔐 Security

Implemented security measures include:

- Google OpenID Connect authentication.
- JWT access and refresh tokens stored in HttpOnly cookies.
- Refresh-token rotation and revocation.
- Refresh-token reuse detection.
- Protected API endpoints.
- User-specific authorization for saved research papers.
- User-scoped RAG ingestion and semantic retrieval.
- Environment-based configuration for sensitive credentials.

Production deployment requires HTTPS, secure cookie settings, and appropriately restricted CORS configuration.

## 👨‍💻 Project Information

| Field | Details |
|---|---|
| Project Name | DeepSpace |
| Project Type | Individual Full-Stack Development Project with AI Integration |
| Domain | Astronomy, Scientific Research, and Artificial Intelligence |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| Development | Individual Academic Project |

---

*DeepSpace aims to make scientific research more accessible by combining open astronomical research, AI-assisted understanding, and personalized knowledge retrieval.*