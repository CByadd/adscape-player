import { useEffect, useState } from "react";
import { fetchAssets, checkHealth, BASE_URL } from "./api"; // You must define this to call your Node API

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
  const [serverStatus, setServerStatus] = useState('checking');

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

  // --- Check server health ---
  useEffect(() => {
    const checkServer = async () => {
      try {
        await checkHealth();
        setServerStatus('connected');
      } catch (err) {
        console.error("❌ Server health check failed:", err);
        setServerStatus('disconnected');
      }
    };

    checkServer();
  }, []);

  // --- Fetch assets from server ---
  useEffect(() => {
    const getAssets = async () => {
      if (!online || serverStatus !== 'connected') return;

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
  }, [online, serverStatus]);

  // --- Rotate assets every 10s and track plays ---
  useEffect(() => {
    if (assets.length > 0) {
      trackPlay(assets[0].assetUrl); // First play immediately

      const interval = setInterval(() => {
        setIndex((i) => {
          const nextIndex = (i + 1) % assets.length;
          trackPlay(assets[nextIndex].assetUrl); // Track this play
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
      <div className="mt-4 flex items-center gap-2">
        <div className={`w-3 h-3 rounded-full ${serverStatus === 'connected' ? 'bg-green-500' : serverStatus === 'disconnected' ? 'bg-red-500' : 'bg-yellow-500'}`}></div>
        <span className="text-sm">
          {serverStatus === 'connected' ? 'Server Connected' : 
           serverStatus === 'disconnected' ? 'Server Disconnected' : 
           'Checking Server...'}
        </span>
      </div>
    </div>
  );

  if (!online) return renderScreenIdView("Waiting for internet connection...");
  if (error) return renderScreenIdView(error);
  if (assets.length === 0) return renderScreenIdView("No content assigned.");

  const asset = assets[index];

  // --- Player View ---
  return (
    <div className="h-screen w-screen bg-black">
      {asset.assetUrl.endsWith(".mp4") ? (
        <video
          key={asset.assetUrl}
          src={asset.assetUrl}
          autoPlay
          muted
          loop
          className="w-full h-full object-contain"
        />
      ) : (
        <img
          src={asset.assetUrl}
          alt={`Slot ${asset.slot_number}`}
          className="w-full h-full object-contain"
        />
      )}
    </div>
  );
}
