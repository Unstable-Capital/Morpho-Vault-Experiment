import { config } from "./config.js";
import { allocatorAddress, waitForTransaction } from "./services/chain.js";
import { getVaultState } from "./services/api.js";
import { subscribeToVaultEvents } from "./services/events.js";
import { MarketMonitor } from "./services/marketMonitor.js";
import { allocateToAdapter, deallocateFromAdapter } from "./contracts/vault.js";
import { customStrategy } from "./strategy/index.js";
import { VaultState, RebalanceDecision } from "./types.js";

let isRebalancing = false;
let marketMonitor: MarketMonitor;

async function executeRebalance(decision: RebalanceDecision): Promise<void> {
  console.log("Executing rebalance...");

  // Execute deallocations first (free up assets)
  for (const { adapter, amount } of decision.deallocations) {
    try {
      console.log(`Deallocating ${amount} from ${adapter}`);
      const hash = await deallocateFromAdapter(adapter, amount);
      await waitForTransaction(hash);
      console.log(`Deallocate confirmed: ${hash}`);
    } catch (err) {
      console.error(`Deallocate failed for ${adapter}:`, err);
    }
  }

  // Execute allocations
  for (const { adapter, amount } of decision.allocations) {
    try {
      console.log(`Allocating ${amount} to ${adapter}`);
      const hash = await allocateToAdapter(adapter, amount);
      await waitForTransaction(hash);
      console.log(`Allocate confirmed: ${hash}`);
    } catch (err) {
      console.error(`Allocate failed for ${adapter}:`, err);
    }
  }

  console.log("Rebalance complete");
}

async function checkAndRebalance(trigger: string): Promise<void> {
  if (isRebalancing) {
    console.log("Rebalance already in progress, skipping");
    return;
  }

  console.log(`\n--- Rebalance check triggered by: ${trigger} ---`);

  try {
    isRebalancing = true;

    // Fetch current state
    const vaultState = await getVaultState(config.vaultAddress);
    if (!vaultState) {
      console.error("Failed to fetch vault state");
      return;
    }

    const marketStates = marketMonitor.getCache();

    // Check if rebalancing is needed
    if (!customStrategy.shouldRebalance(vaultState, marketStates)) {
      console.log("Strategy: No rebalance needed");
      return;
    }

    // Compute rebalance actions
    const decision = customStrategy.computeRebalance(vaultState, marketStates);

    if (
      decision.allocations.length === 0 &&
      decision.deallocations.length === 0
    ) {
      console.log("Strategy: No actions to execute");
      return;
    }

    // Execute
    await executeRebalance(decision);
  } catch (err) {
    console.error("Rebalance check error:", err);
  } finally {
    isRebalancing = false;
  }
}

async function main() {
  console.log("=== Morpho Vault Allocator Bot ===");
  console.log(`Vault: ${config.vaultAddress}`);
  console.log(`Allocator: ${allocatorAddress}`);
  console.log(`Chain ID: ${config.chainId}`);
  console.log("");

  // Initialize market monitor
  marketMonitor = new MarketMonitor();
  marketMonitor.onSignificantChange(async (changes) => {
    const marketIds = changes.map((c) => c.marketId).join(", ");
    await checkAndRebalance(`market change: ${marketIds}`);
  });

  // Start market monitoring
  await marketMonitor.start();

  // Subscribe to vault events
  const unsubscribe = subscribeToVaultEvents({
    onDeposit: async (event) => {
      await checkAndRebalance(`deposit: ${event.assets} assets`);
    },
    onWithdraw: async (event) => {
      await checkAndRebalance(`withdraw: ${event.assets} assets`);
    },
  });

  // Backup interval check
  const backupInterval = setInterval(async () => {
    await checkAndRebalance("interval");
  }, config.rebalanceIntervalMs);

  // Initial check
  await checkAndRebalance("startup");

  // Graceful shutdown
  process.on("SIGINT", () => {
    console.log("\nShutting down...");
    unsubscribe();
    marketMonitor.stop();
    clearInterval(backupInterval);
    process.exit(0);
  });

  process.on("SIGTERM", () => {
    console.log("\nShutting down...");
    unsubscribe();
    marketMonitor.stop();
    clearInterval(backupInterval);
    process.exit(0);
  });

  console.log("\nBot is running. Press Ctrl+C to stop.");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
