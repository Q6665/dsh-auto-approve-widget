# dsh-auto-approve-widget

One click beside the composer switches the current session to **Auto review**: each tool call is checked by the model and approved without asking you one by one. Click again to go back to normal approvals.

## Features

- A small pet-fish widget under the composer; clicking it toggles the current session between ask and Auto review.
- Per-session only — it never changes your global permission default.
- Drag to reposition; the position is remembered locally in the browser (dsh.autoapprove.fish.pos).
- A small label under the fish shows the current mode.

## Install

dsh plugin --profile desktop add dsh-auto-approve-widget

## Requirements

The auto permission preset is provided by @deepseek-ai/dsh-experimental-auto-review. Without that plugin enabled, the toggle reports a failed switch.

## Notes

- Auto review runs an extra model pass for each tool call, so it costs more tokens.
- It only affects the current session; switching back uses the normal preset (usually workspace-write).
- The fish artwork is local; the OpenMoji orca asset is CC BY-SA 4.0.
