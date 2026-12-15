"use client";
import { useEffect, useState } from "react";
import AdminPreview from "./AdminPreview";
import SettingsDrawer from "./SettingsDrawer";
import RealHeader from "./RealHeader";
import Support from "./Support";
import Sidebar from "./Sidebar";
import { AccountSettings, RealAdmin } from "./RealAccount";
import { getApi, ApiError, type User } from "../lib/api";
import { navigate } from "../lib/navigation";
import DashboardLoading from "./DashboardLoading";
import { SandboxProvider, useSandbox } from "./SandboxContext";
import Portfolio from "./Portfolio";
import Chart from "./Chart";
import TradePanel from "./TradePanel";
import TradesTable from "./TradesTable";
import PageSections from "./PageSections";
export default function Dashboard({
  section = "dashboard",
}: {
  section?: string;
}) {
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [failure, setFailure] = useState("");
  useEffect(() => {
    let current = true;
    getApi<{ user: User }>("me")
      .then((r) => {
        if (current) setUser(r.user);
      })
      .catch((e) => {
        if (!current) return;
        if (e instanceof ApiError && e.status === 401)
          navigate("/login/", true);
        else
          setFailure(
            e instanceof Error ? e.message : "Unable to reach the server.",
          );
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, []);
  if (loading) return <DashboardLoading />;
  if (failure || !user)
    return (
      <div className="loading-state">
        <div className="preloader-content">
          <div className="preloader-logo">
            <span className="preloader-ring"></span>
            <span className="preloader-ring preloader-ring-two"></span>
            <span className="preloader-dot"></span>
          </div>

          <h2>Loading your dashboard</h2>
          <p>
            {failure || "Please wait while we prepare everything for you..."}
          </p>

          <div className="preloader-progress">
            <span></span>
          </div>

          {failure && (
            <a href="/login/" className="preloader-login">
              Go to login
            </a>
          )}
        </div>
      </div>
    );
  return (
    <SandboxProvider>
      <Shell section={section} user={user} setUser={setUser} />
    </SandboxProvider>
  );
}
function Shell({
  section,
  user,
  setUser,
}: {
  section: string;
  user: User;
  setUser: (u: User) => void;
}) {
  const [menu, setMenu] = useState(false),
    [visible, setVisible] = useState(true),
    [settings, setSettings] = useState(section === "settings");
  const { summary, error } = useSandbox();
  useEffect(() => {
    const open = () => setSettings(true);
    window.addEventListener("settings:open", open);
    return () => window.removeEventListener("settings:open", open);
  }, []);
  const service = ["support", "manage"].includes(section);
  return (
    <div className="app-shell">
      <Sidebar
        mobileOpen={menu}
        onClose={() => setMenu(false)}
        onUnavailable={() => {}}
        onNotifications={() => {
          setMenu(false);
          window.dispatchEvent(new Event("support:toggle-notifications"));
        }}
        user={user}
        section={section}
      />
      <div className="workspace">
        <RealHeader
          openMenu={() => setMenu(true)}
          user={user}
          section={section}
        />
        <main className="dashboard-scroll">
          {!service && !summary ? (
            error ? (
              <div className="section-card" role="alert">
                Illustrative data is unavailable: {error}
              </div>
            ) : (
              <div className="section-card">Loading figures…</div>
            )
          ) : section === "dashboard" || section === "settings" ? (
            <>
              <Portfolio
                onUnavailable={() => {}}
                visible={visible}
                onToggleVisible={() => setVisible((v) => !v)}
              />
              <div className="trade-layout">
                <Chart />
                <TradePanel balanceVisible={visible} />
              </div>
              <TradesTable balanceVisible={visible} />
            </>
          ) : section === "support" ? (
            <Support user={user} />
          ) : section === "manage" ? (
            user.role === "admin" ? (
              <AdminPreview />
            ) : (
              <div className="section-card">
                <h1>Access denied</h1>
                <p>Administrator access required.</p>
              </div>
            )
          ) : (
            <PageSections section={section} />
          )}
        </main>
      </div>
      <SettingsDrawer
        user={user}
        setUser={setUser}
        open={settings}
        onClose={() => setSettings(false)}
      />
    </div>
  );
}
