import { Request, Response } from "express";
import { getBanks } from "../services/bank.service";

export const getAllBanks = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    message: "Banks retrieved successfully.",
    data: getBanks(),
  });
};
