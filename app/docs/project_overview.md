# DeepSpace — Project Overview

## 1. Project Title

**DeepSpace: AI-Powered Space Research Explorer and Personal Research Assistant**

## 2. Introduction

DeepSpace is a completed, full-stack research platform designed to help users discover, explore, organize, and understand scientific research papers related to astronomy, astrophysics, and space science.

The platform integrates the arXiv research paper repository with AI-powered query understanding and research report generation. Users can search for scientific topics using natural language, explore relevant research papers, authenticate with Google, save papers to a personal library, and obtain AI-generated research summaries.

DeepSpace also provides Retrieval-Augmented Generation (RAG) over processed papers saved in the authenticated user's personal library. A React and TypeScript frontend communicates with the FastAPI backend through cookie-based authentication and REST API requests.

DeepSpace aims to make scientific research more accessible by combining research paper discovery, personalized organization, and artificial intelligence within a single platform.

## 3. Problem Statement

Scientific research is continuously expanding, making it increasingly difficult for students, researchers, and space enthusiasts to discover and understand relevant academic publications.

Some common challenges include:

- Finding relevant research papers for a specific scientific topic.
- Understanding technical research material and complex scientific terminology.
- Organizing useful research papers for future reference.
- Manually reviewing multiple papers to understand a broader research topic.
- Accessing research resources through a convenient and centralized platform.

DeepSpace addresses these challenges by integrating research discovery, AI-assisted understanding, and personal paper management.

## 4. Proposed Solution

DeepSpace provides a centralized platform that connects users with scientific research available through arXiv.

Users can enter research questions in natural language. An AI-powered query understanding component interprets the question and converts it into a suitable search query for retrieving relevant papers.

The platform then presents the retrieved research papers and uses AI models to generate a research report based on their available information.

Users can authenticate through Google OAuth and maintain a personal library of saved research papers.

The implemented RAG pipeline retrieves relevant passages from processed saved papers, uses those passages as context for an AI-generated answer, and returns source metadata that includes the paper title, arXiv ID, and page number. RAG operates only on papers that the current user has saved and processed; it does not automatically process every discovered or stored arXiv paper.

## 5. Project Objectives

The primary objectives of DeepSpace are:

1. Develop a centralized platform for discovering scientific research papers.
2. Integrate the arXiv API for retrieving academic publications.
3. Implement natural-language query understanding for more effective research discovery.
4. Generate AI-assisted research reports using retrieved paper information.
5. Implement secure user authentication using Google OAuth and application-managed JWT tokens.
6. Provide personalized paper management through user-specific saved libraries.
7. Develop a RAG-based research assistant that can answer questions using the content of users' saved papers.
8. Build an integrated React and TypeScript frontend with a FastAPI backend.
9. Build a scalable backend architecture using modern Python technologies.

## 6. Key Features

### 6.1 Research Paper Discovery
- Search scientific research papers using natural-language queries.
- Retrieve relevant publications from arXiv.
- Display paper titles, abstracts, and available PDF links.
- Make public paper discovery and stored-paper viewing available without authentication.

### 6.2 AI Research Assistant
- Interpret natural-language research questions.
- Convert questions into search queries suitable for arXiv.
- Retrieve relevant research papers.
- Generate research reports using AI models.

### 6.3 AI Model Fallback
- Use Google Gemini as the primary provider for query understanding.
- Fall back to Groq for query understanding when Gemini query understanding fails.
- Use Groq as the primary provider for research report generation.
- Fall back to Google Gemini for report generation when Groq experiences supported connection, timeout, or retriable API failures.
- Keep these provider workflows separate from RAG embedding and answer generation.

### 6.4 User Authentication
- Support Google OAuth authentication.
- Issue application-managed JWT access and refresh tokens.
- Store authentication tokens in HttpOnly cookies.
- Rotate refresh tokens, link replacement records, revoke reused families, and support logout revocation.

### 6.5 Personal Research Library
- Allow authenticated users to save research papers.
- Maintain user-specific saved paper collections.
- Prevent duplicate saves by the same user.
- Allow users to remove only their own SavedPaper relationship.
- Retain canonical Paper metadata when another user still saves the paper.

### 6.6 RAG-Based Research Chat

DeepSpace includes a Retrieval-Augmented Generation (RAG) pipeline that allows users to ask questions about the contents of their saved research papers.

- Download the PDF associated with a saved arXiv paper.
- Extract text page by page using `pypdf`.
- Divide extracted content into 1,000-character chunks with 200-character overlap while preserving page information.
- Generate 768-dimensional vector embeddings using Google's `gemini-embedding-001` model.
- Store paper chunks and embeddings in PostgreSQL using pgvector.
- Retrieve up to five relevant passages through cosine-distance semantic similarity search.
- Restrict retrieval to processed papers saved by the authenticated user.
- Generate context-grounded answers using Groq.
- Return source metadata containing paper title, arXiv ID, and page number alongside the generated answer.

## 7. Technology Stack

| Category | Technologies |
|---|---|
| Programming Language | Python |
| Backend Framework | FastAPI |
| Frontend Framework | React |
| Frontend Language | TypeScript |
| Frontend Build Tool | Vite |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migrations | Alembic |
| Data Validation | Pydantic |
| Authentication | Google OAuth, JWT |
| AI Integration | Groq API, Google Gemini API |
| Embedding Generation | Gemini Embedding API |
| Vector Search | PostgreSQL, pgvector |
| PDF Processing | `pypdf` |
| Research Data Source | arXiv API |
| HTTP Client | HTTPX |
| Automated Testing | Pytest, pytest-asyncio |
| API Testing | Postman |
| Version Control | Git, GitHub |

## 8. Project Scope

DeepSpace primarily focuses on scientific research discovery and AI-assisted exploration in the domain of astronomy and space science.

The current implementation focuses on:

- A full-stack React, TypeScript, Vite, and FastAPI application.
- Public research discovery through the arXiv API.
- AI-assisted research query understanding.
- Automated research report generation.
- Google OAuth authentication and JWT-based session management.
- User-specific saved research paper management.
- PDF ingestion for saved research papers.
- Vector similarity search over processed paper chunks.
- User-specific RAG question answering with source metadata.
- Backend API development and automated testing.

## 9. Expected Outcome

DeepSpace provides an integrated research environment that simplifies the process of discovering, organizing, and understanding scientific publications.

The implemented platform combines public arXiv discovery, AI-assisted query interpretation and report generation, Google-based authentication, a personal saved-paper library, and RAG-based question answering over processed saved papers.

By using PostgreSQL and pgvector for semantic retrieval and Groq for answer generation, the platform provides context-grounded responses while preserving user-specific access to saved-paper content. The returned source metadata identifies the relevant paper title, arXiv ID, and page number where available, rather than guaranteeing verbatim quotations or every answer as a formal citation.

---

**Project Name:** DeepSpace  
**Project Type:** AI-Powered Full-Stack Web Application  
**Domain:** Artificial Intelligence, Space Science, and Research Assistance