import json

import pytest

from websocket_manager import WebSocketManager


class RecordingWebSocket:
    def __init__(self):
        self.messages = []

    async def send_text(self, message):
        self.messages.append(message)


@pytest.mark.asyncio
async def test_large_broadcast_payload_remains_json():
    manager = WebSocketManager()
    websocket = RecordingWebSocket()
    manager.active_connections["market-updates"] = {websocket}
    message = {
        "type": "market_update",
        "data": {"description": "x" * 1500},
    }

    await manager._deliver_locally("market-updates", message)

    assert len(websocket.messages) == 1
    assert json.loads(websocket.messages[0]) == message