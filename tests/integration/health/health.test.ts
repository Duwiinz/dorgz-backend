import { healthCheck } from "../../helpers/requests";

describe("health API", () => {
  it("returns the service health status", async () => {
    const response = await healthCheck();

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
    });
  });
});
