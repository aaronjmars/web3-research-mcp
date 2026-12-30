import { randomUUID } from "crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  RestClient,
  type GetCandlesRequest,
  type PerpAssetContext,
  type SpotAssetContext,
} from "@siebly/hyperliquid-api";
import { z } from "zod";
import ResearchStorage from "../storage/researchStorage.js";

const HOUR = 60 * 60 * 1000;
const intervals = {
  "1m": 60_000,
  "5m": 300_000,
  "15m": 900_000,
  "1h": HOUR,
  "4h": 4 * HOUR,
  "1d": 24 * HOUR,
  "1w": 168 * HOUR,
} satisfies Record<string, number>;

const network = z
  .enum(["mainnet", "testnet"])
  .default("mainnet")
  .describe("Hyperliquid network to query. Defaults to mainnet.");
const dex = z
  .string()
  .regex(/^[a-zA-Z0-9_-]*$/)
  .max(64)
  .default("")
  .describe("HIP-3 perpetual DEX name. Omit or leave empty for the default DEX.");
const coin = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9:_@/#.-]+$/)
  .describe("Exact Hyperliquid market identifier, such as BTC, a HIP-3 market xyz:XYZ100, or a spot identifier @107 returned by hyperliquid-markets.");
const limit = z
  .number()
  .int()
  .min(1)
  .max(100)
  .default(20)
  .describe("Maximum number of results to return (1 to 100). Defaults to 20.");

function change(current: string, previous: string): number | null {
  const c = Number(current);
  const p = Number(previous);
  if (!Number.isFinite(c) || !Number.isFinite(p) || p === 0) return null;
  return ((c - p) / p) * 100;
}

function context(c: PerpAssetContext | SpotAssetContext) {
  return {
    markPrice: c.markPx,
    midPrice: c.midPx,
    previousDayPrice: c.prevDayPx,
    change24hPercent: change(c.markPx, c.prevDayPx),
    volume24hUsd: c.dayNtlVlm,
  };
}

type Sortable = { coin: string; name?: string; volume24hUsd: string };

function newest<T extends { time: number }>(rows: T[], count: number): T[] {
  return [...rows].sort((a, b) => b.time - a.time).slice(0, count);
}

export function registerHyperliquidTools(
  server: McpServer,
  storage: ResearchStorage
): void {
  const clients = new Map<"mainnet" | "testnet", RestClient>();
  function client(n: "mainnet" | "testnet"): RestClient {
    let c = clients.get(n);
    if (!c) {
      c = new RestClient({ testnet: n === "testnet" }, { timeout: 15_000 });
      clients.set(n, c);
    }
    return c;
  }

  async function respond(tool: string, n: "mainnet" | "testnet", load: (c: RestClient) => Promise<unknown>) {
    try {
      const data = await load(client(n));
      const fetchedAt = new Date().toISOString();
      const content = JSON.stringify({ source: "Hyperliquid", network: n, fetchedAt, data }, null, 2);
      const resourceId = "hyperliquid_" + randomUUID();
      storage.addToSection("resources", {
        [resourceId]: {
          format: "json",
          content,
          title: "Hyperliquid: " + tool,
          source: "Hyperliquid",
          fetchedAt,
        },
      });
      return {
        content: [
          { type: "text" as const, text: content },
          { type: "text" as const, text: "Saved as research://resource/" + resourceId },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: "Hyperliquid request failed: " + (error instanceof Error ? error.message : String(error)),
          },
        ],
      };
    }
  }

  const annotations = {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true,
  };

  server.registerTool(
    "hyperliquid-markets",
    {
      description: "List or search Hyperliquid perpetual, HIP-3 or spot markets, with prices, 24-hour volume, funding and open interest. No API key required. Available HIP-3 DEX names are included for perpetual queries.",
      inputSchema: {
        network,
        marketType: z.enum(["perp", "spot"]).default("perp").describe("Market type: perpetual or spot."),
        dex,
        query: z.string().max(64).default("").describe("Optional case-insensitive market or token name filter, such as BTC or HYPE."),
        sort: z.enum(["volume", "openInterest", "funding", "change"]).default("volume").describe("Sort by 24-hour volume, perpetual open interest in USD, absolute perpetual funding rate, or absolute 24-hour price change."),
        limit,
      },
      annotations,
    },
    async (args) => respond("markets", args.network, async (c) => {
      const q = args.query.trim().toLowerCase();
      const matches = (row: Sortable) =>
        !q || row.coin.toLowerCase().includes(q) || (row.name ?? "").toLowerCase().includes(q);
      if (args.marketType === "spot") {
        if (args.dex) throw new Error("dex applies only to perpetual markets.");
        if (args.sort === "funding" || args.sort === "openInterest") {
          throw new Error("Sorting by funding or open interest requires marketType perp.");
        }
        const [meta, contexts] = await c.getSpotAssetContexts();
        const tokens = new Map(meta.tokens.map((t) => [t.index, t]));
        const byCoin = new Map(contexts.map((item) => [item.coin, item]));
        const rows = meta.universe.flatMap((pair) => {
          const item = byCoin.get(pair.name);
          if (!item) return [];
          return [{
            coin: pair.name,
            name: tokens.get(pair.tokens[0])?.name + "/" + tokens.get(pair.tokens[1])?.name,
            ...context(item),
            circulatingSupply: item.circulatingSupply,
            totalSupply: item.totalSupply,
          }];
        }).filter(matches);
        rows.sort((a, b) => args.sort === "change"
          ? Math.abs(b.change24hPercent ?? 0) - Math.abs(a.change24hPercent ?? 0)
          : Number(b.volume24hUsd) - Number(a.volume24hUsd));
        return { totalMatches: rows.length, markets: rows.slice(0, args.limit) };
      }

      const [[meta, contexts], dexes] = await Promise.all([
        c.getPerpAssetContexts(args.dex ? { dex: args.dex } : {}),
        c.getPerpDexs(),
      ]);
      const availableDexes = dexes.flatMap((d) => d ? [{ name: d.name, fullName: d.fullName }] : []);
      if (args.dex && !availableDexes.some((d) => d.name === args.dex)) {
        throw new Error("Unknown perpetual DEX. Omit dex to list the available DEXes.");
      }
      const rows = meta.universe.flatMap((asset, i) => {
        const item = contexts[i];
        if (!item || asset.isDelisted) return [];
        return [{
          coin: asset.name,
          ...context(item),
          oraclePrice: item.oraclePx,
          hourlyFundingRate: item.funding,
          openInterest: item.openInterest,
          openInterestUsd: Number(item.openInterest) * Number(item.markPx),
          maxLeverage: asset.maxLeverage,
        }];
      }).filter(matches);
      rows.sort((a, b) => {
        switch (args.sort) {
          case "openInterest": return b.openInterestUsd - a.openInterestUsd;
          case "funding": return Math.abs(Number(b.hourlyFundingRate)) - Math.abs(Number(a.hourlyFundingRate));
          case "change": return Math.abs(b.change24hPercent ?? 0) - Math.abs(a.change24hPercent ?? 0);
          default: return Number(b.volume24hUsd) - Number(a.volume24hUsd);
        }
      });
      return {
        dex: args.dex || "default",
        availableHip3Dexes: availableDexes,
        fundingUnit: "Hourly funding rates are fractions, so 0.0001 equals 0.01%.",
        totalMatches: rows.length,
        markets: rows.slice(0, args.limit),
      };
    })
  );

  server.registerTool(
    "hyperliquid-market-detail",
    {
      description: "Get a Hyperliquid market's order book, spread, depth, recent trades and candles. For perpetual markets, also return funding history. No API key required.",
      inputSchema: {
        network,
        coin,
        marketType: z.enum(["perp", "spot"]).default("perp").describe("Market type: perpetual or spot. Funding history is returned only for perpetual markets."),
        interval: z.enum(["1m", "5m", "15m", "1h", "4h", "1d", "1w"]).default("1h").describe("Candle interval."),
        limit,
        fundingDays: z.number().int().min(1).max(20).default(3).describe("Days of hourly funding history for perpetual markets (1 to 20, at most 500 hourly entries)."),
      },
      annotations,
    },
    async (args) => respond("market detail", args.network, async (c) => {
      const endTime = Date.now();
      const request: GetCandlesRequest = {
        coin: args.coin,
        interval: args.interval,
        startTime: endTime - intervals[args.interval] * args.limit,
        endTime,
      };
      const [book, trades, candles, funding] = await Promise.all([
        c.getOrderBook({ coin: args.coin }),
        c.getRecentTrades({ coin: args.coin }),
        c.getCandles(request),
        args.marketType === "perp"
          ? c.getFundingHistory({ coin: args.coin, startTime: endTime - args.fundingDays * 24 * HOUR, endTime })
          : Promise.resolve([]),
      ]);
      const [bids, asks] = book.levels;
      const bid = bids[0] ? Number(bids[0].px) : null;
      const ask = asks[0] ? Number(asks[0].px) : null;
      const depth = (levels: typeof bids) => levels.reduce((sum, l) => sum + Number(l.px) * Number(l.sz), 0);
      const mid = bid !== null && ask !== null ? (bid + ask) / 2 : null;
      const rates = funding.map((f) => Number(f.fundingRate));
      return {
        coin: args.coin,
        orderBook: {
          time: new Date(book.time).toISOString(),
          bids: bids.slice(0, Math.min(args.limit, 20)),
          asks: asks.slice(0, Math.min(args.limit, 20)),
          spread: bid !== null && ask !== null ? Number((ask - bid).toPrecision(12)) : null,
          spreadBps: bid !== null && ask !== null && mid ? ((ask - bid) / mid) * 10_000 : null,
          returnedBookBidNotional: depth(bids),
          returnedBookAskNotional: depth(asks),
        },
        candles: candles.slice(-args.limit).map((k) => ({
          time: new Date(k.t).toISOString(),
          open: k.o,
          high: k.h,
          low: k.l,
          close: k.c,
          volume: k.v,
          trades: k.n,
        })),
        recentTrades: newest(trades, args.limit),
        ...(args.marketType === "perp" ? {
          funding: {
            days: args.fundingDays,
            entries: funding.length,
            sumHourlyRates: rates.reduce((sum, r) => sum + r, 0),
            averageHourlyRate: rates.length ? rates.reduce((sum, r) => sum + r, 0) / rates.length : null,
            recent: newest(funding, args.limit),
          },
        } : {}),
      };
    })
  );

  server.registerTool(
    "hyperliquid-account",
    {
      description: "Research a public Hyperliquid wallet: spot balances, perpetual positions, recent fills and deposits, withdrawals and transfers. Use only a public wallet address. No API key required.",
      inputSchema: {
        network,
        address: z.string().regex(/^0x[a-fA-F0-9]{40}$/).describe("Public Hyperliquid wallet address (0x followed by 40 hexadecimal characters). Never provide a private key."),
        dex,
        days: z.number().int().min(1).max(30).default(7).describe("Days of ledger history to query (1 to 30)."),
        limit,
      },
      annotations,
    },
    async (args) => respond("account", args.network, async (c) => {
      const user = args.address;
      const endTime = Date.now();
      const account = args.dex ? { user, dex: args.dex } : { user };
      const [perp, spot, fills, ledger] = await Promise.all([
        c.getPerpAccountSummary(account),
        c.getSpotBalances({ user }),
        c.getUserFills({ user }),
        c.getUserNonFundingLedgerUpdates({ user, startTime: endTime - args.days * 24 * HOUR, endTime }),
      ]);
      const orderedLedger = [...ledger].sort((a, b) => b.time - a.time);
      return {
        address: user,
        dex: args.dex || "default",
        perpetual: {
          time: new Date(perp.time).toISOString(),
          margin: perp.marginSummary,
          withdrawable: perp.withdrawable,
          positions: perp.assetPositions.map(({ position }) => position),
        },
        spotBalances: spot.balances.filter((b) => Number(b.total) !== 0),
        fillsReturnedByApi: fills.length,
        recentFills: newest(fills, args.limit).map((f) => ({
          time: new Date(f.time).toISOString(),
          coin: f.coin,
          side: f.side === "B" ? "buy" : "sell",
          direction: f.dir,
          price: f.px,
          size: f.sz,
          closedPnl: f.closedPnl,
          hash: f.hash,
        })),
        ledger: {
          days: args.days,
          entriesReturnedByApi: ledger.length,
          truncated: orderedLedger.length > args.limit || ledger.length >= 500,
          recent: orderedLedger.slice(0, args.limit).map((entry) => ({
            time: new Date(entry.time).toISOString(),
            hash: entry.hash,
            delta: entry.delta,
          })),
        },
      };
    })
  );
}
