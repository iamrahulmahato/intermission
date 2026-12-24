export function isDevToolsEnabled(): boolean {
  return process.env.NODE_ENV === "development";
}

export function assertDevTools(): void {
  if (!isDevToolsEnabled()) {
    throw new Error("The owner tools only run in development.");
  }
}
