import React, { useState, useEffect, useRef } from "react";
import { 
  Layout, Input, Button, Card, Space, Avatar, Tag, Typography, 
  Collapse, Table, Spin, Alert, Modal, Statistic, Row, Col, 
  List, Popconfirm, Tooltip, message, ConfigProvider 
} from "antd";
import { 
  SendOutlined, PlusOutlined, MessageOutlined, DatabaseOutlined, 
  FileExcelOutlined, LockOutlined, UserOutlined, ArrowRightOutlined, 
  DeleteOutlined, EditOutlined, CopyOutlined, CodeOutlined, 
  CheckCircleOutlined, SmileOutlined, LoadingOutlined, AlertOutlined, 
  AudioOutlined, AudioMutedOutlined 
} from "@ant-design/icons";
import KPICards from "../components/charts/KPICards";
import ChartTabs from "../components/charts/ChartTabs";

const { Sider, Content } = Layout;
const { Text, Title, Paragraph } = Typography;
const { Panel } = Collapse;

export default function ChatPage({ API, token, userInfo }) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [historyChats, setHistoryChats] = useState([]);
  const [renameChatId, setRenameChatId] = useState(null);
  const [renameChatName, setRenameChatName] = useState("");
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    if (token) {
      loadChatSessions(true);
    }
  }, [token]); // eslint-disable-line

  useEffect(() => {
    if (selectedSessionId) {
      localStorage.setItem("selectedSessionId", selectedSessionId);
    } else {
      localStorage.removeItem("selectedSessionId");
    }
  }, [selectedSessionId]);

  const generateChartMetadata = (question, rows) => {
    if (!rows || !rows.length) return null;
    const columns = Object.keys(rows[0]);
    if (columns.length < 2) return null;

    const dateColumns = [];
    const numericColumns = [];
    const categoryColumns = [];

    columns.forEach(col => {
      const sample = rows[0][col];
      if (sample === null || sample === undefined) return;
      const colLower = col.toLowerCase();

      if (colLower.includes("date") || colLower.includes("month") || colLower.includes("year")) {
        dateColumns.push(col);
      } else if (typeof sample === "number" || (typeof sample === "string" && !isNaN(Number(sample)) && sample.trim() !== "")) {
        numericColumns.push(col);
      } else {
        categoryColumns.push(col);
      }
    });

    if (dateColumns.length && numericColumns.length) {
      return {
        recommended_view: "line",
        available_views: ["table", "line", "bar"],
        x_axis: dateColumns[0],
        y_axis: numericColumns[0],
        measures: numericColumns,
        title: `${numericColumns[0]} Trend`
      };
    }

    if (categoryColumns.length === 1 && rows.length > 1 && rows.length <= 8 && numericColumns.length) {
      return {
        recommended_view: "pie",
        available_views: ["table", "pie", "bar"],
        x_axis: categoryColumns[0],
        y_axis: numericColumns[0],
        title: `${numericColumns[0]} Distribution`
      };
    }

    if (categoryColumns.length && numericColumns.length) {
      const uniqueCategories = new Set(rows.map(row => String(row[categoryColumns[0]]))).size;
      return {
        recommended_view: "bar",
        available_views: ["table", "bar", ...(uniqueCategories <= 15 ? ["pie"] : [])],
        x_axis: categoryColumns[0],
        y_axis: numericColumns[0],
        layout: uniqueCategories >= 6 ? "horizontal" : "vertical",
        title: `${numericColumns[0]} by ${categoryColumns[0]}`
      };
    }

    return null;
  };

  const loadChatSessions = async (shouldLoadMessages = false) => {
    try {
      const response = await fetch(`${API}/chat-sessions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (Array.isArray(data)) {
        setHistoryChats(data);
        if (shouldLoadMessages) {
          const savedSessionId = localStorage.getItem("selectedSessionId");
          if (savedSessionId) {
            const parsedId = Number(savedSessionId);
            if (data.some(session => session.id === parsedId)) {
              loadSessionMessages(parsedId);
            } else {
              localStorage.removeItem("selectedSessionId");
            }
          }
        }
      } else {
        setHistoryChats([]);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const loadSessionMessages = async (sessionId) => {
    try {
      const response = await fetch(`${API}/chat-sessions/${sessionId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      const formattedMessages = [];

      data.forEach(msg => {
        if (msg.role === "USER") {
          formattedMessages.push({
            id: msg.id || Date.now().toString(),
            role: "user",
            content: msg.message_text
          });
        } else {
          let parsedData = null;
          if (msg.result_data) {
            try {
              parsedData = JSON.parse(msg.result_data);
              if (Array.isArray(parsedData)) {
                parsedData = parsedData.map(row => {
                  const newRow = { ...row };
                  Object.keys(newRow).forEach(key => {
                    const val = newRow[key];
                    if (typeof val === "string" && val.trim() !== "" && !isNaN(Number(val))) {
                      newRow[key] = Number(val);
                    }
                  });
                  return newRow;
                });
              }
            } catch (e) {
              console.error("Error parsing result_data", e);
            }
          }
          const chartMetadata = msg.chart || (parsedData ? generateChartMetadata(msg.message_text, parsedData) : null);
          
          let kpis = null;
          if (parsedData && parsedData.length === 1) {
            const firstRow = parsedData[0];
            kpis = Object.keys(firstRow)
              .filter(key => {
                const val = firstRow[key];
                return typeof val === "number" || (typeof val === "string" && !isNaN(Number(val)) && val.trim() !== "");
              })
              .map(key => ({
                label: key,
                value: Number(firstRow[key])
              }));
          }

          formattedMessages.push({
            id: msg.id || Date.now().toString(),
            role: "assistant",
            type: msg.sql_query ? "ANALYTICS" : "GENERAL",
            content: msg.message_text,
            business_summary: msg.business_summary,
            sql_query: msg.sql_query,
            data: parsedData,
            chart: chartMetadata,
            kpis: kpis
          });
        }
      });

      setMessages(formattedMessages);
      setSelectedSessionId(sessionId);
    } catch (error) {
      console.error(error);
    }
  };

  const askQuestion = async (qText) => {
    const queryToSend = qText || question;
    if (!queryToSend) {
      message.warning("Please enter a question");
      return;
    }

    let currentSessionId = selectedSessionId;
    if (!currentSessionId) {
      try {
        const response = await fetch(`${API}/chat-sessions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            session_name: queryToSend.substring(0, 30)
          })
        });
        const sessionData = await response.json();
        currentSessionId = sessionData.id;
        setSelectedSessionId(currentSessionId);
        await loadChatSessions(false);
      } catch (error) {
        message.error("Unable to create chat session");
        return;
      }
    }

    const userMsg = {
      id: Date.now().toString(),
      role: "user",
      content: queryToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setQuestion("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/ask?question=${encodeURIComponent(queryToSend)}&session_id=${currentSessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.status === 401) {
        message.error("Session expired.");
        return;
      }

      const data = await res.json();
      setLoading(false);

      if (data.error) {
        const errorMsg = {
          id: Date.now().toString(),
          role: "assistant",
          content: data.error,
          error: data.error,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, errorMsg]);
        return;
      }

      const aiMsg = {
        id: Date.now().toString(),
        role: "assistant",
        type: data.type || "ANALYTICS",
        content: data.message || data.business_summary,
        business_summary: data.business_summary,
        sql_query: data.sql_query,
        chart: data.chart,
        data: data.data,
        chart_data: data.chart_data,
        timestamp: new Date(),
        kpis: data.kpis
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      setLoading(false);
      const errorMsg = {
        id: Date.now().toString(),
        role: "assistant",
        content: "Error communicating with AI Analytics engine.",
        error: "Connection down",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    }
  };

  const startNewChat = async () => {
    try {
      const response = await fetch(`${API}/chat-sessions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          session_name: `New Chat ${new Date().toLocaleString()}`
        })
      });
      const data = await response.json();
      setSelectedSessionId(data.id);
      setMessages([]);
      setQuestion("");
      loadChatSessions(false);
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
      const response = await fetch(`${API}/chat-sessions/${renameChatId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ session_name: renameChatName })
      });
      if (!response.ok) {
        message.error("Failed to rename chat");
        return;
      }
      await loadChatSessions(false);
      setIsRenameModalOpen(false);
    } catch (error) {
      console.error(error);
    }
  };

  const deleteHistoryChat = async (id, e) => {
    e.stopPropagation();
    try {
      const response = await fetch(`${API}/chat-sessions/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) {
        message.error("Failed to delete chat");
        return;
      }
      if (selectedSessionId === id) {
        setMessages([]);
        setSelectedSessionId(null);
      }
      await loadChatSessions(false);
    } catch (error) {
      console.error(error);
    }
  };

  const downloadExcel = async (q, summary, dataList) => {
    try {
      const res = await fetch(`${API}/export-excel`, {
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
      });
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Retail_Analytics_${q.substring(0, 15).replace(/[^a-zA-Z0-9]/g, "_")}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      message.error("Failed to download Excel");
    }
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      message.error("Speech recognition is not supported in this browser.");
      return;
    }
    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => setQuestion(event.results[0][0].transcript);
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const renderWelcomeDashboard = () => {
    const suggestions = [
      "Most profitable products",
      "Show sales distribution by Region",
      "Top cities by reseller sales",
      "Monthly target achievement"
    ];

    return (
      <div style={{ maxWidth: "800px", margin: "40px auto", padding: "0 20px" }}>
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <Avatar
            size={64}
            icon={<DatabaseOutlined />}
            style={{ backgroundColor: "#4f46e5", marginBottom: "16px" }}
          />
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: "var(--text-main)" }}>
            Conversational AI Engine
          </Title>
          <Paragraph style={{ fontSize: "16px", marginTop: "8px", color: "var(--text-muted)" }}>
            Query your Sales database in natural English. Ask questions about revenue, customer transactions, stock items, or performance stats.
          </Paragraph>
        </div>

        <Row gutter={[16, 16]} style={{ marginBottom: "32px" }}>
          <Col span={8}>
            <Card bordered={false} style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "10px", textAlign: "center" }}>
              <Statistic title={<span style={{ color: "var(--text-muted)" }}>Current Dataset</span>} value="Online Retail" prefix={<DatabaseOutlined style={{ color: "#6366f1" }} />} valueStyle={{ fontSize: "16px", fontWeight: 700, color: "var(--text-main)" }} />
            </Card>
          </Col>
          <Col span={8}>
            <Card bordered={false} style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "10px", textAlign: "center" }}>
              <Statistic title={<span style={{ color: "var(--text-muted)" }}>Connected Rows</span>} value={541909} valueStyle={{ fontSize: "16px", fontWeight: 700, color: "var(--text-main)" }} />
            </Card>
          </Col>
          <Col span={8}>
            <Card bordered={false} style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "10px", textAlign: "center" }}>
              <Statistic title={<span style={{ color: "var(--text-muted)" }}>Security Policies</span>} value="Active (RLS)" prefix={<CheckCircleOutlined style={{ color: "#10b981" }} />} valueStyle={{ fontSize: "16px", fontWeight: 700, color: "var(--text-main)" }} />
            </Card>
          </Col>
        </Row>

        <Title level={4} style={{ marginBottom: "16px", color: "var(--text-main)" }}>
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
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-color)",
                  height: "100%"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={{ fontSize: "13.5px", fontWeight: 500, color: "var(--text-secondary)" }}>{sug}</Text>
                  <ArrowRightOutlined style={{ color: "#6366f1", marginLeft: "8px" }} />
                </div>
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    );
  };

  const tableColumns = (data) => {
    if (!data || !data.length) return [];
    return Object.keys(data[0]).map(key => ({
      title: key,
      dataIndex: key,
      key: key,
      render: (val) => {
        if (typeof val === "number") return <span style={{ color: "var(--code-blue)" }}>{val.toLocaleString()}</span>;
        return <span style={{ color: "var(--text-main)" }}>{String(val)}</span>;
      }
    }));
  };

  return (
    <Layout hasSider style={{ height: "calc(100vh - 112px)", background: "var(--bg-chat-session)", flexDirection: "row", overflow: "hidden" }}>
      <Sider
        width={260}
        style={{
          background: "var(--bg-chat-session)",
          borderRight: "1px solid var(--border-color)",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          overflowY: "auto"
        }}
      >
        <div style={{ padding: "16px", borderBottom: "1px solid var(--border-color)" }}>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            block
            onClick={startNewChat}
            style={{ height: "40px", borderRadius: "8px", fontWeight: 600, backgroundColor: "#4f46e5" }}
          >
            New Chat Session
          </Button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "12px 8px" }}>
          <List
            size="small"
            dataSource={historyChats}
            renderItem={(item) => (
              <div
                onClick={() => loadSessionMessages(item.id)}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 12px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  marginBottom: "4px",
                  backgroundColor: selectedSessionId === item.id ? "var(--bg-selected-chat)" : "transparent",
                }}
                className="history-chat-item"
              >
                <Space size="small" style={{ overflow: "hidden" }}>
                  <MessageOutlined style={{ color: "#6366f1" }} />
                  <Text style={{ color: "var(--text-main)", fontSize: "13px" }} ellipsis={{ tooltip: item.session_name }}>
                     {item.session_name}
                  </Text>
                </Space>
                
                <Space className="history-actions" size={2}>
                  <Button
                    type="text"
                    size="small"
                    icon={<EditOutlined style={{ color: "var(--text-muted)" }} />}
                    onClick={(e) => handleOpenRename(item, e)}
                  />
                  <Popconfirm
                    title="Delete Chat?"
                    onConfirm={(e) => deleteHistoryChat(item.id, e)}
                    onCancel={(e) => e.stopPropagation()}
                    dropdownStyle={{ background: "var(--border-color)" }}
                  >
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </Popconfirm>
                </Space>
              </div>
            )}
          />
        </div>
      </Sider>

      <Content style={{ display: "flex", flexDirection: "column", height: "100%", background: "var(--bg-layout)", overflow: "hidden" }}>
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 16px" }}>
          {messages.length === 0 ? (
            renderWelcomeDashboard()
          ) : (
            <div style={{ maxWidth: "850px", width: "100%", margin: "0 auto" }}>
              {messages.map((msg, index) => {
                const isUser = msg.role === "user";
                return (
                  <div key={index} style={{ display: "flex", justifyContent: isUser ? "flex-end" : "flex-start", marginBottom: "24px" }}>
                    {isUser ? (
                      <div style={{ maxWidth: "70%", backgroundColor: "#4f46e5", color: "var(--text-main)", padding: "12px 18px", borderRadius: "18px 18px 2px 18px" }}>
                        <Text style={{ color: "var(--text-main)", fontSize: "14.5px" }}>{msg.content}</Text>
                      </div>
                    ) : (
                      <div style={{ width: "100%", maxWidth: "85%" }}>
                        {msg.error ? (
                          <Alert message="Security Policy Violation" description={msg.content} type="error" showIcon />
                        ) : msg.type === "GENERAL" ? (
                          <Card bordered={false} style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "12px" }}>
                            <Space align="start">
                              <Avatar style={{ backgroundColor: "#6366f1" }} icon={<SmileOutlined />} />
                              <div>
                                <Text strong style={{ color: "var(--text-main)" }}>AI Assistant</Text>
                                <div style={{ marginTop: "8px", color: "var(--text-secondary)" }}>{msg.content}</div>
                              </div>
                            </Space>
                          </Card>
                        ) : (
                          <Card bordered={false} style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "12px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
                              <Space>
                                <Avatar style={{ backgroundColor: "#6366f1" }} icon={<SmileOutlined />} />
                                <div>
                                  <Text strong style={{ color: "var(--text-main)" }}>AI Business Assistant</Text>
                                  <div style={{ fontSize: "11px", color: "#6b7280" }}>Structured Insight Report</div>
                                </div>
                              </Space>
                              <Button
                                type="primary"
                                icon={<FileExcelOutlined />}
                                onClick={() => downloadExcel(msg.content, msg.business_summary, msg.data)}
                                style={{ backgroundColor: "#10b981", borderColor: "#10b981" }}
                              >
                                Export Excel
                              </Button>
                            </div>

                            <div style={{ background: "var(--bg-card-inner)", border: "1px solid var(--border-color)", padding: "16px", borderRadius: "8px", marginBottom: "16px" }}>
                              <Title level={5} style={{ margin: "0 0 8px 0", color: "var(--text-secondary)" }}>Business Insight Summary</Title>
                              <Paragraph style={{ margin: 0, fontSize: "14px", color: "var(--text-secondary)" }}>{msg.business_summary}</Paragraph>
                            </div>

                            {msg.kpis && <KPICards kpis={msg.kpis} />}

                            {msg.chart && (
                              <Card bordered={false} style={{ background: "var(--bg-card-inner)", border: "1px solid var(--border-color)", marginBottom: 16 }}>
                                <Title level={5} style={{ color: "var(--text-main)" }}>{msg.chart.title}</Title>
                                <Text style={{ display: "block", marginBottom: 12, color: "var(--text-muted)" }}>{msg.chart.insight}</Text>
                                <ChartTabs chart={msg.chart} data={msg.chart_data || msg.data} />
                              </Card>
                            )}

                            <Collapse ghost expandIconPosition="end">
                              {(userInfo?.role === "ADMIN" || userInfo?.role === "SUPER_ADMIN") && msg.sql_query && (
                                <Panel header={<Space style={{ fontWeight: 600, color: "#6366f1" }}><CodeOutlined />View Generated SQL Query</Space>} key="sql">
                                  <div style={{ position: "relative" }}>
                                    <pre style={{ background: "var(--bg-layout)", color: "var(--text-active)", padding: "14px", borderRadius: "6px", overflowX: "auto", fontFamily: "monospace" }}>
                                      {msg.sql_query}
                                    </pre>
                                    <Button size="small" icon={<CopyOutlined />} onClick={() => { navigator.clipboard.writeText(msg.sql_query); message.success("Copied!"); }} style={{ position: "absolute", right: "10px", top: "10px" }}>Copy</Button>
                                  </div>
                                </Panel>
                              )}

                              {msg.data && (
                                <Panel header={<Space style={{ fontWeight: 600, color: "#6366f1" }}><DatabaseOutlined />View Dataset ({msg.data.length} Rows)</Space>} key="data">
                                  <Table dataSource={msg.data} columns={tableColumns(msg.data)} pagination={{ pageSize: 5 }} size="small" style={{ background: "var(--bg-card)" }} className="dark-table" />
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
              {loading && (
                <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: "20px" }}>
                  <Card bordered={false} style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "12px" }}>
                    <Space>
                      <Spin indicator={<LoadingOutlined style={{ fontSize: 24 }} spin />} />
                      <Text style={{ color: "var(--text-muted)" }}>Executing SQL Query and generating business summary...</Text>
                    </Space>
                  </Card>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div style={{ padding: "16px 24px", background: "var(--bg-chat-session)", borderTop: "1px solid var(--border-color)" }}>
          <div style={{ maxWidth: "850px", width: "100%", margin: "0 auto", display: "flex", gap: "12px" }}>
            <Input
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onPressEnter={() => askQuestion()}
              placeholder="Ask a question about sales, products, or customers..."
              style={{ background: "var(--bg-chat-input)", borderColor: "var(--border-chat-input)" }}
              suffix={
                <Button 
                  type="text" 
                  icon={isListening ? <AudioOutlined style={{ color: "#ef4444" }} /> : <AudioOutlined style={{ color: "var(--text-muted)" }} />} 
                  onClick={toggleVoiceInput} 
                />
              }
            />
            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={() => askQuestion()}
              style={{ backgroundColor: "#4f46e5" }}
            />
          </div>
        </div>
      </Content>

      <Modal
        title={<span style={{ color: "var(--text-main)" }}>Rename Chat Session</span>}
        open={isRenameModalOpen}
        onOk={saveRenameChat}
        onCancel={() => setIsRenameModalOpen(false)}
        styles={{ body: { backgroundColor: "var(--bg-card)" } }}
      >
        <Input value={renameChatName} onChange={e => setRenameChatName(e.target.value)} />
      </Modal>
    </Layout>
  );
}
