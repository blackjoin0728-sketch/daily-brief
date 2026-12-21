"""
LINE Messaging API（無料コミュニケーションプラン：月200通まで無料）を使って
毎朝のニュースダイジェストを自分のLINEへ配信するモジュール。
"""

from __future__ import annotations

import os
import requests

LINE_PUSH_ENDPOINT = "https://api.line.me/v2/bot/message/push"
LINE_MAX_TEXT_LENGTH = 5000


def send_line_message(text: str) -> bool:
    """
    LINE Messaging API の Push Message でテキストを送信する。
    トークンまたはユーザーIDが未設定の場合は例外を出さず安全にスキップする。
    """
    token = os.getenv("LINE_CHANNEL_ACCESS_TOKEN", "").strip()
    user_id = os.getenv("LINE_USER_ID", "").strip()

    if not token or not user_id:
        print("ℹ️ LINE_CHANNEL_ACCESS_TOKEN または LINE_USER_ID が未設定のため、LINE配信をスキップします。")
        return False

    safe_text = text
    if len(safe_text) > LINE_MAX_TEXT_LENGTH:
        safe_text = safe_text[: LINE_MAX_TEXT_LENGTH - 20] + "\n…（続きはアプリで）"

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }
    payload = {
        "to": user_id,
        "messages": [
            {
                "type": "text",
                "text": safe_text,
            }
        ],
    }

    resp = requests.post(LINE_PUSH_ENDPOINT, headers=headers, json=payload, timeout=15)
    if resp.status_code != 200:
        raise RuntimeError(f"LINE配信エラー (HTTP {resp.status_code}): {resp.text}")

    print("✅ LINE Messaging API でダイジェストを配信しました！")
    return True
