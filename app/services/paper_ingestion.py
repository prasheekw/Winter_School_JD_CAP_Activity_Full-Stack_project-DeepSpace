import hashlib
from datetime import datetime
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from app.services.arxiv import search_papers
from app.db.models.paper import Paper
from app.db.database import SessionLocal

async def ingest_papers(query: str,page_size: int = 10,max_results: int = 100,) -> dict[str, int]:

    # Fetch papers from arXiv
    result = await search_papers(query,page_size=page_size,max_results=max_results,)

    papers = result.papers

    # Prepare records for bulk insertion
    records = []

    for paper_data in papers:

        published = datetime.fromisoformat(paper_data["published"].replace("Z", "+00:00"))
        updated = datetime.fromisoformat(paper_data["updated"].replace("Z", "+00:00"))

        content = f"{paper_data['title']}\n{paper_data['abstract']}"
        content_hash = hashlib.sha256(content.encode("utf-8")).hexdigest()

        records.append({
            "arxiv_id": paper_data["arxiv_id"],
            "versioned_id": paper_data["versioned_id"],
            "version_number": paper_data["version_number"] or 1,
            "title": paper_data["title"],
            "abstract": paper_data["abstract"],
            "authors": paper_data["authors"],
            "published": published,
            "updated": updated,
            "categories": paper_data["categories"],
            "primary_category": paper_data["primary_category"],
            "abstract_url": paper_data["abstract_url"],
            "pdf_url": paper_data["pdf_url"],
            "content_hash": content_hash,
        })

    # Remove duplicate IDs within the fetched batch
    records_by_id = {
        record["arxiv_id"]: record
        for record in records
    }

    records = list(records_by_id.values())

    if not records:
        return {
            "fetched": len(papers),
            "inserted": 0,
            "updated": 0,
            "total_processed": 0,
        }

    arxiv_ids = [record["arxiv_id"] for record in records]

    # Database operations
    async with SessionLocal() as session:
        async with session.begin():

            # Find which papers already exist
            statement = select(Paper.arxiv_id).where(
                Paper.arxiv_id.in_(arxiv_ids)
            )

            result = await session.execute(statement)

            existing_ids = set(result.scalars().all())

            # Build PostgreSQL bulk upsert
            statement = insert(Paper).values(records)

            statement = statement.on_conflict_do_update(
                index_elements=[Paper.arxiv_id],
                set_={
                    "versioned_id": statement.excluded.versioned_id,
                    "version_number": statement.excluded.version_number,
                    "title": statement.excluded.title,
                    "abstract": statement.excluded.abstract,
                    "authors": statement.excluded.authors,
                    "published": statement.excluded.published,
                    "updated": statement.excluded.updated,
                    "categories": statement.excluded.categories,
                    "primary_category": statement.excluded.primary_category,
                    "abstract_url": statement.excluded.abstract_url,
                    "pdf_url": statement.excluded.pdf_url,
                    "content_hash": statement.excluded.content_hash,
                },
            )

            await session.execute(statement)

    # Calculating ingestion statistics
    updated_count = len(existing_ids)
    inserted_count = len(records) - updated_count

    return {
        "fetched": len(papers),
        "inserted": inserted_count,
        "updated": updated_count,
        "total_processed": len(records),
    }