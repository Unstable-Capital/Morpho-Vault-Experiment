import { Address, getContract } from "viem";
import { publicClient, walletClient } from "../services/chain.js";
import { config } from "../config.js";

export const vaultAbi = [
  // Allocator functions
  {
    name: "allocate",
    type: "function",
    inputs: [
      { name: "adapter", type: "address" },
      { name: "assets", type: "uint256" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "deallocate",
    type: "function",
    inputs: [
      { name: "adapter", type: "address" },
      { name: "assets", type: "uint256" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "setLiquidityAdapterAndData",
    type: "function",
    inputs: [
      { name: "adapter", type: "address" },
      { name: "data", type: "bytes" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "setMaxRate",
    type: "function",
    inputs: [{ name: "maxRate", type: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },

  // View functions
  {
    name: "totalAssets",
    type: "function",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    name: "balanceOf",
    type: "function",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    name: "convertToAssets",
    type: "function",
    inputs: [{ name: "shares", type: "uint256" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    name: "convertToShares",
    type: "function",
    inputs: [{ name: "assets", type: "uint256" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    name: "asset",
    type: "function",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
  },

  // Events
  {
    name: "Deposit",
    type: "event",
    inputs: [
      { name: "user", type: "address", indexed: true },
      { name: "onBehalf", type: "address", indexed: true },
      { name: "assets", type: "uint256", indexed: false },
      { name: "shares", type: "uint256", indexed: false },
    ],
  },
  {
    name: "Withdraw",
    type: "event",
    inputs: [
      { name: "caller", type: "address", indexed: true },
      { name: "receiver", type: "address", indexed: true },
      { name: "onBehalf", type: "address", indexed: true },
      { name: "assets", type: "uint256", indexed: false },
      { name: "shares", type: "uint256", indexed: false },
    ],
  },
  {
    name: "Allocate",
    type: "event",
    inputs: [
      { name: "allocator", type: "address", indexed: true },
      { name: "adapter", type: "address", indexed: true },
      { name: "assets", type: "uint256", indexed: false },
      { name: "ids", type: "bytes32[]", indexed: false },
      { name: "change", type: "int256", indexed: false },
    ],
  },
  {
    name: "Deallocate",
    type: "event",
    inputs: [
      { name: "allocator", type: "address", indexed: true },
      { name: "adapter", type: "address", indexed: true },
      { name: "assets", type: "uint256", indexed: false },
      { name: "ids", type: "bytes32[]", indexed: false },
      { name: "change", type: "int256", indexed: false },
    ],
  },
] as const;

export const vaultContract = getContract({
  address: config.vaultAddress,
  abi: vaultAbi,
  client: { public: publicClient, wallet: walletClient },
});

export async function getTotalAssets(): Promise<bigint> {
  return vaultContract.read.totalAssets();
}

export async function getAssetAddress(): Promise<Address> {
  return vaultContract.read.asset();
}

export async function allocateToAdapter(
  adapter: Address,
  assets: bigint
): Promise<`0x${string}`> {
  const hash = await vaultContract.write.allocate([adapter, assets]);
  console.log(`Allocate tx submitted: ${hash}`);
  return hash;
}

export async function deallocateFromAdapter(
  adapter: Address,
  assets: bigint
): Promise<`0x${string}`> {
  const hash = await vaultContract.write.deallocate([adapter, assets]);
  console.log(`Deallocate tx submitted: ${hash}`);
  return hash;
}
