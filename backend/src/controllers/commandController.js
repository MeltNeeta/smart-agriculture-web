import { query } from '../db.js'
import { HttpError, asyncHandler, parseId } from '../utils.js'
import { expireStale, formatCommand } from '../services/commandService.js'

// GET /api/commands/:id - lets the UI show pending -> sent -> acked/failed/expired
export const getCommand = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id)
  await expireStale()
  const {
    rows: [row],
  } = await query('SELECT * FROM device_commands WHERE id = $1', [id])
  if (!row) throw new HttpError(404, 'Command not found')
  res.json({ command: formatCommand(row) })
})
