import pytest

from services.strategy_manager import StrategyManagementService, StrategyType


@pytest.mark.asyncio
async def test_strategy_manager_limits_access_and_mutations_to_owner():
    manager = StrategyManagementService()
    owner_strategy = await manager.create_strategy(
        name="Owner strategy",
        description="",
        strategy_type=StrategyType.CUSTOM,
        assets=[],
        parameters=[],
        user_id="owner",
    )
    other_strategy = await manager.create_strategy(
        name="Other strategy",
        description="",
        strategy_type=StrategyType.CUSTOM,
        assets=[],
        parameters=[],
        user_id="other",
    )

    strategies = await manager.list_strategies(user_id="owner")
    assert [strategy.id for strategy in strategies] == [owner_strategy.id]
    assert await manager.get_strategy(other_strategy.id, "owner") is None
    assert await manager.update_strategy(
        other_strategy.id,
        {"name": "Changed by another user"},
        "owner",
    ) is None
    assert await manager.activate_strategy(other_strategy.id, "owner") is None
    assert await manager.pause_strategy(other_strategy.id, "owner") is None
    assert await manager.delete_strategy(other_strategy.id, "owner") is False
    assert other_strategy.name == "Other strategy"
