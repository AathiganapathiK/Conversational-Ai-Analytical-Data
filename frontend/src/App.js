import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth0 } from "@auth0/auth0-react";
import { 
  Layout, Menu, Dropdown, Avatar, Space, Typography, Badge, 
  Select, Spin, Card, Button, Tag, ConfigProvider, theme 
} from "antd";
import { 
  DashboardOutlined, CodeOutlined, DatabaseOutlined, PartitionOutlined, 
  TagsOutlined, SettingOutlined, UserOutlined, BellOutlined, 
  NodeIndexOutlined, PlayCircleOutlined, LogoutOutlined, 
  MessageOutlined, DownOutlined, LockOutlined, CloudOutlined,
  SunOutlined, MoonOutlined, DesktopOutlined, CheckOutlined
} from "@ant-design/icons";
import { useTheme } from "./hooks/useTheme";

// Import all subpages
import Overview from "./pages/Overview";
import Architecture from "./pages/Architecture";
import DataSources from "./pages/DataSources";
import SchemaDiscovery from "./pages/SchemaDiscovery";
import SemanticLayer from "./pages/SemanticLayer";
import PromptStudio from "./pages/PromptStudio";
import AIProviderConfig from "./pages/AIProviderConfig";
import IntentConfig from "./pages/IntentConfig";
import QueryPipelineDebugger from "./pages/QueryPipelineDebugger";
import MonitoringAudit from "./pages/MonitoringAudit";
import UserManagement from "./pages/UserManagement";
import RoleManagement from "./pages/RoleManagement";
import ChatPage from "./pages/ChatPage";

import ProfileModal from "./components/ProfileModal";
import PlatformSettingsModal from "./components/PlatformSettingsModal";

const { Sider, Header, Content } = Layout;
const { Text, Title } = Typography;
const { Option } = Select;

const API = process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:8000";

// Global fetch interceptor to inject X-Company-ID header
const originalFetch = window.fetch;
window.fetch = async function (url, options = {}) {
  const switchedCompanyId = localStorage.getItem("switched_company_id");
  if (switchedCompanyId) {
    options.headers = options.headers || {};
    if (options.headers instanceof Headers) {
      options.headers.set("X-Company-ID", switchedCompanyId);
    } else if (Array.isArray(options.headers)) {
      const hasHeader = options.headers.some(h => h[0].toLowerCase() === "x-company-id");
      if (!hasHeader) {
        options.headers.push(["X-Company-ID", switchedCompanyId]);
      }
    } else {
      options.headers["X-Company-ID"] = switchedCompanyId;
    }
  }
  return originalFetch(url, options);
};

const themeColors = {
  dark: {
    bgLayout: "var(--bg-layout)",
    bgHeader: "var(--bg-header)",
    bgCard: "var(--bg-card)",
    bgCardInner: "var(--bg-card-inner)",
    border: "var(--border-color)",
    borderLight: "var(--border-light)",
    textMain: "var(--text-main)",
    textMuted: "var(--text-muted)",
    textSecondary: "var(--text-secondary)",
    bgSidebar: "var(--bg-sidebar)",
    bgChatSession: "var(--bg-chat-session)",
    bgChatInput: "var(--bg-chat-input)",
    borderChatInput: "var(--border-chat-input)",
    bgSelectedChat: "var(--bg-selected-chat)",
  },
  light: {
    bgLayout: "var(--bg-layout)",
    bgHeader: "var(--bg-header)",
    bgCard: "var(--bg-card)",
    bgCardInner: "var(--bg-card-inner)",
    border: "var(--border-color)",
    borderLight: "var(--border-light)",
    textMain: "var(--text-main)",
    textMuted: "var(--text-muted)",
    textSecondary: "var(--text-secondary)",
    bgSidebar: "var(--bg-sidebar)",
    bgChatSession: "var(--bg-chat-session)",
    bgChatInput: "var(--bg-chat-input)",
    borderChatInput: "var(--border-chat-input)",
    bgSelectedChat: "var(--bg-selected-chat)",
  }
};

function MainAppLayout({ token, userInfo }) {
  const { logout } = useAuth0();
  const location = useLocation();
  const navigate = useNavigate();

  const { themeMode, setThemeMode, resolvedTheme } = useTheme();
  const colors = themeColors[resolvedTheme];

  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState(
    localStorage.getItem("switched_company_id") || userInfo?.company_id
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const loadCompanies = async () => {
      try {
        const res = await fetch(`${API}/companies`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCompanies(data);
          if (!localStorage.getItem("switched_company_id") && userInfo?.company_id) {
            localStorage.setItem("switched_company_id", userInfo.company_id);
            setSelectedCompanyId(userInfo.company_id);
          }
        }
      } catch (err) {
        console.error("Failed to load companies", err);
      }
    };
    if (token) {
      loadCompanies();
    }
  }, [token, userInfo]);

  const handleCompanyChange = (value) => {
    setSelectedCompanyId(value);
    localStorage.setItem("switched_company_id", value);
    window.location.reload();
  };

  const handleLogout = () => {
    logout({ logoutParams: { returnTo: window.location.origin } });
  };

  const role = userInfo?.role?.toUpperCase() || "";

  const menuItems = [];

  if (role === "SUPER_ADMIN" || role === "ADMIN") {
    menuItems.push({ key: "/", label: <Link to="/">Overview</Link>, icon: <DashboardOutlined /> });
  }

  menuItems.push({ key: "/assistant", label: <Link to="/assistant">Launch Assistant</Link>, icon: <MessageOutlined /> });

  if (role === "SUPER_ADMIN" || role === "ADMIN") {
    menuItems.push({ key: "/architecture", label: <Link to="/architecture">Architecture</Link>, icon: <PartitionOutlined /> });
  }

  if (role === "SUPER_ADMIN") {
    menuItems.push({ key: "/connections", label: <Link to="/connections">Data Sources</Link>, icon: <DatabaseOutlined /> });
  }

  menuItems.push({ key: "/schema", label: <Link to="/schema">Schema Discovery</Link>, icon: <CodeOutlined /> });
  menuItems.push({ key: "/semantic", label: <Link to="/semantic">Semantic Layer</Link>, icon: <TagsOutlined /> });

  if (role === "SUPER_ADMIN") {
    menuItems.push({ key: "/prompts", label: <Link to="/prompts">Prompt Studio</Link>, icon: <SettingOutlined /> });
    menuItems.push({ key: "/providers", label: <Link to="/providers">AI Providers</Link>, icon: <CloudOutlined /> });
    menuItems.push({ key: "/intents", label: <Link to="/intents">Intent Config</Link>, icon: <NodeIndexOutlined /> });
    menuItems.push({ key: "/pipeline", label: <Link to="/pipeline">Pipeline Debugger</Link>, icon: <PlayCircleOutlined /> });
  }

  if (role === "SUPER_ADMIN" || role === "ADMIN") {
    menuItems.push({ key: "/audit", label: <Link to="/audit">Monitoring & Audit</Link>, icon: <LockOutlined /> });
    menuItems.push({ key: "/users", label: <Link to="/users">User Management</Link>, icon: <UserOutlined /> });
  }

  if (role === "SUPER_ADMIN") {
    menuItems.push({ key: "/roles", label: <Link to="/roles">Role Management</Link>, icon: <LockOutlined /> });
  }

  const userDropdownItems = [
    { key: "profile", label: "My Profile", icon: <UserOutlined />, onClick: () => setProfileOpen(true) },
    { key: "settings", label: "Platform Settings", icon: <SettingOutlined />, onClick: () => setSettingsOpen(true) },
    {
      key: "theme",
      label: "Theme Mode",
      icon: resolvedTheme === "dark" ? <MoonOutlined /> : <SunOutlined />,
      children: [
        { 
          key: "theme-light", 
          label: (
            <Space style={{ display: "flex", justifyContent: "space-between", width: "100%", minWidth: "120px" }}>
              <span>Light Mode</span>
              {themeMode === "light" && <CheckOutlined style={{ color: "#4f46e5" }} />}
            </Space>
          ), 
          icon: <SunOutlined />, 
          onClick: () => setThemeMode("light") 
        },
        { 
          key: "theme-dark", 
          label: (
            <Space style={{ display: "flex", justifyContent: "space-between", width: "100%", minWidth: "120px" }}>
              <span>Dark Mode</span>
              {themeMode === "dark" && <CheckOutlined style={{ color: "#4f46e5" }} />}
            </Space>
          ), 
          icon: <MoonOutlined />, 
          onClick: () => setThemeMode("dark") 
        },
        { 
          key: "theme-system", 
          label: (
            <Space style={{ display: "flex", justifyContent: "space-between", width: "100%", minWidth: "120px" }}>
              <span>System</span>
              {themeMode === "system" && <CheckOutlined style={{ color: "#4f46e5" }} />}
            </Space>
          ), 
          icon: <DesktopOutlined />, 
          onClick: () => setThemeMode("system") 
        }
      ]
    },
    { type: "divider" },
    { key: "logout", label: "Logout", icon: <LogoutOutlined />, danger: true, onClick: handleLogout }
  ];

  return (
    <Layout style={{ minHeight: "100vh", background: "var(--bg-layout)" }}>
      {/* Sidebar Navigation */}
      <Sider
        width={240}
        style={{
          background: "var(--bg-sidebar)",
          borderRight: "1px solid var(--border-color)",
          position: "fixed",
          height: "100vh",
          left: 0,
          top: 0,
          zIndex: 100,
          overflowY: "auto"
        }}
      >
        <div style={{ padding: "20px", borderBottom: "1px solid var(--border-color)", display: "flex", alignItems: "center", gap: "10px" }}>
          <Avatar style={{ backgroundColor: "#4f46e5" }} icon={<DatabaseOutlined />} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ color: "var(--text-main)", fontWeight: 700, fontSize: "14px", lineHeight: 1.2 }}>Retail Analytics</span>
            <span style={{ color: "var(--text-muted)", fontSize: "10px", fontWeight: 600 }}>ENTERPRISE PLATFORM</span>
          </div>
        </div>

        <Menu
          theme={resolvedTheme}
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          style={{ background: "transparent", border: "none", padding: "12px 8px" }}
          className="dark-menu"
        />
      </Sider>

      {/* Main Body */}
      <Layout style={{ marginLeft: 240, background: "var(--bg-layout)" }}>
        {/* Top Header */}
        <Header
          style={{
            background: "var(--bg-header)",
            borderBottom: "1px solid var(--border-color)",
            padding: "0 24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            height: "64px",
            position: "sticky",
            top: 0,
            zIndex: 99
          }}
        >
          {/* Company tenant selector */}
          <Space size="middle">
            {role === "SUPER_ADMIN" ? (
              <Select 
                value={selectedCompanyId} 
                onChange={handleCompanyChange} 
                style={{ width: 200 }}
                dropdownStyle={{ background: "var(--bg-card)" }}
              >
                {companies.map(c => (
                  <Option key={c.company_id} value={c.company_id}>{c.company_name}</Option>
                ))}
              </Select>
            ) : (
              <span style={{ color: "var(--text-main)", fontWeight: 600 }}>
                {userInfo?.company_name || userInfo?.company || "Enterprise Corp"}
              </span>
            )}
            {userInfo?.role && (
              <Tag color={(userInfo.role.toUpperCase() === "ADMIN" || userInfo.role.toUpperCase() === "SUPER_ADMIN") ? "volcano" : "blue"} bordered={false}>
                {userInfo.role.toUpperCase()}
              </Tag>
            )}
          </Space>

          {/* User & Notifications */}
          <Space size="large">
            <Badge count={3} size="small" style={{ backgroundColor: "#6366f1" }}>
              <Button type="text" icon={<BellOutlined style={{ color: "var(--text-main)", fontSize: "18px" }} />} />
            </Badge>

            <Dropdown menu={{ items: userDropdownItems }} trigger={["click"]}>
              <Space style={{ cursor: "pointer" }}>
                <Avatar style={{ backgroundColor: "#6366f1" }} icon={<UserOutlined />} />
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", lineHeight: 1.2 }}>
                  <Text style={{ color: "var(--text-main)", fontSize: "13px", fontWeight: 600 }}>
                    {userInfo?.full_name || "Enterprise User"}
                  </Text>
                  <Text style={{ color: "var(--text-muted)", fontSize: "11px" }}>
                    {userInfo?.department || "Operations"}
                  </Text>
                </div>
                <DownOutlined style={{ fontSize: "10px", color: "var(--text-muted)" }} />
              </Space>
            </Dropdown>
          </Space>
        </Header>

        {/* Content Router Area */}
        <Content style={{ padding: "24px", background: "var(--bg-layout)", minHeight: "calc(100vh - 64px)" }}>
          <Routes>
            <Route path="/assistant" element={<ChatPage API={API} token={token} userInfo={userInfo} />} />
            <Route path="/schema" element={<SchemaDiscovery API={API} token={token} userInfo={userInfo} />} />
            <Route path="/semantic" element={<SemanticLayer userInfo={userInfo} />} />

            {(role === "ADMIN" || role === "SUPER_ADMIN") && (
              <>
                <Route path="/" element={<Overview API={API} token={token} />} />
                <Route path="/architecture" element={<Architecture />} />
                <Route path="/audit" element={<MonitoringAudit API={API} token={token} />} />
                <Route path="/users" element={<UserManagement API={API} token={token} userInfo={userInfo} />} />
              </>
            )}

            {role === "SUPER_ADMIN" && (
              <>
                <Route path="/connections" element={<DataSources API={API} token={token} />} />
                <Route path="/prompts" element={<PromptStudio />} />
                <Route path="/providers" element={<AIProviderConfig API={API} token={token} />} />
                <Route path="/intents" element={<IntentConfig />} />
                <Route path="/pipeline" element={<QueryPipelineDebugger />} />
                <Route path="/roles" element={<RoleManagement API={API} token={token} />} />
              </>
            )}

            <Route path="*" element={role === "ANALYST" ? <ChatPage API={API} token={token} userInfo={userInfo} /> : <Overview API={API} token={token} />} />
          </Routes>
        </Content>
      </Layout>

      {/* Modals */}
      <ProfileModal visible={profileOpen} onClose={() => setProfileOpen(false)} userInfo={userInfo} />
      <PlatformSettingsModal visible={settingsOpen} onClose={() => setSettingsOpen(false)} token={token} />
    </Layout>
  );
}

export default function App() {
  const { resolvedTheme } = useTheme();
  const {
    loginWithRedirect,
    isAuthenticated,
    getAccessTokenSilently,
    isLoading: auth0Loading
  } = useAuth0();

  const [token, setToken] = useState("");
  const [userInfo, setUserInfo] = useState(null);
  const [backendStatus, setBackendStatus] = useState("idle");

  const fetchUserInfo = async (authToken) => {
    setBackendStatus("loading");
    try {
      const activeToken = authToken || token;
      if (!activeToken) return;

      const res = await fetch(`${API}/profile`, {
        headers: { Authorization: `Bearer ${activeToken}` }
      });

      if (res.status === 401) {
        setBackendStatus("error");
        return;
      }

      
      if (res.status === 403) {
        const body = await res.json().catch(() => ({}));
        const detail = body.detail || "";
        if (detail.toLowerCase().includes("inactive")) {
          setBackendStatus("inactive");
        } else {
          setBackendStatus("not_provisioned");
        }
        return;
      }

      if (!res.ok) {
        setBackendStatus("error");
        return;
      }

      const data = await res.json();
      setUserInfo(data);
      setBackendStatus("provisioned");
    } catch (e) {
      console.error("Failed to load user profile", e);
      setBackendStatus("error");
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      if (isAuthenticated) {
        
        try {
          const auth0Token = await getAccessTokenSilently();
          setToken(auth0Token);
          window.appState = { token: auth0Token, userInfo: null }; // Set globally for subcomponents
          await fetchUserInfo(auth0Token);
        } catch (err) {
          console.error("Auth0 token error:", err);
          setBackendStatus("error");
        }
      }
    };
    initAuth();
  }, [isAuthenticated, getAccessTokenSilently]); // eslint-disable-line

  useEffect(() => {
    if (userInfo) {
      window.appState = { token, userInfo };
    }
  }, [userInfo, token]);

  if (auth0Loading || (isAuthenticated && backendStatus === "loading") || (isAuthenticated && backendStatus === "idle")) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-layout)" }}>
        <Spin size="large" />
      </div>
    );
  }

  if (backendStatus === "not_provisioned" || backendStatus === "inactive") {
    const msg = backendStatus === "inactive"
      ? "Your account is inactive. Contact your administrator."
      : "Your account is not provisioned. Contact your administrator to request access.";
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-layout)", padding: "20px" }}>
        <Card style={{ width: "440px", background: "var(--bg-card)", border: "1px solid var(--border-color)", textAlign: "center" }} bodyStyle={{ padding: "40px" }}>
          <Avatar size={64} icon={<LockOutlined />} style={{ backgroundColor: "#ef4444", marginBottom: "20px" }} />
          <Title level={3} style={{ color: "var(--text-main)" }}>Access Denied</Title>
          <Text style={{ fontSize: "15px", display: "block", marginBottom: "24px", color: "var(--text-muted)" }}>{msg}</Text>
          <Tag color="red">MFA · RBAC Policy enforced</Tag>
        </Card>
      </div>
    );
  }

  const darkThemeTokens = {
    colorPrimary: "#4f46e5",
    colorBgLayout: "#030712",
    colorBgContainer: "#111827",
    colorBgElevated: "#1f2937",
    colorText: "#ffffff",
    colorTextSecondary: "#d1d5db",
    colorBorder: "#1f2937",
    colorSuccess: "#10b981",
    colorWarning: "#f59e0b",
    colorError: "#ef4444",
    borderRadius: 8,
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  };

  const lightThemeTokens = {
    colorPrimary: "#4f46e5",
    colorBgLayout: "#f3f4f6",
    colorBgContainer: "#ffffff",
    colorBgElevated: "#ffffff",
    colorText: "#111827",
    colorTextSecondary: "#374151",
    colorBorder: "#e5e7eb",
    colorSuccess: "#10b981",
    colorWarning: "#f59e0b",
    colorError: "#ef4444",
    borderRadius: 8,
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  };

  return (
    <ConfigProvider
      theme={{
        algorithm: resolvedTheme === "dark" ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: resolvedTheme === "dark" ? darkThemeTokens : lightThemeTokens
      }}
    >
      <div className={resolvedTheme === "dark" ? "dark-theme" : "light-theme"} style={{ minHeight: "100vh" }}>
        {!isAuthenticated || backendStatus !== "provisioned" ? (
          <div
            style={{
              minHeight: "100vh",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              background: "linear-gradient(135deg, var(--bg-layout) 0%, var(--bg-header) 50%, #1e1b4b 100%)",
              padding: "20px"
            }}
          >
            <Card
              style={{
                width: "420px",
                borderRadius: "16px",
                border: "1px solid var(--border-color)",
                background: "var(--bg-card)"
              }}
              bodyStyle={{ padding: "40px 30px" }}
            >
              <div style={{ textAlign: "center", marginBottom: "30px" }}>
                <Avatar
                  size={54}
                  icon={<DatabaseOutlined />}
                  style={{ backgroundColor: "#4f46e5", marginBottom: "12px" }}
                />
                <Title level={3} style={{ color: "var(--text-main)", margin: 0, fontWeight: 700 }}>
                  Enterprise AI Portal
                </Title>
                <Text style={{ color: "var(--text-muted)", fontSize: "14px" }}>
                  Executive Business Intelligence & Analytics
                </Text>
              </div>

              <Button
                type="primary"
                size="large"
                block
                icon={<LockOutlined />}
                onClick={() => loginWithRedirect({ authorizationParams: { prompt: "select_account" } })}
                style={{
                  height: "48px",
                  fontWeight: 600,
                  borderRadius: "8px",
                  background: "#4f46e5",
                  fontSize: "15px"
                }}
              >
                Sign In with Company SSO
              </Button>

              <div style={{ textAlign: "center", marginTop: "24px" }}>
                <Tag color="purple">Auth0 · MFA · RLS + CLS Protected</Tag>
              </div>
            </Card>
          </div>
        ) : (
          <BrowserRouter>
            <MainAppLayout token={token} userInfo={userInfo} />
          </BrowserRouter>
        )}
      </div>
    </ConfigProvider>
  );
}