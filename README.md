# DeepSpace 🚀
### AI-Powered Space Research Explorer and Personal Research Assistant

DeepSpace is an AI-powered research platform designed to help users discover astronomical research papers, understand scientific publications, and build their own personal research libraries.

The platform integrates the **arXiv research repository**, **large language models (LLMs)**, and a **PostgreSQL database** to provide research discovery and AI-assisted scientific exploration.

Its AI Research Assistant interprets natural-language questions, retrieves relevant research papers, and generates research reports. A Retrieval-Augmented Generation (RAG) system is planned to enable question answering grounded in the full contents of users' saved papers.

---

## 🎯 Project Objectives

- Simplify the discovery of astronomical and space-related research papers.
- Make complex scientific research easier to explore and understand.
- Provide AI-assisted query understanding and research report generation.
- Allow users to maintain their own personal research libraries.
- Implement secure authentication and user-specific data access.
- Extend research assistance through document-based question answering using RAG.

## ✨ Key Features

### Implemented

- **arXiv Research Discovery:** Search and retrieve astronomical research papers directly from the arXiv API.
- **AI Research Assistant:** Process natural-language questions, retrieve relevant papers, and generate AI-assisted research reports.
- **AI Provider Fallback:** Integrate Groq and Google Gemini with fallback handling for improved report-generation reliability.
- **Google Authentication:** Authenticate users through Google OpenID Connect.
- **JWT-Based Authentication:** Issue access and refresh tokens through HttpOnly cookies, with refresh-token rotation and revocation.
- **Personal Research Library:** Save, list, and remove research papers associated with individual users.
- **Shared Paper Metadata:** Maintain one canonical paper record in the database while allowing multiple users to save it independently.
- **PostgreSQL Integration:** Persist users, authentication tokens, research papers, and saved-paper relationships.
- **Database Migrations:** Manage database schema changes using Alembic.
- **Protected API Endpoints:** Restrict research, assistant, and personal-library operations to authenticated users.
- **Automated Backend Tests:** 18 passing tests covering authentication, research discovery, saved papers, and AI assistant functionality.

### Planned

- **RAG-Based Research Assistant:** Extract and process saved research paper PDFs, generate embeddings, and retrieve relevant content for context-grounded answers.
- **Vector Search:** Integrate PostgreSQL pgvector for semantic retrieval.
- **Interactive Frontend:** Build a React-based interface for research discovery, personal libraries, and AI-assisted research.
- **Research Chat Interface:** Allow users to interact with the contents of their saved research papers.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Frontend | React, Vite, TypeScript (planned) |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migrations | Alembic |
| Data Validation | Pydantic |
| Research Data Source | arXiv API |
| AI Integration | Groq API, Google Gemini API |
| Authentication | Google OpenID Connect, JWT |
| HTTP Client | HTTPX |
| Testing | Pytest, pytest-asyncio, Postman |
| RAG and Vector Search | Embeddings, pgvector (planned) |
| Version Control | Git, GitHub |

## 🏗️ System Architecture

DeepSpace follows a modular client-server architecture.

```text
                 User
                  |
                  v
          FastAPI Application
                  |
       +----------+-----------+
       |          |           |
       v          v           v
 Authentication  Research   AI Assistant
    Module       Module       Module
       |          |           |
       v          v           +------> Groq API
 Google OAuth     |           |
       |          v           +------> Gemini API
       |       arXiv API
       |          |
       +----------+-----------+
                  |
                  v
              PostgreSQL
                  |
       +----------+-----------+
       |                      |
       v                      v
   Users and              Papers and
 Refresh Tokens          Saved Papers
```

### Main Components

1. **Authentication Module:** Handles Google OAuth, JWT issuance, refresh-token rotation, and logout.
2. **Research Module:** Communicates with arXiv to discover papers and manages stored paper metadata.
3. **AI Assistant Module:** Understands research queries, retrieves relevant papers, and generates research reports.
4. **Database Layer:** Uses PostgreSQL and SQLAlchemy to manage users, papers, saved-paper relationships, and authentication tokens.
5. **External AI Services:** Uses Groq as the primary report-generation provider and Google Gemini as a fallback.

The React frontend and RAG pipeline are planned extensions and are not part of the currently implemented architecture.

## 🔄 AI Research Assistant Workflow

The implemented AI Research Assistant follows this workflow:

1. The user submits a natural-language research question.
2. The query-understanding service attempts to convert the question into a suitable arXiv search query.
3. If query understanding fails or produces an unusable result, the original question is used.
4. The processed query is sent to the arXiv API.
5. Up to five relevant research papers are retrieved.
6. The retrieved paper information is passed to the report-generation service.
7. Groq generates the research report.
8. If Groq encounters supported connection, timeout, rate-limit, or server-side failures, Gemini is used as a fallback.
9. The API returns the generated report and relevant paper links.

## 📚 Personal Research Library Architecture

One important design decision in DeepSpace is the separation of shared research-paper metadata from individual users' saved-paper records.

The database uses two related tables:

- **Papers:** Stores canonical research-paper metadata. Each arXiv paper is stored once.
- **Saved Papers:** Stores the relationship between a user and a paper they have saved.

### How It Works

1. When a user saves a paper, the backend checks whether its canonical arXiv identifier already exists in the `papers` table.
2. If the paper does not exist, its metadata is fetched from arXiv and stored.
3. A new user-specific relationship is created in `saved_papers`.
4. If another user saves the same paper, the existing `papers` record is reused.
5. When a user unsaves a paper, only their saved-paper relationship is removed.
6. Shared paper metadata is deleted only when no users have that paper saved.

This design avoids duplicate paper metadata while keeping every user's personal research library independent.

## 🧠 Planned RAG Architecture

The planned Retrieval-Augmented Generation system will extend the AI assistant to support questions about the full contents of saved research papers.

The proposed pipeline is:

```text
       User's Saved Paper
               |
               v
          PDF Retrieval
               |
               v
         Text Extraction
               |
               v
          Text Chunking
               |
               v
      Embedding Generation
               |
               v
       PostgreSQL + pgvector
               |
               v
          User Question
               |
               v
       Semantic Retrieval
               |
               v
        Relevant Chunks
               |
               v
       LLM Answer Generation
               |
               v
           Final Answer
```

The backend will verify that a paper belongs to the authenticated user's saved library before allowing its content to be processed or retrieved.

## 🚀 Getting Started

### Prerequisites

- Python 3.12 or later (use a version compatible with the project's dependencies).
- PostgreSQL.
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

```bash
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

### 4. Configure Environment Variables

Create a `.env` file in the project root.

Configure the following settings using the names expected by `app/core/config.py`:

- PostgreSQL database connection.
- Groq API key and model.
- Gemini API key and model configuration.
- Google OAuth client ID and client secret.
- Google OAuth redirect URI.
- Session secret key.
- JWT secret key and authentication settings.

Example of the database and AI provider configuration:

```env
DB_CONNECTION=your_postgresql_connection_string

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_groq_model

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_gemini_model
GEMINI_FALLBACK_MODEL=your_gemini_fallback_model
```

Configure the remaining authentication settings according to the project's configuration class.

**Important:** Do not commit your `.env` file or expose API keys, OAuth credentials, or secret keys in the repository.

### 5. Apply Database Migrations

```bash
alembic upgrade head
```

This creates or updates the database schema using the project's Alembic migrations.

### 6. Start the Backend

```bash
uvicorn app.main:app --reload
```

The backend will run locally at:

`http://127.0.0.1:8000`

### 7. Explore the API

FastAPI Swagger UI:

`http://127.0.0.1:8000/docs`

OpenAPI specification:

`http://127.0.0.1:8000/openapi.json`

The frontend can use this OpenAPI specification as the reference for backend API integration.

## 📡 Main API Endpoints

All research, AI assistant, and saved-paper endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/auth/login` | Initiate Google authentication |
| GET | `/auth/google/callback` | Handle Google OAuth callback |
| GET | `/auth/me` | Retrieve authenticated user information |
| POST | `/auth/refresh` | Rotate refresh and access tokens |
| POST | `/auth/logout` | Revoke refresh token and clear cookies |
| GET | `/papers` | Browse locally stored papers |
| GET | `/papers/discover` | Discover papers through arXiv |
| GET | `/papers/{arxiv_id}` | Retrieve a stored paper |
| POST | `/assistant/ask` | Generate an AI-assisted research report |
| POST | `/saved-papers/` | Save a research paper |
| GET | `/saved-papers/list_saved_papers` | List the authenticated user's saved papers |
| DELETE | `/saved-papers/{saved_paper_id}` | Remove a saved paper |

For request parameters, response schemas, authentication details, and error handling, refer to the interactive Swagger documentation or `app/docs/04_api_documentation.md`.

## 🧪 Testing

DeepSpace uses automated backend tests and manual API testing to validate application functionality.

### Automated Tests

The project currently has **18 passing automated tests**.

| Test Module | Number of Tests | Coverage |
|---|---:|---|
| `test_auth.py` | 8 | Authentication and token lifecycle |
| `test_saved_papers.py` | 6 | Personal libraries and shared paper metadata |
| `test_discovery.py` | 2 | arXiv discovery and error handling |
| `test_assistant.py` | 2 | AI assistant access and report generation |
| **Total** | **18** | |

Run the complete test suite:

```bash
pytest -v
```

Run an individual test module:

```bash
pytest -v tests/test_auth.py
```

The tests use a dedicated test database configured through `TEST_DATABASE_URL`. Never point this variable to a production database, because the test setup creates and drops database tables.

External service interactions are mocked where appropriate, allowing automated tests to run without depending on live third-party API availability.

### Manual Testing

Postman is used for manual API testing.

A separate `tests/test_fallback_model.py` file is available for manual Gemini API smoke testing and is not part of the regular automated test suite.

## 📖 Technical Documentation

Detailed technical documentation is available in the `app/docs/` directory.

| Document | Description |
|---|---|
| [01 - Project Overview](app/docs/01_project_overview.md) | Problem statement, objectives, features, and scope |
| [02 - System Architecture](app/docs/02_system_architecture.md) | Application architecture and data flows |
| [03 - Database Design](app/docs/03_database_design.md) | Database schema, relationships, and saved-paper architecture |
| [04 - API Documentation](app/docs/04_api_documentation.md) | API endpoints, request/response structures, and authentication |
| [05 - AI and RAG Documentation](app/docs/05_ai_and_rag_documentation.md) | AI integration and planned RAG pipeline |
| [06 - Testing and Deployment](app/docs/06_testing_and_deployment.md) | Automated testing, manual testing, and deployment considerations |

## 🗺️ Development Roadmap

| Phase | Work | Status |
|---|---|---|
| 1 | Backend foundation and arXiv integration | Completed |
| 2 | AI query understanding and research report generation | Completed |
| 3 | Google authentication and JWT token management | Completed |
| 4 | Personal research library and shared paper metadata | Completed |
| 5 | Automated backend testing and technical documentation | Completed |
| 6 | PDF processing, embeddings, and vector storage | Planned |
| 7 | RAG-based research assistant | Planned |
| 8 | React frontend and backend integration | Planned |
| 9 | End-to-end testing and deployment | Planned |

## 🔐 Security

Implemented security measures include:

- Google OpenID Connect authentication.
- JWT access and refresh tokens stored in HttpOnly cookies.
- Refresh-token rotation and revocation.
- Refresh-token reuse detection.
- Protected API endpoints.
- User-specific authorization for saved research papers.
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