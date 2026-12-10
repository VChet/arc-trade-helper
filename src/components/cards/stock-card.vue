<template>
  <item-card
    :id="data.id"
    class="stock-card"
    :icon="data.icon"
    :title="data.name"
    :rarity="data.rarity"
    :class="{ unavailable: !quantity }"
    :link="item.itemId === SEEDS_ID ? undefined : 'market'"
  >
    <div class="market-field">
      <icon-packages title="quantity in stock" />
      <input
        v-model="quantity"
        :name="`quantity-${item.itemId}`"
        type="number"
        min="0"
        :max="item.itemId === SEEDS_ID ? 30_000 : 300"
        step="1"
      >
    </div>
    <div v-if="item.itemId !== SEEDS_ID" class="market-field">
      <icon-seedling title="market price" />
      <input
        v-model="price"
        :name="`price-${item.itemId}`"
        type="number"
        min="0"
        max="500"
        step="1"
        :class="{ highlight }"
      >
    </div>
    <div
      v-if="recommendedPrice.price && recommendedPrice.metrics"
      class="recommended-price"
      :class="`confidence-${recommendedPrice.confidence}`"
      :title="recommendedPriceTooltip"
    >
      <icon-chart-histogram />
      {{ recommendedPrice.price }}
    </div>
  </item-card>
</template>
<script setup lang="ts">
import { computed, ref, type HTMLAttributes } from "vue";
import { useEventListener, watchDebounced } from "@vueuse/core";
import { IconChartHistogram, IconPackages, IconSeedling } from "@tabler/icons-vue";
import { SEEDS_ID } from "@/constants/items";
import { getItemData } from "@/helpers/data";
import { formatHoursAndMinutes, formatNumber } from "@/helpers/format";
import { calculateRecommendedPrice, TRADE_CONFIG, type RecommendedPrice } from "@/helpers/recommended-price";
import { fetchLiveTrades } from "@/services/meta-forge";
import type { StockEntry } from "@/types/item";
import ItemCard from "./item-card.vue";

interface Props {
  item: StockEntry
}
interface Emits {
  quantity: [quantity: StockEntry["quantity"]]
  price: [price: StockEntry["price"]]
}
const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const data = getItemData(props.item.itemId);

const quantity = ref<StockEntry["quantity"]>(props.item.quantity);
const price = ref<StockEntry["price"]>(props.item.price);
const recommendedPrice = ref<RecommendedPrice>({ price: null, metrics: null, confidence: "low" });
const recommendedPriceTooltip = computed<HTMLAttributes["title"]>(() => {
  const { metrics } = recommendedPrice.value;
  if (!metrics) return undefined;
  const lines = [
    `Trades: ${metrics.tradeCount}`,
    `Batch trades (${TRADE_CONFIG.batchQuantity}+): ${metrics.batchTradeCount}`,
    `Latest trade: ${formatHoursAndMinutes(metrics.latestTrade)} ago`
  ];
  if (metrics.minPrice !== metrics.maxPrice) {
    lines.push(`Spread: ${formatNumber(metrics.minPrice)} ⇄ ${formatNumber(metrics.maxPrice)}`);
  }
  return lines.join("\n");
});
const highlight = computed<boolean>(() => {
  if (!price.value || !recommendedPrice.value.price) return false;
  const isTooLow = price.value < recommendedPrice.value.price / 2;
  const isTooHigh = price.value > recommendedPrice.value.price * 2;
  return isTooLow || isTooHigh;
}
);
watchDebounced(quantity, (value) => emit("quantity", value!), { debounce: 500 });
watchDebounced(price, (value) => emit("price", value), { debounce: 500 });

async function updateRecommendedPrice() {
  if (props.item.itemId === SEEDS_ID) return;
  const trades = await fetchLiveTrades(props.item.itemId);
  recommendedPrice.value = calculateRecommendedPrice(trades);
  if (recommendedPrice.value.price && !price.value) price.value = recommendedPrice.value.price;
}

useEventListener(window, "sync-prices", () => {
  if (recommendedPrice.value.price) price.value = recommendedPrice.value.price;
});
useEventListener(window, "fetch-prices", updateRecommendedPrice);
</script>
<style>
.stock-card {
  &.unavailable:not(:focus-within, :hover) {
    opacity: 0.5;
  }
  .market-field {
    padding: 0 0 0 0.5rem;
  }
  .highlight {
    color: #ffd43b;
  }
  .recommended-price {
    &.confidence-low {
      color: #ff6b6b;
    }
    &.confidence-medium {
      color: #ffd43b;
    }
    &.confidence-high {
      color: #51cf66;
    }
  }
  input {
    text-align: center;
    border: none;
  }
}
</style>
