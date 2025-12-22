import express, { type Express } from "express";
import fs from "fs";
import path from "path";

export function serveStatic(app: Express) {
  // In production (dist/index.cjs), static files are in the same directory
  // In development, they are in dist (if built) or handled by Vite
  const distPath = path.resolve(__dirname);

  // We only care about this in production/preview where files are built
  if (process.env.NODE_ENV === "production" && fs.existsSync(path.join(distPath, "index.html"))) {
    app.use(express.static(distPath));

    // fall through to index.html if the file doesn't exist
    app.use("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        return next();
      }
      res.sendFile(path.resolve(distPath, "index.html"));
    });
  }
}
