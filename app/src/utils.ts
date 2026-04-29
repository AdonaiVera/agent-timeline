/**
 * Helpers for converting stored conversation messages into a flat list of
 * flow nodes suitable for the pipeline graph view.
 *
 * | Copyright 2017-2026, Voxel51, Inc.
 * | `voxel51.com <https://voxel51.com/>`_
 */

import type { Message, MessageBlock, TextBlock, ToolBlock, ToolCall, ToolStatus } from "./types";

// ── Flow node types ───────────────────────────────────────────────────────

export interface UserFlowNode {
  kind: "user";
  id: string;
  text: string;
}

export interface ToolFlowNode {
  kind: "tool";
  id: string;
  name: string;
  input: Record<string, unknown>;
  status: ToolStatus;
  result?: string;
  blockedReason?: string;
}

export interface ResponseFlowNode {
  kind: "response";
  id: string;
  text: string;
}

export type FlowNode = UserFlowNode | ToolFlowNode | ResponseFlowNode;

// ── Deserialization ───────────────────────────────────────────────────────

export function deserializeMessages(
  raw: Array<Record<string, unknown>>,
  prefix = "msg"
): Message[] {
  return raw.map((msg, idx) => {
    if (Array.isArray(msg.blocks)) {
      return {
        id: (msg.id as string) || `${prefix}-${idx}`,
        role: msg.role as "user" | "assistant",
        blocks: msg.blocks as MessageBlock[],
        toolCallsById: (msg.toolCallsById as Record<string, ToolCall>) || {},
        timestamp: (msg.timestamp as number) || undefined,
      };
    }
    return {
      id: `${prefix}-${idx}`,
      role: msg.role as "user" | "assistant",
      blocks: [{ type: "text" as const, text: typeof msg.content === "string" ? msg.content : "" }],
      toolCallsById: {},
      timestamp: undefined,
    };
  });
}

// ── Flow extraction ───────────────────────────────────────────────────────

export function extractFlowNodes(messages: Message[]): FlowNode[] {
  const nodes: FlowNode[] = [];
  let idx = 0;

  for (const msg of messages) {
    if (msg.role === "user") {
      const text = (msg.blocks.find((b) => b.type === "text") as TextBlock | undefined)?.text ?? "";
      if (text.trim()) {
        nodes.push({ kind: "user", id: `n${idx++}`, text });
      }
    } else {
      for (const block of msg.blocks) {
        if (block.type === "text") {
          const text = (block as TextBlock).text.trim();
          if (text) {
            nodes.push({ kind: "response", id: `n${idx++}`, text });
          }
        } else if (block.type === "tool") {
          const tc = msg.toolCallsById[(block as ToolBlock).toolCallId];
          if (tc) {
            nodes.push({
              kind: "tool",
              id: `n${idx++}`,
              name: tc.name,
              input: tc.input,
              status: tc.status,
              result: tc.result,
              blockedReason: tc.blockedReason,
            });
          }
        }
      }
    }
  }

  return nodes;
}
