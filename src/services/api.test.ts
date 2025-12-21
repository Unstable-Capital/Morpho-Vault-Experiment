import { describe, it, expect } from "vitest";
import { GraphQLClient, gql } from "graphql-request";

/**
 * API Integration Tests
 *
 * These tests hit the real Morpho GraphQL API directly,
 * without requiring the full app config.
 *
 * Run with: npm test
 */

const MORPHO_API_URL = "https://api.morpho.org/graphql";
const CHAIN_ID = 8453; // Base

const client = new GraphQLClient(MORPHO_API_URL);

const GET_MARKETS = gql`
  query GetMarkets($chainId: Int!) {
    markets(
      where: { chainId_in: [$chainId] }
      first: 10
      orderBy: SupplyAssetsUsd
      orderDirection: Desc
    ) {
      items {
        uniqueKey
        state {
          utilization
          supplyApy
          borrowApy
        }
      }
    }
  }
`;

interface MarketsResponse {
  markets: {
    items: Array<{
      uniqueKey: string;
      state: {
        utilization: number;
        supplyApy: number;
        borrowApy: number;
      };
    }>;
  };
}

describe("Morpho API Client", () => {
  it("should fetch market states from Morpho API", async () => {
    const response = await client.request<MarketsResponse>(GET_MARKETS, {
      chainId: CHAIN_ID,
    });

    const markets = response.markets.items;

    // Should return some markets
    expect(markets.length).toBeGreaterThan(0);

    // Check structure of first market
    const firstMarket = markets[0];
    expect(firstMarket).toHaveProperty("uniqueKey");
    expect(firstMarket.state).toHaveProperty("supplyApy");
    expect(firstMarket.state).toHaveProperty("borrowApy");
    expect(firstMarket.state).toHaveProperty("utilization");

    // APY should be a number (can be very high with incentives)
    expect(firstMarket.state.supplyApy).toBeTypeOf("number");
    expect(firstMarket.state.supplyApy).toBeGreaterThanOrEqual(0);

    // Utilization should be 0-1
    expect(firstMarket.state.utilization).toBeGreaterThanOrEqual(0);
    expect(firstMarket.state.utilization).toBeLessThanOrEqual(1);

    console.log(`Fetched ${markets.length} markets from Base`);
    console.log(`Top market APY: ${(firstMarket.state.supplyApy * 100).toFixed(2)}%`);
  });
});
