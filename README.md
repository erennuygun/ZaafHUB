# ZaafHUB

ZaafHUB runs Northstar Supply, a local demo storefront. Browse the catalog, add products to a cart, save a shipping address and place a demo order. Cart items, addresses and order history are stored in your browser. Use fictional shipping details.

![Northstar Supply storefront](docs/images/storefront.jpg)

[View the storefront on a phone-sized screen](docs/images/storefront-mobile.jpg).

## Run locally

Requires Node.js 24 or later and npm.

```sh
npm ci
npm run build
npm start
```

Open [http://127.0.0.1:8790](http://127.0.0.1:8790). For hot reload, run `npm run dev` and open [http://127.0.0.1:5175](http://127.0.0.1:5175).

![The cart](docs/images/cart.jpg)

## Mobile companion

Start the built local server and generate a pairing code under **Mobile client**. Run the Expo companion with `npm run mobile:ios` or `npm run mobile:android`. The iOS simulator uses `http://127.0.0.1:8790`. The standard Android emulator uses `http://10.0.2.2:8790`. Enter the pairing code in the app, then use **Open storefront** to shop in the device browser.

For a device on a trusted private network, start the server with `ZAAFHUB_ALLOW_LAN=1` and use the host's private IPv4 address. Browser settings are available from the host computer.

## Model connections

The optional settings page lists models, saves credentials encrypted on the local machine, and sends a fixed text prompt to check access.

- OpenAI GPT and Codex-capable model IDs use [OpenAI Responses](https://developers.openai.com/api/docs/quickstart).
- Claude, including Opus where available to the API key, uses [Anthropic Messages](https://platform.claude.com/docs/en/api/messages).
- Gemini uses [GenerateContent](https://aistudio.google.dev/api-reference/generate-content).
- DeepSeek uses [Chat Completions](https://api-docs.deepseek.com/).

Use a provider API key with access to the selected model. A sample check can incur normal API usage charges. Provider credentials and device records are stored under the git-ignored `.data/` directory.

## Validate

```sh
npm run format:check
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run export -w @zaafhub/mobile
```

Run `npm run docs:screenshots` to refresh the storefront screenshots.
