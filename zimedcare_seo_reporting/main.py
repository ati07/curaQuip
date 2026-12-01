from __future__ import annotations

import json
import os
import re
import sys
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit, urlunsplit

import pandas as pd
from dotenv import load_dotenv
import google.auth
from google.auth.exceptions import DefaultCredentialsError
from google.analytics.data_v1beta import BetaAnalyticsDataClient
from google.analytics.data_v1beta.types import (
    DateRange, Dimension, Metric, RunReportRequest,
    Filter, FilterExpression, FilterExpressionList,
)
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

ROOT = Path(__file__).resolve().parent
REPORT_DIR = ROOT / "reports"
REPORT_DIR.mkdir(exist_ok=True)

GA_SCOPE = "https://www.googleapis.com/auth/analytics.readonly"
GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"


@dataclass
class Config:
    ga4_property_id: str
    gsc_property: str
    gsc_fallback: str
    report_start: str
    report_end: str
    comparison_start: str
    comparison_end: str
    countries: list[str]
    brand_terms: list[str]
    section_rules: list[tuple[str, str]]
    lead_events: list[str]
    normalize_case: bool


def csv_list(value: str) -> list[str]:
    return [x.strip() for x in value.split(",") if x.strip()]


def load_config() -> Config:
    load_dotenv(ROOT / ".env")
    required = [
        "GA4_PROPERTY_ID", "GSC_URL_PREFIX_PROPERTY",
        "REPORT_START_DATE", "REPORT_END_DATE",
        "COMPARISON_START_DATE", "COMPARISON_END_DATE",
    ]
    missing = [k for k in required if not os.getenv(k)]
    if missing:
        raise ValueError("Missing required .env settings: " + ", ".join(missing))

    ga_id = os.environ["GA4_PROPERTY_ID"].strip()
    if not ga_id.isdigit():
        raise ValueError("GA4_PROPERTY_ID must be the numeric GA4 property ID, not the G- measurement ID.")

    def valid_date(name: str) -> str:
        value = os.environ[name].strip()
        datetime.strptime(value, "%Y-%m-%d")
        return value

    rules = []
    raw_rules = os.getenv("SECTION_RULES", "")
    for item in raw_rules.split(";"):
        if "=" in item:
            name, prefix = item.split("=", 1)
            rules.append((name.strip(), prefix.strip()))
    return Config(
        ga4_property_id=ga_id,
        gsc_property=os.environ["GSC_URL_PREFIX_PROPERTY"].strip(),
        gsc_fallback=os.getenv("GSC_DOMAIN_PROPERTY", "").strip(),
        report_start=valid_date("REPORT_START_DATE"),
        report_end=valid_date("REPORT_END_DATE"),
        comparison_start=valid_date("COMPARISON_START_DATE"),
        comparison_end=valid_date("COMPARISON_END_DATE"),
        countries=csv_list(os.getenv("COUNTRIES", "India")),
        brand_terms=csv_list(os.getenv("BRAND_TERMS", "")),
        section_rules=rules,
        lead_events=csv_list(os.getenv("LEAD_EVENTS", "")),
        normalize_case=os.getenv("NORMALIZE_PATH_CASE", "false").lower() == "true",
    )


def get_credentials():
    credentials_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
    if not credentials_path:
        raise RuntimeError("GOOGLE_APPLICATION_CREDENTIALS is not set.")
    if not Path(credentials_path).expanduser().is_file():
        raise RuntimeError("The configured Google credential file was not found.")
    credentials, _ = google.auth.default(scopes=[GA_SCOPE, GSC_SCOPE])
    return credentials


def ga_client(credentials):
    return BetaAnalyticsDataClient(credentials=credentials)


def gsc_client(credentials):
    return build("searchconsole", "v1", credentials=credentials, cache_discovery=False)


def ga_rows(client, property_id: str, start: str, end: str,
            dimensions: list[str], metrics: list[str],
            dimension_filter: FilterExpression | None = None,
            limit: int = 100000) -> list[dict[str, Any]]:
    request = RunReportRequest(
        property=f"properties/{property_id}",
        date_ranges=[DateRange(start_date=start, end_date=end)],
        dimensions=[Dimension(name=x) for x in dimensions],
        metrics=[Metric(name=x) for x in metrics],
        dimension_filter=dimension_filter,
        limit=limit,
    )
    response = client.run_report(request)
    headers_d = [x.name for x in response.dimension_headers]
    headers_m = [x.name for x in response.metric_headers]
    result = []
    for row in response.rows:
        item = {headers_d[i]: row.dimension_values[i].value for i in range(len(headers_d))}
        for i, name in enumerate(headers_m):
            raw = row.metric_values[i].value
            try:
                item[name] = float(raw)
            except (TypeError, ValueError):
                item[name] = raw
        result.append(item)
    return result


def organic_filter() -> FilterExpression:
    return FilterExpression(
        and_group=FilterExpressionList(expressions=[
            FilterExpression(filter=Filter(
                field_name="sessionSource",
                string_filter=Filter.StringFilter(value="google", match_type=Filter.StringFilter.MatchType.EXACT)
            )),
            FilterExpression(filter=Filter(
                field_name="sessionMedium",
                string_filter=Filter.StringFilter(value="organic", match_type=Filter.StringFilter.MatchType.EXACT)
            )),
        ])
    )


def gsc_rows(service, site_url: str, start: str, end: str,
             dimensions: list[str], page_filter: str | None = None) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    start_row = 0
    while True:
        body: dict[str, Any] = {
            "startDate": start, "endDate": end,
            "dimensions": dimensions, "rowLimit": 25000,
            "startRow": start_row, "dataState": "final",
        }
        if page_filter:
            body["dimensionFilterGroups"] = [{
                "groupType": "and",
                "filters": [{
                    "dimension": "page",
                    "operator": "equals",
                    "expression": page_filter,
                }],
            }]
        response = service.searchanalytics().query(siteUrl=site_url, body=body).execute()
        batch = response.get("rows", [])
        rows.extend(batch)
        if len(batch) < 25000:
            break
        start_row += len(batch)
    return rows


def normalize_url(value: str, normalize_case: bool = False) -> str:
    """Return a URL path only; drop query and fragment; preserve root slash."""
    if not value:
        return "/"
    parsed = urlsplit(value if "://" in value else "https://placeholder.invalid" + (value if value.startswith("/") else "/" + value))
    path = parsed.path or "/"
    path = re.sub(r"/+", "/", path)
    if normalize_case:
        path = path.lower()
    if path != "/":
        path = path.rstrip("/")
    return path or "/"


# def classify_section(path: str, rules: list[tuple[str, str]]) -> str:
#     for section, prefix in rules:
#         p = normalize_url(prefix)
#         if path == p or path.startswith(p.rstrip("/") + "/"):
#             return section
#     return "Other"

def classify_section(path: str, rules: list[tuple[str, str]]) -> str:
    path = normalize_url(path).rstrip("/") or "/"

    # Handle specific nested URL patterns first.
    special_rules = [
        ("Location Repair", "/location/*/repair"),
        ("Location Rental", "/location/*/rent"),
    ]

    for section, pattern in special_rules:
        if pattern.endswith("/*/repair"):
            if path.startswith("/location/") and path.endswith("/repair"):
                return section

        elif pattern.endswith("/*/rent"):
            if path.startswith("/location/") and path.endswith("/rent"):
                return section

    # Handle configured prefix rules.
    for section, prefix in rules:
        p = normalize_url(prefix).rstrip("/") or "/"

        # Avoid matching /repair/brand as general Repair Services.
        if section == "Repair Services" and path.startswith("/repair/brand"):
            continue

        if path == p or path.startswith(p + "/"):
            return section

    return "Other"



def write_csv(name: str, rows: list[dict[str, Any]] | pd.DataFrame) -> pd.DataFrame:
    df = rows if isinstance(rows, pd.DataFrame) else pd.DataFrame(rows)
    df.to_csv(REPORT_DIR / name, index=False, encoding="utf-8-sig")
    return df


def metric_num(row: pd.Series, key: str) -> float:
    value = row.get(key, 0)
    return float(value) if pd.notna(value) and value != "" else 0.0


def safe_error(exc: Exception) -> str:
    # Do not echo credential paths, account identifiers, raw request bodies, or key contents.
    if isinstance(exc, HttpError):
        status = getattr(exc.resp, "status", "unknown")
        return f"Google API returned HTTP {status}. Check API enablement, property access and date/metric validity."
    if isinstance(exc, DefaultCredentialsError):
        return "Google credentials could not be loaded. Check local authentication configuration."
    return f"{type(exc).__name__}: connection or request failed. Check local configuration and Google property permissions."


def connection_check(cfg: Config):
    print("STEP 0 — CONNECTION CHECK")
    credentials = get_credentials()
    ga = ga_client(credentials)
    # A tiny one-day-free report validates GA4 read access and the property ID.
    ga.run_report(RunReportRequest(
        property=f"properties/{cfg.ga4_property_id}",
        date_ranges=[DateRange(start_date=cfg.report_start, end_date=cfg.report_end)],
        metrics=[Metric(name="activeUsers")],
        limit=1,
    ))
    print("GA4: connected")

    service = gsc_client(credentials)
    candidates = [cfg.gsc_property] + ([cfg.gsc_fallback] if cfg.gsc_fallback else [])
    last_error = None
    for candidate in candidates:
        try:
            service.searchanalytics().query(
                siteUrl=candidate,
                body={"startDate": cfg.report_start, "endDate": cfg.report_end,
                      "dimensions": ["date"], "rowLimit": 1}
            ).execute()
            print("Search Console: connected")
            return ga, service, candidate
        except Exception as exc:
            last_error = exc
    raise RuntimeError("Search Console connection failed: " + safe_error(last_error or RuntimeError()))


def collect_ga4(cfg: Config, client) -> dict[str, pd.DataFrame]:
    f = organic_filter()
    start, end = cfg.report_start, cfg.report_end
    prev_start, prev_end = cfg.comparison_start, cfg.comparison_end

    page_metrics = ["sessions", "engagedSessions", "engagementRate", "addToCarts", "ecommercePurchases"]
    current_pages = ga_rows(client, cfg.ga4_property_id, start, end,
                            ["landingPagePlusQueryString"], page_metrics, f)
    previous_pages = ga_rows(client, cfg.ga4_property_id, prev_start, prev_end,
                             ["landingPagePlusQueryString"], ["ecommercePurchases", "sessions"], f)

    current_queries = ga_rows(client, cfg.ga4_property_id, start, end,
                              ["landingPagePlusQueryString", "deviceCategory"],
                              ["sessions", "ecommercePurchases"], f)
    country_rows = ga_rows(client, cfg.ga4_property_id, start, end,
                           ["country"], ["sessions", "ecommercePurchases"], f)

    # Event totals by name, filtered to Google organic sessions.
    event_rows = ga_rows(client, cfg.ga4_property_id, start, end,
                         ["eventName"], ["eventCount"], f)

    return {
        "ga4_pages": pd.DataFrame(current_pages),
        "ga4_pages_prior": pd.DataFrame(previous_pages),
        "ga4_page_device": pd.DataFrame(current_queries),
        "ga4_country": pd.DataFrame(country_rows),
        "ga4_events": pd.DataFrame(event_rows),
    }


def collect_gsc(cfg: Config, service, site_url: str) -> dict[str, pd.DataFrame]:
    start, end = cfg.report_start, cfg.report_end
    prev_start, prev_end = cfg.comparison_start, cfg.comparison_end
    page = gsc_rows(service, site_url, start, end, ["page"])
    page_query = gsc_rows(service, site_url, start, end, ["page", "query"])
    country = gsc_rows(service, site_url, start, end, ["country"])
    prior_page = gsc_rows(service, site_url, prev_start, prev_end, ["page"])
    return {
        "gsc_pages": pd.DataFrame(page),
        "gsc_page_query": pd.DataFrame(page_query),
        "gsc_country": pd.DataFrame(country),
        "gsc_pages_prior": pd.DataFrame(prior_page),
    }


def build_report(cfg: Config, ga: dict[str, pd.DataFrame], gsc: dict[str, pd.DataFrame], site_url: str):
    # Save source extracts for private troubleshooting and reproducibility.
    for name, df in {**ga, **gsc}.items():
        df.to_csv(REPORT_DIR / f"{name}.csv", index=False, encoding="utf-8-sig")

    ga_pages = ga["ga4_pages"].copy()
    gsc_pages = gsc["gsc_pages"].copy()
    if not ga_pages.empty:
        ga_pages["path"] = ga_pages["landingPagePlusQueryString"].map(lambda x: normalize_url(x, cfg.normalize_case))
        ga_pages = ga_pages.groupby("path", as_index=False).agg({
            "sessions": "sum", "engagedSessions": "sum", "addToCarts": "sum",
            "ecommercePurchases": "sum",
        })
        ga_pages["engagementRate"] = ga_pages.apply(
            lambda r: r["engagedSessions"] / r["sessions"] if r["sessions"] else None, axis=1)
        ga_pages["purchases_per_session"] = ga_pages.apply(
            lambda r: r["ecommercePurchases"] / r["sessions"] if r["sessions"] else None, axis=1)
    else:
        ga_pages = pd.DataFrame(columns=["path", "sessions", "engagedSessions", "addToCarts", "ecommercePurchases", "engagementRate", "purchases_per_session"])

    if not gsc_pages.empty:
        gsc_pages["path"] = gsc_pages["keys"].map(lambda x: normalize_url(x[0], cfg.normalize_case))
        gsc_pages = gsc_pages.groupby("path", as_index=False).agg(
            clicks=("clicks", "sum"), impressions=("impressions", "sum"),
            position=("position", "mean"))
        gsc_pages["ctr"] = gsc_pages.apply(lambda r: r["clicks"] / r["impressions"] if r["impressions"] else None, axis=1)
    else:
        gsc_pages = pd.DataFrame(columns=["path", "clicks", "impressions", "position", "ctr"])

    joined = ga_pages.merge(gsc_pages, on="path", how="outer", indicator=True)
    joined["section"] = joined["path"].fillna("/").map(lambda p: classify_section(p, cfg.section_rules))
    joined["purchases_per_100_gsc_clicks"] = joined.apply(
        lambda r: (r.get("ecommercePurchases", 0) / r.get("clicks", 0) * 100)
        if pd.notna(r.get("ecommercePurchases")) and pd.notna(r.get("clicks")) and r.get("clicks", 0) > 0 else None, axis=1)

    # Prior year purchases by normalized landing page.
    prior = ga["ga4_pages_prior"].copy()
    if not prior.empty:
        prior["path"] = prior["landingPagePlusQueryString"].map(lambda x: normalize_url(x, cfg.normalize_case))
        prior = prior.groupby("path", as_index=False)["ecommercePurchases"].sum().rename(
            columns={"ecommercePurchases": "prior_purchases"})
        joined = joined.merge(prior, on="path", how="left")
    else:
        joined["prior_purchases"] = pd.NA

    # Section summary: current GSC clicks and GA4 purchases; prior-year change in purchases.
    section = joined.groupby("section", dropna=False).agg(
        gsc_clicks=("clicks", "sum"), ga4_purchases=("ecommercePurchases", "sum"),
        prior_ga4_purchases=("prior_purchases", "sum")
    ).reset_index()
    section["purchases_per_100_gsc_clicks_cross_source"] = section.apply(
        lambda r: r["ga4_purchases"] / r["gsc_clicks"] * 100 if r["gsc_clicks"] else None, axis=1)
    section["purchase_change_vs_prior_pct"] = section.apply(
        lambda r: ((r["ga4_purchases"] - r["prior_ga4_purchases"]) / r["prior_ga4_purchases"] * 100)
        if pd.notna(r["prior_ga4_purchases"]) and r["prior_ga4_purchases"] else None, axis=1)

    # Top 10 leaky pages: prioritize click volume, then low purchases.
    leaky = joined.dropna(subset=["clicks"]).copy()
    leaky["ecommercePurchases"] = leaky["ecommercePurchases"].fillna(0)
    leaky = leaky.sort_values(["clicks", "ecommercePurchases"], ascending=[False, True]).head(10)

    # Hidden winners: sort by purchase/session, then low impressions.
    winners = joined.dropna(subset=["purchases_per_session"]).copy()
    winners = winners[winners["sessions"].fillna(0) > 0]
    winners = winners.sort_values(["purchases_per_session", "impressions"], ascending=[False, True]).head(10)

    unmatched = joined[joined["_merge"] != "both"][["path", "_merge"]].copy()
    unmatched["source_present"] = unmatched["_merge"].map({
        "left_only": "GA4 only", "right_only": "GSC only"
    })

    # Query report for top five pages by GA4 purchases. GSC query data is page+query.
    top_pages = joined.dropna(subset=["ecommercePurchases"]).sort_values(
        "ecommercePurchases", ascending=False).head(5)["path"].tolist()
    pq = gsc["gsc_page_query"].copy()
    query_tables = []
    if not pq.empty:
        pq["page_path"] = pq["keys"].map(lambda x: normalize_url(x[0], cfg.normalize_case))
        pq["query"] = pq["keys"].map(lambda x: x[1] if len(x) > 1 else "")
        for idx, path in enumerate(top_pages, 1):
            subset = pq[pq["page_path"] == path].sort_values("clicks", ascending=False).head(10).copy()
            subset["page_alias"] = f"PAGE_{idx:02d}"
            subset["brand_class"] = subset["query"].map(
                lambda q: "BRAND" if any(t.lower() in str(q).lower() for t in cfg.brand_terms) else
                ("NON-BRAND" if cfg.brand_terms else "UNAVAILABLE"))
            query_tables.append(subset[["page_alias", "query", "clicks", "impressions", "ctr", "position", "brand_class"]])
    query_out = pd.concat(query_tables, ignore_index=True) if query_tables else pd.DataFrame()

    # Country join. GA4 country names and GSC ISO country codes may not match exactly.
    ga_country = ga["ga4_country"].copy()
    gsc_country = gsc["gsc_country"].copy()
    if not ga_country.empty:
        ga_country = ga_country.rename(columns={"country": "country_name"})
    if not gsc_country.empty:
        gsc_country["country_code"] = gsc_country["keys"].map(lambda x: x[0].upper())
    country_rows = []
    for country_name in cfg.countries:
        ga_match = ga_country[ga_country.get("country_name", pd.Series(dtype=str)).str.lower() == country_name.lower()] if not ga_country.empty else pd.DataFrame()
        # Country mapping is intentionally not guessed. GSC ISO codes are reported separately.
        country_rows.append({
            "country": country_name,
            "GA4_sessions": float(ga_match["sessions"].sum()) if not ga_match.empty else 0,
            "GA4_purchases": float(ga_match["ecommercePurchases"].sum()) if not ga_match.empty else 0,
            "GA4_purchases_per_session": (
                float(ga_match["ecommercePurchases"].sum() / ga_match["sessions"].sum())
                if not ga_match.empty and ga_match["sessions"].sum() else None),
            "GSC_country_code_match": "Not auto-matched; see gsc_country.csv"
        })

    # Persist clean outputs.
    write_csv("joined_pages.csv", joined)
    write_csv("section_summary.csv", section)
    write_csv("top_leaky_pages.csv", leaky)
    write_csv("hidden_winners.csv", winners)
    write_csv("unmatched_pages.csv", unmatched)
    write_csv("top_page_queries.csv", query_out)
    write_csv("country_summary.csv", country_rows)

    # Private raw-to-alias mapping stays in local reports folder and is gitignored.
    mapping = {path: f"PAGE_{i:02d}" for i, path in enumerate(top_pages, 1)}
    (REPORT_DIR / "private_page_alias_mapping.json").write_text(json.dumps(mapping, indent=2), encoding="utf-8")

    report = [
        "# Zimedcare SEO conversion report",
        f"- Reporting period: {cfg.report_start} to {cfg.report_end} (inclusive)",
        f"- Prior-year comparison: {cfg.comparison_start} to {cfg.comparison_end} (inclusive)",
        "- Money metrics: omitted",
        "- GA4 connection: connected",
        "- Search Console connection: connected",
        "",
        "## Step 1 — GA4 landing pages",
        "See `joined_pages.csv`. GA4 purchases per session = GA4 ecommerce purchases / GA4 sessions.",
        "",
        "## Step 2 — Search Console pages",
        "See `gsc_pages.csv` and `joined_pages.csv` for GSC clicks, impressions, CTR and position.",
        "",
        "## Step 3 — Joined pages",
        "See `joined_pages.csv`. URL paths were normalized by removing query strings and fragments.",
        "",
        "## Step 4 — Section summary",
        "See `section_summary.csv`. Purchases per 100 clicks is a derived cross-source ratio, not a conventional conversion rate.",
        "",
        "## Step 5 — Page lists",
        "See `top_leaky_pages.csv`, `hidden_winners.csv` and `unmatched_pages.csv`.",
        "Unmatched source is shown; no causal reason is asserted without evidence.",
        "",
        "## Step 6 — Queries behind best-selling pages",
        "See `top_page_queries.csv`. Query strings are sensitive and this file is private. Brand classification is based on configured terms.",
        "",
        "## Step 7 — Country check",
        "See `country_summary.csv` and `gsc_country.csv`. GSC country codes are not automatically joined to GA4 country names to avoid incorrect mappings.",
        "",
        "## Step 8 — Funnel by device",
        "UNAVAILABLE in this first release. This script does not yet call the GA4 ordered funnel report endpoint; event totals alone are not an ordered same-session funnel.",
        "",
        "## Step 9 — Realtime snapshot",
        "UNAVAILABLE in this first release. Realtime is not included in the historical reporting extracts.",
        "",
        "## Step 10 — Actions",
        "Review the leaky-page and hidden-winner CSVs first. Specific actions should be finalized after validating event tracking and page intent.",
        "",
        "## Data quality notes",
        "- GA4 and GSC use different attribution and aggregation systems; cross-source ratios are directional.",
        "- Search Console may omit anonymized queries and may not return every query row.",
        "- GSC country codes are intentionally not guessed into country names.",
        "- GA4 purchases require correctly implemented ecommerce purchase events.",
        "- GA4 lead events are collected in `ga4_events.csv` only if the configured events exist; they are not treated as purchases.",
        "- URL case normalization is controlled by NORMALIZE_PATH_CASE.",
        "- This report contains raw page paths and queries in local CSV files. Do not share them without sanitizing.",
        "",
        "Steps completed: 7 of 10 (Steps 8 and 9 unavailable; Step 10 requires analyst review).",
    ]
    (REPORT_DIR / "report.md").write_text("\n".join(report), encoding="utf-8")


def main():
    try:
        cfg = load_config()
        print("Checking Google API access...")
        ga, gsc, site_url = connection_check(cfg)
        print("Collecting GA4 data...")
        ga_data = collect_ga4(cfg, ga)
        print("Collecting Search Console data...")
        gsc_data = collect_gsc(cfg, gsc, site_url)
        print("Building report...")
        build_report(cfg, ga_data, gsc_data, site_url)
        print(f"Done. Report files saved locally in: {REPORT_DIR}")
        print("Open reports/report.md for the summary.")
    except Exception as exc:
        print("REPORT FAILED: " + safe_error(exc))
        sys.exit(1)


if __name__ == "__main__":
    main()
