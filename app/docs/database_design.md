# DeepSpace — Database Design

## 1. Introduction

DeepSpace uses PostgreSQL as its relational database management system (RDBMS). SQLAlchemy's asynchronous ORM is used to define database models and interact with the database, while Alembic manages database schema migrations.

The database is designed to manage user accounts, authentication sessions, scientific research paper metadata, and personalized saved-paper collections.

The system uses primary keys, foreign keys, unique constraints, and indexes to maintain data integrity and support efficient database operations.

## 2. Database Overview

The database contains four primary tables:

| Table | Purpose |
|---|---|
| `users` | Stores registered user information. |
| `refresh_tokens` | Stores hashed refresh-token records and session-related information. |
| `papers` | Stores canonical metadata for scientific research papers. |
| `saved_papers` | Connects users with the research papers saved in their personal libraries. |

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
| `expires_at` | TIMESTAMP(timezone=True) | Not Null |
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
3. It checks whether any other users still reference the same Paper record.
4. If other users have saved the paper, the canonical Paper record remains untouched.
5. If no users reference the paper anymore, the orphaned Paper metadata is deleted.

This ensures that removing a paper from one user's library never removes it from another user's library.

#### E. Architectural Benefits

This design provides several advantages:

- **No unnecessary duplication:** The same research paper metadata is stored only once.
- **Independent user libraries:** Each user manages their own saved-paper collection.
- **Data consistency:** All users reference the same canonical paper metadata.
- **Efficient storage:** Shared metadata reduces redundant database records.
- **Safe deletion:** A paper is removed from the database only when no saved-paper relationships remain.
- **Data isolation:** Library queries are restricted to the authenticated user's records.

This architecture separates shared research data from user-specific application data, providing a clean and scalable foundation for personalized research management.

## 4. Entity Relationship Diagram

The following diagram illustrates the logical relationships between the database tables.

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o{ SAVED_PAPERS : saves
    PAPERS ||--o{ SAVED_PAPERS : referenced_by
    REFRESH_TOKENS o|--o{ REFRESH_TOKENS : replaces

    USERS {
        int id PK
        string google_sub UK
        string email UK
        string name
        string profile_picture
        boolean email_verified
        timestamp created_at
    }

    REFRESH_TOKENS {
        string id PK
        int user_id FK
        string token_hash UK
        string family_id
        timestamp expires_at
        timestamp revoked_at
        string replaced_by FK
        timestamp created_at
    }

    PAPERS {
        int id PK
        string arxiv_id UK
        string versioned_id
        int version_number
        text title
        text abstract
        jsonb authors
        timestamp published
        timestamp updated
        jsonb categories
        string primary_category
        string abstract_url
        string pdf_url
        string content_hash
    }

    SAVED_PAPERS {
        int id PK
        int user_id FK
        int paper_id FK
        timestamp saved_at
    }
```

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

## 7. Database Migrations

Alembic is used to manage database schema changes.

Migrations allow the database structure to evolve alongside the application models.

The migration workflow includes:

1. Updating SQLAlchemy model definitions.
2. Generating a migration using Alembic's autogenerate functionality.
3. Reviewing the generated migration.
4. Applying the migration to the database.
5. Verifying the updated database schema.

This approach provides a structured way to maintain database changes throughout development.

## 8. Planned Database Extension for RAG

The RAG functionality will introduce vector-based storage for extracted research paper content.

The planned database extension includes:

- Storing extracted paper text as smaller chunks.
- Generating vector embeddings for those chunks.
- Associating chunks with their original research papers.
- Using PostgreSQL with the pgvector extension for vector storage and similarity search.
- Enforcing user-specific retrieval through saved-paper relationships.

These components will be documented in detail after their implementation.

## 9. Conclusion

The DeepSpace database design provides a structured foundation for user authentication, research paper management, and personalized saved libraries.

PostgreSQL, SQLAlchemy, and Alembic work together to provide relational data storage, asynchronous database operations, and controlled schema evolution.

The use of a separate Saved Papers association table allows multiple users to maintain independent research libraries without duplicating canonical paper metadata.