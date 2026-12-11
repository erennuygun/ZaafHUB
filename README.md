# ZaafHUB

**An OWASP-mapped security training storefront.**

Browse Northstar Supply, add products to a cart, manage a shipping address and place a simulated order. Follow the service activity behind those flows to identify security findings and choose the controls that address them.

![Northstar Supply storefront](docs/images/storefront.jpg)

[View the mobile-sized storefront](docs/images/storefront-mobile.jpg).

ZaafHUB has **60 interactive case reviews**. The default storefront and activity screens keep the finding names hidden while you investigate. The optional study catalog shows every title and OWASP reference. Cases use synthetic review records and regression criteria. Shopping and checkout run locally with demo data.

## Run locally

Requires Node.js 24 or later and npm.

```sh
npm ci
npm run build
npm start
```

Open [http://127.0.0.1:8790](http://127.0.0.1:8790). For hot reload, run `npm run dev` and open [http://127.0.0.1:5175](http://127.0.0.1:5175).

![The cart](docs/images/cart.jpg)

## Investigate a case

1. Browse the shop, cart, orders or account page and follow its activity link. You can also browse all areas from **Service activity**.
2. Open a record from its **Activity** tab. Read the evidence and choose the most appropriate control.
3. A correct choice records the finding and unlocks the regression check. The **Scoreboard** records progress across web and mobile.

![Progress scoreboard](docs/images/scoreboard.jpg)

[Storefront vulnerability write-ups](docs/guides/vulnerability-writeups.md) covers how to find and complete the 18 requested Web and API cases, with before and after screenshots.

| Track  | Cases | Reference                                                                                   | Illustrated guide                     |
| ------ | ----: | ------------------------------------------------------------------------------------------- | ------------------------------------- |
| Web    |    20 | [OWASP Top 10:2025](https://top10.owasp.org/2025/)                                          | [Web and API](docs/guides/web-api.md) |
| API    |    12 | [OWASP API Security Top 10:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) | [Web and API](docs/guides/web-api.md) |
| Mobile |    20 | [OWASP MASVS](https://mas.owasp.org/MASVS/)                                                 | [Mobile](docs/guides/mobile.md)       |
| AI     |     8 | [OWASP Top 10 for LLM Applications:2025](https://genai.owasp.org/llm-top-10/)               | [AI](docs/guides/ai.md)               |

The guides reveal the findings. Each includes the product area, a screenshot, the evidence, the recommended control, and a regression check. The class mappings are educational. They are not a compliance claim.

## Mobile client

Start the local server and generate a pairing code from **Mobile client**. Open the Expo client with `npm run mobile:ios` or `npm run mobile:android`. The iOS simulator uses `http://127.0.0.1:8790`. The standard Android emulator uses `http://10.0.2.2:8790`.

The native client presents the 20 mobile cases and writes completed findings to the same SQLite scoreboard. Pairing tokens use Expo SecureStore. For a deliberate private-network test, set `ZAAFHUB_ALLOW_LAN=1` when starting the server. Use the host's private IPv4 address on the device. Browser controls remain available only from the host computer.

## Model connections

![Model connection settings](docs/images/models.jpg)

The optional settings page lists models, saves credentials encrypted on the local machine, and sends a fixed text prompt to check access. Case exercises work offline and do not send their evidence to a provider.

- OpenAI GPT and Codex-capable model IDs use [OpenAI Responses](https://developers.openai.com/api/docs/quickstart).
- Claude, including Opus where available to the API key, uses [Anthropic Messages](https://platform.claude.com/docs/en/api/messages).
- Gemini uses [GenerateContent](https://aistudio.google.com/api-reference/generate-content).
- DeepSeek uses [Chat Completions](https://api-docs.deepseek.com/).

Use a provider API key with access to the selected model. The sample check can incur normal API usage charges. This integration invokes text-generation APIs. It does not start Codex SDK or Claude Code agent sessions.

## Validate

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run export -w @zaafhub/mobile
npm run docs:screenshots
```

API tests cover all 60 grading paths, one-time device pairing, and the five model connection profiles using simulated provider responses. Browser tests cover shopping, address selection, local order placement, discovering a finding, and viewing the scoreboard. No live provider keys are required.

Local progress and provider credentials are stored under `.data/` and excluded from version control. The storefront stores synthetic cart and address data in browser storage. Product photos were generated for this demo.

The challenge catalog and scoreboard were inspired by [OWASP Juice Shop](https://owasp.org/projects/juice-shop). ZaafHUB is an independent project.
