# 🏇 PMU Proxy

Mini serveur Node.js qui relaie les données de `online.pmu.fr` pour WILINK-PMU.
À déployer sur n'importe quel serveur avec accès internet (Render, Railway, VPS...).

## Installation

```bash
cd pmu-proxy
npm install
node server.js
```

## Endpoints

| Route | Description |
|-------|-------------|
| `GET /health` | Healthcheck |
| `GET /programme?date=20260222` | Programme du jour |
| `GET /resultats/1/3?date=20260222` | Résultats R1C3 |
| `GET /partants/1/3?date=20260222` | Partants R1C3 |
| `GET /cotes/1/3?date=20260222` | Cotes en direct |

## Variables d'environnement

```env
PORT=3001                          # Port du serveur (défaut: 3001)
ALLOWED_ORIGINS=https://ton-app.com  # CORS (défaut: * = tout autorisé)
```

## Déploiement gratuit sur Render.com

1. Créer un compte sur [render.com](https://render.com)
2. New → Web Service → Connect a repo (ou upload ce dossier)
3. Build command : `npm install`
4. Start command : `node server.js`
5. Copier l'URL fournie (ex: `https://pmu-proxy-xxxx.onrender.com`)
6. Mettre cette URL dans `application.yml` :
   ```yaml
   application:
     pmu:
       proxy-url: https://pmu-proxy-xxxx.onrender.com
   ```

## Déploiement sur Railway

```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

## Test local

```bash
curl http://localhost:3001/health
curl "http://localhost:3001/programme?date=20260222"
curl "http://localhost:3001/resultats/1/1"
```
