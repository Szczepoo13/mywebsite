---
title: "Substrate Mandate Hook"
description: "Risk-control layer for automated market making on Uniswap v4, refusing liquidity moves onto a manipulated price before they execute. Would have refused all 32 attack deposits of the 2024 Gamma exploit; live on Unichain Sepolia with 158 tests. The hook checks every move by a bot, market maker or AI agent against the issuer's rules. Won 2nd place and $1,500 in the Active Management & Curation track of the UHI11 Hookathon, run by Atrium Academy and the Uniswap Foundation."
summary: "Risk-control layer for automated market making on Uniswap v4: refuses liquidity moves onto a manipulated price before they execute. Would have stopped all 32 attack deposits of the 2024 Gamma exploit; live on testnet with 158 tests."
date: 2026-12-03
repo: "https://github.com/Szczepoo13/Substrate"
url: "https://substrate.sgurgul.dev/"
competition: "UHI11 Hookathon, Uniswap Hook Incubator cohort 11 (Atrium Academy × Uniswap Foundation)"
award: "2nd place"
tags: ["solidity", "foundry", "uniswap v4", "reactive network", "chainlink", "typescript", "claude agents"]
order: 1
---

## Overview

![Substrate: a mandate for every rebalance on a Uniswap v4 pool. A hook that refuses a liquidity move onto a pushed price before it executes; swaps are never blocked and the owner can always exit](substrate-banner.png)

A yield stablecoin, a liquid staking token or a tokenized fund often hands its DEX liquidity to a
market maker, a bot or an AI agent. Today the pool accepts any rebalance that operator makes, even
onto a price an attacker pushed one block earlier. Substrate is a Uniswap v4 hook that checks every
liquidity move against the issuer's rules (the **mandate**) and refuses the bad ones before they
execute. Swaps are never blocked, and the owner can always withdraw.

**2nd place and a $1,500 prize at the UHI11 Hookathon**, in the Active Management & Curation track:
a top-3 prize among the 119 projects shipped in the cohort, alumni included.
It's my graduation project from the Uniswap Hook Incubator, cohort 11 (UHI11), run by Atrium Academy
and the Uniswap Foundation. Code written between 10 November and 2 December 2026.

**Try it, no install:** the [dashboard and playground](https://substrate.sgurgul.dev/?view=play)
runs the real compiled contracts in your browser. Code and docs:
[github.com/Szczepoo13/Substrate](https://github.com/Szczepoo13/Substrate).

## Problem

- In concentrated liquidity someone has to keep rebalancing LP ranges: market makers, ALMs
  (Arrakis, Gamma, Steer), bots and, more and more, AI agents.
- The pool accepts every rebalance they make: a buggy range, a move onto a price an attacker just
  pushed, or an AI agent acting on a fake headline.
- "Push the price, then let the vault act" is how managed liquidity keeps getting drained: Gamma's
  vaults lost $3.4M to 6.2M in January 2024 when deposits added liquidity at a flash-loan-pushed
  price.

## How it works

The curator / allocator model from Morpho, applied to Uniswap v4 liquidity:

| Role | Who | What it does |
|---|---|---|
| Curator | token issuer or DAO | Creates the pool with a mandate, approves vaults (revocable) |
| Allocator | market maker, bot, AI agent | Proposes rebalances, can never withdraw |
| Owner | holder of the inventory | Deposits, withdraws (always works), migrates capital to a better allocator |
| Hook | `SubstrateMandateHook` | Keeps a price memory and checks every add and remove against the mandate |

The algorithm decides what to do; the hook decides whether it's allowed.

- **Price memory.** On the first swap of each block the hook records the previous close and a
  10-minute time-weighted average. v4 has no built-in oracle, and only a hook sees every swap, so
  a price pushed one block ago doesn't match the memory yet.
- **The mandate.** Price inside a band around fair value (NAV), last close within 5 bps of the
  memory, a calm price inside the block, a range that covers price, memory and NAV, plus size,
  cooldown and cap limits.
- **Refused, with a receipt.** A refused move leaves an on-chain record with the reason and the
  values the hook saw. An unprotected twin pool runs the same moves, so what the hook saves is
  measured in real balances.
- **Fair value from anywhere.** An ERC-4626 vault's own rate, the same rate relayed cross-chain by
  Reactive Network in about 3 seconds, or a Chainlink Data Feed.

## Results

- **Refused on chain, live.** On Unichain Sepolia the price was pushed as an attacker would, and
  seconds later a real Claude agent proposed a range anyway. The hook refused it; the unprotected
  twin pool executed the same move.
- **A real exploit replayed.** All 32 deposits the Gamma attacker made on 4 January 2024 would have
  been refused.
- **What a push takes.** Without the hook, one 11% push takes $310,343 from a $100M vault. With it,
  the move is refused and the attacker loses money.
- **What it costs honest managers.** None of 292 real moves by the 8 most active managers of
  Uniswap's wstETH/WETH pool over 30 days would have been held back.
- **Tests.** 158 Foundry tests (unit, mainnet forks, 7 invariants), 91/91 planted bugs caught by
  mutation testing, 80 TypeScript tests, and 18 guarantees each checked by a named test in CI.

## Stack

| Layer | Tools |
|---|---|
| Contracts | Solidity 0.8.26, Foundry, Uniswap v4 (canonical PoolManager, v4-core / v4-periphery), OpenZeppelin `BaseHook` |
| Cross-chain | Reactive Network: NAV from Ethereum to Unichain, vaults re-centred with no keeper |
| Chains | Unichain Sepolia, Ethereum Sepolia, Reactive Lasna |
| Off-chain | TypeScript and viem: KPIs, "$ blocked", a replay engine for real pool history |
| AI | Claude as an allocator, and an MCP server any agent can use to ask the pool before signing |
| Dashboard | React, Vite, Tailwind; the compiled contracts run in the browser (`@ethereumjs/evm`) |
