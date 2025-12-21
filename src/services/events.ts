import { Address, Log, parseEventLogs } from "viem";
import { wsPublicClient } from "./chain.js";
import { vaultAbi } from "../contracts/vault.js";
import { config } from "../config.js";
import { VaultDepositEvent, VaultWithdrawEvent, VaultEventHandler } from "../types.js";

let unwatch: (() => void) | null = null;

export function subscribeToVaultEvents(handlers: VaultEventHandler): () => void {
  console.log(`Subscribing to vault events at ${config.vaultAddress}`);

  unwatch = wsPublicClient.watchContractEvent({
    address: config.vaultAddress,
    abi: vaultAbi,
    onLogs: async (logs) => {
      for (const log of logs) {
        await handleLog(log, handlers);
      }
    },
    onError: (error) => {
      console.error("WebSocket error:", error);
      reconnect(handlers);
    },
  });

  return () => {
    if (unwatch) {
      unwatch();
      unwatch = null;
    }
  };
}

async function handleLog(log: Log, handlers: VaultEventHandler) {
  const parsed = parseEventLogs({
    abi: vaultAbi,
    logs: [log],
  });

  for (const event of parsed) {
    if (event.eventName === "Deposit" && handlers.onDeposit) {
      const args = event.args as {
        user: Address;
        onBehalf: Address;
        assets: bigint;
        shares: bigint;
      };
      const depositEvent: VaultDepositEvent = {
        user: args.user,
        onBehalf: args.onBehalf,
        assets: args.assets,
        shares: args.shares,
        blockNumber: log.blockNumber ?? 0n,
        transactionHash: log.transactionHash ?? "0x",
      };
      console.log(
        `Deposit detected: ${args.assets} assets from ${args.user}`
      );
      await handlers.onDeposit(depositEvent);
    }

    if (event.eventName === "Withdraw" && handlers.onWithdraw) {
      const args = event.args as {
        caller: Address;
        receiver: Address;
        onBehalf: Address;
        assets: bigint;
        shares: bigint;
      };
      const withdrawEvent: VaultWithdrawEvent = {
        caller: args.caller,
        receiver: args.receiver,
        onBehalf: args.onBehalf,
        assets: args.assets,
        shares: args.shares,
        blockNumber: log.blockNumber ?? 0n,
        transactionHash: log.transactionHash ?? "0x",
      };
      console.log(
        `Withdraw detected: ${args.assets} assets to ${args.receiver}`
      );
      await handlers.onWithdraw(withdrawEvent);
    }
  }
}

function reconnect(handlers: VaultEventHandler) {
  console.log("Attempting to reconnect WebSocket in 5s...");
  setTimeout(() => {
    if (unwatch) {
      unwatch();
    }
    subscribeToVaultEvents(handlers);
  }, 5000);
}
