# DeepSpace — System Architecture

## 1. Introduction

DeepSpace is a completed full-stack, modular client-server application. The React, TypeScript, and Vite frontend communicates with the FastAPI backend through an API integration layer, while the backend handles authentication, database operations, research paper retrieval, PDF processing, vector search, and AI integration.

The backend communicates with PostgreSQL through SQLAlchemy. The pgvector extension enables vector storage and cosine-distance semantic search for the Retrieval-Augmented Generation (RAG) pipeline.

External services include the arXiv API for research discovery, Google OAuth for identity verification, Groq for report and RAG answer generation, and Google Gemini for query understanding, report fallback, and RAG embeddings.

## 2. High-Level Architecture

The system consists of the following major components:

1. **Frontend Layer:** React, TypeScript, and Vite user interface for public research discovery, personal libraries, authentication, and AI interactions.
2. **API Layer:** FastAPI endpoints that receive and process client requests and expose service capabilities to the frontend.
3. **Authentication Layer:** Google OAuth, application-managed JWT access and refresh tokens, and HttpOnly cookies.
4. **Service Layer:** Handles arXiv discovery, query understanding, AI report generation, PDF extraction, chunking, embeddings, and RAG.
5. **RAG Layer:** Processes saved research papers, generates Gemini embeddings, retrieves relevant passages through pgvector, and generates answers with Groq.
6. **Database Layer:** PostgreSQL managed through SQLAlchemy, with pgvector for vector storage and similarity search.
7. **External Services:** arXiv, Groq, and Google Gemini APIs.

## 3. Architecture Diagram

![alt text](image.png)

*Note: The diagram provides an overview of the implemented frontend, API, authentication, service, RAG, and PostgreSQL layers. Textual descriptions in this document reflect the current backend implementation.*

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
| RAG | PDF ingestion, semantic retrieval, and question answering over saved research papers |

### 4.2 Service Layer

The service layer contains the application's core business logic and integrations with external services.

Major services include:

- **arXiv Service:** Communicates with the arXiv API to retrieve scientific research papers.
- **Query Service:** Attempts Gemini query understanding first and uses Groq when Gemini fails.
- **Report Service:** Uses Groq as the primary report-generation provider and coordinates Gemini fallback for supported failures.
- **Groq Service:** Provides query-understanding fallback, primary research report generation, and RAG answer generation.
- **Gemini Service:** Provides primary query understanding, Gemini report fallback, and primary Gemini model support.
- **PDF Processing Service:** Downloads research paper PDFs and extracts their text and page information using `pypdf`.
- **Chunking Service:** Divides extracted paper text into overlapping chunks while preserving page information.
- **Embedding Service:** Generates 768-dimensional vector embeddings using Google's `gemini-embedding-001` model.
- **RAG Ingestion Service:** Coordinates PDF processing, chunking, embedding generation, and storage of paper chunks.
- **RAG Retrieval Service:** Performs cosine-distance semantic similarity searches to retrieve relevant passages from the authenticated user's saved papers.
 
This separation keeps API endpoint implementations focused on request handling rather than external API communication or complex processing logic.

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

Public research routes under `/papers` do not require authentication. Personal saved-library routes, the AI assistant route, and RAG routes require the access-token cookie through their router or endpoint dependencies.

## 6. Research Discovery and AI Assistant Data Flow

The AI research assistant combines natural-language query understanding, scientific paper retrieval, and AI-generated report creation.

The workflow is as follows:

1. The authenticated user submits a research question.
2. The backend receives the request through `/assistant/ask`.
3. Gemini attempts to interpret the user's question and produce an arXiv search query.
4. If Gemini query understanding fails, Groq is attempted as the fallback.
5. If both understanding attempts fail or produce an unusable result, the original user query is used as the fallback search query.
6. The interpreted or fallback query is sent to the arXiv service.
7. The arXiv API returns relevant paper metadata and abstracts.
8. Groq generates the primary research report from the original question and retrieved paper metadata.
9. If Groq experiences a supported connection, timeout, or retriable API failure, Gemini generates the report as fallback.
10. The generated research report and relevant paper links are returned to the client.

If report generation fails after papers are retrieved, the API returns a user-friendly message indicating that report generation is temporarily unavailable while preserving the paper links.

## 7. Database Architecture

PostgreSQL provides persistent storage for application data. The pgvector extension supports vector storage and similarity searches required by the RAG pipeline.

The primary database entities include:

- **Users:** Stores authenticated user information obtained through Google OAuth.
- **Refresh Tokens:** Stores hashed refresh-token records, expiry information, token families, and revocation details.
- **Papers:** Stores canonical research paper metadata.
- **Saved Papers:** Maintains the relationship between users and their saved research papers.
- **Paper Chunks:** Stores extracted text chunks from research papers, including page numbers, chunk indices, and their associated paper records.
- **Vector Embeddings:** Stores 768-dimensional embeddings in the `paper_chunks.embedding` column using pgvector.

A single paper record can be associated with multiple users through the Saved Papers relationship. Paper chunks are associated with canonical paper records rather than individual users, avoiding duplicate processing and storage of the same paper.

During retrieval, the application joins paper chunks with saved-paper records and filters results by the authenticated user's ID. This ensures that users can retrieve content only from papers in their own libraries.

Removing one user's saved relationship does not affect another user's SavedPaper record. The canonical Paper record may remain available for public lookup or reuse and is removed by the unsave endpoint only if no remaining SavedPaper relationship references it.

Database schema changes are managed through Alembic migrations.

## 8. External API Integrations

DeepSpace integrates with multiple external services.

| External Service | Purpose |
|---|---|
| arXiv API | Research paper discovery and metadata retrieval |
| Google OAuth | User authentication and identity verification |
| Groq API | Query-understanding fallback, primary research report generation, and RAG answer generation |
| Google Gemini API | Primary query understanding and report-generation fallback |
| Gemini Embedding API | Generates 768-dimensional embeddings for paper chunks and RAG questions |

These integrations allow DeepSpace to combine academic research data with AI-powered processing, semantic search, and context-grounded question answering.

## 9. RAG Architecture

The Retrieval-Augmented Generation (RAG) component enables users to ask questions about the actual content of research papers saved in their personal libraries.

The implementation consists of two main workflows.

### 9.1 Paper Ingestion Workflow

1. The authenticated user requests ingestion of a saved research paper.
2. The backend verifies that the paper belongs to the user's personal library.
3. The PDF processing service downloads the corresponding research paper.
4. `pypdf` extracts the document's text page by page while preserving page information.
5. The chunking service divides the extracted text into 1,000-character chunks with 200-character overlap.
6. The embedding service generates 768-dimensional vector embeddings using Google's `gemini-embedding-001` model.
7. Paper chunks, embeddings, and associated metadata are stored in PostgreSQL using pgvector.
8. Existing chunks are checked to avoid unnecessary reprocessing.

### 9.2 Question Answering Workflow

1. The authenticated user submits a question through the RAG endpoint.
2. The backend generates a 768-dimensional question embedding with Gemini `gemini-embedding-001`.
3. The retrieval service performs pgvector cosine-distance similarity search against stored paper embeddings.
4. Retrieval is restricted to processed papers saved by the authenticated user.
5. Up to five most relevant chunks are selected as context.
6. The retrieved passages are supplied to Groq for answer generation.
7. Groq generates a context-grounded response based on the retrieved research content.
8. The API returns the answer along with source information, including paper titles, arXiv identifiers, and page references.

The RAG pipeline uses PostgreSQL and pgvector for vector storage and semantic retrieval. User-specific filtering ensures that the retrieval process does not expose another user's saved-paper content.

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

The architecture of DeepSpace provides a modular foundation for a completed full-stack AI-powered scientific research platform.

The React, TypeScript, and Vite frontend communicates with a FastAPI backend that integrates Google OAuth and application-managed JWT cookies, public arXiv research discovery, AI research report generation, personal research libraries, PDF-based RAG ingestion, Gemini embeddings, pgvector cosine-distance retrieval, and Groq-generated RAG answers.

Canonical paper metadata and user-specific saved-paper relationships remain separate, while PaperChunk records belong to canonical papers and retrieval is restricted to the authenticated user's saved papers.