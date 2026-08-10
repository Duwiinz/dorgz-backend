import request from "supertest";
import { createApp } from "../../src/app";

const app = createApp();

export const api = request(app);

export function initializePayment(payload: Record<string, unknown>) {
  return api.post("/api/v1/payments/initialize").send(payload);
}

export function createOrganization(payload: Record<string, unknown>) {
  return api.post("/api/v1/organizations/register").send(payload);
}

export function login(payload: Record<string, unknown>) {
  return api.post("/api/v1/auth/login").send(payload);
}

export function healthCheck() {
  return api.get("/health");
}
