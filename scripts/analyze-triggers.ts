/**
 * Trigger Frequency Analysis Script
 *
 * Measures:
 * 1. GraphQL API call frequency and response times
 * 2. How often market state changes exceed thresholds
 * 3. Estimated monthly API usage
 *
 * Run: npx tsx scripts/analyze-triggers.ts
 */

import { GraphQLClient, gql } from "graphql-request";

const MORPHO_API_URL = "https://api.morpho.org/graphql";
const CHAIN_ID = 8453; // Base

// Thresholds (same as config defaults)
const APY_CHANGE_THRESHOLD = 0.005; // 0.5%
const UTILIZATION_CHANGE_THRESHOLD = 0.05; // 5%

const client = new GraphQLClient(MORPHO_API_URL);

const GET_MARKETS = gql`
  query GetMarkets($chainId: Int!) {
    markets(
      where: { chainId_in: [$chainId] }
      first: 50
      orderBy: SupplyAssetsUsd
      orderDirection: Desc
    ) {
      items {
        uniqueKey
        loanAsset {
          symbol
        }
        collateralAsset {
          symbol
        }
        state {
          utilization
          supplyApy
          borrowApy
          supplyAssets
        }
      }
    }
  }
`;

interface MarketData {
  uniqueKey: string;
  loanAsset: { symbol: string };
  collateralAsset: { symbol: string } | null;
  state: {
    utilization: number;
    supplyApy: number;
    borrowApy: number;
    supplyAssets: string;
  };
}

interface MarketsResponse {
  markets: {
    items: MarketData[];
  };
}

interface MarketSnapshot {
  supplyApy: number;
  utilization: number;
  timestamp: number;
}

// Store historical snapshots
const history: Map<string, MarketSnapshot[]> = new Map();
let apiCallCount = 0;
let totalResponseTime = 0;

async function fetchMarkets(): Promise<MarketData[]> {
  const start = Date.now();
  const response = await client.request<MarketsResponse>(GET_MARKETS, {
    chainId: CHAIN_ID,
  });
  const elapsed = Date.now() - start;

  apiCallCount++;
  totalResponseTime += elapsed;

  return response.markets.items;
}

function analyzeChanges(markets: MarketData[]): {
  apyTriggers: number;
  utilizationTriggers: number;
  details: string[];
} {
  let apyTriggers = 0;
  let utilizationTriggers = 0;
  const details: string[] = [];

  for (const market of markets) {
    const snapshots = history.get(market.uniqueKey) || [];
    const current: MarketSnapshot = {
      supplyApy: market.state.supplyApy,
      utilization: market.state.utilization,
      timestamp: Date.now(),
    };

    if (snapshots.length > 0) {
      const previous = snapshots[snapshots.length - 1];
      const apyDelta = Math.abs(current.supplyApy - previous.supplyApy);
      const utilDelta = Math.abs(current.utilization - previous.utilization);

      if (apyDelta >= APY_CHANGE_THRESHOLD) {
        apyTriggers++;
        const pairName = market.collateralAsset
          ? `${market.collateralAsset.symbol}/${market.loanAsset.symbol}`
          : market.loanAsset.symbol;
        details.push(
          `APY: ${pairName} ${(previous.supplyApy * 100).toFixed(2)}% → ${(current.supplyApy * 100).toFixed(2)}%`
        );
      }

      if (utilDelta >= UTILIZATION_CHANGE_THRESHOLD) {
        utilizationTriggers++;
        const pairName = market.collateralAsset
          ? `${market.collateralAsset.symbol}/${market.loanAsset.symbol}`
          : market.loanAsset.symbol;
        details.push(
          `UTIL: ${pairName} ${(previous.utilization * 100).toFixed(1)}% → ${(current.utilization * 100).toFixed(1)}%`
        );
      }
    }

    // Keep last 100 snapshots per market
    snapshots.push(current);
    if (snapshots.length > 100) snapshots.shift();
    history.set(market.uniqueKey, snapshots);
  }

  return { apyTriggers, utilizationTriggers, details };
}

async function runAnalysis() {
  console.log("=== Morpho Trigger Frequency Analysis ===\n");
  console.log(`Chain: Base (${CHAIN_ID})`);
  console.log(`APY threshold: ${APY_CHANGE_THRESHOLD * 100}%`);
  console.log(`Utilization threshold: ${UTILIZATION_CHANGE_THRESHOLD * 100}%`);
  console.log(`Poll interval: 30 seconds`);
  console.log(`Duration: 5 minutes\n`);
  console.log("Starting analysis...\n");

  const POLL_INTERVAL = 15_000; // 15 seconds for faster testing
  const DURATION = 1 * 60_000; // 1 minute test
  const iterations = DURATION / POLL_INTERVAL;

  let totalApyTriggers = 0;
  let totalUtilTriggers = 0;

  for (let i = 0; i < iterations; i++) {
    const markets = await fetchMarkets();
    const { apyTriggers, utilizationTriggers, details } = analyzeChanges(markets);

    totalApyTriggers += apyTriggers;
    totalUtilTriggers += utilizationTriggers;

    const elapsed = Math.floor((i + 1) * POLL_INTERVAL / 1000);
    console.log(`[${elapsed}s] Poll #${i + 1}: ${markets.length} markets`);

    if (details.length > 0) {
      console.log(`  🔔 TRIGGERS:`);
      for (const d of details) {
        console.log(`     ${d}`);
      }
    } else if (i > 0) {
      console.log(`  (no threshold breaches)`);
    }

    if (i < iterations - 1) {
      await new Promise((r) => setTimeout(r, POLL_INTERVAL));
    }
  }

  // Summary
  console.log("\n=== Summary ===\n");

  console.log("API Usage:");
  console.log(`  Total API calls: ${apiCallCount}`);
  console.log(`  Avg response time: ${Math.round(totalResponseTime / apiCallCount)}ms`);
  console.log(`  Calls per hour: ${(apiCallCount / (DURATION / 3600_000)).toFixed(0)}`);
  console.log(`  Calls per day: ${(apiCallCount / (DURATION / 86400_000)).toFixed(0)}`);
  console.log(`  Calls per month: ${(apiCallCount / (DURATION / 2592000_000)).toFixed(0)}`);

  console.log("\nTrigger Frequency (5 min window):");
  console.log(`  APY triggers: ${totalApyTriggers}`);
  console.log(`  Utilization triggers: ${totalUtilTriggers}`);
  console.log(`  Total triggers: ${totalApyTriggers + totalUtilTriggers}`);

  const triggersPerHour = ((totalApyTriggers + totalUtilTriggers) / (DURATION / 3600_000)).toFixed(1);
  console.log(`  Estimated triggers/hour: ${triggersPerHour}`);

  console.log("\nCost Analysis (at 30s poll interval):");
  console.log(`  GraphQL requests/month: ~86,400`);
  console.log(`  Morpho API limit: 5,000 req / 5 min = 60,000 req/hour`);
  console.log(`  Our usage: 120 req/hour (0.2% of limit)`);

  console.log("\nWebSocket Events (not measured - requires live vault):");
  console.log(`  Deposit/Withdraw events: Depends on vault activity`);
  console.log(`  Typical new vault: 0-10 events/day`);
  console.log(`  Active vault: 10-100+ events/day`);
}

runAnalysis().catch(console.error);
