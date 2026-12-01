# Zimedcare SEO reporting (Windows / Python)

This is a first working Python collector and report builder for GA4 + Search Console. It uses official Google APIs and a local service-account credential. No credential file is included.

## 1. Prerequisites

- Windows 10/11
- Python 3.11 or newer
- A Google Cloud project
- GA4 property access for the service account
- Search Console property access for the same service account

## 2. Google Cloud setup

1. Open https://console.cloud.google.com/
2. Create or select one Google Cloud project.
3. Enable **Google Analytics Data API**.
4. Enable **Google Search Console API**.
5. Create one service account for reporting.
6. Create a JSON key and save it outside this project, for example in `C:\secure\google\`.
7. In GA4, open Admin > Property access management and add the service-account email as **Viewer**.
8. In Search Console, open the matching property > Settings > Users and permissions and add the service-account email with the lowest role that allows read access (usually Restricted user). If API access is denied, verify the property and role before changing permissions.

Google's official GA4 API quickstart: https://developers.google.com/analytics/devguides/reporting/data/v1/quickstart
Search Console API docs: https://developers.google.com/webmaster-tools/v1/how-tos/search_analytics

## 3. Create the local environment

Open PowerShell in this folder:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env`. Enter your numeric GA4 property ID, exact Search Console property URL, dates, and section prefixes. Do not put credentials or private-key contents in `.env`.

Set the credential path in the current PowerShell window:

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\secure\google\YOUR-SERVICE-ACCOUNT-KEY.json"
```

Use the actual path on your machine. This environment variable is local and is not committed to Git.

## 4. Run

```powershell
python main.py
```

The script checks both connections first and stops if either source is unavailable. It then saves CSV extracts and `reports/report.md`.

## 5. Important limitations in this initial release

- Step 8 (ordered same-session device funnel) is explicitly marked unavailable. Summing event counts is not a valid substitute for an ordered funnel.
- Step 9 (realtime) is explicitly marked unavailable in this release.
- GSC country values are ISO country codes while GA4 country values are names. The script does not guess mappings; inspect `gsc_country.csv`.
- GA4 lead events are exported separately, but only events that are actually implemented and received by GA4 will appear.
- The script produces a private working report. It includes raw page paths and query text in local CSVs. Sanitize these before sharing.
- URL section prefixes in `.env.example` are examples only. Replace them with the real path prefixes on the site.

## 6. Troubleshooting

- `GA4: connected` fails: confirm the Data API is enabled, the property ID is numeric, and the service-account email has Viewer access to the correct GA4 property.
- Search Console fails: confirm the exact property string, protocol, host and trailing slash for URL-prefix properties; confirm the service-account email is a user of that property. The optional domain property fallback must be a verified property for the same site.
- Invalid metric/dimension: check the GA4 Data API schema and update the metric or dimension name. Do not silently substitute a different metric.
- Empty report: verify date range, Google organic traffic, and whether ecommerce events are configured.

## 7. Security

Never upload a service-account key to ChatGPT, Claude, GitHub, email, or a shared drive. Keep the key outside the project folder. `.gitignore` excludes `.env`, JSON keys and report outputs, but still check `git status` before committing.
