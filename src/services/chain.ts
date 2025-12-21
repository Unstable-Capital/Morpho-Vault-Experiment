import {
  createPublicClient,
  createWalletClient,
  http,
  webSocket,
  PublicClient,
  WalletClient,
  Chain,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import { config } from "../config.js";

const chain: Chain = base;

export const publicClient: PublicClient = createPublicClient({
  chain,
  transport: http(config.rpcUrl),
});

export const wsPublicClient: PublicClient = createPublicClient({
  chain,
  transport: webSocket(config.wsUrl),
});

const account = privateKeyToAccount(config.allocatorPrivateKey);

export const walletClient: WalletClient = createWalletClient({
  account,
  chain,
  transport: http(config.rpcUrl),
});

export const allocatorAddress = account.address;

export async function getBlockNumber(): Promise<bigint> {
  return publicClient.getBlockNumber();
}

export async function waitForTransaction(hash: `0x${string}`) {
  return publicClient.waitForTransactionReceipt({ hash });
}
