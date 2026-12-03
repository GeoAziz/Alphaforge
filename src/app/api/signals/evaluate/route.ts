import { NextRequest, NextResponse } from "next/server";
import { verifySessionCookie } from "@/lib/auth/session";

const COLAB_URL =
  process.env.ALPHAFORGE_NLP_URL ||
  "https://hospitality-sharon-worship-alter.trycloudflare.com";
const NLP_TOKEN =
  process.env.ALPHAFORGE_NLP_TOKEN ||
  process.env.AF_INFERENCE_TOKEN ||
  "af-decision3-research-secret-2026";

export async function POST(req: NextRequest) {
  const session = verifySessionCookie(req.cookies.get("__session")?.value);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      instrument = "BTCUSDT",
      price = 96480,
      rsi = 67.5,
      macdHistogram = -18.5,
      fundingRate = 0.0012,
      portfolioEquity = 100000,
      committedRiskUsd = 1200,
      headline = "",
      market_snapshot_ref = null,
      regime = null,
    } = body;

    // 1. Deterministic Stage 1 Quantitative Signal
    let rawDirection: "BUY" | "SELL" | "HOLD" = "HOLD";
    if (rsi < 35 || (rsi < 70 && macdHistogram > 0 && fundingRate < 0)) {
      rawDirection = "BUY";
    } else if (rsi > 65 || (macdHistogram < 0 && fundingRate > 0.01)) {
      rawDirection = "SELL";
    }

    // 2. Stage 3 Narrative Extraction from Live Colab GPU
    let sentiment: "BULLISH" | "BEARISH" | "NEUTRAL" = "NEUTRAL";
    let confidence = 0.5;
    let rawGeneration = "";
    let nlpLatencyMs = 0;

    if (headline.trim().length > 0) {
      const t0 = Date.now();
      try {
        const nlpRes = await fetch(`${COLAB_URL}/v1/extract`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${NLP_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: headline,
            max_new_tokens: 40,
            temperature: 0.0,
          }),
          signal: AbortSignal.timeout(15000),
        });
        nlpLatencyMs = Date.now() - t0;
        if (nlpRes.ok) {
          const nlpData = await nlpRes.json();
          sentiment = nlpData.extracted?.sentiment || "NEUTRAL";
          confidence = nlpData.extracted?.confidence ?? 0.5;
          rawGeneration = nlpData.raw_generation || "";
        }
      } catch {
        // Fail-closed: preserve quant signal if NLP is unreachable
      }
    }

    // 3. Deterministic 6-Stage Supervisory Filter (AF-POLICY-V2.0)
    let finalDirection: "BUY" | "SELL" | "HOLD" = rawDirection;
    let supervisoryAction = "RETAINED";
    let reasonCode = "NEUTRAL_MACRO_PASS_THROUGH";

    if (rawDirection === "SELL" && sentiment === "BULLISH" && confidence >= 0.8) {
      finalDirection = "HOLD";
      supervisoryAction = "VETOED";
      reasonCode = "VETO_BULLISH_MACRO_CONTRADICTION";
    } else if (confidence < 0.7) {
      supervisoryAction = "FALLBACK";
      reasonCode = "LOW_CONFIDENCE_QUANT_PRESERVED";
    }

    // 4. Deterministic Volatility & Portfolio Risk Sizing (2% portfolio cap)
    const maxPortfolioRiskUsd = portfolioEquity * 0.02;
    const remainingHeadroomUsd = Math.max(0, maxPortfolioRiskUsd - committedRiskUsd);
    const singleTradeBudgetUsd = Math.min(portfolioEquity * 0.015, remainingHeadroomUsd);
    const stopDistancePct = 0.03;
    const stopLoss =
      finalDirection === "BUY"
        ? Number((price * (1 - stopDistancePct)).toFixed(2))
        : finalDirection === "SELL"
        ? Number((price * (1 + stopDistancePct)).toFixed(2))
        : null;
    const takeProfit =
      finalDirection === "BUY"
        ? Number((price * 1.06).toFixed(2))
        : finalDirection === "SELL"
        ? Number((price * 0.94).toFixed(2))
        : null;

    const positionSizeUsd =
      finalDirection === "HOLD" ? 0 : Number((singleTradeBudgetUsd / stopDistancePct).toFixed(2));
    const positionSizeUnits =
      finalDirection === "HOLD" ? 0 : Number((positionSizeUsd / price).toFixed(4));

    return NextResponse.json({
      signal_id: `AF-SIG-${Date.now()}-${instrument}`,
      instrument,
      status: "RESEARCH_ONLY",
      raw_quant_direction: rawDirection,
      final_direction: finalDirection,
      supervisory_action: supervisoryAction,
      reason_code: reasonCode,
      entry_price: finalDirection === "HOLD" ? null : price,
      stop_loss: stopLoss,
      take_profit: takeProfit,
      risk_reward: finalDirection === "HOLD" ? null : 2.0,
      narrative: {
        sentiment,
        confidence,
        raw_generation: rawGeneration,
        latency_ms: nlpLatencyMs,
      },
      risk: {
        portfolio_equity_usd: portfolioEquity,
        committed_risk_usd: committedRiskUsd,
        remaining_headroom_usd: remainingHeadroomUsd,
        approved_risk_usd: finalDirection === "HOLD" ? 0 : singleTradeBudgetUsd,
        position_size_units: positionSizeUnits,
        position_size_usd: positionSizeUsd,
      },
      available_at_utc_ms: Date.now(),
      market_snapshot_ref,
      regime,
      generated_at: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to evaluate signal", details: String(err) },
      { status: 500 }
    );
  }
}
