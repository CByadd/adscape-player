import { useEffect, useState } from "react";
import { fetchAssets,BASE_URL } from "./api"; // You must define this to call your Node API

// --- Persistent 8-digit ID ---
const getOrCreateDeviceId = () => {
  const stored = localStorage.getItem("screen_id");
  if (stored) return stored;

  const id = Math.floor(10000000 + Math.random() * 90000000).toString(); // 8-digit
  localStorage.setItem("screen_id", id);
  return id;
};

const SCREEN_ID = getOrCreateDeviceId();

export default function Player() {
  const [online, setOnline] = useState(navigator.onLine);
  const [assets, setAssets] = useState([]);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState(null);

  // --- Track each asset play to backend ---
  const trackPlay = async (assetUrl) => {
    try {
      await fetch(`${BASE_URL}/track-play`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          screen_id: SCREEN_ID,
          asset_url: assetUrl,
          played_at: new Date().toISOString(),
        }),
      });
    } catch (err) {
      console.error("❌ Failed to track play:", err);
    }
  };

  // --- Handle online/offline status ---
  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => {
      setOnline(false);
      setAssets([]);
      setError(null);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // --- Fetch assets from server ---
  useEffect(() => {
    const getAssets = async () => {
      if (!online) return;

      try {
        const data = await fetchAssets(SCREEN_ID);
        if (!Array.isArray(data) || data.length === 0) {
          setError("No assets found for this screen");
          setAssets([]);
        } else {
          setAssets(data);
          setError(null);
        }
      } catch (err) {
        console.error("❌ Fetch failed:", err);
        setError("Failed to connect to server");
        setAssets([]);
      }
    };

    getAssets();
  }, [online]);

  // --- Rotate assets every 10s and track plays ---
  useEffect(() => {
    if (assets.length > 0) {
      trackPlay(assets[0].asset_url); // First play immediately

      const interval = setInterval(() => {
        setIndex((i) => {
          const nextIndex = (i + 1) % assets.length;
          trackPlay(assets[nextIndex].asset_url); // Track this play
          return nextIndex;
        });
      }, 10000); // Rotate every 10s

      return () => clearInterval(interval);
    }
  }, [assets]);

  // --- Loading/Error UI ---
  const renderScreenIdView = (message) => (
    <div className="h-screen w-screen flex flex-col justify-center items-center bg-black text-white">
      <h1 className="text-3xl mb-2">Device ID:</h1>
      <h2 className="text-6xl font-mono">{SCREEN_ID}</h2>
      <p className="mt-6 text-gray-400">{message}</p>
    </div>
  );

  if (!online) return renderScreenIdView("Waiting for internet connection...");
  if (error) return renderScreenIdView(error);
  if (assets.length === 0) return renderScreenIdView("No content assigned.");

  const asset = assets[index];

  // --- Player View ---
  return (
    <div className="h-screen w-screen bg-black">
      {asset.asset_url.endsWith(".mp4") ? (
        <video
          key={asset.asset_url}
          src={asset.asset_url}
          autoPlay
          muted
          loop
          className="w-full h-full object-contain"
        />
      ) : (
        <img
          src={asset.asset_url}
          alt={`Slot ${asset.slot_number}`}
          className="w-full h-full object-contain"
        />
      )}
    </div>
  );
}
