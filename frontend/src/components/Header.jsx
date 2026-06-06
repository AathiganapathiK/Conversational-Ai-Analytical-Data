import React from "react";
import { Layout, Dropdown, Avatar, Space, Button, Tag, Typography } from "antd";
import {
  UserOutlined,
  LogoutOutlined,
  SettingOutlined,
  DownOutlined
} from "@ant-design/icons";

const { Header: AntHeader } = Layout;
const { Text, Title } = Typography;

function Header({ openProfile, openUserManagement }) {
  const user = JSON.parse(localStorage.getItem("userInfo"));

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userInfo");
    window.location.reload();
  };

  const menuItems = [
    {
      key: "profile",
      label: "My Profile",
      icon: <UserOutlined />,
      onClick: openProfile,
    },
    ...(user?.role?.toUpperCase() === "ADMIN"
      ? [
          {
            key: "users",
            label: "User Management",
            icon: <SettingOutlined />,
            onClick: openUserManagement,
          },
        ]
      : []),
    {
      type: "divider",
    },
    {
      key: "logout",
      label: "Logout",
      icon: <LogoutOutlined />,
      danger: true,
      onClick: logout,
    },
  ];

  return (
    <AntHeader
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "0 24px",
        background: "#ffffff",
        borderBottom: "1px solid #f0f0f0",
        height: "64px",
        boxShadow: "0 1px 4px rgba(0, 21, 41, 0.08)",
        zIndex: 10,
      }}
    >
      {/* LEFT SIDE: Brand & Status */}
      <Space size="large" align="center">
        <Title level={4} style={{ margin: 0, fontWeight: 700, color: "#1e293b", letterSpacing: "-0.5px" }}>
          Conversational AI Engine
        </Title>
        {/* <Tag color="success" icon={<DatabaseOutlined />} style={{ borderRadius: "12px", padding: "1px 10px" }}>
          online_retail (RLS Active)
        </Tag> */}
        {user?.role && (
          <Tag color={user.role.toUpperCase() === "ADMIN" ? "volcano" : "blue"} style={{ borderRadius: "12px" }}>
            {user.role.toUpperCase()}
          </Tag>
        )}
      </Space>

      {/* RIGHT SIDE: Navigation & Actions */}
      <Space size="middle">
        {user?.role?.toUpperCase() === "ADMIN" && (
          <Button
            type="primary"
            ghost
            onClick={openUserManagement}
            style={{ borderRadius: "6px" }}
          >
            User Panel
          </Button>
        )}

        <Dropdown menu={{ items: menuItems }} trigger={["click"]} placement="bottomRight">
          <Space style={{ cursor: "pointer", padding: "4px 8px", borderRadius: "8px", transition: "all 0.2s" }} className="profile-dropdown-trigger">
            <Avatar
              style={{ backgroundColor: user?.role?.toUpperCase() === "ADMIN" ? "#ef4444" : "#3b82f6" }}
              icon={<UserOutlined />}
            />
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", lineHeight: "1.2" }}>
              <Text strong style={{ fontSize: "14px", color: "#334155" }}>
                {user?.full_name || "User"}
              </Text>
              <Text type="secondary" style={{ fontSize: "11px" }}>
                {user?.department || "Retail Dept"}
              </Text>
            </div>
            <DownOutlined style={{ fontSize: "10px", color: "#64748b" }} />
          </Space>
        </Dropdown>
      </Space>
    </AntHeader>
  );
}

export default Header;