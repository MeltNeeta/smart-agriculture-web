// db can be the pool or a transaction client.
export const logActivity = (db, type, message, userId = null) =>
  db.query('INSERT INTO activity_log (type, message, user_id) VALUES ($1, $2, $3)', [type, message, userId])
