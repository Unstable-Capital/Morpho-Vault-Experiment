import { Strategy, VaultState, MarketState, RebalanceDecision } from "../types.js";

/**
 * Custom Strategy Implementation
 *
 * This is a scaffold for your rebalancing strategy.
 * Implement your own logic in the methods below.
 *
 * Available data:
 * - vaultState: Current vault state (adapters, allocations, idle assets)
 * - marketStates: Current market states (APY, utilization, etc.)
 *
 * Return values:
 * - shouldRebalance(): true if rebalancing is needed
 * - computeRebalance(): list of allocations and deallocations to execute
 */
export const customStrategy: Strategy = {
  shouldRebalance(
    vaultState: VaultState,
    marketStates: Map<string, MarketState>
  ): boolean {
    // TODO: Implement your rebalancing trigger logic
    //
    // Example conditions to consider:
    // - Idle assets exceed threshold (new deposits waiting)
    // - APY differential between adapters exceeds threshold
    // - Allocation drifted from target percentages
    // - Time since last rebalance exceeds threshold
    //
    // Example:
    // const idleThreshold = vaultState.totalAssets / 10n; // 10%
    // if (vaultState.idleAssets > idleThreshold) {
    //   return true;
    // }

    console.log("Strategy: shouldRebalance() called");
    console.log(`  Total assets: ${vaultState.totalAssets}`);
    console.log(`  Idle assets: ${vaultState.idleAssets}`);
    console.log(`  Adapters: ${vaultState.adapters.length}`);
    console.log(`  Markets tracked: ${marketStates.size}`);

    return false;
  },

  computeRebalance(
    vaultState: VaultState,
    marketStates: Map<string, MarketState>
  ): RebalanceDecision {
    // TODO: Implement your allocation logic
    //
    // Example strategies:
    // - APY chasing: move to highest APY adapter
    // - Target allocation: rebalance to fixed percentages
    // - Risk-adjusted: weight by APY / volatility
    // - Liquidity-aware: prefer pools with better liquidity
    //
    // Example:
    // const allocations = [];
    // const deallocations = [];
    //
    // // Move idle to highest APY adapter
    // if (vaultState.idleAssets > 0n) {
    //   const bestAdapter = findBestAdapter(vaultState.adapters, marketStates);
    //   allocations.push({
    //     adapter: bestAdapter.address,
    //     amount: vaultState.idleAssets,
    //   });
    // }
    //
    // return { allocations, deallocations };

    console.log("Strategy: computeRebalance() called");

    return {
      allocations: [],
      deallocations: [],
    };
  },
};

// Helper function example (implement as needed)
// function findBestAdapter(
//   adapters: AdapterState[],
//   marketStates: Map<string, MarketState>
// ): AdapterState {
//   // Find adapter with highest APY
//   // You'll need to map adapters to their target markets
//   return adapters[0];
// }
