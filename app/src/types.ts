/**
 * Shared types for the Agent Timeline panel.
 *
 * | Copyright 2017-2026, Voxel51, Inc.
 * | `voxel51.com <https://voxel51.com/>`_
 */

export type ToolStatus =
  | "executing"
  | "completed"
  | "blocked"
  | "awaiting_review"
  | "delegated";

export interface ToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
  status: ToolStatus;
  result?: string;
  blockedReason?: string;
}

export type TextBlock = { type: "text"; text: string };
export type ToolBlock = { type: "tool"; toolCallId: string };
export type MessageBlock = TextBlock | ToolBlock;

export interface Message {
  id: string;
  role: "user" | "assistant";
  blocks: MessageBlock[];
  toolCallsById: Record<string, ToolCall>;
  timestamp?: number;
}

export interface ConversationSummary {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}
