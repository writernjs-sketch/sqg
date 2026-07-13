import express from "express";
import path from "path";
import fs from "fs/promises";
import { createServer as createViteServer } from "vite";
import { INITIAL_SETTINGS, INITIAL_SERVICES, INITIAL_POSTS, INITIAL_INQUIRIES } from "./src/data";

async function startServer() {
  const app = express();
  const PORT = 3000;
  const DB_PATH = path.join(process.cwd(), "db.json");

  // Support large base64 image uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Helper to read database state
  async function readDb() {
    try {
      const exists = await fs.access(DB_PATH).then(() => true).catch(() => false);
      if (!exists) {
        // Initialize with default mock data if not existing
        const initialDb = {
          settings: INITIAL_SETTINGS,
          services: INITIAL_SERVICES,
          posts: INITIAL_POSTS,
          inquiries: INITIAL_INQUIRIES
        };
        await fs.writeFile(DB_PATH, JSON.stringify(initialDb, null, 2), "utf-8");
        return initialDb;
      }
      const data = await fs.readFile(DB_PATH, "utf-8");
      return JSON.parse(data);
    } catch (err) {
      console.error("Error reading database:", err);
      return {
        settings: INITIAL_SETTINGS,
        services: INITIAL_SERVICES,
        posts: INITIAL_POSTS,
        inquiries: INITIAL_INQUIRIES
      };
    }
  }

  // Helper to write database state
  async function writeDb(dbData: any) {
    try {
      await fs.writeFile(DB_PATH, JSON.stringify(dbData, null, 2), "utf-8");
      return true;
    } catch (err) {
      console.error("Error writing database:", err);
      return false;
    }
  }

  // Helper to update src/data.ts directly so changes are committed to the codebase
  async function updateDataTs(dbData: any) {
    try {
      const { settings, services, posts, inquiries } = dbData;
      if (!settings || !services || !posts || !inquiries) {
        console.warn("[Server] Skipping data.ts update because some fields are missing");
        return false;
      }
      const dataTsContent = `import { WebsiteSettings, ServiceItem, PostItem, InquiryItem } from './types';

export const INITIAL_SETTINGS: WebsiteSettings = ${JSON.stringify(settings, null, 2)};

export const INITIAL_SERVICES: ServiceItem[] = ${JSON.stringify(services, null, 2)};

export const INITIAL_POSTS: PostItem[] = ${JSON.stringify(posts, null, 2)};

export const INITIAL_INQUIRIES: InquiryItem[] = ${JSON.stringify(inquiries, null, 2)};
`;
      await fs.writeFile(path.join(process.cwd(), "src", "data.ts"), dataTsContent, "utf-8");
      console.log("[Server] Successfully updated src/data.ts with new database content!");
      return true;
    } catch (err) {
      console.error("[Server] Error writing src/data.ts:", err);
      return false;
    }
  }

  // --- API Endpoints ---
  app.get("/api/db", async (req, res) => {
    const db = await readDb();
    res.json(db);
  });

  app.post("/api/db", async (req, res) => {
    // 1. Save to JSON DB
    const successDb = await writeDb(req.body);
    // 2. Also write directly to src/data.ts file so that changes are bundled into the compiled code permanently
    const successDataTs = await updateDataTs(req.body);
    
    if (successDb || successDataTs) {
      res.json({ status: "success", message: "Database saved successfully" });
    } else {
      res.status(500).json({ status: "error", message: "Failed to write database" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
