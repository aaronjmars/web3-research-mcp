import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import ResearchStorage from "../storage/researchStorage.js";
import { registerResearchTools } from "./researchTools.js";
import { registerCoinGeckoTools } from "./coinGeckoTool.js";
import { registerDeFiLlamaTools } from "./defiLlamaTool.js";
import { registerHyperliquidTools } from "./hyperliquidTool.js";

export function registerAllTools(
  server: McpServer,
  storage: ResearchStorage
): void {
  registerResearchTools(server, storage);
  registerCoinGeckoTools(server, storage);
  registerDeFiLlamaTools(server, storage);
  registerHyperliquidTools(server, storage);
}
