---
title: "📄 Design and Evaluation of AI Agents for MEV Extraction on Rollups"
authors: "Szczepan Gurgul, Krzysztof M. Gogol, Claudio J. Tessone"
venue: "JPS Conference Proceedings, Vol. 47 (Blockchain Kaigi 2025, BCK25)"
date: 2026-12-06
url: "https://journals.jps.jp/doi/abs/10.7566/JPSCP.47.014003"
description: "A research system for MEV, the blockchain relative of latency arbitrage: it scans live mainnet pools on Ethereum rollups and simulates three strategies, with AI agents tuning the parameters. With researchers at the University of Zürich."
highlights:
  - "Built a research MEV bot that scans live mainnet liquidity pools on EVM rollups and simulates execution."
  - "Priced opportunities with closed-form AMM math (CPMM/CLMM, maximal arbitrage value) and modelled order-sequencing uncertainty (sequencer, mempool, latency) with Monte Carlo simulation."
  - "Implemented and compared three HFT-style MEV strategies: cross-DEX arbitrage, sequencer spamming and sandwich attacks."
  - "Ran a multi-agent LLM system (ElizaOS) that tunes the bot's strategy parameters and gathers market intelligence."
  - "Benchmarked PnL, execution cost and risk under realistic L2 constraints (fees, price impact, transaction ordering)."
tags: ["mev","typescript", "ai agents","mcp"]
---
