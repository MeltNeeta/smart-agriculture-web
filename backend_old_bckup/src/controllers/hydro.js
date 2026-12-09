import { pool } from "../db/database.js";

export async function getHydroData(req, res, next) {
    try {
        const result = await pool.query(` 
            SELECT *
            FROM hydro_readings
            ORDER BY recorded_at;
        `)

        res.status(200).json(result.rows)
    } catch (error) {
        next(error);
    }
}