export async function fetchBoardJson(url, label, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`${label} request failed (${response.status}).`);
    return await response.json();
  } catch (error) {
    if (controller.signal.aborted) throw new Error(`${label} request timed out. Reload to try again.`);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
