import { app, setupApp } from "../server/index";
import { Request, Response } from "express";

let initialized = false;

export default async function handler(req: Request, res: Response) {
    try {
        if (!initialized) {
            await setupApp();
            initialized = true;
        }
        // Express app handle returns void, but we need to ensure the request is finished
        // On Vercel, the process might be terminated if this resolves too early
        return new Promise<void>((resolve, reject) => {
            res.on('finish', resolve);
            res.on('error', reject);
            app(req, res);
        });
    } catch (error) {
        console.error("Vercel Handler Error:", error);
        if (!res.headersSent) {
            res.status(500).json({ message: "Internal Server Error during initialization" });
        }
    }
}
