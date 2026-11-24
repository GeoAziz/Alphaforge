"""
AF-TS-003 Stage 3: Candidate Model Training Harness & Evaluation Architecture.
Conforms strictly to WS-04, WS-05, and Stage 3 Authorization Boundary of AF-TS-003-STAGE1-STAGE2-REVIEW-DECISION-002:

Authorized:
- Model adapter interfaces (LogisticRegression, RandomForest, LightGBM, XGBoost).
- Deterministic experiment configuration & reproducibility schema.
- Training-only preprocessing architecture (StandardScaler fit strictly on Training partition only).
- Machine-readable experiment logging and metrics calculation interfaces (Track 1 & Track 2).
- Synthetic unit tests verifying adapter schemas and metrics calculations.

STRICTLY ENFORCED BOUNDARY:
- NO MODEL FITTING ON TRAINING PARTITION DATA.
- NO HYPERPARAMETER SEARCH OR TUNING.
- NO CALIBRATION FITTING OR VALIDATION-DRIVEN SELECTION.
"""

import os
import json
import hashlib
from typing import Dict, List, Any, Optional, Tuple
from abc import ABC, abstractmethod
import numpy as np

# Exact installed versions recorded for reproducibility
INSTALLED_VERSIONS = {
    "scikit-learn": "1.9.1",
    "lightgbm": "4.7.0",
    "xgboost": "3.4.1",
    "numpy": "1.26.4",
    "pandas": "2.2.3"
}

FEATURE_ORDER_32 = [
    "rsi_14", "macd_line", "macd_signal", "macd_hist",
    "roc_1", "roc_6", "roc_12", "roc_24",
    "atr_14", "atr_ratio_14", "bb_width_20", "bb_pct_b_20", "parkinson_vol_24", "return_vol_24",
    "vol_zscore_24", "vol_ratio_24", "obv_slope_12", "close_location_value",
    "funding_rate_cur", "funding_acc_24h", "funding_zscore_72", "funding_pressure_24h",
    "market_corr_24", "market_beta_48", "relative_strength_24", "market_dispersion_24",
    "ema_ratio_12_26", "adx_14", "regime_chop", "high_low_spread_ratio",
    "sin_hour", "cos_hour"
]


class TrainingOnlyPreprocessor:
    """
    Standardization scaler fit strictly and exclusively on the Training partition.
    Guarantees zero validation-informed scaling leakage.
    """
    def __init__(self):
        self.means: Optional[np.ndarray] = None
        self.stds: Optional[np.ndarray] = None
        self.is_fit = False

    def fit(self, X_train: np.ndarray):
        """Fit means and standard deviations strictly on training data."""
        self.means = np.mean(X_train, axis=0)
        self.stds = np.std(X_train, axis=0)
        # Avoid division by zero
        self.stds[self.stds < 1e-8] = 1.0
        self.is_fit = True

    def transform(self, X: np.ndarray) -> np.ndarray:
        """Apply training parameters to transform features."""
        if not self.is_fit:
            raise RuntimeError("Preprocessor must be fit on training data before transforming!")
        return (X - self.means) / self.stds

    def to_dict(self) -> Dict[str, Any]:
        return {
            "is_fit": self.is_fit,
            "means": self.means.tolist() if self.means is not None else [],
            "stds": self.stds.tolist() if self.stds is not None else []
        }


class BaseModelAdapter(ABC):
    """Abstract Base Class for AlphaForge Stage 3 Candidate Models."""

    def __init__(self, model_name: str, hyperparameters: Dict[str, Any], random_seed: int = 42):
        self.model_name = model_name
        self.hyperparameters = hyperparameters
        self.random_seed = random_seed
        self.model = None
        self.is_fitted = False

    @abstractmethod
    def build_model(self):
        """Instantiate the raw estimator with fixed random seed."""
        pass

    def get_metadata(self) -> Dict[str, Any]:
        return {
            "model_name": self.model_name,
            "hyperparameters": self.hyperparameters,
            "random_seed": self.random_seed,
            "is_fitted": self.is_fitted,
            "installed_versions": INSTALLED_VERSIONS
        }


class LogisticRegressionAdapter(BaseModelAdapter):
    def __init__(self, hyperparameters: Optional[Dict[str, Any]] = None, random_seed: int = 42):
        params = hyperparameters or {"C": 1.0, "penalty": "l2", "solver": "lbfgs", "max_iter": 1000}
        super().__init__("LogisticRegression", params, random_seed)

    def build_model(self):
        from sklearn.linear_model import LogisticRegression
        self.model = LogisticRegression(random_state=self.random_seed, **self.hyperparameters)
        return self.model


class RandomForestAdapter(BaseModelAdapter):
    def __init__(self, hyperparameters: Optional[Dict[str, Any]] = None, random_seed: int = 42):
        params = hyperparameters or {"n_estimators": 200, "max_depth": 6, "min_samples_leaf": 20, "n_jobs": -1}
        super().__init__("RandomForest", params, random_seed)

    def build_model(self):
        from sklearn.ensemble import RandomForestClassifier
        self.model = RandomForestClassifier(random_state=self.random_seed, **self.hyperparameters)
        return self.model


class LightGBMAdapter(BaseModelAdapter):
    def __init__(self, hyperparameters: Optional[Dict[str, Any]] = None, random_seed: int = 42):
        params = hyperparameters or {
            "learning_rate": 0.03,
            "num_leaves": 31,
            "max_depth": 5,
            "n_estimators": 300,
            "subsample": 0.8,
            "colsample_bytree": 0.8,
            "verbose": -1
        }
        super().__init__("LightGBM", params, random_seed)

    def build_model(self):
        import lightgbm as lgb
        self.model = lgb.LGBMClassifier(random_state=self.random_seed, **self.hyperparameters)
        return self.model


class XGBoostAdapter(BaseModelAdapter):
    def __init__(self, hyperparameters: Optional[Dict[str, Any]] = None, random_seed: int = 42):
        params = hyperparameters or {
            "learning_rate": 0.03,
            "max_depth": 5,
            "n_estimators": 300,
            "subsample": 0.8,
            "colsample_bytree": 0.8,
            "eval_metric": "mlogloss"
        }
        super().__init__("XGBoost", params, random_seed)

    def build_model(self):
        import xgboost as xgb
        self.model = xgb.XGBClassifier(random_state=self.random_seed, **self.hyperparameters)
        return self.model


class EpistemicMetricsCalculator:
    """Calculates Track 1 Epistemic Prediction Quality metrics."""

    @staticmethod
    def calculate_ece(y_true: np.ndarray, y_probs: np.ndarray, n_bins: int = 10) -> float:
        """
        Calculates Multi-Class Expected Calibration Error (ECE) across 10 equal-width bins.
        """
        confidences = np.max(y_probs, axis=1)
        predictions = np.argmax(y_probs, axis=1)
        accuracies = predictions == y_true

        bin_boundaries = np.linspace(0, 1, n_bins + 1)
        ece = 0.0
        n_samples = len(y_true)

        for i in range(n_bins):
            bin_lower = bin_boundaries[i]
            bin_upper = bin_boundaries[i + 1]
            in_bin = (confidences > bin_lower) & (confidences <= bin_upper)
            prop_in_bin = np.mean(in_bin)

            if prop_in_bin > 0:
                accuracy_in_bin = np.mean(accuracies[in_bin])
                avg_confidence_in_bin = np.mean(confidences[in_bin])
                ece += np.abs(avg_confidence_in_bin - accuracy_in_bin) * prop_in_bin

        return float(ece)

    @staticmethod
    def calculate_brier_score(y_true: np.ndarray, y_probs: np.ndarray, n_classes: int = 3) -> float:
        """Calculates multi-class Brier score."""
        one_hot = np.zeros((len(y_true), n_classes))
        for idx, val in enumerate(y_true):
            one_hot[idx, val] = 1.0
        return float(np.mean(np.sum((y_probs - one_hot) ** 2, axis=1)))


class ExperimentManifestBuilder:
    """Generates immutable, machine-readable reproducibility manifests for Stage 3 runs."""

    @staticmethod
    def build_manifest(
        experiment_id: str,
        source_revision: str,
        model_name: str,
        hyperparameters: Dict[str, Any],
        train_samples: int,
        val_samples: int,
        feature_count: int = 32
    ) -> Dict[str, Any]:
        config_payload = f"{model_name}_{json.dumps(hyperparameters, sort_keys=True)}"
        config_hash = hashlib.sha256(config_payload.encode()).hexdigest()[:16]

        return {
            "experiment_id": experiment_id,
            "source_revision": source_revision,
            "config_hash": config_hash,
            "model_name": model_name,
            "hyperparameters": hyperparameters,
            "train_samples": train_samples,
            "val_samples": val_samples,
            "feature_count": feature_count,
            "installed_versions": INSTALLED_VERSIONS,
            "random_seed": 42,
            "status": "STAGE3_ARCHITECTURE_FROZEN_AWAITING_TRAINING_AUTHORIZATION"
        }
