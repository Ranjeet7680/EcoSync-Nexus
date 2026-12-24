"""Application configuration and explicit conversion/factor constants."""
from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings:
    """Server settings loaded from environment variables with safe local defaults."""

    def __init__(self) -> None:
        default_db = f"sqlite:///{(BASE_DIR / 'ecosync_nexus.db').as_posix()}"
        self.database_url: str = os.getenv("DATABASE_URL", default_db)
        cors_raw = os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
        )
        self.cors_origins: list[str] = [o.strip() for o in cors_raw.split(",") if o.strip()]
        self.llm_provider: str = os.getenv("LLM_PROVIDER", "local")
        self.llm_api_key: str = os.getenv("LLM_API_KEY", "")
        self.llm_model: str = os.getenv("LLM_MODEL", "nexus-rules-v1")
        self.mqtt_broker_url: str = os.getenv("MQTT_BROKER_URL", "")
        self.app_version: str = "4.2.0"

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")


# Explicit currency conversion rates relative to USD (1 USD = X currency)
CURRENCY_RATES_FROM_USD: dict[str, float] = {
    "USD": 1.0,
    "INR": 84.0,
    "EUR": 0.92,
}

CURRENCY_SYMBOLS: dict[str, str] = {
    "USD": "$",
    "INR": "₹",
    "EUR": "€",
}


def convert_currency(amount: float, from_currency: str, to_currency: str) -> float:
    """Convert monetary amount using explicit deterministic FX rates."""
    if from_currency == to_currency:
        return round(amount, 2)
    usd_val = amount / CURRENCY_RATES_FROM_USD.get(from_currency, 1.0)
    target_val = usd_val * CURRENCY_RATES_FROM_USD.get(to_currency, 1.0)
    return round(target_val, 2)


@lru_cache
def get_settings() -> Settings:
    return Settings()
