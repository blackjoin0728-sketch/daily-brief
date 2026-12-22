"""
LINE Messaging API（無料コミュニケーションプラン：月200通まで無料）を使って
毎朝のニュースダイジェストを配信するモジュール。

デフォルトは友だち追加している全員へ一斉配信する Broadcast API を使用する。
（環境変数 LINE_DELIVERY_MODE=push の場合のみ LINE_USER_ID 宛てに個別送信する）
"""

from __future__ import annotations

import os
import requests

LINE_BROADCAST_ENDPOINT = "https://api.line.me/v2/bot/message/broadcast"
LINE_PUSH_ENDPOINT = "https://api.line.me/v2/bot/message/push"
LINE_MAX_TEXT_LENGTH = 5000


def send_line_message(text: str) -> bool:
    """
    LINE Messaging API でテキストを送信する。
    トークンが未設定の場合は例外を出さず安全にスキップする。
    """
    token = os.getenv("LINE_CHANNEL_ACCESS_TOKEN", "").strip()
    if not token:
        print("ℹ️ LINE_CHANNEL_ACCESS_TOKEN が未設定のため、LINE配信をスキップします。")
        return False

    mode = os.getenv("LINE_DELIVERY_MODE", "broadcast").strip().lower()
    safe_text = text
    if len(safe_text) > LINE_MAX_TEXT_LENGTH:
        safe_text = safe_text[: LINE_MAX_TEXT_LENGTH - 20] + "\n…（続きはアプリで）"

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }
    messages = [{"type": "text", "text": safe_text}]

    if mode == "push":
        user_id = os.getenv("LINE_USER_ID", "").strip()
        if not user_id:
            print("ℹ️ LINE_USER_ID が未設定のため、個別LINE配信をスキップします。")
            return False
        endpoint = LINE_PUSH_ENDPOINT
        payload = {"to": user_id, "messages": messages}
        mode_label = "個別(Push)"
    else:
        endpoint = LINE_BROADCAST_ENDPOINT
        payload = {"messages": messages}
        mode_label = "友だち全員(Broadcast)"

    resp = requests.post(endpoint, headers=headers, json=payload, timeout=15)
    if resp.status_code != 200:
        raise RuntimeError(f"LINE配信エラー ({mode_label}, HTTP {resp.status_code}): {resp.text}")

    print(f"✅ LINE Messaging API [{mode_label}] でダイジェストを配信しました！")
    return True
