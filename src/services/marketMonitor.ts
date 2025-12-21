import { config } from "../config.js";
import { getMarketStates } from "./api.js";
import { MarketState, MarketStateChange, MarketChangeHandler } from "../types.js";

export class MarketMonitor {
  private cache: Map<string, MarketState> = new Map();
  private interval: ReturnType<typeof setInterval> | null = null;
  private handlers: MarketChangeHandler[] = [];
  private marketIds: string[] | undefined;

  constructor(marketIds?: string[]) {
    this.marketIds = marketIds;
  }

  onSignificantChange(handler: MarketChangeHandler): void {
    this.handlers.push(handler);
  }

  async start(): Promise<void> {
    console.log(
      `Starting market monitor (poll every ${config.marketPollIntervalMs}ms)`
    );

    // Initial fetch
    await this.poll();

    // Start polling
    this.interval = setInterval(() => {
      this.poll().catch((err) => {
        console.error("Market poll error:", err);
      });
    }, config.marketPollIntervalMs);
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    console.log("Market monitor stopped");
  }

  getCache(): Map<string, MarketState> {
    return new Map(this.cache);
  }

  private async poll(): Promise<void> {
    const currentStates = await getMarketStates(this.marketIds);
    const changes: MarketStateChange[] = [];

    for (const [marketId, current] of currentStates) {
      const previous = this.cache.get(marketId);

      if (previous) {
        const apyDelta = Math.abs(current.supplyApy - previous.supplyApy);
        const utilizationDelta = Math.abs(
          current.utilization - previous.utilization
        );

        const isSignificant =
          apyDelta >= config.apyChangeThreshold ||
          utilizationDelta >= config.utilizationChangeThreshold;

        if (isSignificant) {
          changes.push({
            marketId,
            previous,
            current,
            apyDelta,
            utilizationDelta,
          });
        }
      }

      this.cache.set(marketId, current);
    }

    if (changes.length > 0) {
      console.log(`Detected ${changes.length} significant market changes`);
      for (const change of changes) {
        console.log(
          `  ${change.marketId}: APY ${(change.previous.supplyApy * 100).toFixed(2)}% -> ${(change.current.supplyApy * 100).toFixed(2)}%`
        );
      }

      for (const handler of this.handlers) {
        try {
          await handler(changes);
        } catch (err) {
          console.error("Market change handler error:", err);
        }
      }
    }
  }
}
