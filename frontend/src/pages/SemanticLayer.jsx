import React, { useState } from "react";
import { 
  Table, Card, Button, Tag, Space, Typography, Modal, Form, 
  Input, Select, message, Tabs, Divider 
} from "antd";
import { 
  PlusOutlined, TagsOutlined, BookOutlined, CompassOutlined, 
  EditOutlined, DeleteOutlined, InfoCircleOutlined 
} from "@ant-design/icons";

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

export default function SemanticLayer({ userInfo }) {
  const [metrics, setMetrics] = useState([
    {
      key: "m1",
      metric_name: "Net Revenue",
      formula: "SUM(Sales)",
      table_name: "Sales",
      synonyms: ["sales", "turnover", "income", "revenue", "sales_amount"],
      description: "Aggregates total gross transaction amounts excluding taxes and return credits."
    },
    {
      key: "m2",
      metric_name: "VAR Resellers",
      formula: "Business_Type = 'Value Added Reseller'",
      table_name: "Reseller",
      synonyms: ["VAR", "value added reseller"],
      description: "Filters resellers designated as Value Added Reseller business type."
    },
    {
      key: "m3",
      metric_name: "Product Profitability",
      formula: "(UnitPrice - Cost) / UnitPrice",
      table_name: "Sales",
      synonyms: ["profit margins", "markup", "earnings ratio"],
      description: "Evaluates standard margin ratio for listed stock SKU items."
    }
  ]);

  const [dimensions, setDimensions] = useState([
    {
      key: "d1",
      dim_name: "Sales Region",
      column_name: "Region",
      table_name: "Region",
      synonyms: ["geographic zone", "sales territory", "country code"],
      description: "Categorizes transactions into regional divisions (East, West, Central, North)."
    },
    {
      key: "d2",
      dim_name: "Reseller Business Type",
      column_name: "Business_Type",
      table_name: "Reseller",
      synonyms: ["business type", "partner type"],
      description: "Differentiates resellers into business types: Value Added Reseller, Warehouse, Specialty Bike Shop."
    }
  ]);

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState("metrics");
  const [form] = Form.useForm();

  const role = userInfo?.role?.toUpperCase() || "";
  const isAnalyst = role === "ANALYST";

  const handleCreateDefinition = (values) => {
    const newDef = {
      key: Date.now().toString(),
      metric_name: values.metric_name || values.dim_name,
      dim_name: values.dim_name,
      formula: values.formula,
      column_name: values.column_name,
      table_name: values.table_name,
      synonyms: values.synonyms ? values.synonyms.split(",").map(s => s.trim()) : [],
      description: values.description
    };

    if (activeTab === "metrics") {
      setMetrics(prev => [...prev, newDef]);
      message.success(`Semantic Metric "${values.metric_name}" added!`);
    } else {
      setDimensions(prev => [...prev, newDef]);
      message.success(`Semantic Dimension "${values.dim_name}" added!`);
    }

    setIsModalVisible(false);
    form.resetFields();
  };

  const columns = [
    {
      title: "Name",
      dataIndex: "metric_name",
      key: "metric_name",
      render: (text, record) => (
        <span style={{ fontWeight: 600, color: "var(--text-main)" }}>
          {text || record.dim_name}
        </span>
      )
    },
    {
      title: "Table Context",
      dataIndex: "table_name",
      key: "table_name",
      render: (text) => <code style={{ color: "var(--code-pink)" }}>{text}</code>
    },
    {
      title: activeTab === "metrics" ? "SQL Expression / Formula" : "Database Column",
      dataIndex: activeTab === "metrics" ? "formula" : "column_name",
      key: "expression",
      render: (text) => <code style={{ color: "var(--code-blue)" }}>{text}</code>
    },
    {
      title: "Synonyms & Keywords",
      dataIndex: "synonyms",
      key: "synonyms",
      render: (tags) => (
        <Space size={[4, 8]} wrap>
          {tags.map(tag => <Tag key={tag} color="indigo" bordered={false}>{tag}</Tag>)}
        </Space>
      )
    },
    {
      title: "Description",
      dataIndex: "description",
      key: "description",
      render: (text) => <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>{text}</span>
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Space>
          <Button type="text" icon={<EditOutlined />} style={{ color: "var(--code-blue)" }} />
          <Button 
            type="text" 
            danger 
            icon={<DeleteOutlined />} 
            onClick={() => {
              if (activeTab === "metrics") {
                setMetrics(prev => prev.filter(m => m.key !== record.key));
              } else {
                setDimensions(prev => prev.filter(d => d.key !== record.key));
              }
              message.success("Definition removed successfully");
            }}
          />
        </Space>
      )
    }
  ];

  const activeColumns = isAnalyst ? columns.filter(col => col.key !== "actions") : columns;

  return (
    <div style={{ padding: "4px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <Title level={3} style={{ color: "var(--text-main)", margin: 0, fontWeight: 700 }}>
            Semantic Layer Mappings
          </Title>
          <Text style={{ color: "var(--text-muted)" }}>
            Add synonyms, calculated metrics, and context hints to align the text-to-SQL logic with your business metrics.
          </Text>
        </div>
        {!isAnalyst && (
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            style={{ backgroundColor: "#4f46e5", borderColor: "#4338ca" }}
            onClick={() => setIsModalVisible(true)}
          >
            Add Definition
          </Button>
        )}
      </div>

      <Card bordered={false} style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "12px" }}>
        <Tabs 
          activeKey={activeTab} 
          onChange={setActiveTab}
          items={[
            {
              key: "metrics",
              label: <span style={{ color: "var(--text-main)" }}><TagsOutlined /> Aggregation Metrics</span>,
              children: (
                <Table 
                  dataSource={metrics} 
                  columns={activeColumns} 
                  pagination={false}
                  style={{ background: "var(--bg-card)" }}
                  className="dark-table"
                />
              )
            },
            {
              key: "dimensions",
              label: <span style={{ color: "var(--text-main)" }}><CompassOutlined /> Dimensions & Joins</span>,
              children: (
                <Table 
                  dataSource={dimensions} 
                  columns={activeColumns} 
                  pagination={false}
                  style={{ background: "var(--bg-card)" }}
                  className="dark-table"
                />
              )
            }
          ]}
        />
      </Card>

      {/* Definition creation Modal */}
      <Modal
        title={<span style={{ color: "var(--text-main)" }}>Add Semantic Definition</span>}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        styles={{ body: { backgroundColor: "var(--bg-card)", padding: "16px 24px" } }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreateDefinition}
        >
          {activeTab === "metrics" ? (
            <Form.Item
              name="metric_name"
              label={<span style={{ color: "var(--text-secondary)" }}>Metric Label</span>}
              rules={[{ required: true }]}
            >
              <Input placeholder="e.g. Sales Margin Rate" />
            </Form.Item>
          ) : (
            <Form.Item
              name="dim_name"
              label={<span style={{ color: "var(--text-secondary)" }}>Dimension Label</span>}
              rules={[{ required: true }]}
            >
              <Input placeholder="e.g. Department Branch" />
            </Form.Item>
          )}

          <Form.Item
            name="table_name"
            label={<span style={{ color: "var(--text-secondary)" }}>Mapped Target Table</span>}
            rules={[{ required: true }]}
          >
            <Select placeholder="Select a table">
              <Option value="Sales">Sales</Option>
              <Option value="Products">Products</Option>
              <Option value="Region">Region</Option>
              <Option value="Reseller">Reseller</Option>
              <Option value="Salesperson">Salesperson</Option>
              <Option value="Targets">Targets</Option>
            </Select>
          </Form.Item>

          {activeTab === "metrics" ? (
            <Form.Item
              name="formula"
              label={<span style={{ color: "var(--text-secondary)" }}>SQL Expression / Formula</span>}
              rules={[{ required: true }]}
              extra={<span style={{ color: "#6b7280", fontSize: "11px" }}>Provide the SQL snippet containing standard aggregation functions.</span>}
            >
              <Input placeholder="e.g. SUM(sales_amount) - SUM(cost_amount)" />
            </Form.Item>
          ) : (
            <Form.Item
              name="column_name"
              label={<span style={{ color: "var(--text-secondary)" }}>Database Column</span>}
              rules={[{ required: true }]}
            >
              <Input placeholder="e.g. branch_id" />
            </Form.Item>
          )}

          <Form.Item
            name="synonyms"
            label={<span style={{ color: "var(--text-secondary)" }}>User Query Synonyms (Comma separated)</span>}
          >
            <Input placeholder="e.g. profit, profit margins, bottom-line" />
          </Form.Item>

          <Form.Item
            name="description"
            label={<span style={{ color: "var(--text-secondary)" }}>Context Description</span>}
          >
            <Input.TextArea placeholder="Help details injected directly to the SQL generation prompt." rows={2} />
          </Form.Item>

          <Divider style={{ borderColor: "var(--border-color)", margin: "16px 0" }} />

          <Form.Item style={{ margin: 0, textAlign: "right" }}>
            <Space>
              <Button onClick={() => setIsModalVisible(false)}>
                Cancel
              </Button>
              <Button type="primary" htmlType="submit" style={{ backgroundColor: "#4f46e5", borderColor: "#4338ca" }}>
                Save Definition
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
