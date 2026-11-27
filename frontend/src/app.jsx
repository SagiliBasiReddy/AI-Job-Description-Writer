
import React, { useEffect, useState } from "react";
import Login from "./pages/login.jsx";
import HiringDashboard from "./pages/Hiringdashboard.jsx";
import HRDashboard from "./pages/hrdashboard.jsx";

function App() {
  const [backendStatus, setBackendStatus] = useState("Checking...");
  const [session, setSession] = useState(() => {
    const saved = localStorage.getItem("jd_session");
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    fetch("http://127.0.0.1:8001/health")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Backend unavailable");
        }
        return response.json();
      })
      .then((data) => {
        setBackendStatus(
          data.status === "healthy" ? "Connected" : "Unavailable"
        );
      })
      .catch(() => {
        setBackendStatus("Connection failed");
      });
  }, []);

  useEffect(() => {
    if (!session?.access_token) return;

    fetch("http://127.0.0.1:8001/auth/me", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then((response) => {
        if (!response.ok) throw new Error("Expired session");
      })
      .catch(() => {
        localStorage.removeItem("jd_session");
        setSession(null);
      });
  }, []);

  useEffect(() => {
    function handleExpiredSession() {
      localStorage.removeItem("jd_session");
      setSession(null);
    }
    window.addEventListener("session-expired", handleExpiredSession);
    return () => window.removeEventListener("session-expired", handleExpiredSession);
  }, []);

  function handleLogin(loginData) {
    localStorage.setItem("jd_session", JSON.stringify(loginData));
    setSession(loginData);
  }

  async function handleLogout() {
    if (session?.access_token) {
      await fetch("http://127.0.0.1:8001/auth/logout", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      }).catch(() => {});
    }
    localStorage.removeItem("jd_session");
    setSession(null);
  }

  if (session) {
    return session.role === "hr" ? (
      <HRDashboard session={session} onLogout={handleLogout} />
    ) : (
      <HiringDashboard session={session} onLogout={handleLogout} />
    );
  }

  return (
    <Login backendStatus={backendStatus} onLogin={handleLogin} />
  );
}

export default App;
