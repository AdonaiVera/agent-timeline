"""Agent Timeline plugin — read-only pipeline evaluation panel.

Reads conversation data from the voxel-data-agent ExecutionStore
(store name: ``voxel_agent``) using the same key patterns as the
data-agent plugin, without importing from that package.

Store key patterns (defined by voxel-data-agent/conversations.py)::

    user_{user_id}_convs          — conversation index
    user_{user_id}_conv_{conv_id} — message payload
    user_{user_id}_active         — active conversation ID
"""

from __future__ import annotations

import getpass
import logging
import socket

import fiftyone.operators as foo
import fiftyone.operators.types as types

logger = logging.getLogger(__name__)

AGENT_STORE_NAME = "voxel_agent"


def _get_user_id(ctx) -> str:
    uid = getattr(ctx, "user_id", None)
    if uid:
        return str(uid)
    try:
        return f"{getpass.getuser()}@{socket.gethostname()}"
    except Exception:
        return "default"


def _user_key(user_id: str, suffix: str) -> str:
    return f"user_{user_id}_{suffix}"


class LoadAgentTimeline(foo.Operator):
    @property
    def config(self):
        return foo.OperatorConfig(
            name="load_agent_timeline",
            label="Load Agent Timeline",
            description="Load conversation data for the Pipeline Timeline panel.",
            unlisted=True,
        )

    def resolve_input(self, ctx):
        inputs = types.Object()
        inputs.str("conversation_id", label="Conversation ID", required=False)
        return types.Property(inputs)

    def execute(self, ctx):
        try:
            store = ctx.store(AGENT_STORE_NAME)
            user_id = _get_user_id(ctx)

            conversations = store.get(_user_key(user_id, "convs")) or []
            conv_id = ctx.params.get("conversation_id") or None

            if conv_id:
                data = store.get(_user_key(user_id, f"conv_{conv_id}")) or {}
                return {
                    "conversations": conversations,
                    "messages": data.get("messages", []),
                    "conversation_id": conv_id,
                }
            return {"conversations": conversations}
        except Exception as e:
            logger.warning("LoadAgentTimeline error: %s", e)
            return {"error": str(e)}


def register(plugin):
    plugin.register(LoadAgentTimeline)
