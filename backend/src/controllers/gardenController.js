import { asyncHandler, requireEnum } from '../utils.js'
import { issueCommand } from '../services/commandService.js'

// PATCH /api/garden/mode   { mode: "AUTO" | "MANUAL" }   (ADMIN) -> 202 + command
// system_state.garden_mode is updated when the ESP32 acknowledges the command.
export const setMode = asyncHandler(async (req, res) => {
  const mode = requireEnum(req.body?.mode, ['AUTO', 'MANUAL'], 'mode')
  const result = await issueCommand({
    type: 'GARDEN_MODE_SET',
    payload: { mode },
    user: req.user,
    activityMessage: `${req.user.name} meminta mode taman ${mode}`,
  })
  res.status(202).json(result)
})
