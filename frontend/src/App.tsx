import * as React from "react";
import { NavLink, Navigate, Outlet, Route, Routes, useNavigate } from "react-router-dom";

import { Icons } from "@/lib/icons";
import { clearSessionToken, hasSessionToken } from "@/lib/api";
import { api } from "@/api/client";
import SignIn from "@/screens/SignIn";
import SignUp from "@/screens/SignUp";
import PasswordReset from "@/screens/PasswordReset";
import Inventory from "@/screens/Inventory";
import GettingStarted from "@/screens/GettingStarted";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "flex items-center gap-2 rounded-[var(--brand-radius)] px-3 py-2 text-sm font-medium transition-colors",
    isActive ? "bg-[var(--brand-hover)] text-[var(--brand-fg)]" : "text-[var(--brand-fg-muted)]",
  ].join(" ");

// AC-013: no session (never signed in, signed out, or expired) means no inventory
// screen renders. Every route behind the app shell is checked here before its
// element is reached, and sent to Sign in with the session-ended message instead.
function RequireSession({ children }: { children: React.ReactNode }) {
  if (!hasSessionToken()) {
    return <Navigate to="/sign-in?reason=session-ended" replace />;
  }
  return <>{children}</>;
}

// The app's menu, drawn around every screen except the ones routed outside it below.
function AppShellLayout() {
  const navigate = useNavigate();

  // AC-011: sign-out revokes the session on the server, then clears it locally and
  // sends the user back to Sign in so they must sign in again to reach their inventory.
  const onSignOut = async () => {
    try {
      await api.POST("/auth/signout");
    } finally {
      clearSessionToken();
      navigate("/sign-in");
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className="border-b"
        style={{
          backgroundColor: "var(--brand-surface)",
          borderColor: "var(--brand-border)",
        }}
      >
        <div className="flex items-center gap-6 px-6 py-2">
          <p
            className="shrink-0 text-sm font-semibold"
            style={{ fontFamily: "var(--brand-font-heading)" }}
          >
            {"Kitchen Inventory"}
          </p>
          <nav aria-label="App menu" className="flex flex-wrap items-center gap-1">
            <NavLink to="/inventory" className={navLinkClass}>
              <Icons.Home size={16} />
              {"My kitchen"}
            </NavLink>
            <NavLink to="/getting-started" className={navLinkClass}>
              {"Getting started"}
            </NavLink>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className={navLinkClass({ isActive: false })}
            >
              <Icons.X size={16} />
              {"Sign out"}
            </button>
          </nav>
        </div>
      </header>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppShellLayout />}>
        <Route
          path="/inventory"
          element={
            <RequireSession>
              <Inventory />
            </RequireSession>
          }
        />
        <Route
          path="/getting-started"
          element={
            <RequireSession>
              <GettingStarted />
            </RequireSession>
          }
        />
      </Route>
      <Route path="/sign-in" element={<SignIn />} />
      <Route path="/sign-up" element={<SignUp />} />
      <Route path="/password-reset" element={<PasswordReset />} />
      <Route path="*" element={<Navigate to="/sign-in" replace />} />
    </Routes>
  );
}
