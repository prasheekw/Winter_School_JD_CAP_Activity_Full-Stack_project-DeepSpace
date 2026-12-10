# DeepSpace — System Architecture

## 1. Introduction

DeepSpace follows a modular client-server architecture in which the backend is responsible for handling business logic, authentication, database operations, research paper retrieval, and AI integration.

The backend is developed using FastAPI and communicates with PostgreSQL for persistent data storage. External services, including the arXiv API, Groq API, and Google Gemini API, provide research data and AI capabilities.

A frontend application is planned to provide users with an interactive interface for accessing these backend services.

## 2. High-Level Architecture

The system consists of the following major components:

1. **Frontend Layer:** Planned user interface for interacting with DeepSpace.
2. **API Layer:** FastAPI endpoints that receive and process client requests.
3. **Authentication Layer:** Google OAuth and JWT-based authentication.
4. **Service Layer:** Handles research discovery, query understanding, and AI report generation.
5. **Database Layer:** PostgreSQL database managed through SQLAlchemy.
6. **External Services:** arXiv, Groq, and Google Gemini APIs.
7. **RAG Layer:** Planned component for retrieving relevant information from saved research papers.

## 3. Architecture Diagram

The following diagram represents the overall intended architecture of DeepSpace.

```mermaid
flowchart TD
    U[User] --> F[Frontend Application]
    F --> API[FastAPI Backend]

    API --> AUTH[Authentication]
    API --> ROUTES[API Routers]

    AUTH --> GOOGLE[Google OAuth]
    AUTH --> JWT[JWT Access and Refresh Tokens]
    AUTH --> DB[(PostgreSQL)]

    ROUTES --> SERVICES[Service Layer]

    SERVICES --> ARXIV[arXiv API]
    SERVICES --> QUERY[AI Query Understanding]
    SERVICES --> REPORT[Research Report Generation]

    QUERY --> GROQ[Groq API]
    REPORT --> GROQ
    REPORT --> GEMINI[Google Gemini Fallback]

    ROUTES --> DB

    SERVICES -.-> RAG[Planned RAG Pipeline]
    RAG -.-> VECTOR[Planned Vector Retrieval]
    VECTOR -.-> DB
```

*Note: The frontend and RAG components represent planned integration. The backend services, authentication, database operations, and AI integrations are implemented independently.*

## 4. Backend Architecture

The backend follows a modular layered structure to separate responsibilities and improve maintainability.

### 4.1 API Router Layer

The router layer defines the HTTP endpoints through which clients interact with the application.

Responsibilities include:

- Receiving incoming HTTP requests.
- Validating request parameters and request bodies.
- Applying authentication dependencies.
- Calling the appropriate service functions.
- Returning structured API responses.
- Handling application-level HTTP exceptions.

The main API routers include:

| Router | Responsibility |
|---|---|
| Authentication | Google OAuth, user authentication, token refresh, and logout |
| Papers | Research paper discovery through arXiv |
| Assistant | AI-powered research query processing and report generation |
| Saved Papers | Saving, retrieving, and removing papers from personal libraries |

### 4.2 Service Layer

The service layer contains the application's core business logic and integrations with external services.

Major services include:

- **arXiv Service:** Communicates with the arXiv API to retrieve scientific research papers.
- **Query Service:** Interprets natural-language questions and generates suitable search queries.
- **Report Service:** Coordinates AI report generation and handles provider fallback.
- **Groq Service:** Generates AI responses using the Groq API.
- **Gemini Service:** Provides an alternative AI generation provider when supported Groq failures occur.

This separation keeps API endpoint implementations focused on request handling rather than external API communication.

### 4.3 Schema Layer

Pydantic schemas define the structure and validation rules for incoming requests and outgoing responses.

They help ensure that API data follows the expected format and provides consistent response structures.

### 4.4 Database Layer

The database layer manages communication with PostgreSQL using SQLAlchemy's asynchronous ORM.

Its responsibilities include:

- Defining database models.
- Managing database sessions.
- Executing database queries.
- Maintaining relationships between users, papers, and saved papers.
- Supporting database schema changes through Alembic migrations.

## 5. Authentication Architecture

DeepSpace uses Google OAuth for user identity verification and application-managed JWT tokens for subsequent authentication.

The authentication process follows these steps:

1. The user initiates login through the application.
2. The backend redirects the user to Google's OAuth authorization page.
3. Google authenticates the user and redirects back to the configured callback endpoint.
4. The backend obtains the user's identity information.
5. The application identifies or creates the corresponding user record.
6. The backend issues JWT access and refresh tokens.
7. Tokens are stored in HTTP cookies.
8. Subsequent protected API requests are authenticated using the access-token cookie.
9. When the access token expires, the refresh endpoint can issue a new token pair.
10. Logout revokes the refresh token and clears authentication cookies.

The refresh-token implementation stores hashed refresh tokens in the database and supports token rotation and reuse detection.

## 6. Research Discovery and AI Assistant Data Flow

The AI research assistant combines natural-language query understanding, scientific paper retrieval, and AI-generated report creation.

The workflow is as follows:

1. The authenticated user submits a research question.
2. The backend receives the request through `/assistant/ask`.
3. The query service attempts to interpret the user's question.
4. The interpreted search query is sent to the arXiv service.
5. The arXiv API returns relevant research papers.
6. The backend extracts the available paper information.
7. The report service sends the original research question and retrieved paper information to Groq.
8. If a supported Groq API failure occurs, the report service switches to Google Gemini.
9. The generated research report and relevant paper links are returned to the client.

If query understanding fails, the original user query is used as a fallback search query. If report generation fails, the API returns a user-friendly message indicating that report generation is temporarily unavailable.

## 7. Database Architecture

PostgreSQL provides persistent storage for application data.

The primary database entities include:

- **Users:** Stores authenticated user information obtained through Google OAuth.
- **Refresh Tokens:** Stores hashed refresh-token records, expiry information, token families, and revocation details.
- **Papers:** Stores canonical research paper metadata.
- **Saved Papers:** Maintains the relationship between users and their saved research papers.

A single paper record can be associated with multiple users through the Saved Papers relationship.

This design avoids unnecessary duplication of research paper metadata while keeping each user's personal library independent.

## 8. External API Integrations

DeepSpace integrates with multiple external services.

| External Service | Purpose |
|---|---|
| arXiv API | Research paper discovery and metadata retrieval |
| Google OAuth | User authentication and identity verification |
| Groq API | Primary AI-powered query and research report generation |
| Google Gemini API | Alternative AI provider for report generation |

These integrations allow DeepSpace to combine academic research data with AI-powered processing.

## 9. Planned RAG Architecture

The RAG component will extend the existing research assistant by enabling users to ask questions about the actual content of their saved research papers.

The intended workflow is:

1. Retrieve the user's saved research papers.
2. Download the corresponding PDF documents when required.
3. Extract textual content from the documents.
4. Divide the extracted text into smaller chunks.
5. Generate vector embeddings for the chunks.
6. Store the embeddings and associated metadata in PostgreSQL using pgvector.
7. Convert the user's question into an embedding.
8. Retrieve semantically relevant chunks belonging only to the authenticated user's saved papers.
9. Supply the retrieved context to an AI model.
10. Generate a context-aware response based on the retrieved research content.

The retrieval process will enforce user-specific access restrictions to prevent one user from accessing another user's saved-paper content.

## 10. Architectural Design Principles

DeepSpace follows these design principles:

- **Modularity:** Separates routers, services, schemas, and database models.
- **Separation of Concerns:** Keeps request handling, business logic, and data persistence independent.
- **Security:** Uses OAuth authentication, JWT tokens, protected endpoints, and user-specific data access.
- **Reliability:** Supports AI provider fallback for research report generation.
- **Scalability:** Uses asynchronous API and database operations.
- **Maintainability:** Uses structured modules and Alembic database migrations.
- **Data Integrity:** Uses database relationships and constraints to maintain consistent records.

## 11. Conclusion

The architecture of DeepSpace provides a modular foundation for an AI-powered scientific research platform.

By integrating FastAPI, PostgreSQL, arXiv, and multiple AI providers, the system supports research discovery, personalized paper management, and AI-assisted scientific exploration.

The planned frontend and RAG integration will extend this foundation into a complete full-stack research assistant.