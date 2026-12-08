import { Chart } from "@highcharts/react";

function SLAChart({ dashboard, loading }) {
  const compliance = Number(
    dashboard?.slaComplianceTickets ?? 0
  );

  const breached = Number(
    dashboard?.slaBreachedTickets ?? 0
  );

  const total = compliance + breached;

  const chartOptions = {
    chart: {
      type: "pie",
      height: 210,
      backgroundColor: "transparent",
      spacing: [0, 5, 0, 5],
      style: {
        fontFamily: "Inter, sans-serif",
      },
    },

    title: {
      text: null,
    },

    credits: {
      enabled: false,
    },

    tooltip: {
      pointFormat: "<b>{point.y}</b> tickets ({point.percentage:.1f}%)",
    },

    legend: {
      enabled: true,
      align: "center",
      verticalAlign: "bottom",
      layout: "horizontal",
      itemStyle: {
        color: "#6e6a7c",
        fontSize: "10px",
        fontWeight: "500",
      },
      itemDistance: 15,
      symbolRadius: 4,
      symbolWidth: 9,
      symbolHeight: 9,
    },

    plotOptions: {
      pie: {
        allowPointSelect: true,
        cursor: "pointer",
        showInLegend: true,
        borderWidth: 2,
        borderColor: "#ffffff",
        dataLabels: {
          enabled: true,
          format: "{point.percentage:.0f}%",
          distance: -25,
          style: {
            color: "#ffffff",
            fontSize: "10px",
            fontWeight: "600",
            textOutline: "none",
          },
        },
      },
    },

    series: [
      {
        type: "pie",
        name: "SLA Tickets",
        data: [
          {
            name: "SLA Compliance",
            y: compliance,
            color: "#3b9a78",
          },
          {
            name: "SLA Breached",
            y: breached,
            color: "#d66b6b",
          },
        ],
      },
    ],
  };

  if (loading) {
    return (
      <div className="h-[160px] flex items-center justify-center text-sm text-gray-500">
        Loading SLA data...
      </div>
    );
  }

  if (total === 0) {
    return (
      <div className="h-[160px] flex items-center justify-center text-sm text-gray-500">
        No SLA data available yet.
      </div>
    );
  }

  return (
    <Chart
      options={chartOptions}
      containerProps={{
        style: {
          width: "100%",
          height: "200px",
        },
      }}
    />
  );
}

export default SLAChart;