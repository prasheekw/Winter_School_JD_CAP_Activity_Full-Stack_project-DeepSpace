# DeepSpace 🚀
### AI-Powered Space Research Explorer and Personal Research Assistant

DeepSpace is a full-stack research platform designed to help users discover astronomical research papers, understand scientific publications using AI, and build a personal research library.

It integrates the arXiv research repository with AI-powered query understanding and research report generation. The planned RAG (Retrieval-Augmented Generation) system will allow users to ask questions grounded in their saved research papers.

---

## 🎯 Project Objectives

- Simplify the discovery of astronomical research papers.
- Make complex scientific research easier to understand.
- Provide AI-assisted scientific query understanding and research summaries.
- Allow users to maintain a personal research library.
- Enable context-aware question answering using saved research papers through RAG.

## ✨ Key Features

### Implemented

- **arXiv Research Discovery:** Retrieve astronomical research papers directly from the arXiv API.
- **AI Research Assistant:** Convert natural-language questions into scientific search queries and generate research reports.
- **AI Provider Fallback:** Use Groq and Gemini with fallback mechanisms to improve service availability.
- **PostgreSQL Integration:** Store and retrieve research paper information.
- **Paper Retrieval:** Retrieve individual papers and browse database records using pagination.

### Planned

- **Google Authentication:** Secure user authentication using Google OpenID Connect and JWT.
- **Personal Research Library:** Save, browse and remove research papers associated with individual users.
- **RAG-Based Research Assistant:** Extract, process and retrieve information from saved research papers to generate context-grounded answers.
- **Chat History:** Store and retrieve previous research conversations.
- **Full-Stack Interface:** Build an interactive frontend for discovering papers and interacting with the AI assistant.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Frontend | React, Vite, TypeScript (planned) |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migrations | Alembic |
| Data Validation | Pydantic |
| External Research API | arXiv API |
| AI Integration | Groq API, Google Gemini API |
| Authentication | Google OpenID Connect, JWT (planned) |
| RAG | Embeddings, Vector Search, PostgreSQL pgvector (planned) |
| Testing | Pytest, Postman |
| Version Control | Git, GitHub |

## 🏗️ System Architecture

The planned application architecture consists of the following components:

1. **Frontend:** React-based interface for user interaction.
2. **Backend:** FastAPI application responsible for business logic and API management.
3. **Research Data Source:** arXiv API for discovering scientific publications.
4. **Database:** PostgreSQL for users, research papers, saved libraries and conversations.
5. **AI Services:** Groq and Gemini for query understanding and research report generation.
6. **RAG Pipeline:** PDF extraction, text chunking, embeddings and vector retrieval for research-grounded question answering.

## 🔄 AI Processing Workflow

The current AI research assistant follows this workflow:

1. User submits a natural-language research query.
2. Gemini attempts to understand the query and generate scientific search keywords.
3. Groq acts as the fallback for query understanding if Gemini fails.
4. The processed query is sent to the arXiv API.
5. Relevant research papers are retrieved.
6. Groq generates a research report, with Gemini serving as the fallback provider.
7. The generated report and retrieved paper links are returned to the user.

## 🚀 Getting Started

### Prerequisites

- Python
- PostgreSQL
- Git
- API keys for Groq and Google Gemini

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/YOUR_USERNAME/DeepSpace.git
cd DeepSpace
```

**2. Create a virtual environment**

```bash
python -m venv env
```

Activate it:

Windows:

```bash
env\Scripts\activate
```

Linux/macOS:

```bash
source env/bin/activate
```

**3. Install dependencies**

```bash
pip install -r requirements.txt
```

**4. Configure environment variables**

Create a `.env` file in the project root.

Add the required configuration:

```env
DB_CONNECTION=your_postgresql_connection_string

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_gemini_model
GEMINI_FALLBACK_MODEL=your_gemini_fallback_model

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_groq_model
```

Replace the placeholder values with your own credentials and configured model names.

**5. Apply database migrations**

```bash
alembic upgrade head
```

**6. Run the backend**

```bash
uvicorn app.main:app --reload
```

The API documentation will be available at:

`http://127.0.0.1:8000/docs`

*Note: Adjust the Uvicorn application import path if your FastAPI application entry point differs.*

## 🧪 Testing

The project uses:

- **Pytest:** Backend unit and integration testing.
- **Postman:** API endpoint testing and request validation.

Testing will cover research discovery, paper retrieval, AI query processing, authentication, personal libraries and RAG functionality as these modules are implemented.

## 🗺️ Development Roadmap

| Phase | Planned Work |
|---|---|
| Phase 1 | Backend foundation, arXiv integration and AI research assistant |
| Phase 2 | Google authentication and user management |
| Phase 3 | Personal research library |
| Phase 4 | PDF processing, embeddings and vector storage |
| Phase 5 | RAG-based research assistant and chat history |
| Phase 6 | React frontend and API integration |
| Phase 7 | Testing, documentation and deployment |

## 🔐 Security

Security measures planned for the application include:

- Google-based identity verification.
- JWT access and refresh tokens.
- Refresh-token rotation and revocation.
- Protected API endpoints.
- User-specific access control for saved research papers.
- Secure environment-variable management.

## 👨‍💻 Project Information

**Project Name:** DeepSpace  
**Project Type:** Full-Stack Development with AI Integration  
**Domain:** Astronomy, Scientific Research and Artificial Intelligence  
**Development:** Individual Academic Project

---

*DeepSpace aims to make scientific research more accessible by combining open astronomical research, AI-assisted understanding and personalized knowledge retrieval.*