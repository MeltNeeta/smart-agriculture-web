import express from "express";
import * as controllers from "../controllers/hydro.js"
export const router = express.Router();

router.get("/", controllers.getHydroData)