import asyncio
import re
import xml.etree.ElementTree as ET
import httpx
from dataclasses import dataclass
from app.core.config import settings
from typing import TypedDict

NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "arxiv": "http://arxiv.org/schemas/atom",
    "opensearch": "http://a9.com/-/spec/opensearch/1.1/",
}

class ArxivServiceError(RuntimeError):
    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.status_code = status_code

class ArxivPaper(TypedDict):
    arxiv_id: str
    versioned_id: str
    version_number: int | None
    title: str
    abstract: str
    authors: list[str]
    published: str
    updated: str
    categories: list[str]
    primary_category: str | None
    abstract_url: str
    pdf_url: str | None
    canonical_arxiv_id: str


@dataclass(frozen=True)
class ArxivSearchResult:
    total_results: int
    papers: list[ArxivPaper]

def clean_text(value: str | None) -> str:
    return " ".join((value or "").split())

def make_search_query(query: str) -> str:
    print("Query received by make_search_query:", query)
    query = query.strip()
    if not query:
        raise ValueError("Search query cannot be empty.")
    
    if ":" in query:
        return query

    terms= query.split()

    if len(terms) == 1:
        return f"all:{terms[0]}"

    main_term = terms[0]
    additional_terms = terms[1:]

    optional_query = " OR ".join(
        f"all:{term}" for term in additional_terms
    )
    
    return f"all:{main_term} AND ({optional_query})"

def parse_feed(xml_data: bytes) -> ArxivSearchResult:  
    try:
        root = ET.fromstring(xml_data)  # Parse XML
    except ET.ParseError as exc:
        raise ArxivServiceError("arXiv returned an invalid XML response.") from exc

    total_results = int(
        root.findtext("opensearch:totalResults", default="0", namespaces=NS)
    )
    all_papers: list[ArxivPaper] = []

    for entry in root.findall("atom:entry", NS):
        abstract_url = clean_text(entry.findtext("atom:id", namespaces=NS))
        versioned_id = abstract_url.partition("/abs/")[2]
        canonical_arxiv_id = re.sub(r"v\d+$", "", versioned_id)
        version_match = re.search(r"v(\d+)$", versioned_id)
        arxiv_id = re.sub(r"v\d+$", "", versioned_id.rsplit("/", 1)[-1])

        authors = [
            clean_text(author.findtext("atom:name", namespaces=NS))
            for author in entry.findall("atom:author", NS)
        ]
        categories = [
            category.get("term", "")
            for category in entry.findall("atom:category", NS)
        ]
        primary_category_element = entry.find("arxiv:primary_category", NS)
        primary_category = (
            primary_category_element.get("term")
            if primary_category_element is not None
            else None
        )
        pdf_url = next(
            (
                link.get("href")
                for link in entry.findall("atom:link", NS)
                if link.get("title") == "pdf"
            ),
            None,
        )

        all_papers.append(
            {
                "arxiv_id": arxiv_id,
                "versioned_id": versioned_id,
                "version_number": int(version_match.group(1)) if version_match else None,
                "title": clean_text(entry.findtext("atom:title", namespaces=NS)),
                "abstract": clean_text(entry.findtext("atom:summary", namespaces=NS)),
                "authors": authors,
                "published": clean_text(entry.findtext("atom:published", namespaces=NS)),
                "updated": clean_text(entry.findtext("atom:updated", namespaces=NS)),
                "categories": categories,
                "primary_category": primary_category,
                "abstract_url": abstract_url,
                "pdf_url": pdf_url,
                "canonical_arxiv_id": canonical_arxiv_id
            }
        )

    return ArxivSearchResult(total_results=total_results, papers=all_papers)


async def search_papers(query: str,page_size: int = 10,max_results: int = 100,) -> ArxivSearchResult:

    if page_size <= 0 or max_results <= 0:
        raise ValueError("page_size and max_results must be positive.")

    papers: list[ArxivPaper] = []
    total_results = 0
    start = 0

    async with httpx.AsyncClient(timeout=settings.arxiv_timeout_seconds,headers={"User-Agent": "DeepSpaceResearchRadar/0.1"},) as client:

        while start < max_results:
            params = {
                "search_query": make_search_query(query),
                "start": start,
                "max_results": min(page_size, max_results - start),
                "sortBy": "relevance",
                "sortOrder": "descending",
            }

            print("Actual arXiv parameters:", params)

            try:
                response = await client.get(settings.arxiv_base_url,params=params,)
                response.raise_for_status()
                xml_data = response.content

            except httpx.HTTPStatusError as exc:
                if exc.response.status_code == 429:
                    retry_after = exc.response.headers.get("Retry-After")
                    message = "arXiv rate limit reached; wait before making another request."

                    if retry_after:
                        message += f" Retry-After: {retry_after}."

                    raise ArxivServiceError(message, status_code=503) from exc

                raise ArxivServiceError(f"arXiv returned HTTP {exc.response.status_code}.",status_code=502,) from exc

            except httpx.TimeoutException as exc:
                raise ArxivServiceError("The request to arXiv timed out.",status_code=504,) from exc

            except httpx.RequestError as exc:
                raise ArxivServiceError(f"Could not connect to arXiv: {exc}.",status_code=502,) from exc

            page_result = parse_feed(xml_data)

            print("arXiv total results:", page_result.total_results)

            for paper in page_result.papers:
                print("Retrieved:", paper["title"])

            if start == 0:
                total_results = page_result.total_results

            if not page_result.papers:
                break

            papers.extend(page_result.papers)
            start += len(page_result.papers)

            if start < max_results and start < total_results:
                await asyncio.sleep(4)

            if start >= total_results:
                break

    return ArxivSearchResult(total_results=total_results,papers=papers)



async def fetch_paper_by_id(canonical_arxiv_id: str) -> ArxivPaper:
    async with httpx.AsyncClient(timeout=settings.arxiv_timeout_seconds,headers={"User-Agent": "DeepSpaceResearchRadar/0.1"}) as client:

        params = {
            "id_list": canonical_arxiv_id,
            "max_results": 1,
        }

        try:
            response = await client.get(settings.arxiv_base_url,params=params)
            response.raise_for_status()

        except httpx.HTTPStatusError as exc:
            if exc.response.status_code == 429:
                raise ArxivServiceError("arXiv rate limit reached; wait before making another request.", status_code=503) from exc

            raise ArxivServiceError(f"arXiv returned HTTP {exc.response.status_code}.", status_code=502) from exc

        except httpx.TimeoutException as exc:
            raise ArxivServiceError("The request to arXiv timed out.", status_code=504) from exc

        except httpx.RequestError as exc:
            raise ArxivServiceError(f"Could not connect to arXiv: {exc}.", status_code=502) from exc

    result = parse_feed(response.content)

    if not result.papers:
        raise ArxivServiceError("Paper not found on arXiv.", status_code=404)

    return result.papers[0]