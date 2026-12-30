<p align="center">
  <img src="../docs/assets/hero-animated.svg" alt="Web3 Research MCP - deep research for crypto from a locally run server. Searches and data requests go to external providers; research data is stored locally." width="100%" />
</p>

<p align="center">
  <strong>Star us&nbsp;❤️&nbsp;→</strong>&nbsp;&nbsp;
  <a href="https://github.com/aaronjmars/web3-research-mcp/stargazers"><img src="../docs/assets/btn-star.svg" alt="Star Web3 Research MCP on GitHub" height="34" align="absmiddle"></a>&nbsp;&nbsp;
  <a href="https://www.npmjs.com/package/web3-research-mcp"><img src="../docs/assets/btn-npm.svg" alt="web3-research-mcp on npm" height="34" align="absmiddle"></a>&nbsp;&nbsp;
  <a href="https://x.com/aaronjmars"><img src="../docs/assets/btn-x.svg" alt="@aaronjmars on X" height="34" align="absmiddle"></a>
</p>

<p align="center">
  <strong>Deep crypto research from a locally run MCP server.</strong><br>
  Searches and data requests go to their external providers, and page-fetch tools contact the supplied URLs. Research state and saved resources are stored locally; public sources need no API key.
</p>

<div align="center">

[![stars](https://img.shields.io/github/stars/aaronjmars/web3-research-mcp?style=flat-square&label=stars&color=F4EFE1&labelColor=0d0c0a&logo=github&logoColor=F4EFE1)](https://github.com/aaronjmars/web3-research-mcp/stargazers)
[![forks](https://img.shields.io/github/forks/aaronjmars/web3-research-mcp?style=flat-square&label=forks&color=F4EFE1&labelColor=0d0c0a&logo=github&logoColor=F4EFE1)](https://github.com/aaronjmars/web3-research-mcp/network/members)
[![npm](https://img.shields.io/npm/v/web3-research-mcp?style=flat-square&label=npm&color=F4EFE1&labelColor=0d0c0a&logo=npm&logoColor=F4EFE1)](https://www.npmjs.com/package/web3-research-mcp)
[![license](https://img.shields.io/badge/license-MIT-F4EFE1?style=flat-square&labelColor=0d0c0a)](../LICENSE)

</div>
## 🚀 Preview

![Preview](https://i.imgur.com/b9WfMSk.png)
![Preview2](https://i.imgur.com/qjqvwmr.png)

## 🧠 Features

- **Comprehensive Research**: Gather detailed information about any cryptocurrency token
- **Multi-Source Analysis**: Research across multiple sources including CoinGecko, CoinMarketCap, DeFiLlama, and more
- **Structured Reporting**: Generate detailed reports covering technical fundamentals, market data, social sentiment, and more
- **Resource Management**: Automatically stores search results and content for reference
- **Status Tracking**: Track research progress through different stages and sections

## 📋 Requirements

- Node.js 22 or higher

## 🔧 Installation & Setup

### Run with npx

The server is published on npm, so any MCP client can start it with npx. No install step or API key is needed:

```bash
npx -y web3-research-mcp@latest
```

Client-specific setup is below.

## 🔌 Using with Claude Desktop

Edit your Claude Desktop config file

- Windows: %APPDATA%\Claude\claude_desktop_config.json
- macOS: ~/Library/Application Support/Claude/claude_desktop_config.json

Add this to your Claude Desktop configuration file:

```json
{
  "mcpServers": {
    "web3-research-mcp": {
      "command": "npx",
      "args": ["-y", "web3-research-mcp@latest"]
    }
  }
}
```

Then restart Claude Desktop

## 🔌 Using with Claude Code

```bash
claude mcp add web3-research-mcp -- npx -y web3-research-mcp@latest
```

## 🔌 Using with Cursor

Go to: Settings -> Cursor Settings -> MCP -> Add new global MCP server
Paste this into your Cursor ~/.cursor/mcp.json file. See Cursor MCP docs for more info.

```json
{
  "mcpServers": {
    "web3-research-mcp": {
      "command": "npx",
      "args": ["-y", "web3-research-mcp@latest"]
    }
  }
}
```

Then restart Cursor

## 🧩 Run from source

```bash
git clone https://github.com/aaronjmars/web3-research-mcp.git
cd web3-research-mcp
npm ci
npm run build
npm start   # MCP server over stdio
```

To point a client at your local build, use `"command": "node"` with `"args": ["/path/to/web3-research-mcp/dist/server.js"]`.

## ⚙️ Configuration

No API key is needed. One optional env var:

- `COINGECKO_API_KEY`: CoinGecko Pro key. When unset, the free public API is used.

## 🛠️ Tools

### create-research-plan

Creates a structured research plan for a token.

Parameters:
- tokenName: Full name of the token
- tokenTicker: Ticker symbol of the token

### search

Performs a web search and returns the results.

Parameters:
- query: Search query
- searchType: Type of search (web, news, images, videos)

### research-with-keywords

Searches for a token with specific keywords and saves the results.

Parameters:
- tokenName: Name of the token
- tokenTicker: Ticker symbol
- keywords: Array of keywords to search for

### update-status

Updates the status of a research section.

Parameters:
- section: Section name to update (e.g., 'projectInfo', 'technicalFundamentals')
- status: New status for the section (planned, in_progress, completed)

### fetch-content

Fetches content from a URL and saves it as a resource. Only public http(s)
URLs are fetched: hosts that resolve to loopback, private, link-local (such as
cloud metadata) or other reserved addresses are refused, and each redirect is
checked the same way (up to 5 hops).

Parameters:
- url: URL to fetch content from
- format: Output format (text, html, markdown, json)

### list-resources

Lists all available resources that have been saved.

### search-source

Searches for information about a token from a specific source.

Parameters:
- tokenName: Name of the token
- tokenTicker: Ticker symbol
- source: Source to search (e.g., 'CoinGecko', 'DeFiLlama', 'News')

### research-source

Searches a specific source for a token and saves the top result's page content
as a markdown resource.

Parameters:
- tokenName: Name of the token
- tokenTicker: Ticker symbol of the token
- source: Source to research (e.g., 'IQ Wiki', 'CoinMarketCap')

### coingecko-data

Fetches live market data directly from the CoinGecko public API: price, market cap, 24h/7d/30d changes, ATH/ATL, circulating supply, contract addresses across chains, and social/dev links. Bypasses the 403 issues of HTML scraping.

Parameters:
- tokenName: Full name of the token (e.g., 'Bitcoin')
- tokenTicker: Ticker symbol (e.g., 'BTC')

No API key required. Uses the free public tier (~30 req/min).

Optional: set `COINGECKO_API_KEY` in the environment to use a CoinGecko Pro API key. When set, requests are sent to `https://pro-api.coingecko.com/api/v3` with the `x-cg-pro-api-key` header. Requests time out after 15s.

### coingecko-search

Searches CoinGecko's coin index and returns candidate matches with their CoinGecko IDs. Useful when the ticker is ambiguous (e.g., multiple tokens with the same symbol).

Parameters:
- query: Search query: name, ticker, or contract address

### coingecko-tickers

Fetches active exchange listings for a token from CoinGecko: which CEXs/DEXs trade the pair, per-venue 24h USD volume, last price, bid-ask spread, trust score, and trade URL. Sorted by 24h USD volume desc; anomalies and stale prints are filtered out. Bypasses HTML scraping for the "where does this token actually trade" question.

Parameters:
- tokenName: Full name of the token (e.g., 'Bitcoin')
- tokenTicker: Ticker symbol (e.g., 'BTC')
- limit: How many top venues to return (default 15, max 50)

No API key required. Uses the free public tier. Requests time out after 15s.

### defillama-data

Fetches protocol data directly from the DeFiLlama public API: total TVL, ATH TVL with date, 30/90/365-day TVL change vs current, market cap (when available, since DeFiLlama omits it for many protocols), per-chain TVL breakdown, fees (24h/7d/30d/all-time), token addresses, fundraising rounds, and links. Bypasses HTML scraping for the most common DeFi-protocol lookup.

Parameters:
- tokenName: Full protocol/token name (e.g., 'Uniswap')
- tokenTicker: Ticker symbol (e.g., 'UNI')

No API key required. Uses the free public API. Requests time out after 15s. The protocol index is cached for 5 minutes per process to avoid hammering `/protocols` on every call.

### defillama-search

Searches DeFiLlama's protocol index and returns candidate matches with their slugs, TVL, and category. Useful when the ticker is ambiguous (e.g., multiple protocols with similar names).

Parameters:
- query: Search query: protocol name, ticker, or slug

### hyperliquid-markets

Lists or searches public Hyperliquid perpetual, HIP-3 and spot markets using the [@siebly/hyperliquid-api SDK](https://docs.siebly.com/hyperliquid/). Includes prices, trading volume, funding and open interest.

Parameters:
- marketType: perp (default) or spot
- query: Optional market or token name filter
- dex: Optional HIP-3 perpetual DEX name; omit for the default DEX
- sort: volume (default), openInterest, funding or change
- limit: Number of results (default 20, max 100)
- network: mainnet (default) or testnet

No API key required. Requests time out after 15s.

### hyperliquid-market-detail

Returns a Hyperliquid market's order book, spread, depth, recent trades and candles, plus funding history for perpetual markets.

Parameters:
- coin: Exact market identifier returned by hyperliquid-markets, such as BTC
- marketType: perp (default) or spot
- interval: Candle interval, from 1m to 1w (default 1h)
- limit: Maximum candles, trades and funding entries to return (default 20, max 100)
- fundingDays: Days of perpetual funding history (default 3, max 20)
- network: mainnet (default) or testnet

No API key required. Requests time out after 15s.

### hyperliquid-account

Returns public spot balances and perpetual positions for a Hyperliquid wallet, together with recent fills, deposits, withdrawals and transfers.

Parameters:
- address: Public wallet address. Never provide a private key.
- dex: Optional HIP-3 perpetual DEX name
- days: Days of ledger history (default 7, max 30)
- limit: Maximum recent fills and ledger entries to return (default 20, max 100)
- network: mainnet (default) or testnet

No API key required. These tools are read-only. Requests time out after 15s.

## 📝 Prompts

### token-research

Initiates comprehensive research on a cryptocurrency token.

Parameters:
- tokenName: Full name of the cryptocurrency token
- tokenTicker: Ticker symbol of the token (e.g., BTC, ETH)

## 🧠 How It Works

1. When research begins, a structured plan is created covering all aspects of the token
2. The server performs searches across multiple sources for information
3. Search results are stored as resources that can be referenced
4. The research progresses through different sections, with status tracking
5. A comprehensive report is generated covering all aspects of the token

## ⚠️ Limitations

- Some websites block web scraping, so direct content fetching may fail with 403 errors
- Relies on search results which may not always be comprehensive
- Rate limits may apply to search operations

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

Built by [Aaron Elijah Mars](https://aaronjmars.com), founder of Aeon and MiroShark · [@aaronjmars](https://github.com/aaronjmars)
