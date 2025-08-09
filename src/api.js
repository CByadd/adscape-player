// export const BASE_URL = "http://localhost:4000/api";
export const BASE_URL = "https://billboard-server.vercel.app/api";

export async function fetchAssets(screenId) {
  const today = new Date().toISOString().slice(0, 10);
  console.log(`🔍 Fetching assets for screen ${screenId} on ${today}`);
  
  const res = await fetch(`${BASE_URL}/assets/${screenId}`);
  console.log(`📡 Response status: ${res.status}`);
  
  if (!res.ok) {
    const errorText = await res.text();
    console.error(`❌ Asset fetch failed: ${res.status} - ${errorText}`);
    throw new Error(`Asset fetch failed: ${res.status}`);
  }
  
  const data = await res.json();
  console.log(`✅ Assets fetched:`, data);
  return data;
}

export async function checkHealth() {
  try {
    const res = await fetch(`${BASE_URL}/health`);
    const data = await res.json();
    console.log(`🏥 Health check:`, data);
    return data;
  } catch (err) {
    console.error(`❌ Health check failed:`, err);
    throw err;
  }
}
