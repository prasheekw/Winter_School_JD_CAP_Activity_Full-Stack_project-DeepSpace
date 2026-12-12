# 5. AI Integration and Retrieval-Augmented Generation (RAG)

## 5.1 Introduction

DeepSpace integrates AI services to help users discover scientific research and understand saved papers.

The implemented system has two distinct AI experiences:

- **Metadata-based AI Research Assistant:** converts a natural-language query, searches arXiv, and produces a research report from retrieved paper metadata.
- **Content-grounded RAG:** processes PDFs from papers in the authenticated user's personal saved-paper library, stores text embeddings in PostgreSQL, and generates answers from relevant saved-paper passages.

The RAG implementation is integrated with the backend API and is covered by automated API tests.

## 5.2 Implemented AI Research Assistant

### Objective

The AI Research Assistant helps users explore scientific topics without manually searching through multiple research papers.

The user submits a natural-language question, and the system:

1. Requests query understanding from an AI provider.
2. Searches arXiv using the resulting search query.
3. Retrieves up to five papers.
4. Generates a research report from the retrieved paper metadata.

### Processing Workflow

1. **User query:** The user submits a question through `POST /assistant/ask`.
2. **Query understanding:** Gemini is attempted first. Gemini receives a temperature of `0.1` and is asked to return JSON containing `search_query`.
3. **Gemini fallback behavior:** Gemini's configured fallback model is used only when the primary Gemini model returns an HTTP 503 response.
4. **Groq fallback for query understanding:** If the Gemini query-understanding call fails for any reason, the system then attempts Groq.
5. **Fallback to the original question:** If both providers fail or Groq returns an unusable result, the original user query is used as the arXiv search query.
6. **Paper retrieval:** DeepSpace searches arXiv with a maximum of five results.
7. **Report generation:** Groq is the primary report-generation provider.
8. **Report-generation fallback:** Groq connection failures, timeouts, and retriable API status failures trigger Gemini. Retriable Groq status codes are 408, 409, 429, and HTTP 500 or higher. Other Groq status errors are returned as non-retriable errors rather than silently switching providers.
9. **Response:** The API returns the original query, generated report, and paper title/URL links.

### Architecture

The assistant separates query understanding, arXiv retrieval, and report generation into individual services.

```text
Authenticated User
        |
        v
POST /assistant/ask
        |
        v
Gemini query understanding
        |
        +-- success
        |      |
        |      v
        +--> arXiv search query
        |
        +-- failure -> Groq query understanding
                            |
                            +-- failure -> original user query
                                               |
                                               v
                                          arXiv retrieval
                                               |
                                               v
                                    Groq report generation
                                      |
                                      +-- transient failure -> Gemini report generation
                                      |
                                      v
                              AssistantResponse
```

### AI Model Integration

The AI providers have clearly separated roles:

- **Gemini:** primary provider for query understanding, with a configured secondary Gemini model for HTTP 503 fallback where available.
- **Groq:** fallback provider for query understanding and primary provider for research report generation.
- **Gemini:** fallback provider for research report generation only when Groq experiences a retriable failure.
- **Gemini:** also used separately for RAG embedding generation.
- **Groq:** also used separately to generate RAG answers.

The Gemini fallback for report generation is therefore separate from Groq RAG answer generation. Gemini is not used as the RAG answer generator.

This assistant is metadata-based AI assistance: it does not retrieve or cite full text from saved PDFs. The RAG pipeline described in section 5.4 provides content-grounded answers from ingested saved papers.

### Error Handling

- Query-understanding failure falls back to the original question.
- An empty or unusable search query returned by query understanding falls back to the original question.
- If no relevant papers are found, the API returns an explanatory report and an empty paper list rather than inventing a report.
- arXiv service failures are returned through `ArxivServiceError` status handling.
- Report-generation failure is converted to a user-friendly fallback report while the retrieved paper links are retained.

## 5.3 AI Assistant API

**Endpoint:** `POST /assistant/ask`

**Authentication:** Required. The API reads the authenticated user's JWT from the `access_token` cookie. Missing or invalid/expired credentials return HTTP 401.

### Request

```json
{
  "query": "Tell me about Saturn"
}
```

The `AssistantSchema` requires:

- `query`: string
- Minimum length: 1 character
- Maximum length: 200 characters

Whitespace-only input is rejected by the route with HTTP 400 and `{"detail":"Search Query cannot be empty"}`. Pydantic request validation also applies to length constraints.

### Response

```json
{
  "query": "Tell me about Saturn",
  "report": "Generated research report...",
  "papers": [
    {
      "title": "Example Research Paper",
      "abstract_url": "https://arxiv.org/abs/example",
      "pdf_url": "https://arxiv.org/pdf/example"
    }
  ]
}
```

`pdf_url` can be `null`. The example is illustrative; report content and paper results depend on the user's query and arXiv availability.

For a query with no arXiv matches, the response uses:

- `report`: `"No relevant research papers were found for your query. Try using different scientific keywords."`
- `papers`: `[]`

## 5.4 Retrieval-Augmented Generation (RAG)

### Objective

RAG enables a user to ask questions about the actual contents of research papers saved in that user's personal library.

RAG operates on papers associated with the authenticated user's `SavedPaper` records. It does not search all papers in the shared `papers` table unless the same paper is also saved by and processed for the authenticated user.

Users can ingest one saved paper at a time through the ingestion endpoint. Ingestion is idempotent: an existing chunk set for the paper is detected before PDF processing and returns a zero-chunk result.

### Ingestion Pipeline

The ingestion endpoint `POST /rag/ingest/{saved_paper_id}` performs the following stages:

1. **Ownership validation:** The route joins `SavedPaper` to `Paper` and requires both the supplied saved-paper ID and `SavedPaper.user_id == current_user.id`.
2. **Existing-content check:** If a `PaperChunk` already exists for the paper, ingestion returns `chunks_processed: 0`.
3. **PDF URL validation:** The paper must have a non-null PDF URL.
4. **PDF download:** The backend downloads the URL asynchronously with a 30 MB maximum size, follow redirects, and verifies the response content type and `%PDF-` signature.
5. **Text extraction:** Text is extracted page by page with `pypdf`. Encrypted PDFs are rejected. Pages without extractable text are omitted, and an error is returned if no text is found.
6. **Chunking:** Extracted page text is split per page into 1,000-character chunks with 200-character overlap. Each chunk keeps its original PDF page number and a sequential chunk index.
7. **Embedding generation:** Gemini's `gemini-embedding-001` model generates a vector for each chunk using `RETRIEVAL_DOCUMENT` task type.
8. **Batch processing:** Chunks are sent in batches of up to 16.
9. **Validation:** The implementation verifies that the returned embedding count matches the chunk count and that every embedding contains exactly 768 values.
10. **Vector storage:** Each chunk and embedding is inserted into PostgreSQL's `paper_chunks` table. The `embedding` column is a pgvector `Vector(768)` field.
11. **Commit:** The route commits the new chunks and returns the processed count.

PDF extraction is implemented with `pypdf`; PyMuPDF is not used in the current implementation.

### Question-Answering Pipeline

The question-answering endpoint `POST /rag/ask` performs the following stages:

1. **Authentication:** The request is restricted to the authenticated user.
2. **Input validation:** The query is trimmed and must not be empty.
3. **Library check:** The user must have at least one saved-paper relationship.
4. **Embedding generation:** Gemini's `gemini-embedding-001` model embeds the question using `RETRIEVAL_QUERY` task type and 768 output dimensions.
5. **User-scoped semantic retrieval:** The query embedding is compared with chunks for papers in `SavedPaper` records belonging to the current user.
6. **Cosine-distance ranking:** pgvector cosine distance orders the candidates.
7. **Result limit:** The route retrieves at most five chunks.
8. **Context assembly:** The retrieved chunk content, title, arXiv ID, page number, chunk index, and distance are supplied to Groq as context.
9. **Answer generation:** Groq generates an answer using only the provided passages and requires the model to indicate when the passages are insufficient.
10. **Source metadata:** The response contains unique source combinations of title, arXiv ID, and page number. It does not return chunk text or distance values.

### RAG Architecture Flow

```mermaid
flowchart TD
    A[Authenticated User] --> B[Save Paper in Personal Library]
    B --> C[POST /rag/ingest/saved_paper_id]
    C --> D[Verify SavedPaper Ownership]
    D --> E[Download PDF]
    E --> F[pypdf Page Text Extraction]
    F --> G[1000-character Chunks with 200-character Overlap]
    G --> H[Gemini gemini-embedding-001 - 768 dimensions]
    H --> I[PostgreSQL + pgvector PaperChunk rows]

    J[POST /rag/ask] --> K[Verify User and Saved-Paper Library]
    K --> L[Embed Question with Gemini]
    I --> M[Join Chunks to SavedPaper and Filter by User]
    L --> M
    M -->|Cosine distance, top 5| N[Relevant Passage Metadata and Text]
    N --> O[Groq RAG Answer Generation]
    O --> P[Answer plus Title, arXiv ID, and Page Sources]
```

### User-Specific Data Isolation

Every RAG request is authenticated by the `access_token` cookie.

For ingestion, the route performs an ownership-checked lookup:

```text
SavedPaper.id == requested saved_paper_id
AND SavedPaper.user_id == current_user.id
```

If no matching row exists, the route returns HTTP 404 with `"Saved paper not found in your library."`. This prevents a user from ingesting a saved-paper relationship owned by another user.

For retrieval, the SQL query joins `PaperChunk` to `Paper` and then to `SavedPaper`, and applies:

```text
SavedPaper.user_id == current_user.id
```

Only chunks belonging to papers saved by the authenticated user can be candidates for retrieval.

The API therefore prevents cross-user saved-paper ingestion and semantic retrieval. Chunks are associated with paper metadata and are not directly exposed through the ask endpoint.

### Database Storage

The RAG model stores:

- `paper_id`: paper/chunk relationship
- `chunk_index`: sequential position within the paper
- `page_number`: source page, where available
- `content`: extracted chunk text
- `embedding`: pgvector 768-dimensional vector
- `created_at`: chunk creation timestamp

The `paper_chunks` table has a unique constraint on `(paper_id, chunk_index)`. `SavedPaper` provides the authenticated-user relationship to `Paper`.

## RAG API Contracts

### Ingestion Endpoint

**Endpoint:** `POST /rag/ingest/{saved_paper_id}`

**Authentication:** Required; the route reads the JWT from the `access_token` cookie.

**Request path parameter:** `saved_paper_id` — integer saved-paper relationship ID.

**Request body:** No request body is required.

**Success response:**

```json
{
  "message": "Paper processed successfully.",
  "saved_paper_id": 42,
  "arxiv_id": "2611.14472",
  "chunks_processed": 24
}
```

If the paper has already been processed, the response is:

```json
{
  "message": "Paper is already processed.",
  "saved_paper_id": 42,
  "arxiv_id": "2611.14472",
  "chunks_processed": 0
}
```

Relevant validation and errors:

- `401`: missing or invalid/expired authentication cookie.
- `404`: saved-paper ID does not belong to the authenticated user.
- `400`: paper has no PDF URL, no extractable chunks are generated, or another handled `ValueError` occurs.
- `500`: PDF/network processing or another unexpected ingestion failure occurs.

All ingestion failures roll back the database transaction.

### Question-Answering Endpoint

**Endpoint:** `POST /rag/ask`

**Authentication:** Required; the route reads the JWT from the `access_token` cookie.

**Request:**

```json
{
  "query": "What is the paper about?"
}
```

The `RAGAskRequest` requires:

- `query`: string
- Minimum length: 1 character
- Maximum length: 200 characters

### Response

```json
{
  "query": "What is the paper about?",
  "answer": "The retrieved paper passages indicate...",
  "sources": [
    {
      "title": "Example Research Paper",
      "arxiv_id": "2611.14472",
      "page_number": 3
    }
  ]
}
```

`page_number` can be `null`. The API does not expose retrieved passage text or similarity-distance values.

Relevant validation and errors:

- `401`: missing or invalid/expired authentication cookie.
- `400`: whitespace-only query.
- `400`: the authenticated user has no saved papers.
- `200`: no relevant chunks are found; the answer explains that the user should verify that saved papers have been processed, and `sources` is `[]`.
- `500`: RAG retrieval or Groq answer generation fails.

The example response is illustrative. It is not a fixed or cached production answer.

## 5.5 AI Integration: Current Status

| Component | Status |
|---|---|
| AI query understanding | Implemented |
| arXiv retrieval | Implemented |
| AI research report generation | Implemented |
| Provider fallback | Implemented |
| AI Assistant API | Implemented |
| PDF text extraction | Implemented |
| Text chunking | Implemented |
| Embedding generation | Implemented |
| pgvector storage | Implemented |
| Semantic retrieval | Implemented |
| RAG question answering | Implemented |
| User-specific retrieval and access control | Implemented |

The provider-fallback row includes separate behavior: Gemini/Groq query-understanding fallback and Groq-to-Gemini report-generation fallback.

## 5.6 Conclusion

DeepSpace provides both metadata-based research assistance and content-grounded RAG.

The AI Research Assistant combines Gemini/Groq query understanding, arXiv paper discovery, Groq primary report generation, and Gemini report fallback. RAG processes saved papers, extracts PDF text with `pypdf`, creates overlapping text chunks, generates 768-dimensional Gemini embeddings, stores them in PostgreSQL with pgvector, and retrieves up to five user-owned passages by cosine distance.

Groq then generates the RAG answer from those retrieved passages. Ownership checks prevent users from ingesting or retrieving content associated with another user's saved library.
