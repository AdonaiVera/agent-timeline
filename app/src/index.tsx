/**
 * Agent Timeline Plugin — Entry Point.
 *
 * | Copyright 2017-2026, Voxel51, Inc.
 * | `voxel51.com <https://voxel51.com/>`_
 */

import { PluginComponentType, registerComponent } from "@fiftyone/plugins";
import TimelineIcon from "@mui/icons-material/Timeline";
import { AgentTimelinePanel } from "./components/AgentTimelinePanel";

registerComponent({
  name: "agent_timeline",
  label: "Pipeline Timeline",
  component: AgentTimelinePanel,
  type: PluginComponentType.Panel,
  activator: () => true,
  Icon: TimelineIcon,
});
