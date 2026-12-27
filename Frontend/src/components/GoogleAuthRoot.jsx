import { useEffect, useState } from "react";
import { BrowserRouter } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";

import App from "../App";
import ToastProvider from "./ToastProvider";
import API from "../services/api";

const isValidGoogleClientId = (id) => {
  const clean = typeof id === "string" ? id.trim() : "";
  return Boolean(
    clean &&
      !/your_google_client_id|placeholder/i.test(clean) &&
      clean.includes(".apps.googleusercontent.com")
  );
};

const envClientId = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

export default function GoogleAuthRoot() {
  const initialId = isValidGoogleClientId(envClientId) ? envClientId : "";
  const [clientId, setClientId] = useState(initialId);
  const [resolved, setResolved] = useState(Boolean(initialId));

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.__SMARTFARM_GOOGLE_CLIENT_ID__ = initialId;
    }

    if (initialId) return;

    let cancelled = false;
    API.get("/users/google-config")
      .then((res) => {
        if (cancelled) return;
        const serverId = String(res.data?.clientId || "").trim();
        if (isValidGoogleClientId(serverId)) {
          if (typeof window !== "undefined") {
            window.__SMARTFARM_GOOGLE_CLIENT_ID__ = serverId;
          }
          setClientId(serverId);
        } else {
          console.error("Google OAuth Client ID is missing. Check Frontend/.env and Backend/.env");
        }
      })
      .catch(() => {
        console.error("Google OAuth Client ID is missing. Check Frontend/.env");
      })
      .finally(() => {
        if (!cancelled) setResolved(true);
      });

    return () => {
      cancelled = true;
    };
  }, [initialId]);

  const appTree = (
    <BrowserRouter>
      <ToastProvider>
        <App />
      </ToastProvider>
    </BrowserRouter>
  );

  if (!resolved) {
    return null;
  }

  if (isValidGoogleClientId(clientId)) {
    return (
      <GoogleOAuthProvider clientId={clientId}>
        {appTree}
      </GoogleOAuthProvider>
    );
  }

  return appTree;
}
