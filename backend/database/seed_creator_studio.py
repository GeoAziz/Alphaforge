"""Idempotent seed script for AlphaForge Creator Studio tables."""

from __future__ import annotations

import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, text


def seed() -> None:
    load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))
    database_url = os.environ["DATABASE_URL"]
    engine = create_engine(database_url)

    with engine.begin() as conn:
        # 1. Seed creator user
        user_row = conn.execute(
            text(
                """
                INSERT INTO users (email, display_name, plan, kyc_status, verification_stage, onboarding_complete)
                VALUES ('alex.mercer@alphaforge.io', 'Alex Mercer', 'pro', 'APPROVED', 'verified', TRUE)
                ON CONFLICT (email) DO UPDATE SET display_name = EXCLUDED.display_name
                RETURNING id;
                """
            )
        ).fetchone()
        user_id = user_row[0]

        # 2. Seed creator_profile
        conn.execute(
            text(
                """
                INSERT INTO creator_profiles (
                    user_id, verification_stage, total_signals_created, win_rate,
                    avg_confidence, total_followers, reputation_score, verified_at,
                    handle, bio, tier, timezone, theme
                )
                VALUES (
                    :user_id, 'verified', 142, 62.4, 0.84, 148, 94.5, NOW(),
                    '@amercer_quant', 'Systematic macro & cross-sectional momentum researcher.',
                    'Verified Creator', 'America/New_York', 'dark'
                )
                ON CONFLICT (user_id) DO UPDATE SET
                    handle = EXCLUDED.handle,
                    bio = EXCLUDED.bio,
                    tier = EXCLUDED.tier;
                """
            ),
            {"user_id": user_id},
        )

        # 3. Seed creator_strategies (idempotent by name + user_id)
        strategies_seed = [
            {
                "name": "Momentum Alpha",
                "slug": "momentum-alpha",
                "strategy_type": "Cross-Sectional Momentum",
                "asset_class": "US Equities",
                "stage": "paper_trading",
                "status": "PENDING_REVIEW",
                "hypothesis": "12-1 month residual momentum outperforms during low-dispersion regimes.",
                "current_version": "v2.1.0",
                "backtest_results": '{"sharpe": 1.84, "cagr": 22.6, "max_drawdown": -8.4, "win_rate": 58.2}',
            },
            {
                "name": "MeanReversion-FX",
                "slug": "mean-reversion-fx",
                "strategy_type": "Statistical Arbitrage",
                "asset_class": "G10 FX",
                "stage": "verification",
                "status": "PENDING_REVIEW",
                "hypothesis": "Intraday London/NY overlap z-score reversion on EUR/USD and GBP/USD.",
                "current_version": "v1.4.2",
                "backtest_results": '{"sharpe": 1.62, "cagr": 16.4, "max_drawdown": -6.1, "win_rate": 63.0}',
            },
            {
                "name": "Volatility Harvest Pro",
                "slug": "volatility-harvest-pro",
                "strategy_type": "Volatility Carry",
                "asset_class": "Index Options",
                "stage": "published",
                "status": "APPROVED",
                "hypothesis": "Delta-hedged short front-month VRP with tail-risk collar.",
                "current_version": "v3.0.1",
                "backtest_results": '{"sharpe": 2.11, "cagr": 19.8, "max_drawdown": -5.3, "win_rate": 71.5}',
            },
        ]

        strat_ids = {}
        for s in strategies_seed:
            existing = conn.execute(
                text("SELECT id FROM creator_strategies WHERE user_id = :uid AND name = :name"),
                {"uid": user_id, "name": s["name"]},
            ).fetchone()
            if existing:
                strat_ids[s["name"]] = existing[0]
            else:
                row = conn.execute(
                    text(
                        """
                        INSERT INTO creator_strategies (
                            user_id, name, description, backtest_results, status,
                            slug, strategy_type, asset_class, stage, hypothesis, current_version
                        )
                        VALUES (
                            :uid, :name, :hypothesis, CAST(:backtest_results AS jsonb), :status,
                            :slug, :strategy_type, :asset_class, :stage, :hypothesis, :current_version
                        )
                        RETURNING id;
                        """
                    ),
                    {"uid": user_id, **s},
                ).fetchone()
                strat_ids[s["name"]] = row[0]

        # 4. Seed strategy_versions
        versions_seed = [
            (strat_ids["Momentum Alpha"], "v2.1.0", "active", "Added volatility-scaled position sizing", 1.84, -8.4),
            (strat_ids["Momentum Alpha"], "v2.0.0", "archived", "Switched universe to Russell 1000", 1.59, -10.2),
            (strat_ids["MeanReversion-FX"], "v1.4.2", "in_review", "Updated spread filter for Asian session", 1.62, -6.1),
            (strat_ids["Volatility Harvest Pro"], "v3.0.1", "published", "Production release with dynamic collar", 2.11, -5.3),
        ]
        for sid, ver, st, notes, sharpe, mdd in versions_seed:
            conn.execute(
                text(
                    """
                    INSERT INTO strategy_versions (strategy_id, version, status, notes, sharpe, max_drawdown)
                    VALUES (:sid, :ver, :st, :notes, :sharpe, :mdd)
                    ON CONFLICT (strategy_id, version) DO NOTHING;
                    """
                ),
                {"sid": sid, "ver": ver, "st": st, "notes": notes, "sharpe": sharpe, "mdd": mdd},
            )

        # 5. Seed creator_notifications (if empty for this user)
        notif_count = conn.execute(
            text("SELECT COUNT(*) FROM creator_notifications WHERE user_id = :uid"),
            {"uid": user_id},
        ).scalar()
        if notif_count == 0:
            conn.execute(
                text(
                    """
                    INSERT INTO creator_notifications (user_id, title, detail, category, read)
                    VALUES
                        (:uid, 'Backtest Run BT-409 Completed', 'Momentum Alpha v2.1 passed Sharpe threshold (1.84) on 2020-2025 out-of-sample.', 'backtest', FALSE),
                        (:uid, 'IRB Review Update: MeanReversion-FX', 'Independent Review Board requested slippage sensitivity breakdown.', 'verification', FALSE),
                        (:uid, 'Listing Health Check Passed', 'Volatility Harvest Pro maintained 99.98% signal uptime over 30 days.', 'listing', TRUE);
                    """
                ),
                {"uid": user_id},
            )

        # 6. Seed verification_submissions & review_feedback (if empty)
        sub_count = conn.execute(text("SELECT COUNT(*) FROM verification_submissions")).scalar()
        if sub_count == 0:
            conn.execute(
                text(
                    """
                    INSERT INTO verification_submissions (strategy_id, version, stage, status)
                    VALUES
                        (:fx_id, 'v1.4.2', 'IRB Review', 'changes_requested'),
                        (:vh_id, 'v3.0.1', 'Approved', 'approved');
                    """
                ),
                {"fx_id": strat_ids["MeanReversion-FX"], "vh_id": strat_ids["Volatility Harvest Pro"]},
            )

        rev_count = conn.execute(text("SELECT COUNT(*) FROM review_feedback")).scalar()
        if rev_count == 0:
            rev_row = conn.execute(
                text(
                    """
                    INSERT INTO review_feedback (strategy_id, decision, reviewer, summary)
                    VALUES (:fx_id, 'changes_requested', 'IRB Panel B', 'Provide 2x slippage stress test on EUR/USD during NFP releases.')
                    RETURNING id;
                    """
                ),
                {"fx_id": strat_ids["MeanReversion-FX"]},
            ).fetchone()
            conn.execute(
                text(
                    """
                    INSERT INTO creator_appeals (strategy_id, review_id, status, rationale)
                    VALUES (:fx_id, :rev_id, 'draft', 'Submitted 2x slippage sensitivity notebook.')
                    """
                ),
                {"fx_id": strat_ids["MeanReversion-FX"], "rev_id": rev_row[0]},
            )

        print("Seed completed successfully.")


if __name__ == "__main__":
    seed()
