/**
 * PMU Proxy Server
 * Relaie les données online.pmu.fr pour WILINK-PMU
 * Déployer sur Render / Railway / n'importe quel VPS avec internet
 *
 * Endpoints :
 *   GET /programme?date=YYYYMMDD       → Programme du jour
 *   GET /resultats/:R/:C?date=...      → Résultats d'une course
 *   GET /partants/:R/:C?date=...       → Partants d'une course
 *   GET /cotes/:R/:C?date=...          → Cotes en direct
 *   GET /health                        → Healthcheck
 */

const https = require("https");
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3001;
const BASE_URL = "online.pmu.fr";

// ─── CORS : autoriser uniquement le backend WILINK ───
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS.split(",")
        : "*",
}));

// ─── Utilitaires ───────────────────────────────────

function formatDate(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}${m}${d}`;
}

function fetchJSON(path) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: BASE_URL,
            path,
            method: "GET",
            headers: {
                "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                Accept: "application/json, text/plain, */*",
                "Accept-Language": "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7",
                "Cache-Control": "no-cache",
                Pragma: "no-cache",
                Referer: "https://www.pmu.fr/",
                Origin: "https://www.pmu.fr",
            },
            timeout: 15000,
        };

        const req = https.get(options, (res) => {
            let data = "";
            res.on("data", (chunk) => (data += chunk));
            res.on("end", () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(data) });
                } catch (e) {
                    reject(new Error(`Parse error (HTTP ${res.statusCode}): ${data.substring(0, 200)}`));
                }
            });
        });

        req.on("error", reject);
        req.on("timeout", () => {
            req.destroy();
            reject(new Error("Timeout connecting to online.pmu.fr"));
        });
    });
}

// ─── Endpoints ────────────────────────────────────

/** GET /health */
app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

/** GET /programme?date=YYYYMMDD */
app.get("/programme", async (req, res) => {
    const date = req.query.date || formatDate();
    try {
        const { status, data } = await fetchJSON(`/rest/catalog/v2/programmes/${date}`);

        const reunions = data?.programme?.reunions || [];
        const courses = [];

        for (const reunion of reunions) {
            const numReunion = reunion.numOfficiel;
            const hippodrome = reunion.hippodrome?.libelleCourt || "Inconnu";
            const pays = reunion.hippodrome?.pays?.libelle || "France";

            for (const c of reunion.courses || []) {
                const numCourse = c.numOfficiel;
                courses.push({
                    refCode: `${date}-R${numReunion}C${numCourse}`,
                    numReunion,
                    numCourse,
                    hippodrome,
                    pays,
                    libelle: c.libelle || `Course ${numCourse}`,
                    heureDepart: c.heureDepart || null,
                    nombrePartants: c.nombreDeclaresPartants || 10,
                    distance: c.distance || null,
                    statut: c.statut || "PROGRAMMEE",
                });
            }
        }

        res.json({ success: true, date, courses, total: courses.length });
    } catch (err) {
        console.error("❌ /programme error:", err.message);
        res.status(502).json({ success: false, error: err.message });
    }
});

/** GET /resultats/:numReunion/:numCourse?date=YYYYMMDD */
app.get("/resultats/:R/:C", async (req, res) => {
    const date = req.query.date || formatDate();
    const { R, C } = req.params;
    try {
        const path = `/rest/catalog/v2/programmes/${date}/R${R}/C${C}/rapports`;
        const { data } = await fetchJSON(path);

        const arrivee = (data.arrivee || []).map((a) => a.numPmu);
        const arriveeStr = arrivee.join("-");
        const rapports = (data.rapports || []).map((r) => ({
            type: r.codePari,
            rapport: r.rapport,
            combinaison: r.combinaison,
        }));

        res.json({ success: true, arrivee: arriveeStr, definitif: arrivee.length > 0, rapports });
    } catch (err) {
        console.error(`❌ /resultats/${R}/${C} error:`, err.message);
        res.status(502).json({ success: false, error: err.message });
    }
});

/** GET /partants/:numReunion/:numCourse?date=YYYYMMDD */
app.get("/partants/:R/:C", async (req, res) => {
    const date = req.query.date || formatDate();
    const { R, C } = req.params;
    try {
        const path = `/rest/catalog/v2/programmes/${date}/R${R}/C${C}/participants`;
        const { data } = await fetchJSON(path);

        const partants = (data.participants || []).map((p) => ({
            numero: p.numPmu,
            nom: p.nom,
            jockey: p.driver || p.jockey || "Inconnu",
            entraineur: p.entraineur || "Inconnu",
            age: p.age || "?",
            corde: p.placeCorde || "?",
        }));

        res.json({ success: true, partants });
    } catch (err) {
        res.status(502).json({ success: false, error: err.message });
    }
});

/** GET /cotes/:numReunion/:numCourse?date=YYYYMMDD */
app.get("/cotes/:R/:C", async (req, res) => {
    const date = req.query.date || formatDate();
    const { R, C } = req.params;
    try {
        const path = `/rest/catalog/v2/programmes/${date}/R${R}/C${C}/cotes`;
        const { data } = await fetchJSON(path);

        const cotes = Object.entries(data.cotesParticipants || {}).map(([num, val]) => ({
            cheval: parseInt(num),
            cote: val,
        }));

        res.json({ success: true, cotes });
    } catch (err) {
        res.status(502).json({ success: false, error: err.message });
    }
});

// ─── Démarrage ────────────────────────────────────
app.listen(PORT, () => {
    console.log(`\n🏇 PMU Proxy démarré sur le port ${PORT}`);
    console.log(`   → Healthcheck : http://localhost:${PORT}/health`);
    console.log(`   → Programme   : http://localhost:${PORT}/programme`);
    console.log(`   → Résultats   : http://localhost:${PORT}/resultats/1/1`);
    console.log(`\nPour changer le port : PORT=8090 node server.js\n`);
});
