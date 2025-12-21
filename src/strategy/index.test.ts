import { describe, it, expect } from "vitest";
import { customStrategy } from "./index.js";
import { VaultState, MarketState, AdapterState } from "../types.js";
import { Address } from "viem";

// ============================================
// Test Helpers - Create mock data easily
// ============================================

const MOCK_VAULT_ADDRESS = "0x1234567890123456789012345678901234567890" as Address;
const MOCK_ADAPTER_ADDRESS = "0xABCDEF1234567890ABCDEF1234567890ABCDEF12" as Address;

function mockAdapter(overrides: Partial<AdapterState> = {}): AdapterState {
  return {
    address: MOCK_ADAPTER_ADDRESS,
    assets: 500000n,
    assetsUsd: 500000,
    type: "MorphoMarketV1Adapter",
    ...overrides,
  };
}

function mockVaultState(overrides: Partial<VaultState> = {}): VaultState {
  return {
    address: MOCK_VAULT_ADDRESS,
    totalAssets: 1000000n,
    totalAssetsUsd: 1000000,
    idleAssets: 100000n,
    adapters: [mockAdapter()],
    timestamp: Date.now(),
    ...overrides,
  };
}

function mockMarketState(
  marketId: string,
  overrides: Partial<MarketState> = {}
): MarketState {
  return {
    marketId,
    utilization: 0.8,
    supplyApy: 0.05, // 5%
    borrowApy: 0.08, // 8%
    totalSupplyAssets: 10000000n,
    totalBorrowAssets: 8000000n,
    lastUpdated: Date.now(),
    ...overrides,
  };
}

function createMarketMap(markets: MarketState[]): Map<string, MarketState> {
  const map = new Map();
  for (const m of markets) {
    map.set(m.marketId, m);
  }
  return map;
}

// ============================================
// Tests
// ============================================

describe("Strategy: shouldRebalance", () => {
  it("should return false by default (scaffold implementation)", () => {
    const vault = mockVaultState();
    const markets = createMarketMap([mockMarketState("market-1")]);

    const result = customStrategy.shouldRebalance(vault, markets);

    // Default scaffold returns false
    expect(result).toBe(false);
  });

  it("should receive correct vault state data", () => {
    const vault = mockVaultState({
      totalAssets: 5000000n,
      idleAssets: 1000000n, // 20% idle
      adapters: [
        mockAdapter({ assets: 2000000n }),
        mockAdapter({
          address: "0x9999999999999999999999999999999999999999" as Address,
          assets: 2000000n
        }),
      ],
    });
    const markets = createMarketMap([]);

    // This just verifies the data flows through correctly
    // Your real implementation will use this data
    customStrategy.shouldRebalance(vault, markets);

    expect(vault.totalAssets).toBe(5000000n);
    expect(vault.idleAssets).toBe(1000000n);
    expect(vault.adapters.length).toBe(2);
  });

  it("should receive market state data", () => {
    const vault = mockVaultState();
    const markets = createMarketMap([
      mockMarketState("market-1", { supplyApy: 0.03 }),
      mockMarketState("market-2", { supplyApy: 0.07 }),
      mockMarketState("market-3", { supplyApy: 0.05 }),
    ]);

    customStrategy.shouldRebalance(vault, markets);

    expect(markets.size).toBe(3);
    expect(markets.get("market-2")?.supplyApy).toBe(0.07);
  });
});

describe("Strategy: computeRebalance", () => {
  it("should return empty actions by default (scaffold implementation)", () => {
    const vault = mockVaultState();
    const markets = createMarketMap([mockMarketState("market-1")]);

    const decision = customStrategy.computeRebalance(vault, markets);

    expect(decision.allocations).toEqual([]);
    expect(decision.deallocations).toEqual([]);
  });

  it("should return valid RebalanceDecision structure", () => {
    const vault = mockVaultState();
    const markets = createMarketMap([]);

    const decision = customStrategy.computeRebalance(vault, markets);

    expect(decision).toHaveProperty("allocations");
    expect(decision).toHaveProperty("deallocations");
    expect(Array.isArray(decision.allocations)).toBe(true);
    expect(Array.isArray(decision.deallocations)).toBe(true);
  });
});

// ============================================
// Example tests for when you implement your strategy
// Uncomment and modify these as you build your logic
// ============================================

/*
describe("Strategy: Custom Implementation", () => {
  it("should rebalance when idle exceeds 10% of total", () => {
    const vault = mockVaultState({
      totalAssets: 1000000n,
      idleAssets: 150000n, // 15% idle
    });
    const markets = createMarketMap([]);

    const result = customStrategy.shouldRebalance(vault, markets);

    expect(result).toBe(true);
  });

  it("should NOT rebalance when idle is below threshold", () => {
    const vault = mockVaultState({
      totalAssets: 1000000n,
      idleAssets: 50000n, // 5% idle
    });
    const markets = createMarketMap([]);

    const result = customStrategy.shouldRebalance(vault, markets);

    expect(result).toBe(false);
  });

  it("should allocate to highest APY adapter", () => {
    const highApyAdapter = "0xHighAPY0000000000000000000000000000000000" as Address;
    const lowApyAdapter = "0xLowAPY00000000000000000000000000000000000" as Address;

    const vault = mockVaultState({
      idleAssets: 100000n,
      adapters: [
        mockAdapter({ address: lowApyAdapter, assets: 400000n }),
        mockAdapter({ address: highApyAdapter, assets: 400000n }),
      ],
    });

    const markets = createMarketMap([
      mockMarketState("low-market", { supplyApy: 0.03 }),
      mockMarketState("high-market", { supplyApy: 0.08 }),
    ]);

    const decision = customStrategy.computeRebalance(vault, markets);

    expect(decision.allocations.length).toBe(1);
    expect(decision.allocations[0].adapter).toBe(highApyAdapter);
    expect(decision.allocations[0].amount).toBe(100000n);
  });
});
*/
