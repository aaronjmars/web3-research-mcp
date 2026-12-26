import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import ResearchStorage from "../storage/researchStorage.js";

const markets = {
  ethereum: {
    chainId: 1,
    asset: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    pool: "0x87870bca3f3fd6335c3f4ce8392d69350b4fa4e2",
  },
  base: {
    chainId: 8453,
    asset: "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",
    pool: "0xa238dd80c259a72e81d7e4664a9801593f98d1c5",
  },
};

const amount = z.string().regex(/^\d{1,78}$/).transform((raw) => {
  const digits = raw.padStart(7, "0");
  return digits.slice(0, -6) + "." + digits.slice(-6);
});

export function registerReserveTools(server: McpServer, storage: ResearchStorage) {
  server.registerTool("aave-usdc-reserve", {
    description: "Read a block-stamped Aave V3 native USDC reserve via Bitpont. Compare supply APY and available liquidity across networks. Liquidity does not guarantee a withdrawal.",
    inputSchema: {
      network: z.enum(["ethereum", "base"]).describe("Network hosting the Aave V3 USDC reserve"),
    },
  }, async ({ network }) => {
    const source = "https://www.bitpont.com/api/v1/read/aave.reserve?network=" + network;
    const market = markets[network];
    try {
      const response = await fetch(source, {
        signal: AbortSignal.timeout(15000),
        redirect: "error",
      });
      if (!response.ok) throw new Error("Reserve request failed");
      const { data } = z.object({
        resource: z.literal("aave.reserve"),
        state: z.literal("available"),
        freshness: z.literal("observed"),
        data: z.object({
          chainId: z.literal(market.chainId),
          asset: z.string().toLowerCase().pipe(z.literal(market.asset)),
          pool: z.string().toLowerCase().pipe(z.literal(market.pool)),
          decimals: z.literal(6),
          block: z.string().regex(/^0x[0-9a-f]{1,16}$/i),
          blockTimestampMs: z.number().int().positive(),
          liquidity: amount,
          totalSupply: amount,
          apy: z.number().finite().nonnegative(),
          active: z.boolean(),
          paused: z.boolean(),
          frozen: z.boolean(),
        }),
      }).parse(await response.json());
      const age = Date.now() - data.blockTimestampMs;
      if (age < -30000 || age > 300000) throw new Error("Unexpected block time");

      const snapshot = {
        source, network, block: data.block,
        block_time: new Date(data.blockTimestampMs).toISOString(),
        supply_apy_pct: data.apy,
        available_usdc: data.liquidity,
        total_supplied_usdc: data.totalSupply,
        active: data.active, paused: data.paused, frozen: data.frozen,
      };
      storage.addToSection("marketData", { ["aave_usdc_" + network]: snapshot });
      return { content: [{ type: "text", text: JSON.stringify(snapshot, null, 2) }] };
    } catch {
      return {
        isError: true,
        content: [{ type: "text", text: "No recent verified Aave USDC snapshot for " + network + ". Check Bitpont availability and block time." }],
      };
    }
  });
}
