import { Request, Response } from "express";
import { config } from "../config/env";

const { version } = require("../../package.json") as {
  version: string;
};

export const getHealth = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    status: "healthy",
    service: "dorgz-backend",
    version,
    environment: config.nodeEnv,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};
