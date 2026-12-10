# DeepSpace — Project Overview

## 1. Project Title

**DeepSpace: AI-Powered Space Research Explorer and Personal Research Assistant**

## 2. Introduction

DeepSpace is an AI-powered research platform designed to help users discover, explore, organize, and understand scientific research papers related to astronomy, astrophysics, and space science.

The platform integrates the arXiv research paper repository with AI-powered query understanding and research report generation. Users can search for scientific topics using natural language, explore relevant research papers, save papers to a personal library, and obtain AI-generated research summaries.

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

The project also aims to extend this functionality through Retrieval-Augmented Generation (RAG), allowing users to interact with the content of their saved research papers through context-aware AI responses.

## 5. Project Objectives

The primary objectives of DeepSpace are:

1. Develop a centralized platform for discovering scientific research papers.
2. Integrate the arXiv API for retrieving academic publications.
3. Implement natural-language query understanding for more effective research discovery.
4. Generate AI-assisted research reports using retrieved paper information.
5. Implement secure user authentication using Google OAuth and application-managed JWT tokens.
6. Provide personalized paper management through user-specific saved libraries.
7. Develop a RAG-based research assistant that can answer questions using the content of users' saved papers.
8. Build a scalable backend architecture using modern Python technologies.

## 6. Key Features

### 6.1 Research Paper Discovery
- Search scientific research papers using natural-language queries.
- Retrieve relevant publications from arXiv.
- Display paper titles, abstracts, and available PDF links.

### 6.2 AI Research Assistant
- Interpret natural-language research questions.
- Convert questions into search queries suitable for arXiv.
- Retrieve relevant research papers.
- Generate research reports using AI models.

### 6.3 AI Model Fallback
- Use Groq as the primary AI provider for research report generation.
- Automatically fall back to Google Gemini when supported Groq API failures occur.
- Improve service reliability through alternative AI model availability.

### 6.4 User Authentication
- Support Google OAuth authentication.
- Issue application-managed JWT access and refresh tokens.
- Store authentication tokens in secure HTTP cookies.
- Support token refresh and logout operations.

### 6.5 Personal Research Library
- Allow authenticated users to save research papers.
- Maintain user-specific saved paper collections.
- Prevent duplicate saves by the same user.
- Allow users to remove papers from their personal library without affecting other users' saved collections.

### 6.6 RAG-Based Research Chat
*Planned implementation.*

- Extract text from saved research paper PDFs.
- Divide extracted content into smaller chunks.
- Generate vector embeddings for semantic retrieval.
- Retrieve relevant paper content based on user questions.
- Generate context-aware answers using retrieved research content.

## 7. Technology Stack

| Category | Technologies |
|---|---|
| Programming Language | Python |
| Backend Framework | FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migrations | Alembic |
| Data Validation | Pydantic |
| Authentication | Google OAuth, JWT |
| AI Integration | Groq API, Google Gemini API |
| Research Data Source | arXiv API |
| HTTP Client | HTTPX |
| Automated Testing | Pytest, HTTPX |
| API Testing | Postman |
| Version Control | Git, GitHub |

**Planned technologies for RAG:** Vector embeddings, PostgreSQL with pgvector, and PDF text extraction tools.

## 8. Project Scope

DeepSpace primarily focuses on scientific research discovery and AI-assisted exploration in the domain of astronomy and space science.

The current implementation focuses on:

- Integration with the arXiv API.
- AI-assisted research query understanding.
- Automated research report generation.
- Google OAuth authentication and JWT-based session management.
- User-specific saved research paper management.
- Backend API development and automated testing.

The planned extension includes a RAG-based research assistant that will use the content of users' saved research papers to provide more contextually relevant answers.

## 9. Expected Outcome

DeepSpace aims to provide an integrated research environment that simplifies the process of discovering, organizing, and understanding scientific publications.

By combining academic research sources with AI-powered assistance, the platform seeks to reduce the effort required to explore scientific topics and make research resources more accessible to students and independent learners.

---

**Project Name:** DeepSpace  
**Project Type:** AI-Powered Full-Stack Web Application  
**Domain:** Artificial Intelligence, Space Science, and Research Assistance