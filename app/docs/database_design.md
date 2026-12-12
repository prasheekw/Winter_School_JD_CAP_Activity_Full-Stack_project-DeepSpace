# DeepSpace — Database Design

## 1. Introduction

DeepSpace uses PostgreSQL as its relational database management system (RDBMS). SQLAlchemy's asynchronous ORM is used to define database models and interact with the database, while Alembic manages database schema migrations.

The database is designed to manage user accounts, authentication sessions, scientific research paper metadata, and personalized saved-paper collections.

The system uses primary keys, foreign keys, unique constraints, and indexes to maintain data integrity and support efficient database operations.

## 2. Database Overview
The database contains five primary tables:

| Table | Purpose |
|---|---|
| `users` | Stores registered user information. |
| `refresh_tokens` | Stores hashed refresh-token records and session-related information. |
| `papers` | Stores canonical metadata for scientific research papers. |
| `saved_papers` | Connects users with the research papers saved in their personal libraries. |
| `paper_chunks` | Stores extracted research paper text chunks, page information, and vector embeddings for RAG. |

## 3. Database Tables

### 3.1 Users Table

**Table Name:** `users`

The Users table stores information about individuals authenticated through Google OAuth.

| Column | Data Type | Constraints |
|---|---|---|
| `id` | Integer | Primary Key, Auto Increment |
| `google_sub` | String(255) | Unique, Not Null |
| `email` | String(255) | Unique, Not Null |
| `name` | String(255) | Not Null |
| `profile_picture` | String(1000) | Nullable |
| `email_verified` | Boolean | Not Null, Default False |
| `created_at` | TIMESTAMP(timezone=True) | Not Null, UTC Default |

**Description:**

- `id` uniquely identifies each user.
- `google_sub` stores Google's unique identifier for the authenticated account.
- `email` stores the user's email address.
- `name` stores the user's display name.
- `profile_picture` stores the profile picture URL when available.
- `email_verified` indicates whether the user's email has been verified.
- `created_at` records when the user account was created.

### 3.2 Refresh Tokens Table

**Table Name:** `refresh_tokens`

The Refresh Tokens table manages application-issued refresh tokens used to maintain authenticated sessions.

| Column | Data Type | Constraints |
|---|---|---|
| `id` | String(36) | Primary Key, UUID |
| `user_id` | Integer | Foreign Key → users.id, Not Null, Indexed |
| `token_hash` | String(64) | Unique, Not Null |
| `family_id` | String(36) | Not Null, Indexed |
| `expires_at` | TIMESTAMP(timezone=True) | Nullable |
| `revoked_at` | TIMESTAMP(timezone=True) | Nullable |
| `replaced_by` | String(36) | Nullable, Self-Referencing Foreign Key |
| `created_at` | TIMESTAMP(timezone=True) | Not Null, UTC Default |

**Description:**

- `id` uniquely identifies a refresh-token record.
- `user_id` identifies the user associated with the token.
- `token_hash` stores the hashed refresh token instead of its original plaintext value.
- `family_id` groups refresh tokens belonging to the same token-rotation family.
- `expires_at` specifies when the refresh token expires.
- `revoked_at` records when a token is revoked.
- `replaced_by` references the replacement token when a token is rotated.
- `created_at` records when the token record was created.

**Security Mechanisms:**

The refresh-token implementation supports:

1. Hashed token storage instead of storing plaintext refresh tokens.
2. Refresh-token rotation when a valid refresh token is used.
3. Token reuse detection.
4. Revocation of an entire token family when reuse is detected.
5. Token revocation during logout.

The `user_id` foreign key uses `ON DELETE CASCADE`. The self-referencing `replaced_by` foreign key uses `ON DELETE SET NULL`.

### 3.3 Papers Table

**Table Name:** `papers`

The Papers table stores canonical metadata retrieved from the arXiv research repository.

Instead of storing duplicate metadata for every user, the application maintains a shared paper record that can be referenced by multiple users.

| Column | Data Type | Constraints |
|---|---|---|
| `id` | Integer | Primary Key, Auto Increment |
| `arxiv_id` | String(32) | Unique, Not Null |
| `versioned_id` | String(50) | Not Null |
| `version_number` | Integer | Not Null |
| `title` | Text | Not Null |
| `abstract` | Text | Not Null |
| `authors` | JSONB | Not Null, Default Empty List |
| `published` | TIMESTAMP(timezone=True) | Not Null |
| `updated` | TIMESTAMP(timezone=True) | Not Null |
| `categories` | JSONB | Not Null, Default Empty List |
| `primary_category` | String(100) | Nullable |
| `abstract_url` | String(500) | Not Null |
| `pdf_url` | String(500) | Nullable |
| `content_hash` | String(64) | Nullable |

**Description:**

- `id` uniquely identifies a paper within the database.
- `arxiv_id` stores the canonical arXiv identifier and prevents duplicate canonical paper records.
- `versioned_id` stores the version-specific arXiv identifier.
- `version_number` stores the paper's version number.
- `title` stores the research paper title.
- `abstract` stores the paper's abstract.
- `authors` stores author information in JSONB format.
- `published` stores the original publication date.
- `updated` stores the latest recorded update date.
- `categories` stores the paper's arXiv categories in JSONB format.
- `primary_category` stores the primary research category when available.
- `abstract_url` stores the arXiv abstract page URL.
- `pdf_url` stores the PDF URL when available.
- `content_hash` provides a field for storing a content fingerprint.

**Why JSONB?**

PostgreSQL's JSONB data type allows structured data such as author lists and category lists to be stored in a single column.

This is useful because a research paper can have multiple authors and belong to multiple research categories.

### 3.4 Saved Papers Table

**Table Name:** `saved_papers`

The Saved Papers table manages the relationship between users and research papers.

It acts as an association table implementing a many-to-many relationship between the Users and Papers tables.

| Column | Data Type | Constraints |
|---|---|---|
| `id` | Integer | Primary Key, Auto Increment |
| `user_id` | Integer | Foreign Key → users.id, Not Null, Indexed |
| `paper_id` | Integer | Foreign Key → papers.id, Not Null |
| `saved_at` | TIMESTAMP(timezone=True) | Not Null, UTC Default |

**Additional Constraints:**

- Unique constraint: `uq_user_saved_paper`
- Composite uniqueness on `(user_id, paper_id)`.
- `user_id` references `users.id` with `ON DELETE CASCADE`.
- `paper_id` references `papers.id` with `ON DELETE CASCADE`.

**Description:**

- `id` uniquely identifies a saved-paper relationship.
- `user_id` identifies the user who saved the paper.
- `paper_id` identifies the saved research paper.
- `saved_at` records when the paper was added to the user's library.

**Why a Separate Saved Papers Table?**

A research paper should not be duplicated simply because multiple users save it.

For example, if two users save the same arXiv paper, both records reference the same entry in the Papers table through separate Saved Papers records.

This design provides:

- Centralized research paper metadata.
- Independent personal libraries.
- Prevention of duplicate saves by the same user.
- Efficient management of user-paper relationships.

### 3.5 Saved Paper Architecture — Shared Metadata, Independent User Libraries

One of the key architectural decisions in DeepSpace is the separation of canonical research paper metadata from individual users' saved-paper records.

The system is designed so that a research paper exists only once in the `papers` table, regardless of how many users save it. Each user's decision to save that paper is represented by a separate record in the `saved_papers` table.

#### A. Saving a Research Paper

When a user discovers a paper through the arXiv API and chooses to save it:

1. The backend receives the paper's canonical arXiv identifier.
2. It checks whether the paper's metadata already exists in the `papers` table.
3. If the paper does not exist, the backend fetches its metadata from arXiv and creates a canonical Paper record.
4. If the paper already exists, the existing Paper record is reused.
5. The backend creates a new `SavedPaper` record connecting the authenticated user to that Paper record.
6. A unique constraint on `(user_id, paper_id)` prevents the same user from saving the same paper more than once.

#### B. When Multiple Users Save the Same Paper

Consider two users, Alice and Bob, saving the same research paper.

Instead of creating two copies of the paper metadata, DeepSpace maintains one shared Paper record and creates separate user-specific relationships.

**Example:**

`papers` table:

| id | arxiv_id | title |
|---:|---|---|
| 101 | 2401.12345 | Exploring Distant Galaxies |

`saved_papers` table:

| id | user_id | paper_id |
|---:|---:|---:|
| 1 | 10 (Alice) | 101 |
| 2 | 20 (Bob) | 101 |

Both users reference the same Paper record (`paper_id = 101`), but their saved-paper relationships are independent.

#### C. Viewing Personal Libraries

When a user requests their saved papers, the backend joins the `saved_papers` and `papers` tables and filters the results using the authenticated user's ID.

For example:

- Alice receives only records where `user_id = 10`.
- Bob receives only records where `user_id = 20`.

Although the underlying paper metadata is shared, each user's library remains separate.

#### D. Removing a Saved Paper

When a user removes a paper from their library:

1. The backend identifies the `SavedPaper` record belonging to the authenticated user.
2. It deletes only that user's saved-paper relationship.
3. The canonical `Paper` metadata remains a shared, reusable research record.
4. The removal does not require removing or duplicating canonical paper metadata.

This ensures that removing a paper from one user's library never removes it from another user's library.

The database-level foreign keys do not treat deleting a `SavedPaper` relationship as a reason to automatically delete the canonical `Paper`. `ON DELETE CASCADE` applies only to dependent relationships when their parent record is deleted.

#### E. Architectural Benefits

This design provides several advantages:

- **No unnecessary duplication:** The same research paper metadata is stored only once.
- **Independent user libraries:** Each user manages their own saved-paper collection.
- **Data consistency:** All users reference the same canonical paper metadata.
- **Efficient storage:** Shared metadata reduces redundant database records.
- **Safe removal:** Unsaving affects only the authenticated user's relationship.
- **Data isolation:** Library queries are restricted to the authenticated user's records.

This architecture separates shared research data from user-specific application data, providing a clean and scalable foundation for personalized research management.

### 3.6 Paper Chunks Table

**Table Name:** `paper_chunks`

The Paper Chunks table stores text extracted from research paper PDFs, along with metadata and vector embeddings used by the Retrieval-Augmented Generation (RAG) pipeline.

Each record represents one text chunk belonging to a research paper.

| Column | Data Type | Constraints |
|---|---|---|
| `id` | Integer | Primary Key, Auto Increment |
| `paper_id` | Integer | Foreign Key → papers.id, Not Null, Indexed |
| `chunk_index` | Integer | Not Null |
| `content` | Text | Not Null |
| `page_number` | Integer | Nullable |
| `embedding` | Vector(768) | Not Null |
| `created_at` | TIMESTAMP(timezone=True) | Not Null, UTC Default |

**Description:**

- `id` uniquely identifies a paper chunk.
- `paper_id` identifies the original research paper associated with the chunk.
- `chunk_index` represents the chunk's position within the extracted document.
- `content` stores the extracted text of the chunk.
- `page_number` records the PDF page from which the chunk was extracted when available.
- `embedding` stores the 768-dimensional vector representation generated using Google's Gemini embedding model.
- `created_at` records when the chunk record was created.

**Additional Constraints:**

- Unique constraint on `(paper_id, chunk_index)`.
- `paper_id` references `papers.id` with `ON DELETE CASCADE`.
- The embedding column uses the pgvector `Vector(768)` type.
- `paper_id` and `(paper_id, chunk_index)` are indexed or constrained as shown by the model and migration.

**Why Store Paper Chunks?**

Research paper PDFs can contain many pages of text. Sending an entire document to an AI model for every question would be inefficient.

Instead, DeepSpace divides extracted text into smaller overlapping chunks and generates an embedding for each chunk.

When a user asks a question, the system compares the question embedding with stored chunk embeddings to identify the most relevant passages.

This allows the RAG pipeline to retrieve focused research context rather than processing entire documents for every question.

## 4. Entity Relationship Diagram

![alt text](image-1.png)

## 5. Relationship Explanation

### 5.1 Users and Refresh Tokens

One user can have multiple refresh-token records over time.

Each refresh-token record belongs to one user through the `user_id` foreign key.

This supports token rotation, session management, and token revocation.

### 5.2 Users and Papers

Users and papers have a many-to-many relationship implemented through the Saved Papers table.

- A user can save multiple research papers.
- A research paper can be saved by multiple users.
- Each user-paper combination can exist only once.

### 5.3 Refresh Token Self-Relationship

The `replaced_by` column references another record in the same Refresh Tokens table.

This records the replacement relationship during refresh-token rotation.

### 5.4 Papers and Paper Chunks

One research paper can have multiple associated paper chunks.

Each paper chunk belongs to exactly one paper through the `paper_id` foreign key.

This relationship supports:

- Dividing large research papers into smaller text segments.
- Associating extracted content with its original paper.
- Preserving page references for source attribution.
- Storing vector embeddings for semantic similarity search.
- Retrieving relevant passages without processing the entire PDF repeatedly.

The chunks are associated with canonical paper records rather than individual users. User-specific access is enforced during retrieval by joining `paper_chunks` with `papers` and `saved_papers`, then filtering by the authenticated user's ID.

## 6. Database Integrity and Constraints

DeepSpace uses several database constraints to maintain consistency.

| Constraint | Purpose |
|---|---|
| Primary Keys | Uniquely identify records in each table. |
| Unique `google_sub` | Prevents duplicate Google identities. |
| Unique `email` | Prevents duplicate user email records. |
| Unique `arxiv_id` | Prevents duplicate canonical research papers. |
| Unique `token_hash` | Prevents duplicate refresh-token hashes. |
| Unique `(user_id, paper_id)` | Prevents duplicate saves by the same user. |
| Foreign Keys | Maintain valid relationships between records. |
| Not Null Constraints | Ensure required fields contain values. |
| Cascade Delete | Maintains referential integrity when parent records are deleted. |
| Unique `(paper_id, chunk_index)` | Prevents duplicate chunk positions within the same research paper. |
| Foreign Key `paper_chunks.paper_id` | Associates each chunk with its original paper. |
| `ON DELETE CASCADE` on `paper_chunks.paper_id` | Deletes chunks only when their canonical Paper record is deleted. |
| Vector Dimension (768) | Ensures embeddings use the expected dimensionality. |
| pgvector `Vector(768)` | Enables cosine-distance vector retrieval for RAG embeddings. |

## 7. Database Migrations

Alembic is used to manage database schema changes.

Migrations allow the database structure to evolve alongside the application models.

The migration workflow includes:

1. Updating SQLAlchemy model definitions.
2. Generating a migration using Alembic's autogenerate functionality.
3. Reviewing the generated migration.
4. Applying the migration to the database.
5. Verifying the updated database schema.

The relevant migrations create the user, paper, saved-paper, and paper-chunk tables and add their indexes and constraints. The `paper_chunks` migration uses pgvector's `Vector(768)` type; the PostgreSQL database must already provide the pgvector extension for that column type to be available. The migration files in this repository do not create or drop the extension itself.

This approach provides a structured way to maintain database changes throughout development.

## 8. RAG Database Architecture

DeepSpace extends its relational database with vector-based storage using PostgreSQL and the pgvector extension.

The `paper_chunks` table stores extracted research paper content and its corresponding vector embeddings.

The implementation includes:

- Extracting text from saved research paper PDFs using `pypdf`.
- Dividing extracted text into 1,000-character chunks with 200-character overlap while preserving page information.
- Generating 768-dimensional embeddings using Google's Gemini embedding model.
- Storing text chunks, metadata, and embeddings in PostgreSQL.
- Using pgvector cosine-distance operations to retrieve semantically relevant chunks.
- Associating every chunk with its canonical research paper through a foreign key.
- Restricting retrieval to papers saved by the authenticated user.

### 8.1 RAG Data Flow

The database interaction follows this process:

1. A saved research paper is selected for ingestion.
2. The PDF is downloaded and text is extracted page by page with `pypdf`.
3. Extracted text is divided into overlapping chunks while retaining the source page number.
4. Gemini embeddings are generated for the chunk content.
5. Each chunk, page number, and 768-dimensional embedding is stored in `paper_chunks`.
6. A user's question is converted into a Gemini `RETRIEVAL_QUERY` embedding.
7. PostgreSQL compares the question embedding against stored chunk embeddings using pgvector cosine distance.
8. The retrieval query joins `paper_chunks`, `papers`, and `saved_papers`.
9. Only chunks belonging to the authenticated user's saved papers are considered.

This architecture allows DeepSpace to combine relational data management with semantic vector search while maintaining user-specific data access.

## 9. Conclusion

The DeepSpace database design provides a structured foundation for user authentication, research paper management, personalized saved libraries, and Retrieval-Augmented Generation.

PostgreSQL, SQLAlchemy, Alembic, and pgvector work together to provide relational data storage, asynchronous database operations, controlled schema evolution, and vector similarity search.

The separation of canonical paper metadata from user-specific saved-paper relationships prevents unnecessary duplication while maintaining independent personal libraries.

The addition of the `paper_chunks` table enables research paper text and vector embeddings to be stored and retrieved efficiently, providing the database foundation for context-grounded AI question answering.