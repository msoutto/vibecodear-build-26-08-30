export async function retry(fn, attempts = 3, delayMs = 100, logger = console) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      logger.warn?.(`attempt ${i + 1} failed: ${err.message}`);
      if (i < attempts - 1) {
        await new Promise((res) => setTimeout(res, delayMs));
      }
    }
  }
  logger.error?.(`all ${attempts} attempts failed: ${lastErr?.message}`);
  throw lastErr;
}
