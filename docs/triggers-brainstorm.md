# Rebalance Trigger Brainstorm

## Currently Implemented
1. **Vault Deposit** (WebSocket) - New user funds arrived
2. **Vault Withdraw** (WebSocket) - User removed funds
3. **Market State Change** (GraphQL poll) - APY/utilization shifted
4. **Backup Timer** (Interval) - Periodic safety check

## Additional Trigger Ideas

### Market-Level Triggers
| Trigger | Source | Why It Matters |
|---------|--------|----------------|
| Large borrow/repay on target market | WebSocket to Morpho Core | Utilization spike → APY change |
| Liquidation events | WebSocket to Morpho Core | Market stress indicator |
| New market created | GraphQL poll | New allocation opportunity |
| Market cap reached | GraphQL poll | Can't allocate more, find alternatives |
| IRM (Interest Rate Model) change | On-chain event | APY curve changes |

### External Price/Oracle Triggers
| Trigger | Source | Why It Matters |
|---------|--------|----------------|
| Collateral price drop >X% | Chainlink/oracle feed | Risk of liquidations, consider deallocating |
| Stablecoin depeg | Price oracle | Emergency exit from affected markets |
| Gas price spike | RPC `eth_gasPrice` | Delay non-urgent rebalances |
| Gas price drop | RPC `eth_gasPrice` | Good time for batched rebalances |

### Competitor/Ecosystem Triggers
| Trigger | Source | Why It Matters |
|---------|--------|----------------|
| Other vault allocation change | GraphQL poll | They might know something |
| Large whale deposit/withdraw | GraphQL poll | Anticipate APY changes |
| Protocol TVL threshold | GraphQL poll | Market getting crowded |
| Rewards program starts/ends | GraphQL poll or announcement | APY about to change |

### Time-Based Triggers
| Trigger | Source | Why It Matters |
|---------|--------|----------------|
| Epoch/rewards distribution | Timer + on-chain | Claim and compound rewards |
| End of rewards period | Known schedule | APY will drop, reposition early |
| Weekly/monthly rebalance | Timer | Forced periodic optimization |
| Low-activity hours (weekend/night) | Timer | Lower gas, good for maintenance |

### Risk-Based Triggers
| Trigger | Source | Why It Matters |
|---------|--------|----------------|
| Utilization >95% on a market | GraphQL poll | Withdrawal liquidity risk |
| Single adapter >50% of vault | Internal state | Concentration risk |
| Idle >20% for >1 hour | Internal state | Capital inefficiency |
| Health factor dropping | GraphQL poll | Borrower stress in market |

### Smart Triggers (Computed)
| Trigger | Source | Why It Matters |
|---------|--------|----------------|
| Risk-adjusted APY ranking changed | Computed from GraphQL | Better opportunity elsewhere |
| Expected APY after rebalance > current + gas | Computed | Only rebalance if profitable |
| Predicted utilization (based on trends) | ML/heuristics | Anticipate vs react |

## Implementation Priority

### High Value, Easy to Add
1. Gas price awareness (delay when high)
2. Utilization threshold alerts (>90%)
3. Idle capital threshold (rebalance if idle >X%)
4. Concentration limits (max % per adapter)

### High Value, More Complex
1. Morpho Core event subscription (borrow/repay/liquidate)
2. Oracle price feeds for collateral monitoring
3. Whale tracking (large position changes)

### Nice to Have
1. Competitor vault monitoring
2. Rewards epoch tracking
3. Predictive triggers (ML-based)

## RPC/API Cost Considerations

| Method | Cost | Frequency |
|--------|------|-----------|
| WebSocket subscription | 1 connection | Continuous |
| GraphQL poll | 1 request | Every N seconds |
| On-chain view call | 1 RPC call | Per check |
| Historical data query | High | Avoid in hot path |

**Optimization strategies:**
- Batch GraphQL queries (get vault + markets in one call)
- Cache aggressively, invalidate on events
- Use WebSocket for real-time, GraphQL for periodic
- Skip rebalance check if gas too high
