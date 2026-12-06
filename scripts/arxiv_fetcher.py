import argparse

from app.services.arxiv import search_papers

DEFAULT_QUERY = (
    "cat:astro-ph.CO OR cat:astro-ph.GA OR cat:astro-ph.EP OR "
    "cat:astro-ph.SR OR cat:astro-ph.HE OR cat:astro-ph.IM OR cat:astro-ph.TH"
)

def main() -> None:
    parser = argparse.ArgumentParser(description="Fetch papers from the arXiv API.")
    parser.add_argument("--query", default=DEFAULT_QUERY, help="Search term or arXiv query.")
    parser.add_argument("--max-results", type=int, default=100)
    args = parser.parse_args()

    result = search_papers(args.query, page_size=10, max_results=args.max_results)

    return result.total_results, result.papers

if __name__ == "__main__":

    total, papers = main()

    print("Total matching papers:", total)
    print("Papers retrieved:", len(papers))