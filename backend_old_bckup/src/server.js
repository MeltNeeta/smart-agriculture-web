import express from "express";
import "dotenv/config";
import cors from "cors";
import helmet from "helmet";
import { router as hydroRoute } from "./routes/hydroRoute.js"

const app = express();

app.use(cors({
    origin: "http://localhost:5500",
    credentials: true
}));

app.use(express.json());
app.use(helmet({
    strictTransportSecurity: false,
}));

app.use(express.static("public"));
app.use("/api/hydro", hydroRoute);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
