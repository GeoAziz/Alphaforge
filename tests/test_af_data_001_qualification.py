"""
AlphaForge Institutional Intelligence Platform
AF-DATA-001 — Automated Verification & Qualification Test Suite
Directive Reference: AF-DATA-001-SOURCE-AUDIT-001
"""

import unittest
import os
import hashlib
import pandas as pd
import numpy as np
from scipy import stats

CSV_PATH = '/home/kernelghost/.cache/kagglehub/datasets/muhamedumarjamil/crypto-and-gold-prices-dataset-20152025/versions/1/Crypto Data Since 2015.csv'
EXPECTED_SHA256 = '22a1548135f40cdc89a08e22d0ee14330253e00f8f6868ddc401548834ef990d'
EXPECTED_BYTES = 610818

EXPECTED_COLUMNS = [
    'Date',
    'Bitcoin (USD)',
    'Ethereum (USD)',
    'Gold (USD per oz)',
    'Cardano (ADA)',
    'Binance Coin (BNB)',
    'Ripple (XRP)',
    'Dogecoin (DOGE)',
    'Solana (SOL)'
]

class TestDatasetQualification(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not os.path.exists(CSV_PATH):
            raise FileNotFoundError(f"Dataset artifact missing: {CSV_PATH}")
        cls.df = pd.read_csv(CSV_PATH)
        cls.df['parsed_date'] = pd.to_datetime(cls.df['Date'])

    def test_artifact_integrity_sha256(self):
        """DISC-DATA-001: SHA-256 and byte-size match exactly."""
        with open(CSV_PATH, 'rb') as f:
            content = f.read()
        calc_sha = hashlib.sha256(content).hexdigest()
        self.assertEqual(calc_sha, EXPECTED_SHA256)
        self.assertEqual(len(content), EXPECTED_BYTES)

    def test_schema_and_columns(self):
        """DISC-DATA-002: Check exact schema, row counts, and no missing values."""
        self.assertEqual(list(self.df.columns)[:9], EXPECTED_COLUMNS)
        self.assertEqual(len(self.df), 3858)
        self.assertEqual(self.df.isnull().sum().sum(), 0, "No null values should be present")

    def test_temporal_coverage_and_continuity(self):
        """DISC-DATA-003: Check start date 2015-01-01 to 2025-07-24 daily continuity."""
        min_date = self.df['parsed_date'].min()
        max_date = self.df['parsed_date'].max()
        self.assertEqual(min_date.strftime('%Y-%m-%d'), '2015-01-01')
        self.assertEqual(max_date.strftime('%Y-%m-%d'), '2025-07-24')
        self.assertEqual(self.df['parsed_date'].duplicated().sum(), 0)
        
        expected_range = pd.date_range('2015-01-01', '2025-07-24', freq='D')
        self.assertEqual(len(expected_range), 3858)
        self.assertTrue((self.df['parsed_date'] == expected_range).all())

    def test_synthetic_anachronisms(self):
        """DISC-DATA-004: Detect temporal anachronisms proving synthetic nature."""
        # Solana launched in March 2020; check pre-launch synthetic prices
        sol_2015 = self.df.loc[self.df['parsed_date'] < '2020-03-01', 'Solana (SOL)']
        self.assertFalse(sol_2015.empty)
        self.assertTrue((sol_2015 > 0).all(), "Solana contains non-zero prices years before mainnet launch")
        
        # Ethereum launched July 30, 2015; check Jan-Jun 2015 synthetic prices
        eth_early_2015 = self.df.loc[self.df['parsed_date'] < '2015-07-01', 'Ethereum (USD)']
        self.assertFalse(eth_early_2015.empty)
        self.assertTrue((eth_early_2015 > 100).all(), "Ethereum priced over $100 prior to Ethereum genesis")

        # Gold weekend pricing anomaly: Gold has observations on Sundays
        sundays = self.df[self.df['parsed_date'].dt.day_name() == 'Sunday']
        self.assertEqual(len(sundays), 551, "Dataset synthesizes 551 Sunday observations for Gold")

    def test_statistical_properties_and_drift(self):
        """DISC-DATA-004: Statistical moments show synthetic fat tails and positive drift."""
        for col in EXPECTED_COLUMNS[1:]:
            ret = self.df[col].pct_change().dropna()
            self.assertGreater(ret.mean(), 0, f"{col} has positive mean daily return")
            # Excess kurtosis should be positive (peaked)
            kurt = stats.kurtosis(ret)
            self.assertGreater(kurt, 0, f"{col} exhibits excess kurtosis")

    def test_field_availability_matrix(self):
        """DISC-DATA-005: Confirm absence of OHLCV and market microstructure fields."""
        restricted_fields = ['open', 'high', 'low', 'volume', 'quote_volume', 'trades', 'funding_rate', 'open_interest']
        for rf in restricted_fields:
            matching = [c for c in self.df.columns if rf in c.lower()]
            self.assertEqual(len(matching), 0, f"Field '{rf}' must not be present in close-only dataset")

if __name__ == '__main__':
    unittest.main()
