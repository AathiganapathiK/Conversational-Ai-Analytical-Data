import React, { useState } from "react";
import { Card, Row, Col, Typography, Steps, Tag, Collapse, Divider, Alert, Space } from "antd";
import { 
  NodeIndexOutlined, SecurityScanOutlined, FileSearchOutlined, 
  ThunderboltOutlined, ConsoleSqlOutlined, DashboardOutlined 
} from "@ant-design/icons";

const { Title, Text, Paragraph } = Typography;
const { Panel } = Collapse;

export default function Architecture() {
  const [activeStep, setActiveStep] = useState(0);

  const pipelineSteps = [
    {
      title: "1. Intent Classification",
      subtitle: "intent_classifier.py",
      icon: <NodeIndexOutlined />,
      status: "finish",
      description: "Classifies whether user question is a general query, system administrative command, or structured SQL analytical query.",
      details: (
        <div>
          <Paragraph style={{ color: "var(--text-muted)" }}>
            The classification step uses the default <strong>Intent Generation LLM Route</strong> (via Groq/OpenAI) to analyze intent. It runs with zero temperature to maximize stability and prevent SQL injection routes.
          </Paragraph>
          <div style={{ background: "var(--border-color)", padding: "12px", borderRadius: "8px", fontFamily: "monospace", fontSize: "12px", border: "1px solid var(--border-light)" }}>
            <span style={{ color: "var(--code-blue)" }}>INPUT:</span> "What were our total sales in Region East?"<br/>
            <span style={{ color: "var(--text-active)" }}>OUTPUT:</span> <span style={{ color: "var(--code-purple)" }}>"INTENT: DATABASE"</span>
          </div>
        </div>
      )
    },
    {
      title: "2. Schema & Context Injection",
      subtitle: "prompt_builder.py",
      icon: <FileSearchOutlined />,
      status: "finish",
      description: "Discovers the database schemas, primary/foreign keys, and maps business terms to corresponding SQL tables.",
      details: (
        <div>
          <Paragraph style={{ color: "var(--text-muted)" }}>
            Retrieves table layouts, descriptions, and data types from the active connection context to compile the prompt context. This limits the AI model's SQL search space to valid structures.
          </Paragraph>
          <div style={{ background: "var(--border-color)", padding: "12px", borderRadius: "8px", fontFamily: "monospace", fontSize: "12px", border: "1px solid var(--border-light)" }}>
            <span style={{ color: "var(--code-blue)" }}>INJECTED CONTEXT:</span><br/>
            - TABLE: <span style={{ color: "var(--code-pink)" }}>sales_trans</span> (transaction_id, region, sales_amount, salesperson_id)<br/>
            - TABLE: <span style={{ color: "var(--code-pink)" }}>customers</span> (customer_id, customer_name, region)
          </div>
        </div>
      )
    },
    {
      title: "3. Row-Level Security (RLS)",
      subtitle: "rls_engine.py",
      icon: <SecurityScanOutlined />,
      status: "finish",
      description: "Applies dynamic row policies by modifying SQL code based on the authenticated employee ID and regional boundaries.",
      details: (
        <div>
          <Paragraph style={{ color: "var(--text-muted)" }}>
            The RLS system fetches data access records for the user from <code>user_data_access</code>. It rewrites generated SQL strings before execution to inject <code>WHERE</code> clauses, preventing horizontal data leakage.
          </Paragraph>
          <Alert
            message="Active Protection"
            description="If a user is restricted to Region: East, the pipeline automatically appends 'WHERE region = East' to the final SQL."
            type="info"
            showIcon
            style={{ background: "#1e1b4b", border: "1px solid #4338ca", color: "var(--text-secondary)" }}
          />
        </div>
      )
    },
    {
      title: "4. Column-Level Security (CLS)",
      subtitle: "cls_engine.py",
      icon: <SecurityScanOutlined />,
      status: "finish",
      description: "Intercepts SQL parsing to block access to restricted columns (e.g. salaries, profit margins) for unauthorized roles.",
      details: (
        <div>
          <Paragraph style={{ color: "var(--text-muted)" }}>
            CLS operates on two levels: 
            1) Pre-execution validation checks the SQL AST to reject queries targeting forbidden columns. 
            2) Post-execution filtration strips forbidden columns from dataset rows if they were selected in wildcards.
          </Paragraph>
          <div style={{ display: "flex", gap: "8px" }}>
            <Tag color="error">Blocked: profit_margin</Tag>
            <Tag color="error">Blocked: encrypted_password</Tag>
            <Tag color="success">Allowed: sales_amount</Tag>
          </div>
        </div>
      )
    },
    {
      title: "5. Safe SQL Execution",
      subtitle: "sql_validator.py",
      icon: <ConsoleSqlOutlined />,
      status: "finish",
      description: "Performs AST syntax validation, bans destructive commands (DELETE, DROP, UPDATE), and queries database.",
      details: (
        <div>
          <Paragraph style={{ color: "var(--text-muted)" }}>
            Queries are run against database servers with read-only connection profiles. Limits the maximum rows to prevent buffer overflows or browser memory crashes (default limit: 500 rows).
          </Paragraph>
          <div style={{ background: "var(--border-color)", padding: "12px", borderRadius: "8px", fontFamily: "monospace", fontSize: "12px", border: "1px solid var(--border-light)" }}>
            <span style={{ color: "var(--code-blue)" }}>EXECUTING:</span><br/>
            <span style={{ color: "var(--text-active)" }}>SELECT TOP 500 transaction_id, sales_amount FROM sales_trans WHERE region = 'East';</span>
          </div>
        </div>
      )
    },
    {
      title: "6. Business Insight & Visualization",
      subtitle: "chart_generator.py",
      icon: <DashboardOutlined />,
      status: "finish",
      description: "Generates high-level summaries, extracts trends, and automatically recommends optimal visualization types.",
      details: (
        <div>
          <Paragraph style={{ color: "var(--text-muted)" }}>
            Our smart mathematical heuristic analyses the resulting shape of data. Recommends Bar, Line, Pie, or Scatter visualizations and provides conversational business explanations using LLM routing.
          </Paragraph>
          <div style={{ display: "flex", gap: "8px" }}>
            <Tag color="purple">Chart: BAR_CHART</Tag>
            <Tag color="blue">x_axis: salesperson_id</Tag>
            <Tag color="blue">y_axis: sales_amount</Tag>
          </div>
        </div>
      )
    }
  ];

  return (
    <div style={{ padding: "4px" }}>
      <div style={{ marginBottom: "24px" }}>
        <Title level={3} style={{ color: "var(--text-main)", margin: 0, fontWeight: 700 }}>
          Query Execution Architecture
        </Title>
        <Text style={{ color: "var(--text-muted)" }}>
          Interactive schematic detailing the journey of a user's conversational query from input to secure database visualization.
        </Text>
      </div>

      <Row gutter={[24, 24]}>
        {/* Sidebar Stepper */}
        <Col xs={24} md={8}>
          <Card bordered={false} style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "12px" }}>
            <Steps
              direction="vertical"
              current={activeStep}
              onChange={setActiveStep}
              items={pipelineSteps.map((step, idx) => ({
                title: <span style={{ color: activeStep === idx ? "#6366f1" : "#fff", fontWeight: 600 }}>{step.title}</span>,
                description: <span style={{ color: "var(--text-muted)", fontSize: "11px" }}>{step.subtitle}</span>,
                icon: step.icon,
                status: activeStep === idx ? "process" : "wait"
              }))}
            />
          </Card>
        </Col>

        {/* Detailed Explanation */}
        <Col xs={24} md={16}>
          <Card 
            title={
              <Space direction="vertical" size={2}>
                <span style={{ color: "var(--text-main)", fontSize: "18px", fontWeight: 700 }}>
                  {pipelineSteps[activeStep].title}
                </span>
                <span style={{ color: "#6366f1", fontSize: "12px", fontFamily: "monospace" }}>
                  Backend Module: {pipelineSteps[activeStep].subtitle}
                </span>
              </Space>
            }
            bordered={false} 
            style={{ 
              background: "var(--bg-card)", 
              border: "1px solid var(--border-color)", 
              borderRadius: "12px",
              boxShadow: "0 4px 20px rgba(0,0,0,0.2)"
            }}
          >
            <div style={{ minHeight: "300px" }}>
              <Paragraph style={{ color: "#e5e7eb", fontSize: "14px", lineHeight: "1.6" }}>
                {pipelineSteps[activeStep].description}
              </Paragraph>
              
              <Divider style={{ borderColor: "var(--border-color)", margin: "16px 0" }} />
              
              <Title level={5} style={{ color: "var(--text-main)", marginTop: 0 }}>Implementation & Trace Data</Title>
              {pipelineSteps[activeStep].details}
            </div>
          </Card>
        </Col>
      </Row>

      {/* Global Security Framework Mapping */}
      <Card 
        title={<span style={{ color: "var(--text-main)" }}>Central Security Framework</span>}
        bordered={false}
        style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "12px", marginTop: "24px" }}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} md={8}>
            <div style={{ background: "var(--border-color)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border-light)" }}>
              <Title level={5} style={{ color: "var(--text-main)", margin: "0 0 8px 0" }}>1. Authentication & RBAC</Title>
              <Paragraph style={{ color: "var(--text-muted)", fontSize: "13px", margin: 0 }}>
                Auth0 issues RS256 dynamic JSON Web Tokens. The database RBAC map defines permissions: <code>chat:query</code>, <code>admin:users:read</code>, and <code>system:debug</code>.
              </Paragraph>
            </div>
          </Col>
          <Col xs={24} md={8}>
            <div style={{ background: "var(--border-color)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border-light)" }}>
              <Title level={5} style={{ color: "var(--text-main)", margin: "0 0 8px 0" }}>2. Context Isolation</Title>
              <Paragraph style={{ color: "var(--text-muted)", fontSize: "13px", margin: 0 }}>
                SQL executions operate with session-level contexts using <code>sp_set_session_context</code>. The database instance is isolated by company identifiers to avoid multi-tenant crossover.
              </Paragraph>
            </div>
          </Col>
          <Col xs={24} md={8}>
            <div style={{ background: "var(--border-color)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border-light)" }}>
              <Title level={5} style={{ color: "var(--text-main)", margin: "0 0 8px 0" }}>3. Central Audit Log</Title>
              <Paragraph style={{ color: "var(--text-muted)", fontSize: "13px", margin: 0 }}>
                All pipelines funnel execution trace data, original prompt text, resulting SQL statements, execution latency, and policy violations into `audit_logs` for reporting.
              </Paragraph>
            </div>
          </Col>
        </Row>
      </Card>
    </div>
  );
}
