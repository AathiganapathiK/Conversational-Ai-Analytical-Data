import React, { useState, useEffect, useRef } from "react";
import {
  Layout,
  Input,
  Button,
  Card,
  Space,
  Avatar,
  Tag,
  Typography,
  Collapse,
  Table,
  Spin,
  Alert,
  Modal,
  ConfigProvider,
  Statistic,
  Row,
  Col,
  List,
  Popconfirm,
  Tooltip
} from "antd";
import {
  SendOutlined,
  PlusOutlined,
  MessageOutlined,
  DatabaseOutlined,
  FileExcelOutlined,
  LockOutlined,
  UserOutlined,
  ArrowRightOutlined,
  DeleteOutlined,
  EditOutlined,
  CopyOutlined,
  CodeOutlined,
  CheckCircleOutlined,
  SmileOutlined,
  LoadingOutlined,
  AlertOutlined
} from "@ant-design/icons";

import Header from "./components/Header";
import ProfileModal from "./components/ProfileModal";
import UserManagementModal from "./components/UserManagementModal";
// import StatsDrawer from "./components/StatsDrawer";
// import ChartsDrawer from "./components/ChartsDrawer";

const { Sider, Content } = Layout;
const { Text, Title, Paragraph } = Typography;
const { Panel } = Collapse;

function App() {
  // --- STATE VARIABLES ---
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(null);

  // Auth States
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [userInfo, setUserInfo] = useState(
    JSON.parse(localStorage.getItem("userInfo")) || null
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // UI Drawer & Modal States
  const [showProfile, setShowProfile] = useState(false);
  const [showUserManagement, setShowUserManagement] = useState(false);
  // const [showStats, setShowStats] = useState(false);
  // const [showCharts, setShowCharts] = useState(false);

  // User Management Admin States
  const [users, setUsers] = useState([]);

  // Chat History State (Placeholders)
  const [historyChats, setHistoryChats] = useState([]);


  // For Edit Chat History modal
  const [renameChatId, setRenameChatId] = useState(null);
  const [renameChatName, setRenameChatName] = useState("");
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);

  // Auto-scroll ref
  const messagesEndRef = useRef(null);

  // --- USE EFFECTS ---
  useEffect(() => {

    if (token) {

      scrollToBottom();

      loadChatSessions();

    }

  }, [messages, loading, token]); // eslint-disable-line

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // --- API INTEGRATIONS ---

  // LOGIN
  const login = async () => {
    if (!username || !password) {
      alert("Username and Password required");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `http://127.0.0.1:8000/login?username=${username}&password=${password}`,
        { method: "POST" }
      );
      const data = await res.json();
      setLoading(false);

      if (res.status !== 200) {
        alert(data.detail || "Login failed");
        return;
      }

      if (!data.access_token) {
        alert("Login failed");
        return;
      }

      localStorage.setItem("token", data.access_token);
      localStorage.setItem("userInfo", JSON.stringify(data.user));

      setUserInfo(data.user);
      setToken(data.access_token);

      // alert(`Welcome ${data.user.full_name}`);
    } catch (error) {
      setLoading(false);
      alert("Server Connection Error");
    }
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userInfo");
    setToken("");
    setUserInfo(null);
    setMessages([]);
    setQuestion("");
  };

  // ASK QUESTION
  const askQuestion = async (qText) => {
    const queryToSend = qText || question;
    if (!queryToSend) {
      alert("Enter a question");
      return;
    }

    // // Add user message to conversation list
    // const userMsg = {
    //   id: Date.now().toString(),
    //   role: "user",
    //   content: queryToSend,
    //   timestamp: new Date()
    // };
    // setMessages(prev => [...prev, userMsg]);
    // setQuestion("");

    let currentSessionId = selectedSessionId;

    if (!currentSessionId) {

      try {

        const response = await fetch(
          "http://127.0.0.1:8000/chat-sessions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              session_name:
                queryToSend.substring(0, 30)
            })
          }
        );

        const sessionData =
          await response.json();

        currentSessionId =
          sessionData.id;

        setSelectedSessionId(
          currentSessionId
        );

        await loadChatSessions();

      } catch (error) {

        alert(
          "Unable to create chat session"
        );

        return;

      }

    }
    const userMsg = {
      id: Date.now().toString(),
      role: "user",
      content: queryToSend,
      timestamp: new Date()
    };

    setMessages(prev => [
      ...prev,
      userMsg
    ]);

    setQuestion("");

    setLoading(true);

    try {
      const res = await fetch(
        `http://127.0.0.1:8000/ask?question=${encodeURIComponent(queryToSend)}&session_id=${currentSessionId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (res.status === 401) {
        alert("Session expired. Login again.");
        logout();
        return;
      }

      const data = await res.json();
      console.log(data);
      setLoading(false);

      if (data.error) {
        const errorMsg = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: data.error,
          error: data.error,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, errorMsg]);
        return;
      }

      const aiMsg = {
        id: (Date.now() + 1).toString(),
        role: "assistant",

        type: data.type || "ANALYTICS",

        content:
          data.message ||
          data.business_summary,

        business_summary:
          data.business_summary,

        sql_query:
          data.sql_query,

        data:
          data.data,

        timestamp:
          new Date()
      };
      console.log(aiMsg);

      setMessages(prev => [...prev, aiMsg]);

    } catch (error) {
      setLoading(false);
      alert("Error fetching response");
      const errorMsg = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "Error communicating with AI Analytics engine. Please ensure your backend server is running.",
        error: "Connection timeout/server down.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    }
  };

  // DOWNLOAD EXCEL REPORT
  const downloadExcel = async (q, summary, dataList) => {
    try {
      const res = await fetch(
        "http://127.0.0.1:8000/export-excel",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            question: q,
            summary: summary,
            data: dataList
          })
        }
      );

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Retail_Analytics_${q.substring(0, 15).replace(/[^a-zA-Z0-9]/g, "_")}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      alert("Failed to download Excel");
    }
  };

  // LOAD USERS (ADMIN)
  const loadUsers = async () => {
    const activeToken = localStorage.getItem("token") || token;
    if (!activeToken) return;

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/admin/users",
        {
          headers: {
            Authorization: `Bearer ${activeToken}`
          }
        }
      );

      if (response.status === 401) {
        alert("Session expired. Login again.");
        logout();
        return;
      }

      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error("Error loading users:", error);
    }
  };

  // CREATE USER (ADMIN)
  const createUser = async (userData) => {
    try {
      const activeToken = localStorage.getItem("token") || token;
      const response = await fetch(
        "http://127.0.0.1:8000/admin/users",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeToken}`
          },
          body: JSON.stringify(userData)
        }
      );

      const data = await response.json();
      if (!response.ok) {
        alert(data.detail || "Failed to create user");
        return Promise.reject(data.detail);
      }

      alert("User Created Successfully");
      loadUsers();
      return Promise.resolve();
    } catch (error) {
      alert("Failed to create user");
      return Promise.reject(error);
    }
  };

  // UPDATE USER (ADMIN)
  const updateUser = async (userData) => {
    try {
      const activeToken = localStorage.getItem("token") || token;
      const response = await fetch(
        `http://127.0.0.1:8000/admin/users/${userData.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeToken}`
          },
          body: JSON.stringify({
            full_name: userData.full_name,
            department: userData.department,
            role: userData.role,
            company: userData.company,
            location: userData.location,
            mobile_number: userData.mobile_number,
            address: userData.address
          })
        }
      );

      const data = await response.json();
      if (!response.ok) {
        alert(data.detail || "Failed to update user");
        return Promise.reject(data.detail);
      }

      alert("User updated successfully");
      loadUsers();
      return Promise.resolve();
    } catch (error) {
      alert("Failed to update user");
      return Promise.reject(error);
    }
  };

  // TOGGLE STATUS (ADMIN)
  const toggleUserStatus = async (userId, currentStatus) => {
    try {
      const activeToken = localStorage.getItem("token") || token;
      const response = await fetch(
        `http://127.0.0.1:8000/admin/users/${userId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeToken}`
          },
          body: JSON.stringify({
            is_active: !currentStatus
          })
        }
      );

      const data = await response.json();
      if (!response.ok) {
        alert(data.detail || "Failed to update status");
        return;
      }

      alert("User status updated");
      loadUsers();
    } catch (error) {
      alert("Failed to update user");
    }
  };

  // --- UI HANDLERS ---

  const startNewChat = async () => {

    try {

      const response = await fetch(
        "http://127.0.0.1:8000/chat-sessions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            session_name:
              `New Chat ${new Date().toLocaleString()}`
          })
        }
      );

      const data = await response.json();

      setSelectedSessionId(data.id);

      setMessages([]);

      setQuestion("");

      loadChatSessions();

    } catch (error) {

      console.error(error);

    }

  };


  const handleOpenRename = (chat, e) => {
    e.stopPropagation();
    setRenameChatId(chat.id);
    setRenameChatName(chat.session_name);
    setIsRenameModalOpen(true);
  };

  const saveRenameChat = async () => {

    try {

      const response = await fetch(
        `http://127.0.0.1:8000/chat-sessions/${renameChatId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type":
              "application/json",

            Authorization:
              `Bearer ${token}`
          },
          body: JSON.stringify({
            session_name:
              renameChatName
          })
        }
      );

      if (!response.ok) {

        alert(
          "Failed to rename chat"
        );

        return;

      }

      await loadChatSessions();

      setIsRenameModalOpen(
        false
      );

    } catch (error) {

      console.error(error);

      alert(
        "Rename failed"
      );

    }

  };

  const deleteHistoryChat = async (
    id,
    e
  ) => {

    e.stopPropagation();

    try {

      const response =
        await fetch(
          `http://127.0.0.1:8000/chat-sessions/${id}`,
          {
            method: "DELETE",
            headers: {
              Authorization:
                `Bearer ${token}`
            }
          }
        );

      if (!response.ok) {

        alert(
          "Failed to delete chat"
        );

        return;

      }

      if (
        selectedSessionId === id
      ) {

        setMessages([]);

        setSelectedSessionId(
          null
        );

      }

      await loadChatSessions();

    } catch (error) {

      console.error(error);

      alert(
        "Delete failed"
      );

    }

  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert("SQL Query copied to clipboard!");
  };

  // --- RENDER HELPERS ---

  const renderWelcomeDashboard = () => {
    const suggestions = [
      "What are the top 10 revenue-generating customers?",
      "Show sales distribution by country",
      "Which products have the lowest stock counts?",
      "List transactions with unit price over $100"
    ];

    return (
      <div style={{ maxWidth: "800px", margin: "40px auto", padding: "0 20px" }}>
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <Avatar
            size={64}
            icon={<DatabaseOutlined />}
            style={{ backgroundColor: "#4f46e5", marginBottom: "16px" }}
          />
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: "#1e293b" }}>
            Conversational AI Engine
          </Title>
          <Paragraph type="secondary" style={{ fontSize: "16px", marginTop: "8px" }}>
            Query your Sales database in natural English. Ask questions about revenue, customer transactions, stock items, or performance stats.
          </Paragraph>
        </div>

        {/* Dashboard Usage Stats Overview */}
        <Row gutter={[16, 16]} style={{ marginBottom: "32px" }}>
          <Col span={8}>
            <Card bordered size="small" style={{ borderRadius: "10px", textAlign: "center" }}>
              <Statistic title="Current Dataset" value="Online Retail" prefix={<DatabaseOutlined style={{ color: "#3b82f6" }} />} valueStyle={{ fontSize: "16px", fontWeight: 700 }} />
            </Card>
          </Col>
          <Col span={8}>
            <Card bordered size="small" style={{ borderRadius: "10px", textAlign: "center" }}>
              <Statistic title="Connected Rows" value={541909} valueStyle={{ fontSize: "16px", fontWeight: 700 }} />
            </Card>
          </Col>
          <Col span={8}>
            <Card bordered size="small" style={{ borderRadius: "10px", textAlign: "center" }}>
              <Statistic title="Security Policies" value="Active (RLS)" prefix={<CheckCircleOutlined style={{ color: "#10b981" }} />} valueStyle={{ fontSize: "16px", fontWeight: 700 }} />
            </Card>
          </Col>
        </Row>

        {/* Suggestion Cards */}
        <Title level={4} style={{ marginBottom: "16px", color: "#334155" }}>
          Suggested Retail Analytics Queries
        </Title>
        <Row gutter={[12, 12]}>
          {suggestions.map((sug, i) => (
            <Col span={12} key={i}>
              <Card
                hoverable
                onClick={() => askQuestion(sug)}
                bodyStyle={{ padding: "16px" }}
                style={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  height: "100%",
                  transition: "all 0.2s"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={{ fontSize: "13.5px", fontWeight: 500, color: "#475569" }}>{sug}</Text>
                  <ArrowRightOutlined style={{ color: "#6366f1", marginLeft: "8px" }} />
                </div>
              </Card>
            </Col>
          ))}
        </Row>

        {/* Small Platform Guide Info */}
        <Card
          size="small"
          style={{
            marginTop: "32px",
            backgroundColor: "#f8fafc",
            borderRadius: "10px",
            border: "1px dashed #cbd5e1"
          }}
        >
          <Space>
            <AlertOutlined style={{ color: "#64748b" }} />
            <Text type="secondary" style={{ fontSize: "12px" }}>
              <b>Analyst Access:</b> Under Column-Level Security (CLS), customer email identifiers are automatically masked. SQL generated is inspectable by Administrators only.
            </Text>
          </Space>
        </Card>
      </div>
    );
  };
  
  const loadChatSessions = async () => {

    try {

      const response = await fetch(
        "http://127.0.0.1:8000/chat-sessions",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (Array.isArray(data)) {
        setHistoryChats(data);
      } else {
        console.error("Invalid sessions response:", data);
        setHistoryChats([]);
      }

    } catch (error) {

      console.error(error);

    }

  };

   // --- LOAD SESSION MESSAGES ---

  const loadSessionMessages =
  async (sessionId) => {

      try {

          const response =
          await fetch(
              `http://127.0.0.1:8000/chat-sessions/${sessionId}/messages`,
              {
                  headers: {
                      Authorization:
                      `Bearer ${token}`
                  }
              }
          );

          const data =
              await response.json();

          const formattedMessages =
              [];

          data.forEach(msg => {

              if (
                  msg.role === "USER"
              ) {

                  formattedMessages.push({
                      role: "user",
                      content:
                          msg.message_text
                  });

              } else {

                formattedMessages.push({

                    role: "assistant",

                    type:
                        msg.sql_query
                        ? "ANALYTICS"
                        : "GENERAL",

                    content:
                        msg.message_text,

                    business_summary:
                        msg.business_summary,

                    sql_query:
                        msg.sql_query

                });

              }

          });

          setMessages(
              formattedMessages
          );

          setSelectedSessionId(
              sessionId
          );

      }
      catch (error) {

          console.error(error);

      }

  };

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#4f46e5",
          borderRadius: 8,
          fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        }
      }}
    >
      {/* 1. LOGIN LAYOUT */}
      {!token ? (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #311042 100%)",
            fontFamily: "Inter, sans-serif",
            padding: "20px"
          }}
        >
          <Card
            style={{
              width: "420px",
              borderRadius: "16px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.2)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              background: "rgba(15, 23, 42, 0.75)",
              backdropFilter: "blur(12px)",
              color: "white"
            }}
            bodyStyle={{ padding: "40px 30px" }}
          >
            <div style={{ textAlign: "center", marginBottom: "30px" }}>
              <Avatar
                size={54}
                icon={<DatabaseOutlined />}
                style={{ backgroundColor: "#4f46e5", marginBottom: "12px" }}
              />
              <Title level={3} style={{ color: "white", margin: 0, fontWeight: 700 }}>
                Retail AI Analytics
              </Title>
              <Text style={{ color: "#94a3b8", fontSize: "14px" }}>
                Enterprise Business Intelligence Portal
              </Text>
            </div>

            <Space direction="vertical" size="middle" style={{ width: "100%" }}>
              <div>
                <Text style={{ color: "#cbd5e1", fontSize: "12px", display: "block", marginBottom: "6px" }}>Username</Text>
                <Input
                  size="large"
                  placeholder="Enter employee username"
                  prefix={<UserOutlined style={{ color: "#64748b" }} />}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={{
                    background: "rgba(30, 41, 59, 0.5)",
                    border: "1px solid #334155",
                    color: "white"
                  }}
                />
              </div>

              <div>
                <Text style={{ color: "#cbd5e1", fontSize: "12px", display: "block", marginBottom: "6px" }}>Password</Text>
                <Input.Password
                  size="large"
                  placeholder="Enter secure password"
                  prefix={<LockOutlined style={{ color: "#64748b" }} />}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onPressEnter={login}
                  style={{
                    background: "rgba(30, 41, 59, 0.5)",
                    border: "1px solid #334155",
                    color: "white"
                  }}
                />
              </div>

              <Button
                type="primary"
                size="large"
                block
                onClick={login}
                loading={loading}
                style={{
                  marginTop: "12px",
                  height: "45px",
                  fontWeight: 600,
                  borderRadius: "8px",
                  background: "#4f46e5"
                }}
              >
                Sign In
              </Button>
            </Space>

            <div style={{ textAlign: "center", marginTop: "24px" }}>
              <Tag color="purple">RBAC + CLS Protected</Tag>
            </div>
          </Card>

          <Text style={{ color: "#64748b", fontSize: "12px", marginTop: "20px" }}>
            Authorized Personnel Only. Connections are audited.
          </Text>
        </div>
      ) : (
        /* 2. CHAT LAYOUT (MAIN APP) */
        <Layout style={{ minHeight: "100vh" }}>
          {/* Side Drawer Placeholders */}
          <Sider
            width={280}
            theme="dark"
            style={{
              background: "#0f172a",
              borderRight: "1px solid #1e293b",
              display: "flex",
              flexDirection: "column"
            }}
          >
            <div style={{ padding: "20px", borderBottom: "1px solid #1e293b" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px" }}>
                <Avatar icon={<DatabaseOutlined />} style={{ backgroundColor: "#4f46e5" }} />
                <span style={{ color: "#f8fafc", fontWeight: 700, fontSize: "16px" }}>Conversational Chatbot</span>
              </div>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                block
                onClick={startNewChat}
                style={{
                  height: "40px",
                  borderRadius: "8px",
                  fontWeight: 600,
                  backgroundColor: "#4f46e5"
                }}
              >
                New Chat
              </Button>
            </div>

            {/* Chat History Placeholder Area */}
            <div style={{ flex: 1, overflowY: "auto", padding: "12px 8px" }}>
              <div style={{ padding: "0 8px 8px 8px" }}>
                <Text style={{ color: "#64748b", fontSize: "11px", fontWeight: 600, letterSpacing: "1px" }}>CHAT HISTORY</Text>
              </div>

              <List
                size="small"
                dataSource={historyChats}
                renderItem={(item) => (
                  <div
                    // onClick={() => loadHistoryChat(item)}
                    onClick={() =>loadSessionMessages(item.id)}

                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 12px",
                      borderRadius: "6px",
                      cursor: "pointer",
                      marginBottom: "4px",
                      transition: "all 0.2s",
                      backgroundColor: "transparent",
                    }}
                    className="history-chat-item"
                  >
                    <Space size="small">
                      <MessageOutlined style={{ color: "#94a3b8", fontSize: "14px" }} />
                      <Text style={{ color: "#cbd5e1", fontSize: "13px" }} ellipsis={{ tooltip: item.session_name }}>
                        {item.session_name}
                      </Text>
                    </Space>
                    
                    <Space className="history-actions" size={2}>
                      <Tooltip title="Rename Chat">
                        <Button
                          type="text"
                          size="small"
                          icon={<EditOutlined style={{ color: "#94a3b8" }} />}
                          onClick={(e) => handleOpenRename(item, e)}
                        />
                      </Tooltip>
                      <Tooltip title="Delete Chat">
                        <Popconfirm
                          title="Delete this chat history?"
                          onConfirm={(e) => deleteHistoryChat(item.id, e)}
                          onCancel={(e) => e.stopPropagation()}
                          okText="Delete"
                          cancelText="Cancel"
                        >
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </Popconfirm>
                      </Tooltip>
                    </Space>
                  </div>
                )}
              />
            </div>

            {/* Sidebar User Footer */}
            <div
              style={{
                padding: "16px",
                borderTop: "1px solid #1e293b",
                background: "#0b0f19",
                display: "flex",
                alignItems: "center",
                gap: "12px"
              }}
            >
              <Avatar style={{ backgroundColor: userInfo?.role?.toUpperCase() === "ADMIN" ? "#ef4444" : "#3b82f6" }} icon={<UserOutlined />} />
              <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
                <Text style={{ color: "#f8fafc", fontWeight: 600, fontSize: "13px" }} ellipsis>
                  {userInfo?.full_name}
                </Text>
                <Text style={{ color: "#64748b", fontSize: "11px" }} ellipsis>
                  {userInfo?.department} • {userInfo?.role}
                </Text>
              </div>
            </div>
          </Sider>

          <Layout>
            <Header
              openProfile={() => setShowProfile(true)}
              openUserManagement={() => {
                loadUsers();
                setShowUserManagement(true);
              }}
              // onOpenStats={() => setShowStats(true)}
              // onOpenCharts={() => setShowCharts(true)}
            />

            <Content
              style={{
                display: "flex",
                flexDirection: "column",
                height: "calc(100vh - 64px)",
                background: "#f8fafc",
                position: "relative"
              }}
            >
              {/* Message Display Area */}
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "24px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "24px"
                }}
              >
                {messages.length === 0 ? (
                  renderWelcomeDashboard()
                ) : (
                  <div style={{ maxWidth: "850px", width: "100%", margin: "0 auto" }}>
                    {messages.map((msg) => {
                      const isUser = msg.role === "user";

                      return (
                        <div
                          key={msg.id}
                          style={{
                            display: "flex",
                            justifyContent: isUser ? "flex-end" : "flex-start",
                            marginBottom: "20px"
                          }}
                        >
                          {/* User Message */}
                          {isUser ? (
                            <div
                              style={{
                                maxWidth: "70%",
                                backgroundColor: "#4f46e5",
                                color: "white",
                                padding: "12px 18px",
                                borderRadius: "18px 18px 2px 18px",
                                boxShadow: "0 2px 8px rgba(79, 70, 229, 0.25)"
                              }}
                            >
                              <Text style={{ color: "white", fontSize: "14.5px" }}>{msg.content}</Text>
                            </div>
                          ) : (
                            /* AI Assistant Response Card */
                            <div style={{ width: "100%", maxWidth: "85%" }}>
                              {msg.error ? (

                                  <Alert
                                      message="Security Policy Error"
                                      description={msg.content}
                                      type="error"
                                      showIcon
                                      style={{
                                          borderRadius: "12px",
                                          boxShadow: "0 2px 8px rgba(0,0,0,0.05)"
                                      }}
                                  />

                              ) : msg.type === "GENERAL" ? (

                                  <Card
                                      style={{
                                          borderRadius: "12px",
                                          boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                                          border: "1px solid #e2e8f0"
                                      }}
                                  >
                                      <Space>
                                          <Avatar
                                              style={{
                                                  backgroundColor: "#818cf8"
                                              }}
                                              icon={<SmileOutlined />}
                                          />

                                          <div>
                                              <Text strong>
                                                  AI Assistant
                                              </Text>

                                              <div style={{ marginTop: "8px" }}>
                                                  {msg.content}
                                              </div>
                                          </div>

                                      </Space>
                                  </Card>

                              ) : (

                                  <Card
                                  style={{
                                    borderRadius: "12px",
                                    boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                                    border: "1px solid #e2e8f0"
                                  }}
                                  bodyStyle={{ padding: "20px" }}
                                >
                                  {/* AI Header */}
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                                    <Space>
                                      <Avatar style={{ backgroundColor: "#818cf8" }} icon={<SmileOutlined />} />
                                      <div>
                                        <Text strong style={{ color: "#1e293b", fontSize: "14px" }}>AI Business Assistant</Text>
                                        <div style={{ fontSize: "11px", color: "#94a3b8" }}>Structured Insight Report</div>
                                      </div>
                                    </Space>
                                    <Button
                                      type="primary"
                                      icon={<FileExcelOutlined />}
                                      onClick={() => downloadExcel(msg.content, msg.business_summary, msg.data)}
                                      style={{ backgroundColor: "#10b981", borderColor: "#10b981", borderRadius: "6px" }}
                                    >
                                      Export Excel
                                    </Button>
                                  </div>

                                  {/* Insight summary */}
                                  <div style={{ backgroundColor: "#f5f7ff", padding: "16px", borderRadius: "8px", marginBottom: "16px" }}>
                                    <Title level={5} style={{ margin: "0 0 8px 0", color: "#4f46e5" }}>Business Insight Summary</Title>
                                    <Paragraph style={{ margin: 0, fontSize: "14px", lineHeight: "1.6", color: "#334155" }}>
                                      {msg.business_summary}
                                    </Paragraph>
                                  </div>

                                  {/* Expandable Sections */}
                                  <Collapse ghost style={{ border: "none" }} expandIconPosition="end">
                                    {/* SQL Code block (ADMIN Only) */}
                                    {userInfo?.role?.toUpperCase() === "ADMIN" && msg.sql_query && (
                                      <Panel
                                        header={<Space style={{ fontWeight: 600, color: "#475569" }}><CodeOutlined />View Generated SQL Query</Space>}
                                        key="sql"
                                        style={{ borderBottom: "1px solid #f1f5f9" }}
                                      >
                                        <div style={{ position: "relative" }}>
                                          <pre
                                            style={{
                                              backgroundColor: "#0f172a",
                                              color: "#38bdf8",
                                              padding: "14px",
                                              borderRadius: "6px",
                                              overflowX: "auto",
                                              fontFamily: "Consolas, monospace",
                                              fontSize: "12.5px"
                                            }}
                                          >
                                            {msg.sql_query}
                                          </pre>
                                          <Button
                                            size="small"
                                            icon={<CopyOutlined />}
                                            onClick={() => copyToClipboard(msg.sql_query)}
                                            style={{ position: "absolute", right: "10px", top: "10px" }}
                                          >
                                            Copy
                                          </Button>
                                        </div>
                                      </Panel>
                                    )}

                                    {/* Data Table */}
                                    {msg.data !== undefined && msg.data !== null && (
                                      <Panel
                                        header={
                                          <Space style={{ fontWeight: 600, color: "#475569" }}>
                                            <DatabaseOutlined />
                                            View Execution Raw Data {Array.isArray(msg.data) ? `(${msg.data.length} rows)` : ""}
                                          </Space>
                                        }
                                        key="data"
                                        style={{ borderBottom: "none" }}
                                      >
                                        {Array.isArray(msg.data) && msg.data.length > 0 ? (
                                          <Table
                                            dataSource={msg.data}
                                            columns={Object.keys(msg.data[0]).map((key) => ({
                                              title: key,
                                              dataIndex: key,
                                              key: key,
                                              render: (val) => String(val)
                                            }))}
                                            rowKey={(row, i) => i.toString()}
                                            pagination={{ pageSize: 5, size: "small" }}
                                            size="small"
                                            bordered
                                            scroll={{ x: true }}
                                            style={{ marginTop: "10px" }}
                                          />
                                        ) : (
                                          <Text type="secondary">No execution rows were returned for this query.</Text>
                                        )}
                                      </Panel>
                                    )}
                                  </Collapse>
                                </Card>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* AI Loading state */}
                    {loading && (
                      <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: "20px" }}>
                        <Card
                          style={{
                            borderRadius: "12px",
                            boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                            border: "1px solid #e2e8f0",
                            maxWidth: "85%",
                            width: "100%"
                          }}
                        >
                          <Space align="start">
                            <Avatar icon={<LoadingOutlined />} style={{ backgroundColor: "#818cf8" }} />
                            <div>
                              <Text strong style={{ display: "block" }}>AI Database Assistant</Text>
                              <Text type="secondary" style={{ fontSize: "13px" }}>
                                <Spin size="small" style={{ marginRight: 8 }} />
                                Parsing natural language request, building SQL execution tree...
                              </Text>
                            </div>
                          </Space>
                        </Card>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Fixed Bottom Input Area */}
              <div
                style={{
                  padding: "16px 24px",
                  background: "#ffffff",
                  borderTop: "1px solid #e2e8f0"
                }}
              >
                <div style={{ maxWidth: "850px", margin: "0 auto", position: "relative" }}>
                  <Input.Search
                    placeholder="Ask a retail business question... (e.g. show sales trend, find high profit items)"
                    enterButton={
                      <Button type="primary" icon={<SendOutlined />} disabled={loading}>
                        Send
                      </Button>
                    }
                    size="large"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onSearch={() => askQuestion()}
                    disabled={loading}
                    style={{ borderRadius: "8px" }}
                  />
                  <div style={{ textAlign: "center", marginTop: "8px" }}>
                    <Text type="secondary" style={{ fontSize: "11px" }}>
                      AI models can hallucinate. Cross-reference generated SQL queries with enterprise database rules.
                    </Text>
                  </div>
                </div>
              </div>
            </Content>
          </Layout>

          {/* Modal Components */}
          <ProfileModal
            visible={showProfile}
            onClose={() => setShowProfile(false)}
            userInfo={userInfo}
          />

          <UserManagementModal
            visible={showUserManagement}
            onClose={() => setShowUserManagement(false)}
            users={users}
            loadUsers={loadUsers}
            onCreateUser={createUser}
            onUpdateUser={updateUser}
            onToggleStatus={toggleUserStatus}
          />

          {/* <StatsDrawer
            visible={showStats}
            onClose={() => setShowStats(false)}
          /> */}

          {/* <ChartsDrawer
            visible={showCharts}
            onClose={() => setShowCharts(false)}
          /> */}

          {/* Chat Rename Modal (Placeholder Action) */}
          <Modal
            title="Rename Chat History Thread"
            open={isRenameModalOpen}
            onOk={saveRenameChat}
            onCancel={() => setIsRenameModalOpen(false)}
            okText="Save"
          >
            <Input
              value={renameChatName}
              onChange={(e) => setRenameChatName(e.target.value)}
              placeholder="Enter new chat thread name"
              style={{ marginTop: 10 }}
            />
          </Modal>
        </Layout>
      )}
    </ConfigProvider>
  );
}

export default App;