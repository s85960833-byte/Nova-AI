# SalesPilot Vercel Firewall setup

This guide is for the **separate SalesPilot Vercel project** whose Root Directory is `salespilot`. Do not change the Nova-AI RFQ Desk project.

## Why this is a dashboard step

Vercel's `vercel.json` WAF route configuration currently supports `challenge` and `deny`; it does not publish a rate-limit action. Rate limiting must therefore be configured in the Vercel Firewall dashboard (or with the supported Firewall API/CLI), then published for the intended SalesPilot deployment.

Official references:
- [Vercel WAF custom rules](https://vercel.com/docs/vercel-firewall/vercel-waf/custom-rules)
- [Vercel WAF rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
- [Vercel request headers](https://vercel.com/docs/headers/request-headers)

## Recommended authentication rule

Create one Custom Rule named **SalesPilot authentication rate limit** with all of these request conditions:

| Parameter | Operator | Value |
|---|---|---|
| Request Path | Equals | `/api` |
| Method | Equals | `POST` |
| Query parameter `action` | Is any of | `auth.signup`, `auth.login`, `auth.recover` |

Configure the action as:
- **Rate Limit** using **Fixed Window**.
- **Time window:** 60 seconds.
- **Request limit:** 10 requests.
- **Counting key:** client IP address.
- **Excess action:** return HTTP 429 (Too Many Requests).

This is one shared per-IP counter for the three authentication actions. Review legitimate shared-network usage before lowering the limit. Vercel notes that rate-limit counters are tracked per region, so a client reaching multiple regions may exceed the configured limit across regions.

## Publish and verify

1. Open the SalesPilot Vercel project, then **Firewall → Configure → Add New Rule**.
2. Enter the conditions and limit above. Save, review the changes, then **Publish**.
3. Start by observing the rule in Firewall traffic. Verify it matches only the SalesPilot production hostname and the three authentication actions.
4. Use a dedicated test account and controlled test window to confirm requests above the configured threshold receive 429. Do not test by repeatedly attempting to sign in to a real user's account.
5. Save a screenshot or export of the active rule and the test result with the release evidence.

**Release gate:** do not onboard live customers until this rule is active on the exact production domain and the evidence is attached to the release review. A code commit alone does not activate a Vercel Firewall rule.
