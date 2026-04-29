# Agent Timeline

A [FiftyOne](https://github.com/voxel51/fiftyone) plugin that visualizes the
step-by-step pipeline flow of every
[Voxel Data Agent](https://github.com/voxel51/voxel-data-agent) conversation as
an interactive node graph — similar to a ComfyUI workflow diagram.



https://github.com/user-attachments/assets/c9d3eb74-b56f-4be6-9fde-328e6a824326



## Overview

When the Voxel Data Agent handles a request it may call several FiftyOne
operators in sequence before producing a final answer. The **Agent Timeline**
panel makes that execution path visible: select any past conversation from the
dropdown and the panel renders each step as a connected node:

| Node | Color | Description |
|------|-------|-------------|
| **User** | Blue | The original message that triggered the agent |
| **Tool call** | Orange | A single operator invoked by the agent — click to expand inputs and result |
| **Response** | Green | The agent's final text answer for that turn |

Multi-turn conversations chain naturally: each new User node starts immediately
after the previous Response node.

## Requirements

-   [FiftyOne](https://github.com/voxel51/fiftyone) ≥ 1.0.0
-   [Voxel Data Agent](https://github.com/voxel51/voxel-data-agent) plugin
    installed and with at least one saved conversation

> The Agent Timeline reads conversation data from the `voxel_agent`
> ExecutionStore written by the Voxel Data Agent. Both plugins must be running
> in the same FiftyOne instance.

## Installation

### From GitHub

```shell
fiftyone plugins download \
    https://github.com/voxel51/agent-timeline \
    --plugin-names voxel51/agent-timeline
```

### Local / development

```shell
# 1. Clone the repo
git clone https://github.com/voxel51/agent-timeline
cd agent-timeline

# 2. Build the JS bundle
cd app
corepack enable
yarn install
yarn build
cd ..

# 3. Symlink into FiftyOne's plugins directory
ln -s "$(pwd)" "$(python -c 'import fiftyone as fo; print(fo.config.plugins_dir)')/agent-timeline"
```

## Usage

1.  Launch the FiftyOne App with the Voxel Data Agent active and send at least
    one message so a conversation is saved:

```python
import fiftyone as fo

dataset = fo.load_dataset("my-dataset")
session = fo.launch_app(dataset)
```

2.  Open the **Pipeline Timeline** panel from the panel browser (Timeline icon).

3.  Select a conversation from the dropdown — the flow graph renders
    immediately.

4.  Click any **Tool** node to expand it and inspect:
    -   **Input** — the exact parameters passed to the operator
    -   **Result** — the operator's return value (formatted JSON when available)

5.  Use the **refresh** button (↺) to reload the conversation list or re-fetch
    the selected conversation after new messages arrive.

## Panel

### Pipeline Timeline

Displays the full execution graph for a selected conversation.

```
┌─────────────────────────────────────────┐
│ 👤 USER                                 │  ← entry point
│  "find near-duplicate images"           │
└─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│ ⚙️  compute_similarity     ● completed  │  ← click to expand
│  ─────────────────────────────────────  │
│  INPUT                                  │
│  brain_key = "img_sim"                  │
│  model     = "clip-vit-base32-torch"    │
│  ─────────────────────────────────────  │
│  RESULT                                 │
│  { "operation_id": "...", ... }         │
└─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│ ⚙️  find_near_duplicates    ● completed  │
└─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│ 📝 RESPONSE                             │  ← long text collapses
│  "I found 23 near-duplicate images…"   │
└─────────────────────────────────────────┘
```

Tool nodes with a **blocked** status (red dot) show the reason the operator was
rejected. Delegated operations are marked with a **scheduled** badge (purple).

## Development

```shell
cd app

# Watch mode — rebuilds on every file save
yarn dev

# Type-check
yarn tsc --noEmit

# Lint
yarn lint
```

Set `FIFTYONE_DIR` to your FiftyOne source tree if you need to resolve
`@fiftyone/*` packages locally:

```shell
FIFTYONE_DIR=/path/to/fiftyone yarn build
```

## License

Apache 2.0 — see [LICENSE](LICENSE).
