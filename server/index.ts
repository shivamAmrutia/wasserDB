import 'dotenv/config';
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());

app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse, null, 2)}`;
      }

      // shortens the express logs to 80 characters
      // if (logLine.length > 80) {
      //   logLine = logLine.slice(0, 79) + "…";
      // }

      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    log("Setting up routes...");
    const server = await registerRoutes(app);
    log("Routes setup completed");

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      log(`Error: ${message}`);
      res.status(status).json({ message });
    });

    // In development mode, skip static file serving
    if (app.get("env") === "development") {
      log("Development mode detected - skipping static file serving");
      await setupVite(app, server);
    } else {
      log("Production mode detected - setting up static file serving");
      serveStatic(app);
    }

    const port = process.env.PORT ? parseInt(process.env.PORT) : 5000;
    const host = "0.0.0.0";

    server.listen(port, host, () => {
      log(`Server is running on http://${host}:${port}`);
    });

  } catch (error) {
    log(`Fatal error during startup: ${error}`);
    process.exit(1);
  }
})();