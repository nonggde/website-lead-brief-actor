# Website Lead Brief + Outreach Generator

Built by `city in the sky`.

This Apify Actor turns public company websites into structured lead briefs and personalized outbound drafts. It is designed for sales teams, agencies, founders, and operators who need quick pre-call research without logging into private systems or scraping personal contact data.

## Paid Delivery

Need a reviewed result instead of running the Actor yourself?

- Website lead briefs and outreach drafts: USD 9+ after scope confirmation.
- Main service page: https://nonggde.github.io/city-in-the-sky-services/website-lead-briefs.html
- Manual order guide: https://nonggde.github.io/city-in-the-sky-services/order.html
- Related recurring offer: https://ko-fi.com/a13553776411gmailcom/tiers

Public company websites only. Do not send logins, private dashboards, credentials, customer data, API keys, payment data, wallet secrets, KYC material, or regulated data.

## Source-Available, Not Free Resale

This repository is public for evaluation, platform review, and portfolio proof. It is not free open-source software and it does not grant a commercial reuse license.

See [`LICENSE.md`](LICENSE.md). You may view the code and samples to evaluate the workflow, but you may not copy, host, resell, monetize, or use it commercially without written permission.

The paid product is the managed result:

- capped public website extraction;
- model-backed lead brief generation;
- CSV and Markdown delivery;
- quality review and light revisions;
- custom offer context, tone, and buyer targeting;
- optional private deployment or commercial license.

## What It Generates

- Company summary from public website text
- Likely target customer
- Buying signals
- Pain points and outreach angle
- Subject lines
- Cold email draft
- Optional follow-up email
- LinkedIn-style short message
- Source page metadata

## Input

```json
{
  "startUrls": [{ "url": "https://example.com" }],
  "offerDescription": "We help B2B teams turn public website research into clear lead briefs and personalized outbound drafts.",
  "targetBuyer": "founder or growth lead",
  "tone": "concise",
  "language": "English",
  "maxPagesPerSite": 3,
  "maxCharsPerSite": 14000,
  "includeFollowUp": true
}
```

## Output

Each processed website creates one dataset item with:

- `companyName`
- `whatTheyDo`
- `targetCustomer`
- `buyingSignals`
- `painPoints`
- `recommendedAngle`
- `subjectLines`
- `coldEmail`
- `linkedinMessage`
- `followUpEmail`
- `confidence`
- `sourcePages`

The Actor also writes `RUN.json` and `LEAD_BRIEFS.md` to the key-value store.

## Local Demo

```powershell
npm install
npm run local-demo
```

Dry-run mode is enabled by default. It fetches public pages and shows the output shape without calling a model.

## Model-Backed Run

Set these as Apify secrets or local environment variables. Do not commit them.

```text
DRY_RUN=false
LLM_BASE_URL=https://your-openai-compatible-provider/v1
LLM_API_KEY=your-secret-key
LLM_MODEL=your-model-name
MAX_OUTPUT_TOKENS=1400
```

Compatibility aliases are also supported: `UPSTREAM_BASE_URL`, `UPSTREAM_API_KEY`, and `DEFAULT_MODEL`.

If a provider gives only the root domain, such as `https://xcode.best`, the Actor normalizes it to the standard `/v1` API path.

See [`examples/model-backed-sample.md`](examples/model-backed-sample.md) for a short sample generated from a public page.

## Monetization Fit

This Actor is a practical pay-per-result tool:

- one dataset item per successfully processed website;
- simple pay-per-event setup with Apify's `apify-default-dataset-item`;
- capped public text extraction;
- no account login;
- no private pages;
- no personal contact scraping;
- structured dataset output that can feed CRM or outreach workflows.

Suggested starter pricing:

- Apify Store pay-per-event: USD 0.05-0.20 per generated lead brief after testing cost and quality.
- Manual service: USD 9-29 for 10 public website briefs, delivered as CSV/Markdown.
- Upsell: USD 49-99 for a cleaned lead list plus rewritten outbound sequence.

Operational notes:

- [`DIRECT-ORDERS.md`](DIRECT-ORDERS.md) describes the no-card, crypto-first manual order route.
- [`APIFY-CREATOR-REQUEST.md`](APIFY-CREATOR-REQUEST.md) records the Apify publishing request and next checks.

## Safety Boundaries

- Public websites only.
- No logins, private pages, credentials, customer data, regulated data, or wallet/payment actions.
- Emails and phone-like contact details are redacted from extracted text.
- The model is instructed not to output scraped contact details or invented claims.
- This is not legal, financial, medical, compliance, or security advice.
