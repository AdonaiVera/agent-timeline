/**
 * Agent Timeline panel — step-by-step pipeline flow graph for agent conversations.
 *
 * Shows each conversation as a vertical node graph: user input → tool calls
 * (with input/result) → responses, connected by arrows.
 *
 * | Copyright 2017-2026, Voxel51, Inc.
 * | `voxel51.com <https://voxel51.com/>`_
 */

import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  CircularProgress,
  IconButton,
  MenuItem,
  Select,
  SelectChangeEvent,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import TimelineIcon from "@mui/icons-material/Timeline";
import { useOperatorExecutor } from "@fiftyone/operators";
import { deserializeMessages, extractFlowNodes } from "../utils";
import { FlowConnector, ResponseNode, ToolNode, UserNode } from "./FlowNode";
import type { ConversationSummary, Message } from "../types";
import type { FlowNode } from "../utils";
import {
  ACCENT,
  BG,
  BORDER,
  CARD_1,
  FONT_SANS,
  FW_SEMIBOLD,
  RADIUS_MD,
  TEXT_PRIMARY,
  TEXT_TERTIARY,
} from "../theme/tokens";

const PLUGIN_ID = "voxel51/agent-timeline";

export const AgentTimelinePanel: React.FC = () => {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [flowNodes, setFlowNodes] = useState<FlowNode[]>([]);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const executor = useOperatorExecutor(`${PLUGIN_ID}/load_agent_timeline`);

  useEffect(() => {
    executor.execute({});
  }, []);

  useEffect(() => {
    const result = executor.result as Record<string, unknown> | null;
    if (!result) return;

    if (Array.isArray(result.conversations)) {
      setConversations(result.conversations as ConversationSummary[]);
    }
    if (Array.isArray(result.messages)) {
      const messages: Message[] = deserializeMessages(
        result.messages as Array<Record<string, unknown>>,
        "tl"
      );
      setFlowNodes(extractFlowNodes(messages));
    }
    setLoading(false);
  }, [executor.result]);

  const loadConversation = (convId: string) => {
    setLoading(true);
    setFlowNodes([]);
    executor.execute({ conversation_id: convId });
  };

  const handleSelect = (e: SelectChangeEvent<string>) => {
    const id = e.target.value;
    setSelectedId(id);
    loadConversation(id);
  };

  const handleRefresh = () => {
    if (selectedId) {
      loadConversation(selectedId);
    } else {
      executor.execute({});
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        bgcolor: BG,
        fontFamily: FONT_SANS,
      }}
    >
      {/* ── Header ── */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: 2,
          py: 1.25,
          borderBottom: `1px solid ${BORDER}`,
          flexShrink: 0,
        }}
      >
        <TimelineIcon sx={{ fontSize: 18, color: ACCENT, flexShrink: 0 }} />
        <Typography
          sx={{ fontWeight: FW_SEMIBOLD, fontSize: "0.875rem", color: TEXT_PRIMARY, flex: 1 }}
        >
          Pipeline Timeline
        </Typography>

        <Select
          value={selectedId}
          onChange={handleSelect}
          displayEmpty
          size="small"
          sx={{
            minWidth: 180,
            maxWidth: 340,
            fontSize: "0.8rem",
            color: TEXT_PRIMARY,
            bgcolor: CARD_1,
            borderRadius: RADIUS_MD,
            "& .MuiOutlinedInput-notchedOutline": { borderColor: BORDER },
            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: TEXT_TERTIARY },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: ACCENT },
            "& .MuiSelect-icon": { color: TEXT_TERTIARY },
          }}
        >
          <MenuItem value="" disabled>
            <Typography sx={{ fontSize: "0.8rem", color: TEXT_TERTIARY }}>
              Select a conversation…
            </Typography>
          </MenuItem>
          {conversations.map((conv) => (
            <MenuItem key={conv.id} value={conv.id}>
              <Typography sx={{ fontSize: "0.8rem", color: TEXT_PRIMARY }} noWrap>
                {conv.title}
              </Typography>
            </MenuItem>
          ))}
        </Select>

        <IconButton
          size="small"
          onClick={handleRefresh}
          title="Refresh"
          sx={{ color: TEXT_TERTIARY, "&:hover": { color: TEXT_PRIMARY }, flexShrink: 0 }}
        >
          <RefreshIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Box>

      {/* ── Content ── */}
      {!selectedId ? (
        <EmptyState />
      ) : loading ? (
        <LoadingState />
      ) : flowNodes.length === 0 ? (
        <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Typography sx={{ fontSize: "0.875rem", color: TEXT_TERTIARY }}>
            No messages in this conversation
          </Typography>
        </Box>
      ) : (
        <Box sx={{ flex: 1, overflow: "auto" }}>
          <FlowGraph nodes={flowNodes} />
          <div ref={bottomRef} />
        </Box>
      )}
    </Box>
  );
};

// ── Flow graph ────────────────────────────────────────────────────────────

function FlowGraph({ nodes }: { nodes: FlowNode[] }) {
  return (
    <Box sx={{ px: 2.5, py: 2.5, display: "flex", flexDirection: "column" }}>
      {nodes.map((node, idx) => (
        <React.Fragment key={node.id}>
          {node.kind === "user" && <UserNode node={node} />}
          {node.kind === "tool" && <ToolNode node={node} />}
          {node.kind === "response" && <ResponseNode node={node} />}
          {idx < nodes.length - 1 && <FlowConnector />}
        </React.Fragment>
      ))}
    </Box>
  );
}

// ── Empty / loading states ────────────────────────────────────────────────

function EmptyState() {
  return (
    <Box
      sx={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 1.5,
      }}
    >
      <TimelineIcon sx={{ fontSize: 48, color: TEXT_TERTIARY }} />
      <Typography sx={{ fontSize: "0.875rem", color: TEXT_TERTIARY, textAlign: "center" }}>
        Select a conversation to inspect its pipeline flow
      </Typography>
    </Box>
  );
}

function LoadingState() {
  return (
    <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <CircularProgress size={32} sx={{ color: ACCENT }} />
    </Box>
  );
}
