import { useEffect, useState } from "react";
import { fetchAssets } from "./api"; // Make sure this hits your Node API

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



  
  useEffect(() => {
    if (assets.length > 0) {
      const interval = setInterval(() => {
        setIndex((i) => (i + 1) % assets.length);
      }, 10000); // every 10 seconds
      return () => clearInterval(interval);
    }
  }, [assets]);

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
