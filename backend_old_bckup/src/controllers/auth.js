import pool from "../db/database.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import "dotenv/config";

export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const result = await pool.query(`
            SELECT 
                id,
                username,
                password_hash,
                role
            FROM users WHERE email = $1 
        `, [email.trim().toLowerCase()]);

        if (result.rows.length === 0) {
            return res.status(401).json({
                error: "Wrong Credentials"
            });
        }

        const user = result.rows[0]

        const isPasswordCorrect = await bcrypt.compare(password, user.password_hash);

        if (isPasswordCorrect) {
            const token = jwt.sign(
                { username: user.username, role: user.role },
                process.env.JWT_SECRET,
                {
                    subject: String(user.id),
                    expiresIn: "1h",
                    algorithm: "HS256"
                }
            );

            res.status(200).json({
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    role: user.role
                }
            });
        } else {
            res.status(401).json("Wrong Credentials");
        };
    } catch (error) {
        next(error);
    }
}