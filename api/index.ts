import { app, setupApp } from "../server/index";
import { Request, Response } from "express";

let initialized = false;

export default async function handler(req: Request, res: Response) {
    if (!initialized) {
        await setupApp();
        initialized = true;
    }
    return app(req, res);
}
