import { Chart } from "@highcharts/react";

function TicketStatusChart({ dashboard, loading }) {
  const statusData = [
    {
      y: Number(dashboard?.openTickets ?? 0),
      color: "#dba14a",
    },
    {
      y: Number(dashboard?.inProgressTickets ?? 0),
      color: "#4f86b5",
    },
    {
      y: Number(dashboard?.resolvedTickets ?? 0),
      color: "#3b9a78",
    },
    {
      y: Number(dashboard?.closedTickets ?? 0),
      color: "#8898ac",
    },
  ];

  const chartOptions = {
    chart: {
      type: "bar",
      height: 230,
      backgroundColor: "transparent",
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

    xAxis: {
      categories: [
        "Open",
        "In Progress",
        "Resolved",
        "Closed",
      ],
      title: {
        text: null,
      },
      lineColor: "#e2e8f0",
      labels: {
        style: {
          color: "#526a85",
          fontSize: "11px",
        },
      },
    },

    yAxis: {
      min: 0,
      allowDecimals: false,
      title: {
        text: null,
      },
      gridLineColor: "#edf1f5",
      labels: {
        style: {
          color: "#526a85",
          fontSize: "10px",
        },
      },
    },

    legend: {
      enabled: false,
    },

    tooltip: {
      pointFormat: "<b>{point.y}</b> tickets",
    },

    plotOptions: {
  bar: {
    borderRadius: 4,
    pointWidth: 16,
    pointPadding: 0.03,
    groupPadding: 0.08,
    dataLabels: {
      enabled: true,
      style: {
        color: "#334155",
        fontWeight: "600",
        textOutline: "none",
      },
    },
  },
},

    series: [
      {
        type: "bar",
        name: "Tickets",
        data: statusData,
      },
    ],
  };

  if (loading) {
    return (
      <div className="h-[230px] flex items-center justify-center text-sm text-gray-500">
        Loading ticket status...
      </div>
    );
  }

  return (
    <Chart
      options={chartOptions}
      containerProps={{
        style: {
          width: "100%",
          height: "230px",
        },
      }}
    />
  );
}

export default TicketStatusChart;