import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

function toDayKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

async function topLanguageThisWeek(events) {
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const repoNames = new Set();
  for (const ev of events) {
    if (ev.type !== "PushEvent") continue;
    if (new Date(ev.created_at).getTime() < cutoff) continue;
    repoNames.add(ev.repo.name);
  }
  if (repoNames.size === 0) return null;

  const totals = {};
  const results = await Promise.all(
    Array.from(repoNames)
      .slice(0, 6)
      .map(async (repo) => {
        try {
          const r = await fetch(`https://api.github.com/repos/${repo}/languages`, {
            headers: {
              Accept: "application/vnd.github+json",
              "X-GitHub-Api-Version": "2022-11-28",
            },
          });
          if (!r.ok) return null;
          return await r.json();
        } catch {
          return null;
        }
      }),
  );

  for (const lang of results) {
    if (!lang) continue;
    for (const [name, bytes] of Object.entries(lang)) {
      totals[name] = (totals[name] ?? 0) + bytes;
    }
  }

  const ranked = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  return ranked[0]?.[0] ?? null;
}

async function fetchGitHubStats() {
  const username =
    process.env.GITHUB_USERNAME?.trim() ||
    process.env.VITE_PUBLIC_GITHUB_USERNAME?.trim() ||
    "joshuahan07";

  const base = {
    username,
    commitsThisMonth: 0,
    topLanguage: null,
    streakDays: 0,
    lastUpdated: new Date().toISOString(),
  };

  try {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=100`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
      },
    );

    if (!res.ok) {
      return { ...base, error: `github_${res.status}` };
    }

    const events = await res.json();
    const now = new Date();

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const commitsThisMonth = events.reduce((total, ev) => {
      if (ev.type !== "PushEvent") return total;
      const when = new Date(ev.created_at);
      if (when < monthStart) return total;
      return total + (ev.payload?.commits?.length ?? 0);
    }, 0);

    const pushDays = new Set();
    for (const ev of events) {
      if (ev.type !== "PushEvent") continue;
      pushDays.add(toDayKey(new Date(ev.created_at)));
    }

    let streakDays = 0;
    const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (!pushDays.has(toDayKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
      if (!pushDays.has(toDayKey(cursor))) {
        return {
          ...base,
          commitsThisMonth,
          topLanguage: await topLanguageThisWeek(events),
          streakDays: 0,
        };
      }
    }
    while (pushDays.has(toDayKey(cursor))) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    return {
      ...base,
      commitsThisMonth,
      topLanguage: await topLanguageThisWeek(events),
      streakDays,
    };
  } catch (err) {
    return {
      ...base,
      error: err instanceof Error ? err.message : "unknown",
    };
  }
}

const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "64kb" }));

app.get("/api/spotify", (_req, res) => {
  res.json({
    isPlaying: false,
    title: "Moon River",
    artist: "Frank Ocean",
    album: "Endless",
    url: "https://open.spotify.com/",
    updatedAt: new Date().toISOString(),
    stub: true,
  });
});

app.get("/api/github-stats", async (_req, res) => {
  const stats = await fetchGitHubStats();
  res.json(stats);
});

app.use("/api", (req, res) => {
  res.status(404).json({ error: "not_found" });
});

const dist = path.join(ROOT, "dist");
const isProd = process.env.NODE_ENV === "production";

if (isProd) {
  app.use(express.static(dist, { maxAge: "1h" }));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) {
      return next();
    }
    res.sendFile(path.join(dist, "index.html"), (err) => {
      if (err) next(err);
    });
  });
}

const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 8787);
const CLIENT_DEV_URL =
  process.env.VITE_DEV_URL?.trim() || "http://localhost:3000";

if (!isProd) {
  app.get("/", (_req, res) => {
    res
      .status(200)
      .type("html")
      .send(
        `<!doctype html><html><body style="font-family:system-ui;background:#0a0a0f;color:#e2e8f0;padding:2rem"><h1>API server</h1><p>Open the portfolio at <a href="${CLIENT_DEV_URL}" style="color:#fbbf24">${CLIENT_DEV_URL}</a> while <code>npm run dev</code> is running.</p></body></html>`,
      );
  });
}

const server = app.listen(PORT, () => {
  const mode = isProd ? "API + static" : "API";
  console.log(`${mode} on http://localhost:${PORT}`);
});

server.on("error", (err) => {
  if (err && "code" in err && err.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Stop the other process or set SERVER_PORT.`,
    );
    process.exit(1);
  }
  console.error(err);
  process.exit(1);
});

if (isProd) {
  app.use((err, _req, res, _next) => {
    console.error(err);
    if (!res.headersSent) {
      res.status(500).type("text").send("Internal Server Error");
    }
  });
}
