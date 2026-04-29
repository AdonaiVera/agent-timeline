/**
 * Individual node components for the pipeline flow graph.
 *
 * Three node types:
 *   UserNode     — entry point (user message)
 *   ToolNode     — a single tool call with collapsible input + result
 *   ResponseNode — assistant text response (end of a turn)
 *
 * | Copyright 2017-2026, Voxel51, Inc.
 * | `voxel51.com <https://voxel51.com/>`_
 */

import React, { useState } from "react";
import { Box, Collapse, Typography } from "@mui/material";
import BlockIcon from "@mui/icons-material/Block";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import PersonIcon from "@mui/icons-material/Person";
import SchemaIcon from "@mui/icons-material/Schema";
import { Markdown } from "@fiftyone/components";
import type { ToolFlowNode, ResponseFlowNode, UserFlowNode } from "../utils";
import {
  BORDER,
  CARD_2,
  FONT_MONO,
  FONT_SANS,
  TEXT_PRIMARY,
  TEXT_TERTIARY,
} from "../theme/tokens";

// ── Design constants ──────────────────────────────────────────────────────

const COLOR_USER = "#3b82f6";
const COLOR_TOOL = "#ff9950";
const COLOR_RESPONSE = "#7ab87c";

const STATUS_COLOR: Record<string, string> = {
  completed: "#7ab87c",
  blocked: "#f87171",
  delegated: "#a78bfa",
  awaiting_review: "#818cf8",
  executing: "#60a5fa",
};

const MONO_SX = {
  fontFamily: FONT_MONO,
  fontSize: "11px",
  lineHeight: "17.6px",
  whiteSpace: "pre-wrap" as const,
  wordBreak: "break-word" as const,
};

const MARKDOWN_SX = {
  fontSize: "0.875rem",
  lineHeight: 1.7,
  color: "rgba(255,255,255,0.88)",
  "& p": { mt: 0, mb: "0.5em" },
  "& ul,& ol": { pl: "1.5em", mb: "0.5em" },
  "& li": { mb: "0.2em" },
  "& code": {
    fontFamily: FONT_MONO,
    fontSize: "0.78rem",
    bgcolor: "rgba(255,255,255,0.08)",
    px: "0.35em",
    borderRadius: "3px",
  },
  "& pre": {
    bgcolor: "rgba(0,0,0,0.35)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "6px",
    p: 1.5,
    overflow: "auto",
    mb: "0.5em",
    "& code": { bgcolor: "transparent", px: 0 },
  },
  "& strong": { fontWeight: 700 },
  "& a": { color: "#60a5fa", textDecoration: "none" },
} as const;

// ── Value renderer ────────────────────────────────────────────────────────

const COLOR_KEY = "#7dd3fc";
const COLOR_VAL_STR = "#7ab87c";
const COLOR_VAL_NUM = "#fb923c";
const COLOR_PUNCT = "rgba(255,255,255,0.28)";

function RenderValue({ val }: { val: unknown }): React.ReactElement {
  if (val === null) return <span style={{ color: COLOR_VAL_NUM }}>null</span>;
  if (typeof val === "boolean" || typeof val === "number")
    return <span style={{ color: COLOR_VAL_NUM }}>{String(val)}</span>;
  if (typeof val === "string")
    return <span style={{ color: COLOR_VAL_STR }}>{`"${val}"`}</span>;
  return <span style={{ color: COLOR_VAL_STR }}>{JSON.stringify(val)}</span>;
}

function InputParams({ input }: { input: Record<string, unknown> }) {
  const entries = Object.entries(input);
  if (entries.length === 0) return null;
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "3px" }}>
      {entries.map(([k, v]) => (
        <Box key={k} sx={{ display: "flex", gap: "6px", flexWrap: "wrap", ...MONO_SX }}>
          <span style={{ color: COLOR_KEY }}>{k}</span>
          <span style={{ color: COLOR_PUNCT }}>=</span>
          <RenderValue val={v} />
        </Box>
      ))}
    </Box>
  );
}

function ResultBlock({ result }: { result: string }) {
  let parsed: unknown;
  try { parsed = JSON.parse(result); } catch { parsed = null; }

  if (parsed !== null && typeof parsed === "object") {
    const preview = JSON.stringify(parsed, null, 2);
    return (
      <Box
        component="pre"
        sx={{ m: 0, maxHeight: 180, overflowY: "auto", ...MONO_SX, color: COLOR_RESPONSE }}
      >
        {preview}
      </Box>
    );
  }
  return (
    <Typography sx={{ ...MONO_SX, color: COLOR_RESPONSE }}>{result}</Typography>
  );
}

// ── Node: User ────────────────────────────────────────────────────────────

export function UserNode({ node }: { node: UserFlowNode }) {
  return (
    <Box
      sx={{
        borderRadius: "10px",
        border: `1px solid rgba(59,130,246,0.45)`,
        borderTop: `3px solid ${COLOR_USER}`,
        bgcolor: "rgba(59,130,246,0.07)",
        px: 2.5,
        py: 1.75,
        fontFamily: FONT_SANS,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 1 }}>
        <PersonIcon sx={{ fontSize: 13, color: COLOR_USER }} />
        <Typography
          sx={{
            fontSize: "10px",
            fontWeight: 700,
            color: COLOR_USER,
            letterSpacing: "0.07em",
            textTransform: "uppercase",
          }}
        >
          User
        </Typography>
      </Box>
      <Typography sx={{ fontSize: "0.875rem", color: TEXT_PRIMARY, whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
        {node.text}
      </Typography>
    </Box>
  );
}

// ── Node: Tool ────────────────────────────────────────────────────────────

export function ToolNode({ node }: { node: ToolFlowNode }) {
  const [expanded, setExpanded] = useState(false);
  const statusColor = STATUS_COLOR[node.status] ?? COLOR_RESPONSE;
  const hasInput = Object.keys(node.input).length > 0;
  const hasBody = hasInput || node.result || node.blockedReason;

  return (
    <Box
      sx={{
        borderRadius: "10px",
        border: `1px solid rgba(255,153,80,0.35)`,
        borderTop: `3px solid ${COLOR_TOOL}`,
        bgcolor: CARD_2,
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <Box
        onClick={() => hasBody && setExpanded((p) => !p)}
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.25,
          px: 2.5,
          py: 1.5,
          cursor: hasBody ? "pointer" : "default",
          transition: "background 0.12s",
          "&:hover": hasBody ? { bgcolor: "rgba(255,255,255,0.03)" } : {},
        }}
      >
        <SchemaIcon sx={{ fontSize: 15, color: COLOR_TOOL, flexShrink: 0 }} />
        <Typography
          sx={{
            fontFamily: FONT_MONO,
            fontSize: "0.8rem",
            fontWeight: 600,
            color: COLOR_TOOL,
            flex: 1,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {node.name}
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, flexShrink: 0 }}>
          <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: statusColor }} />
          <Typography sx={{ fontSize: "10px", color: statusColor, fontFamily: FONT_MONO, letterSpacing: "0.04em" }}>
            {node.status}
          </Typography>
        </Box>
        {hasBody && (
          <ExpandMoreIcon
            sx={{
              fontSize: 16,
              color: TEXT_TERTIARY,
              flexShrink: 0,
              transition: "transform 0.2s",
              transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
            }}
          />
        )}
      </Box>

      {/* Collapsible body */}
      <Collapse in={expanded}>
        {hasInput && (
          <Box sx={{ px: 2.5, py: 1.5, borderTop: `1px solid ${BORDER}` }}>
            <Typography sx={{ fontSize: "9px", color: TEXT_TERTIARY, mb: 0.75, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>
              Input
            </Typography>
            <InputParams input={node.input} />
          </Box>
        )}

        {node.blockedReason && (
          <Box
            sx={{
              display: "flex",
              gap: 1,
              px: 2.5,
              py: 1.25,
              borderTop: `1px solid ${BORDER}`,
              bgcolor: "rgba(248,113,113,0.06)",
            }}
          >
            <BlockIcon sx={{ fontSize: 13, color: "#f87171", flexShrink: 0, mt: 0.15 }} />
            <Typography sx={{ ...MONO_SX, color: "#f87171" }}>{node.blockedReason}</Typography>
          </Box>
        )}

        {node.result && node.status !== "blocked" && (
          <Box sx={{ px: 2.5, py: 1.5, borderTop: `1px solid ${BORDER}`, bgcolor: "rgba(0,0,0,0.15)" }}>
            <Typography sx={{ fontSize: "9px", color: TEXT_TERTIARY, mb: 0.75, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>
              Result
            </Typography>
            <ResultBlock result={node.result} />
          </Box>
        )}
      </Collapse>
    </Box>
  );
}

// ── Node: Response ────────────────────────────────────────────────────────

const PREVIEW_CHARS = 280;

export function ResponseNode({ node }: { node: ResponseFlowNode }) {
  const long = node.text.length > PREVIEW_CHARS;
  const [expanded, setExpanded] = useState(!long);

  return (
    <Box
      sx={{
        borderRadius: "10px",
        border: `1px solid rgba(122,184,124,0.35)`,
        borderTop: `3px solid ${COLOR_RESPONSE}`,
        bgcolor: "rgba(122,184,124,0.06)",
        px: 2.5,
        py: 1.75,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 1 }}>
        <ChatBubbleOutlineIcon sx={{ fontSize: 13, color: COLOR_RESPONSE }} />
        <Typography
          sx={{
            fontSize: "10px",
            fontWeight: 700,
            color: COLOR_RESPONSE,
            letterSpacing: "0.07em",
            textTransform: "uppercase",
          }}
        >
          Response
        </Typography>
      </Box>
      <Box sx={MARKDOWN_SX}>
        <Markdown>{expanded ? node.text : node.text.slice(0, PREVIEW_CHARS) + "…"}</Markdown>
      </Box>
      {long && (
        <Typography
          onClick={() => setExpanded((p) => !p)}
          sx={{
            fontSize: "11px",
            color: TEXT_TERTIARY,
            cursor: "pointer",
            mt: 0.5,
            "&:hover": { color: TEXT_PRIMARY },
            userSelect: "none",
          }}
        >
          {expanded ? "Show less ↑" : "Show more ↓"}
        </Typography>
      )}
    </Box>
  );
}

// ── Connector ─────────────────────────────────────────────────────────────

export function FlowConnector() {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", my: 0.25 }}>
      <Box sx={{ width: "2px", height: "22px", bgcolor: "rgba(255,255,255,0.1)" }} />
      {/* Arrow head */}
      <Box
        sx={{
          width: 0,
          height: 0,
          borderLeft: "5px solid transparent",
          borderRight: "5px solid transparent",
          borderTop: "7px solid rgba(255,255,255,0.1)",
        }}
      />
    </Box>
  );
}
