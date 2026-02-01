import express from "express";
import { randomUUID } from "crypto";
import pg from "pg";
import { createClient } from "redis";

const PORT = parseInt(process.env.PORT ?? "8080", 10);
const DATABASE_URL = process.env.DATABASE_URL;
const REDIS_URL = process.env.REDIS_URL;

if (!DATABASE_URL || !REDIS_URL) {
    throw new Error("Missing DATABASE_URL or REDIS_URL env var");
}

const app = express();
app.use(express.json({ limit: "1mb" }));

const pool = new pg.Pool({ connectionString: DATABASE_URL });
const redis = new createClient({ url: REDIS_URL });

async function initDb() {
    const schema = await import ("node:fs/promises").then(fs => fs.readFile(new URL("./schema.sql", import.meta.url), "utf-8"));
    await pool.query(schema)
}

app.get("/healthz", async (_req, res) => {
    try {
        await pool.query("SELECT 1");
        res.status(200).json({ ok: true });
    } catch (e) {
        res.status(500).json({ ok: false, error: String(e) });
    }
});

app.post("/tickets", async (req, res) => {
    const inputText = (req.body?.text ?? "").toString().trim();
    if (!inputText) return res.status(400).json({ error: "Body must include { text }" });

    const id = randomUUID();

    await pool.query(
        "INSERT INTO tickets (id, status, input_text) VALUES ($1 $2 $3)",
        [id, "queued", inputText]
    );

    // Enqueue job (simple: push ticket id)
    await redis.lPush("ticket_jobs", id);

    res.status(201).json({ id, status: "queued" });
});

app.get("/tickets/:id", async (req, res) => {
    const id = req.params.id;
    const { rows } = await pool.query( 
        "SELECT id, created_at, status, results_json FROM tickets WHERE id = $1",
        [id]
    );

    if (rows.length === 0) return res.status(404).json({ error: "Not found "});
    res.json(rows[0]);
});

async function main() {
    await redis.connect();
    await initDb();

    app.list(PORT, () => {
        console.log(`API listening on :${PORT}`);
    });
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});