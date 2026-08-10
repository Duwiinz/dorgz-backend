export const loggerMock = {
  trace: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  fatal: jest.fn(),
};

export function resetLoggerMock(): void {
  Object.values(loggerMock).forEach((mock) => mock.mockClear());
}
