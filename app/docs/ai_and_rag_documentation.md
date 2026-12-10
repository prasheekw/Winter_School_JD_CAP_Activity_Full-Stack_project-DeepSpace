# 5. AI Integration and Retrieval-Augmented Generation (RAG)

## 5.1 Introduction

DeepSpace integrates AI services to help users understand scientific research and explore academic papers more effectively.

The project currently includes an AI-powered research assistant that interprets user queries, searches relevant research papers on arXiv, and generates research reports using large language models (LLMs).

A Retrieval-Augmented Generation (RAG) system is planned as the next major AI component. It will allow users to ask questions about papers in their personal saved library and receive answers grounded in the actual paper content.

This document distinguishes between implemented AI functionality and planned RAG functionality.

## 5.2 Implemented AI Research Assistant

### Objective

The AI Research Assistant helps users explore scientific topics without manually searching through multiple research papers.

A user submits a natural-language question, and the system retrieves relevant papers from arXiv before generating an AI-assisted research report.

### Processing Workflow

1. **User query:** The user submits a question through the `/assistant/ask` endpoint.
2. **Query understanding:** The system processes the natural-language question and attempts to convert it into a suitable arXiv search query.
3. **Fallback handling:** If query understanding fails or produces an unusable result, the original user query is used.
4. **Paper retrieval:** The system searches arXiv and retrieves up to five relevant research papers.
5. **Report generation:** The retrieved paper information is passed to the AI report-generation service.
6. **Response:** The API returns the generated report along with relevant paper links.

### Architecture

The assistant uses separate services for query understanding, arXiv retrieval, and report generation. This separation keeps external API integrations independent of the FastAPI route.

### AI Model Integration

DeepSpace uses two AI providers for research report generation:

- **Groq:** Primary provider for generating research reports.
- **Google Gemini:** Fallback provider when supported Groq connection, timeout, rate-limit, or server-side failures occur.

The fallback mechanism improves reliability by allowing report generation to continue when the primary provider encounters certain temporary failures.

Non-retryable client errors are not automatically treated as provider outages.

### Error Handling

The assistant handles several failure scenarios:

- Query understanding failure: falls back to the original question.
- No relevant papers found: returns an informative response without generating a report.
- Primary AI provider failure: attempts report generation using the fallback provider when appropriate.
- Report generation failure: returns a user-friendly response while preserving the retrieved paper information where possible.
- arXiv service failure: handles the error through the API's service-level exception handling.

## 5.3 AI Assistant API

**Endpoint:** `POST /assistant/ask`

**Authentication:** Required.

Example request:

```json
{
  "query": "Tell me about Saturn"
}
```

The query must contain between 1 and 200 characters.

Example response structure:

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

The example response is illustrative; actual report content and paper results depend on the user's query and arXiv availability.

## 5.4 Retrieval-Augmented Generation (RAG) — Planned Feature

### Objective

The planned RAG feature will extend DeepSpace beyond general research assistance.

Instead of generating answers only from retrieved paper metadata and abstracts, users will be able to ask questions about the actual contents of research papers saved in their personal library.

For example, a user could save a paper about black holes and ask:

- What is the main contribution of this paper?
- Explain the methodology used by the authors.
- What conclusions do the researchers reach?
- What limitations are mentioned in the paper?

The system will retrieve relevant sections from the saved paper and provide them as context to an LLM before generating an answer.

### Planned RAG Architecture

The planned processing pipeline consists of the following stages:

1. **Saved paper selection:** The user selects a paper from their personal library.
2. **PDF retrieval:** The system obtains the paper's PDF using its available arXiv PDF URL.
3. **Text extraction:** Text is extracted from the PDF.
4. **Text chunking:** The extracted content is divided into smaller, manageable text segments.
5. **Embedding generation:** Each text chunk is converted into a numerical vector representation using an embedding model.
6. **Vector storage:** The embeddings and associated chunk information are stored in PostgreSQL using the planned pgvector integration.
7. **Semantic retrieval:** When the user asks a question, the system converts the question into an embedding and retrieves relevant chunks.
8. **Context construction:** Retrieved chunks are provided to the LLM as supporting context.
9. **Answer generation:** The LLM generates an answer grounded in the retrieved paper content.

### Planned RAG Data Flow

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
 Question Embedding
        |
        v
 Semantic Retrieval
        |
        v
 Relevant Text Chunks
        |
        v
   LLM Answer Generation
        |
        v
     Final Answer
```

### User-Specific Data Isolation

RAG will follow DeepSpace's existing user-specific saved-paper architecture.

A user should only be able to retrieve content from papers saved in their own library. The backend must verify ownership before processing a paper or retrieving its associated chunks.

This prevents users from accessing another user's private research library through the AI assistant.

### Planned Database Integration

The existing PostgreSQL database will be extended to support RAG.

The planned storage will include:

- Paper text chunks.
- Chunk-to-paper relationships.
- Embedding vectors.
- Metadata required for retrieval and ownership validation.

The exact schema and implementation details will be documented after development.

### Expected Benefits

- Enables question answering over complete research papers rather than relying only on abstracts.
- Makes technical research easier to understand.
- Reduces the need to manually search lengthy PDF documents.
- Provides context-grounded answers based on retrieved paper content.
- Integrates naturally with each user's saved research library.

## 5.5 AI Integration: Current Status

| Component | Status |
|---|---|
| AI query understanding | Implemented |
| arXiv paper retrieval | Implemented |
| Groq report generation | Implemented |
| Gemini fallback for report generation | Implemented |
| AI assistant API | Implemented |
| PDF text extraction for RAG | Planned |
| Text chunking | Planned |
| Embedding generation | Planned |
| pgvector storage | Planned |
| Semantic retrieval | Planned |
| RAG-based question answering | Planned |

## 5.6 Conclusion

DeepSpace currently provides an AI-powered research assistant that combines natural-language query processing, scientific paper discovery, and LLM-based research report generation.

The planned RAG integration will extend these capabilities by enabling users to interact directly with the contents of their saved research papers. Together, these features aim to make DeepSpace a more effective platform for discovering, understanding, and exploring scientific research.