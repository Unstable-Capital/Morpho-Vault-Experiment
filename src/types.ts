import { Address } from "viem";

export interface AdapterState {
  address: Address;
  assets: bigint;
  assetsUsd: number;
  type: string;
}

export interface VaultState {
  address: Address;
  totalAssets: bigint;
  totalAssetsUsd: number;
  idleAssets: bigint;
  adapters: AdapterState[];
  timestamp: number;
}

export interface MarketState {
  marketId: string;
  utilization: number;
  supplyApy: number;
  borrowApy: number;
  totalSupplyAssets: bigint;
  totalBorrowAssets: bigint;
  lastUpdated: number;
}

export interface MarketStateChange {
  marketId: string;
  previous: MarketState;
  current: MarketState;
  apyDelta: number;
  utilizationDelta: number;
}

export interface AllocationAction {
  adapter: Address;
  amount: bigint;
}

export interface RebalanceDecision {
  allocations: AllocationAction[];
  deallocations: AllocationAction[];
}

export interface Strategy {
  shouldRebalance(
    vaultState: VaultState,
    marketStates: Map<string, MarketState>
  ): boolean;

  computeRebalance(
    vaultState: VaultState,
    marketStates: Map<string, MarketState>
  ): RebalanceDecision;
}

export interface VaultDepositEvent {
  user: Address;
  onBehalf: Address;
  assets: bigint;
  shares: bigint;
  blockNumber: bigint;
  transactionHash: `0x${string}`;
}

export interface VaultWithdrawEvent {
  caller: Address;
  receiver: Address;
  onBehalf: Address;
  assets: bigint;
  shares: bigint;
  blockNumber: bigint;
  transactionHash: `0x${string}`;
}

export type VaultEventHandler = {
  onDeposit?: (event: VaultDepositEvent) => void | Promise<void>;
  onWithdraw?: (event: VaultWithdrawEvent) => void | Promise<void>;
};

export type MarketChangeHandler = (changes: MarketStateChange[]) => void | Promise<void>;
