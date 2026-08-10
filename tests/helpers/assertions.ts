import type { Response } from "supertest";

export function expectSuccessResponse(
  response: Response,
  statusCode = 200
): void {
  expect(response.status).toBe(statusCode);
  expect(response.body).toMatchObject({
    success: true,
  });
}

export function expectErrorResponse(
  response: Response,
  statusCode: number,
  code?: string
): void {
  expect(response.status).toBe(statusCode);
  expect(response.body).toMatchObject({
    success: false,
  });

  if (code) {
    expect(response.body.code).toBe(code);
  }
}

export function expectDocumentToMatch<T extends Record<string, unknown>>(
  document: T | undefined,
  expected: Partial<T>
): void {
  expect(document).toBeDefined();
  expect(document).toMatchObject(expected);
}
