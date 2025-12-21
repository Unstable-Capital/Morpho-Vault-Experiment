import { GraphQLClient, gql } from "graphql-request";
import { Address } from "viem";
import { config } from "../config.js";
import { VaultState, AdapterState, MarketState } from "../types.js";

const client = new GraphQLClient(config.morphoApiUrl);

interface VaultV2Response {
  vaultV2ByAddress: {
    address: string;
    totalAssets: string;
    totalAssetsUsd: number;
    adapters: {
      items: Array<{
        address: string;
        assets: string;
        assetsUsd: number;
        type: string;
      }>;
    };
  } | null;
}

interface MarketsResponse {
  markets: {
    items: Array<{
      uniqueKey: string;
      state: {
        utilization: number;
        supplyApy: number;
        borrowApy: number;
        totalSupplyAssets: string;
        totalBorrowAssets: string;
      };
    }>;
  };
}

const GET_VAULT_STATE = gql`
  query GetVaultState($address: String!, $chainId: Int!) {
    vaultV2ByAddress(address: $address, chainId: $chainId) {
      address
      totalAssets
      totalAssetsUsd
      adapters {
        items {
          address
          assets
          assetsUsd
          type
        }
      }
    }
  }
`;

const GET_MARKET_STATES = gql`
  query GetMarketStates($chainId: Int!, $marketIds: [String!]) {
    markets(
      where: { chainId_in: [$chainId], uniqueKey_in: $marketIds }
      first: 100
    ) {
      items {
        uniqueKey
        state {
          utilization
          supplyApy
          borrowApy
          totalSupplyAssets
          totalBorrowAssets
        }
      }
    }
  }
`;

const GET_ALL_MARKETS = gql`
  query GetAllMarkets($chainId: Int!) {
    markets(
      where: { chainId_in: [$chainId] }
      first: 100
      orderBy: SupplyAssetsUsd
      orderDirection: Desc
    ) {
      items {
        uniqueKey
        state {
          utilization
          supplyApy
          borrowApy
          totalSupplyAssets
          totalBorrowAssets
        }
      }
    }
  }
`;

export async function getVaultState(vaultAddress: Address): Promise<VaultState | null> {
  const response = await client.request<VaultV2Response>(GET_VAULT_STATE, {
    address: vaultAddress.toLowerCase(),
    chainId: config.chainId,
  });

  if (!response.vaultV2ByAddress) {
    return null;
  }

  const vault = response.vaultV2ByAddress;
  const adapters: AdapterState[] = vault.adapters.items.map((a) => ({
    address: a.address as Address,
    assets: BigInt(a.assets),
    assetsUsd: a.assetsUsd,
    type: a.type,
  }));

  const totalAdapterAssets = adapters.reduce(
    (sum: bigint, a: AdapterState) => sum + a.assets,
    0n
  );

  return {
    address: vault.address as Address,
    totalAssets: BigInt(vault.totalAssets),
    totalAssetsUsd: vault.totalAssetsUsd,
    idleAssets: BigInt(vault.totalAssets) - totalAdapterAssets,
    adapters,
    timestamp: Date.now(),
  };
}

export async function getMarketStates(
  marketIds?: string[]
): Promise<Map<string, MarketState>> {
  const query = marketIds ? GET_MARKET_STATES : GET_ALL_MARKETS;
  const variables = marketIds
    ? { chainId: config.chainId, marketIds }
    : { chainId: config.chainId };

  const response = await client.request<MarketsResponse>(query, variables);

  const states = new Map<string, MarketState>();
  for (const market of response.markets.items) {
    states.set(market.uniqueKey, {
      marketId: market.uniqueKey,
      utilization: market.state.utilization,
      supplyApy: market.state.supplyApy,
      borrowApy: market.state.borrowApy,
      totalSupplyAssets: BigInt(market.state.totalSupplyAssets),
      totalBorrowAssets: BigInt(market.state.totalBorrowAssets),
      lastUpdated: Date.now(),
    });
  }

  return states;
}
