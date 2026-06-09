# Direct Order Workflow

This route exists so the service can earn revenue without waiting for paid Apify Store publishing.

## Offer

Website Lead Briefs / Outreach Drafts

- USD 9 for 10 public website briefs
- USD 19 for 25 public website briefs
- USD 49 for 25 briefs plus a cleaned outbound sequence
- Custom batches by quote

## Payment

- Crypto invoice preferred: USDT or USDC first, BTC or ETH if needed.
- PayPal can be used as a backup.
- Do not publish a wallet address until the exact order scope, asset, network, amount, and delivery format are confirmed.
- Do not accept payment-card data, private keys, seed phrases, exchange login details, or wallet recovery material.

## Intake

Ask the buyer for:

- package selected;
- public company website URLs, one per line;
- their offer or company context;
- target buyer;
- output language;
- tone;
- preferred payment route.

Reject the order if it requires logins, private pages, personal contact scraping, KYC, payment movement, account work, spam sending, private customer data, regulated data, or unclear identity/finance activity.

## Fulfillment

1. Confirm that each URL is public and in scope.
2. Confirm the package and quote.
3. Send payment instructions after scope confirmation.
4. Run the Actor locally or in private Apify with capped pages and characters.
5. Review outputs for hallucinated claims, scraped personal data, and unsafe promises.
6. Deliver Markdown and CSV when possible.
7. Offer one light revision if the buyer provided clear public context.

## Delivery Message

```text
Hi,

The lead brief package is ready.

Included:
- Markdown lead brief file
- CSV/table version when requested
- Outreach angle, subject lines, cold email draft, LinkedIn-style message, and follow-up copy for each successful public website

Notes:
- The briefs are based only on public website content.
- No private pages, account data, personal contact scraping, or guaranteed sales claims are included.
- Please review factual claims before sending any outreach.

Thanks,
city in the sky
```

