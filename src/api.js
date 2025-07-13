// export const BASE_URL = "http://localhost:4000/api";
export const BASE_URL = "https://billboard-server.vercel.app/api";

export async function fetchAssets(screenId) {
  const today = new Date().toISOString().slice(0, 10);
  const res = await fetch(`${BASE_URL}/assets/${screenId}`);
  if (!res.ok) throw new Error("Asset fetch failed");
  return res.json();
}
