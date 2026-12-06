import argparse
import asyncio
from app.services.paper_ingestion import ingest_papers

DEFAULT_QUERY = (
    "cat:astro-ph.CO OR cat:astro-ph.GA OR cat:astro-ph.EP OR "
    "cat:astro-ph.SR OR cat:astro-ph.HE OR cat:astro-ph.IM OR "
    "cat:astro-ph.TH"
)

async def main():
    parser = argparse.ArgumentParser(
        description="Ingest astronomy papers from arXiv into PostgreSQL."
    )

    parser.add_argument(
        "--query",
        default=DEFAULT_QUERY,
        help="arXiv search query.",
    )

    parser.add_argument(
        "--page-size",
        type=int,
        default=10,
    )

    parser.add_argument(
        "--max-results",
        type=int,
        default=100,
    )

    args = parser.parse_args()

    report = await ingest_papers(
        query=args.query,
        page_size=args.page_size,
        max_results=args.max_results,
    )

    print("\n========== INGESTION REPORT ==========")
    print(f"Papers fetched:   {report['fetched']}")
    print(f"Papers inserted:  {report['inserted']}")
    print(f"Papers updated:   {report['updated']}")
    print(f"Total processed:  {report['total_processed']}")
    print("======================================")

if __name__ == "__main__":
    asyncio.run(main())