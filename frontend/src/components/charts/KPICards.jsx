import React from "react";
import { Card, Row, Col } from "antd";

const KPICards = ({ kpis }) => {

  if (!kpis?.length)
    return null;

  return (
    <Row gutter={16}>
      {
        kpis.map((kpi) => (
          <Col
            span={6}
            key={kpi.label}
          >
            <Card>
              <h4>{kpi.label}</h4>
              <h2>{kpi.value}</h2>
            </Card>
          </Col>
        ))
      }
    </Row>
  );
};

export default KPICards;