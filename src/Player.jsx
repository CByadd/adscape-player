import { useEffect, useState } from "react";
import { fetchAssets, checkHealth, BASE_URL } from "./api";

// --- Persistent 8-digit ID ---
const getOrCreateDeviceId = () => {
  const stored = localStorage.getItem("screen_id");
  if (stored) return stored;

  const id = Math.floor(10000000 + Math.random() * 90000000).toString();
  localStorage.setItem("screen_id", id);
  return id;
};

const SCREEN_ID = getOrCreateDeviceId();

export default function Player() {
  const [online, setOnline] = useState(navigator.onLine);
  const [assets, setAssets] = useState([]);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState(null);
  const [serverStatus, setServerStatus] = useState("checking");
  const [loading, setLoading] = useState(true); // ✅ New

  // --- Preload helper ---
  const preloadAsset = (url) => {
    return new Promise((resolve) => {
      if (url.endsWith(".mp4")) {
        const video = document.createElement("video");
        video.src = url;
        video.preload = "auto";
        video.oncanplaythrough = resolve;
        video.onerror = resolve;
      } else {
        const img = new Image();
        img.src = url;
        img.onload = resolve;
        img.onerror = resolve;
      }
    });
  };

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

  // --- Load assets immediately on mount ---
  useEffect(() => {
    const init = async () => {
      try {
        // ✅ Run health check in background
        checkHealth()
          .then(() => setServerStatus("connected"))
          .catch(() => setServerStatus("disconnected"));

        if (!online) {
          setLoading(false);
          return;
        }

        // ✅ Fetch assets immediately
        const data = await fetchAssets(SCREEN_ID);
        if (!Array.isArray(data) || data.length === 0) {
          setError("No assets found for this screen");
          setAssets([]);
        } else {
          // Preload for smooth playback
          await Promise.all(data.map(asset => preloadAsset(asset.assetUrl)));
          setAssets(data);
          setError(null);
        }
      } catch (err) {
        console.error("❌ Initial fetch failed:", err);
        setError("Failed to connect to server");
      } finally {
        setLoading(false); // ✅ Assets loaded (or failed)
      }
    };

    init();
  }, [online]);

  // --- Rotate assets every 10s and track plays ---
  useEffect(() => {
    if (assets.length > 0) {
      trackPlay(assets[0].assetUrl); // First play immediately

      const interval = setInterval(() => {
        setIndex((i) => {
          const nextIndex = (i + 1) % assets.length;
          trackPlay(assets[nextIndex].assetUrl);
          return nextIndex;
        });
      }, 10000);

      return () => clearInterval(interval);
    }
  }, [assets]);

  // --- UI for Screen ID, Indicators, and Status ---
  const renderScreenIdView = (message) => (
    <div className="h-screen w-screen flex flex-col justify-center items-center bg-black text-white">
      <h1 className="text-3xl mb-2">Device ID:</h1>
      <h2 className="text-6xl font-mono">{SCREEN_ID}</h2>
      <p className="mt-6 text-gray-400">{message}</p>

      <div className="mt-4 flex flex-col gap-2">
        {/* Internet Indicator */}
        <div className="flex items-center gap-2">
          <div
            className={`w-3 h-3 rounded-full ${
              online ? "bg-green-500" : "bg-red-500"
            }`}
          ></div>
          <span className="text-sm">
            {online ? "Internet Connected" : "No Internet"}
          </span>
        </div>

        {/* Server Indicator */}
        <div className="flex items-center gap-2">
          <div
            className={`w-3 h-3 rounded-full ${
              serverStatus === "connected"
                ? "bg-green-500"
                : serverStatus === "disconnected"
                ? "bg-red-500"
                : "bg-yellow-500"
            }`}
          ></div>
          <span className="text-sm">
            {serverStatus === "connected"
              ? "Server Connected"
              : serverStatus === "disconnected"
              ? "Server Disconnected"
              : "Checking Server..."}
          </span>
        </div>
      </div>
    </div>
  );

  // --- Show initial indicators until assets ready ---
  if (loading) return renderScreenIdView("Fetching assets...");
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
