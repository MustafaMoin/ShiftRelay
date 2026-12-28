# BUSINESS MODEL & UNIT ECONOMICS

> **Important:** All prices, adoption assumptions, and market projections below are **hypotheses requiring customer validation**. No real payments, customers, or revenue exist for v1.0.

## Target Customers
1. **Beachhead Buyer:** Front office managers at independent and boutique hotels in Ho Chi Minh City (10–60 frontline staff).
2. **Secondary Buyer:** Hospitality colleges and vocational tourism training programs.
3. **Expansion Verticals:** Hotel groups, F&B/restaurants, retail, customer support, call centers, tourism, aviation services.

## Pricing Hypotheses (Monthly per Property)
| Tier | Price Hypothesis | Seats | Sessions / mo | 70% Gross Margin Var Cost Ceiling |
|---|---|---|---|---|
| **Starter** | `$99` | 10 | 100 | `$29.70/mo` (`$0.297/session`) |
| **Professional** | `$299` | 40 | 400 | `$89.70/mo` (`$0.224/session`) |
| **Enterprise** | Custom | Multi-property | Custom | Custom SLA |

## Estimated Per-Session Variable Cost (3-min Session)
| Component | Low (Scripted / Browser Speech) | Mid (Gemini Flash + Managed STT/TTS) | High (Premium LLM + Realtime Voice) |
|---|---|---|---|
| LLM inference (~20 turns) | `$0.000` | `$0.018` | `$0.090` |
| STT / TTS (3 min optional) | `$0.000` | `$0.065` | `$0.140` |
| Infra & DB storage | `$0.008` | `$0.015` | `$0.025` |
| **Total Variable / Session** | **`$0.008`** | **`$0.098`** | **`$0.255`** |
| **Starter 100-session cost** | `$0.80` | `$9.80` | `$25.50` |
| **Est. Gross Margin (@ $99)** | **99.2%** | **90.1%** | **74.2%** |

*Support, onboarding, and CAC are excluded from variable gross margin and must be validated in pilots.*

## Bottom-Up Formula (Avoids Invented TAM)
`Annual Revenue Potential = Verified Reachable Properties × Realistic Adoption % × Weighted Annual Plan Price`

## Two-Week Pilot Offer
- **Scope:** 1 property · 10 trainees · 1 supervisor · 1 uploaded handbook in isolated workspace.
- **Measured Pilot KPIs:** Completion rate, first-pass policy violation rate (unique trainees counted separately from retries), valid escalation rate, unseen transfer-case score, supervisor coaching minutes per trainee, actual API cost per completed session.
