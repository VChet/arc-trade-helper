import { request } from "./request.ts";
import type {
  MetaForgeItem,
  MetaForgeItemsResponse,
  MetaForgeLiveTradesResponse,
  MetaForgeTradersResponse
} from "@/types/api";

const API_BASE = "https://metaforge.app/api/arc-raiders";
const ENDPOINTS = {
  items: `${API_BASE}/items`,
  traders: `${API_BASE}/traders`
};

export async function fetchItems(itemIds: readonly string[]) {
  return await Promise.all(itemIds.map((id) => request<MetaForgeItemsResponse>(ENDPOINTS.items, { id })));
}

export async function fetchNomadTrader() {
  const response = await request<MetaForgeTradersResponse>(ENDPOINTS.traders);
  if (!("ermal" in response)) throw new Error("Invalid response from MetaForge API: missing 'ermal' property");
  return response.ermal;
}

// With proxy
const PROXY_ENDPOINTS = {
  liveBatchTrades: "/api/metaforge/trade/stats/live-batch"
};
export async function fetchLiveTrades(itemId: MetaForgeItem["id"]) {
  const response = await request<MetaForgeLiveTradesResponse>(PROXY_ENDPOINTS.liveBatchTrades, {
    item_id: itemId,
    limit: "50",
    trade_type: "seed"
  });
  return response.data;
}
