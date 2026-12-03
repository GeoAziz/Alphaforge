# AlphaForge API Keys & Data Setup Guide

Welcome! This guide explains which credentials AlphaForge needs, where to get
them, and exactly where to put them. You do **not** need every key listed here:
set up only the services you plan to use.

## First: keep credentials safe

- Copy `backend/.env.example` to `backend/.env` and put backend secrets in that
  local file. Do not put backend secrets in frontend files such as `.env.local`
  or variables prefixed with `NEXT_PUBLIC_`.
- Never paste a real key into source code, a ticket, chat, screenshot, or commit.
  Keep `.env` out of Git.
- Treat secret keys, service-role keys, passwords, and webhook secrets like
  passwords. A public/client key is not the same as a private server key.
- Start with provider test or sandbox mode wherever it is available. For
  exchange keys, disable withdrawals and allow-list your server IP if the
  exchange supports it.
- If a key is exposed, revoke it at the provider and create a replacement.

## Quick start: what do I actually need?

| What you want to run | Credentials to set |
| --- | --- |
| Public Binance crypto prices and candles | No Binance key needed |
| Stock market data through Polygon | `POLYGON_IO_API_KEY` |
| Legacy Alpha Vantage-backed features | `ALPHA_VANTAGE_API_KEY` |
| Database-backed backend | `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`; production also needs `DATABASE_URL` and `SUPABASE_ANON_KEY` |
| AI signal/chat features | The key for the selected AI provider |
| Payments and subscriptions | Stripe secret key, webhook secret, and product Price IDs |
| Place exchange orders | Exchange API key + secret; keep live trading disabled until testnet checks pass |

## Set up the backend environment file

From the repository root, copy the template:

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` and replace only the placeholders for services you use.
Keep the variable names exactly as shown in the sections below. Restart the
backend after changing environment variables.

## Market data providers

### Binance: public prices do not require a key

AlphaForge's current Binance market-data adapter requests public ticker and
candlestick endpoints, and its WebSocket connects to public market streams.
Those features do not need `BINANCE_API_KEY` or `BINANCE_SECRET_KEY`.

You only need Binance credentials to access private account data or submit
orders. See [Exchange keys for trading](#exchange-keys-for-trading) before
creating them. Creating credentials does not enable live trading by itself.

### Polygon: stocks and other supported markets

1. Create an account at [Polygon.io](https://polygon.io/).
2. In your account dashboard, find the API key shown for your subscription.
3. Add it to the backend environment file:

   ```dotenv
   POLYGON_IO_API_KEY=your_polygon_api_key
   ENABLE_POLYGON=true
   ```

Check Polygon's current plan and market-data terms: exchange coverage,
real-time access, and request limits depend on the plan.

### Alpha Vantage: legacy/other integrations

1. Request an API key from [Alpha Vantage](https://www.alphavantage.co/support/#api-key).
2. Add it to the backend environment file:

   ```dotenv
   ALPHA_VANTAGE_API_KEY=your_alpha_vantage_api_key
   ```

The `demo` value in the template is not a production key. Availability and
request limits depend on Alpha Vantage's current plan.

### CoinGecko: current adapter works without a key

The current CoinGecko data-source adapter calls public endpoints without
authentication. You can use those calls without a CoinGecko API key.
`COINGECKO_API_KEY` is present in backend configuration, but the current
adapter does not send it with requests; adding a value there will not change
the adapter's authentication or quota. If the integration is updated to use an
authenticated CoinGecko plan, follow that plan's current instructions and
confirm the adapter supports the key before relying on it.

## Database and authentication credentials

### Supabase

1. Create or open your project at [Supabase](https://supabase.com/dashboard).
2. In **Project Settings → API** (or the current **API Keys** page), copy the
   project URL and the keys requested by the app.
3. In **Project Settings → Database**, get the PostgreSQL connection string for
   `DATABASE_URL` when setting up production.
4. Put the values in `backend/.env`:

   ```dotenv
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_KEY=your_server_side_service_role_key
   SUPABASE_ANON_KEY=your_public_anon_or_publishable_key
   DATABASE_URL=postgresql://...
   ```

`SUPABASE_SERVICE_KEY` is a powerful server-side secret. Never expose it to a
browser or mobile app. The anon/publishable key is intended for client use only
when the app's access policies are configured correctly; keep it out of backend
service-role settings.

For local development, follow the template and your local database setup;
production validation additionally requires `DATABASE_URL` and
`SUPABASE_ANON_KEY`.

### Firebase (only if using Firebase-backed features)

In the [Firebase Console](https://console.firebase.google.com/), create or open
the project and find the web app configuration under **Project settings →
General → Your apps**. Set the corresponding values:

```dotenv
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_API_KEY=your_web_api_key
FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id
FIREBASE_ENABLED=true
```

If the backend needs Firebase Admin operations, create a service-account key
only when required, store the JSON file securely outside the repository, and
point `FIREBASE_SERVICE_ACCOUNT_PATH` to it. Never commit that JSON file.

## AI provider keys

Choose the provider you intend to use; you generally do not need all three.
Create a key in the provider's developer console, then set the matching
variable and provider name:

| Provider | Where to create a key | Environment settings |
| --- | --- | --- |
| OpenAI | [OpenAI API keys](https://platform.openai.com/api-keys) | `LLM_PROVIDER=openai` and `OPENAI_API_KEY=...` |
| Anthropic | [Anthropic Console](https://console.anthropic.com/) | `LLM_PROVIDER=anthropic` and `ANTHROPIC_API_KEY=...` |
| Google | [Google AI Studio](https://aistudio.google.com/app/apikey) | `LLM_PROVIDER=google` and `GOOGLE_GENKIT_API_KEY=...` |

Example:

```dotenv
LLM_PROVIDER=openai
OPENAI_API_KEY=your_provider_api_key
FEATURE_AI_SIGNALS=true
```

AI usage may incur provider charges. Set spending limits in the provider
console, and verify the configured model is available to your account.

## Exchange keys for trading

**Only do this if you are deliberately configuring private account access or
order execution.** Public crypto prices do not need these keys. AlphaForge's
template keeps `LIVE_TRADING_ENABLED=false`; keep it false while setting up and
testing.

1. Sign in directly to your exchange's official site or app and open its API
   management page.
2. Create a key for the intended environment. Use the exchange's testnet or
   sandbox first.
3. Give the key only the permissions the app needs. Do not enable withdrawals.
   If available, restrict it to your server's IP address.
4. Copy the API key and secret when displayed. Some exchanges show the secret
   only once; store it securely.
5. Set the matching variables in `backend/.env`:

| Exchange | Values AlphaForge reads |
| --- | --- |
| Binance | `BINANCE_API_KEY`, `BINANCE_SECRET_KEY`, `BINANCE_TESTNET_ENABLED=true` |
| Bybit | `BYBIT_API_KEY`, `BYBIT_SECRET_KEY`, `BYBIT_TESTNET_ENABLED=true` |
| OKX | `OKX_API_KEY`, `OKX_SECRET_KEY`, `OKX_PASSPHRASE`, `OKX_TESTNET_ENABLED=true` |
| Kraken | `KRAKEN_API_KEY`, `KRAKEN_PRIVATE_KEY`, `KRAKEN_TESTNET_ENABLED=true` |
| MEXC | `MEXC_API_KEY`, `MEXC_SECRET_KEY`, `MEXC_TESTNET_ENABLED=true` |
| Gate.io | `GATEIO_API_KEY`, `GATEIO_SECRET_KEY`, `GATEIO_PASSPHRASE`, `GATEIO_TESTNET_ENABLED=true` |

The exchange sandbox and permissions vary by account and region. Confirm the
exchange key is for the same environment AlphaForge is configured to use.
Before enabling any live execution, verify the selected exchange, order size
limits, user authorization, and complete order flow in a controlled test.

## Payments and webhooks

### Stripe (subscriptions and marketplace payments)

1. Create/open a [Stripe account](https://dashboard.stripe.com/).
2. Use **test mode** first. Get the secret API key from **Developers → API
   keys**.
3. Create the recurring subscription products/prices used by the app, then copy
   each Price ID (it begins with `price_`).
4. Create a webhook endpoint for the app's configured Stripe webhook route.
   Reveal/copy its signing secret (it begins with `whsec_`).
5. Set the values in `backend/.env`:

   ```dotenv
   STRIPE_API_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   STRIPE_PRICE_BASIC=price_...
   STRIPE_PRICE_PRO=price_...
   STRIPE_PRICE_VIP=price_...
   ```

Use the corresponding live-mode values only after the test-mode flow is
verified. Never mix a test API key with a live webhook secret (or vice versa).

### TradingView webhook (optional)

If accepting TradingView alerts, configure a long, unique shared secret in
`TRADINGVIEW_WEBHOOK_SECRET`. If using signed/HMAC alerts, also set
`TRADINGVIEW_WEBHOOK_HMAC_SECRET`. Generate these locally rather than reusing a
password or an exchange key. The value configured in TradingView must match the
backend's value.

## Other optional integrations

These are only needed when the corresponding feature is enabled:

| Service | Where to get the credential | Environment variable(s) |
| --- | --- | --- |
| SendGrid email | [SendGrid](https://sendgrid.com/) dashboard → API Keys | `SENDGRID_API_KEY` |
| Twilio SMS | [Twilio Console](https://console.twilio.com/) | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` |
| Telegram notifications | Create a bot with [BotFather](https://telegram.me/BotFather) | `TELEGRAM_BOT_TOKEN` |
| Discord notifications | Create a webhook in the target Discord channel's integrations settings | `DISCORD_WEBHOOK_URL` |
| PostHog analytics | [PostHog](https://app.posthog.com/) project settings | `POSTHOG_API_KEY`, and `POSTHOG_PROJECT_ID` if required |
| Sentry error reporting | [Sentry](https://sentry.io/) project settings | `SENTRY_DSN` |
| CoinAPI / Kaiko data validation | Provider account dashboard | `COINAPI_KEY`, `KAIKO_API_KEY` |

Provider names, available plans, permissions, and dashboard locations can
change. Prefer each provider's current official dashboard and documentation.

## Check your setup

1. Start the backend and check its startup logs for missing or invalid
   configuration.
2. Test the specific feature you configured (for example, fetch a public
   Binance ticker, request a Polygon stock quote, or make a Stripe test-mode
   checkout).
3. If a request fails, check that the variable name is exact, the backend was
   restarted, the key belongs to the right account/environment, and the
   provider account has the required access.
4. Never troubleshoot by printing secrets to logs or returning them from an API.

When sharing an error for help, redact key values, database URLs, webhook
secrets, and account identifiers.
