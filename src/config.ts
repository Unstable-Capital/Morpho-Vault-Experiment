import { config as dotenvConfig } from "dotenv";
import { Address } from "viem";

dotenvConfig();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalEnv(name: string, defaultValue: string): string {
  return process.env[name] ?? defaultValue;
}

export const config = {
  // Network
  rpcUrl: requireEnv("RPC_URL"),
  wsUrl: requireEnv("WS_URL"),
  chainId: parseInt(optionalEnv("CHAIN_ID", "8453")),

  // Allocator wallet
  allocatorPrivateKey: requireEnv("ALLOCATOR_PRIVATE_KEY") as `0x${string}`,

  // Vault
  vaultAddress: requireEnv("VAULT_ADDRESS") as Address,

  // Market monitoring
  morphoApiUrl: optionalEnv("MORPHO_API_URL", "https://api.morpho.org/graphql"),
  marketPollIntervalMs: parseInt(optionalEnv("MARKET_POLL_INTERVAL_MS", "30000")),
  apyChangeThreshold: parseFloat(optionalEnv("APY_CHANGE_THRESHOLD", "0.005")),
  utilizationChangeThreshold: parseFloat(optionalEnv("UTILIZATION_CHANGE_THRESHOLD", "0.05")),

  // Optional
  logLevel: optionalEnv("LOG_LEVEL", "info"),
  rebalanceIntervalMs: parseInt(optionalEnv("REBALANCE_INTERVAL_MS", "300000")),
} as const;

export type Config = typeof config;
