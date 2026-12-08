"""Read the page-level Bing AI Performance export for a single selected time window."""
import csv
from datetime import date
import re
from urllib.parse import unquote, urlsplit


def cited_pages(source):
    sample = source.read(2048)
    source.seek(0)
    try:
        dialect = csv.Sniffer().sniff(sample.splitlines()[0], delimiters=",;\t")
    except (csv.Error, IndexError):
        raise ValueError("Choose the page-level Bing AI Performance CSV with a URL and citations column.") from None
    data = csv.DictReader(source, dialect=dialect)
    names = {name.lstrip("\ufeff").strip().lower(): name for name in data.fieldnames}
    url_key = next((names[n] for n in ("url", "page url", "page", "pages", "cited page", "cited url", "cited pages") if n in names), None)
    count_key = next((names[n] for n in ("citations", "citation count", "total citations") if n in names), None)
    if not url_key or not count_key:
        raise ValueError("Use the English Pages export with URL and Citations columns.")
    result = {}
    for row in data:
        u = urlsplit((row.get(url_key) or "").strip())
        if (u.scheme, u.netloc.lower()) not in {("https", "www.aaronguo.com"), ("https", "aaronguo.com")} or u.query or u.fragment:
            raise ValueError(f"Row {data.line_num} must contain a canonical portfolio URL.")
        number = (row.get(count_key) or "").strip()
        if not re.fullmatch(r"(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)", number):
            raise ValueError(f"Row {data.line_num} has an invalid citation count.")
        path = unquote(u.path) or "/"
        if path in result:
            raise ValueError("Use one page-level row per URL for a single date range.")
        result[path] = int(number.replace(",", ""))
    if not result:
        raise ValueError("The export has no page rows; citation coverage is unknown.")
    return [{"path": p, "citations": n} for p, n in sorted(result.items(), key=lambda x: (-x[1], x[0]))]


def load_export(path, start, end):
    if not start or not end or date.fromisoformat(start) > date.fromisoformat(end):
        raise ValueError("Supply the export's inclusive date range with --start and --end (YYYY-MM-DD).")
    with path.open(encoding="utf-8-sig", newline="") as source:
        return {"state": "imported", "start": start, "end": end, "pages": cited_pages(source)}
