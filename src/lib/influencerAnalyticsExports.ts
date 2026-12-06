import { format } from 'date-fns';
import type {
  AnalyticsDateRange,
  EarningsLedgerRow,
  InfluencerOrderRecord,
} from '@/types/influencerAnalytics';
import { formatINR } from '@/types/marketplace';

const triggerDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const rangeStamp = (range: AnalyticsDateRange) =>
  `${format(range.from, 'yyyy-MM-dd')}_to_${format(range.to, 'yyyy-MM-dd')}`;

export const exportOrdersCSV = (orders: InfluencerOrderRecord[], range: AnalyticsDateRange) => {
  const meta = [`"Date Range","${format(range.from, 'dd MMM yyyy')} - ${format(range.to, 'dd MMM yyyy')}"`, ''];
  const headers = [
    'Order ID',
    'Business Name',
    'Business Category',
    'Service / Package',
    'Platform',
    'Order Date',
    'Accepted Date',
    'Expected Delivery',
    'Completion Date',
    'Order Amount (INR)',
    'Platform Commission (INR)',
    'Processing Fee (INR)',
    'Refund/Adjustment (INR)',
    'Net Earnings (INR)',
    'Order Status',
    'Payment Status',
  ];

  const rows = orders.map((o) => [
    o.order_code,
    `"${o.business_name.replace(/"/g, '""')}"`,
    `"${o.business_category.replace(/"/g, '""')}"`,
    `"${o.service_name.replace(/"/g, '""')}"`,
    o.platform,
    o.order_date ? format(new Date(o.order_date), 'yyyy-MM-dd') : '',
    o.accepted_date ? format(new Date(o.accepted_date), 'yyyy-MM-dd') : '',
    o.expected_delivery_date ? format(new Date(o.expected_delivery_date), 'yyyy-MM-dd') : '',
    o.actual_completion_date ? format(new Date(o.actual_completion_date), 'yyyy-MM-dd') : '',
    o.order_amount,
    o.platform_commission,
    o.payment_processing_fee,
    o.refund_adjustment,
    o.net_earnings,
    o.order_status,
    o.payment_status,
  ]);

  const csv = [...meta, headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `influencer-orders-${rangeStamp(range)}.csv`);
};

export const exportOrdersExcel = (orders: InfluencerOrderRecord[], range: AnalyticsDateRange) => {
  const esc = (v: unknown) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const headerCells = [
    'Order ID',
    'Business Name',
    'Category',
    'Service / Package',
    'Platform',
    'Order Date',
    'Order Amount',
    'Commission',
    'Processing Fee',
    'Refund/Adj',
    'Net Earnings',
    'Order Status',
    'Payment Status',
  ]
    .map((h) => `<Cell><Data ss:Type="String">${esc(h)}</Data></Cell>`)
    .join('');

  const dataRows = orders
    .map(
      (o) => `<Row>
        <Cell><Data ss:Type="String">${esc(o.order_code)}</Data></Cell>
        <Cell><Data ss:Type="String">${esc(o.business_name)}</Data></Cell>
        <Cell><Data ss:Type="String">${esc(o.business_category)}</Data></Cell>
        <Cell><Data ss:Type="String">${esc(o.service_name)}</Data></Cell>
        <Cell><Data ss:Type="String">${esc(o.platform)}</Data></Cell>
        <Cell><Data ss:Type="String">${esc(format(new Date(o.order_date), 'dd MMM yyyy'))}</Data></Cell>
        <Cell><Data ss:Type="Number">${o.order_amount}</Data></Cell>
        <Cell><Data ss:Type="Number">${o.platform_commission}</Data></Cell>
        <Cell><Data ss:Type="Number">${o.payment_processing_fee}</Data></Cell>
        <Cell><Data ss:Type="Number">${o.refund_adjustment}</Data></Cell>
        <Cell><Data ss:Type="Number">${o.net_earnings}</Data></Cell>
        <Cell><Data ss:Type="String">${esc(o.order_status)}</Data></Cell>
        <Cell><Data ss:Type="String">${esc(o.payment_status)}</Data></Cell>
      </Row>`
    )
    .join('');

  const xml = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Orders Report">
    <Table>
      <Row><Cell><Data ss:Type="String">Influencer Connect - Orders Report (${esc(format(range.from, 'dd MMM yyyy'))} to ${esc(format(range.to, 'dd MMM yyyy'))})</Data></Cell></Row>
      <Row>${headerCells}</Row>
      ${dataRows}
    </Table>
  </Worksheet>
</Workbook>`;

  triggerDownload(
    new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' }),
    `influencer-orders-${rangeStamp(range)}.xls`
  );
};

export const exportOrdersPDF = (orders: InfluencerOrderRecord[], range: AnalyticsDateRange) => {
  const completed = orders.filter((o) => o.order_status === 'completed');
  const gross = completed.reduce((s, o) => s + o.order_amount, 0);
  const net = completed.reduce((s, o) => s + o.net_earnings, 0);

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>Influencer Orders Report - ${range.label}</title>
  <style>
    body { font-family: Inter, system-ui, sans-serif; padding: 28px; color: #111827; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    .meta { font-size: 12px; color: #6b7280; margin-bottom: 18px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
    .kpi { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px; }
    .kpi .l { font-size: 11px; color: #6b7280; }
    .kpi .v { font-size: 16px; font-weight: 700; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #e5e7eb; padding: 6px 8px; text-align: left; }
    th { background: #f9fafb; }
  </style>
</head>
<body>
  <h1>Influencer Orders & Earnings Report</h1>
  <div class="meta">Date Range: ${format(range.from, 'dd MMM yyyy')} – ${format(range.to, 'dd MMM yyyy')} &bull; Generated: ${format(new Date(), 'dd MMM yyyy HH:mm')}</div>
  <div class="kpis">
    <div class="kpi"><div class="l">Total Orders</div><div class="v">${orders.length}</div></div>
    <div class="kpi"><div class="l">Completed Orders</div><div class="v">${completed.length}</div></div>
    <div class="kpi"><div class="l">Gross Completed Value</div><div class="v">${formatINR(gross)}</div></div>
    <div class="kpi"><div class="l">Net Completed Earnings</div><div class="v">${formatINR(net)}</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Order ID</th><th>Business</th><th>Service</th><th>Platform</th><th>Date</th><th>Amount</th><th>Commission</th><th>Net</th><th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${orders
        .map(
          (o) => `<tr>
          <td>${o.order_code}</td>
          <td>${o.business_name}</td>
          <td>${o.service_name}</td>
          <td>${o.platform}</td>
          <td>${format(new Date(o.order_date), 'dd MMM yyyy')}</td>
          <td>${formatINR(o.order_amount)}</td>
          <td>${formatINR(o.platform_commission)}</td>
          <td>${formatINR(o.net_earnings)}</td>
          <td>${o.order_status.replace(/_/g, ' ')}</td>
        </tr>`
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=1024,height=740');
  if (w) {
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 250);
  }
};

export const exportFinancialStatementCSV = (ledger: EarningsLedgerRow[], range: AnalyticsDateRange) => {
  const meta = [`"Financial Statement Period","${format(range.from, 'dd MMM yyyy')} - ${format(range.to, 'dd MMM yyyy')}"`, ''];
  const headers = [
    'Transaction ID',
    'Business Name',
    'Entry Type',
    'Gross Amount (INR)',
    'Platform Commission (INR)',
    'Processing Fee (INR)',
    'Tax / Adjustment (INR)',
    'Net Amount (INR)',
    'Transaction Date',
    'Payout Date',
    'Status',
  ];
  const rows = ledger.map((l) => [
    l.transaction_code,
    `"${(l.business_name || '').replace(/"/g, '""')}"`,
    l.entry_type,
    l.gross_amount,
    l.platform_commission,
    l.processing_fee,
    l.tax_adjustment,
    l.net_amount,
    format(new Date(l.transaction_date), 'yyyy-MM-dd'),
    l.payout_date ? format(new Date(l.payout_date), 'yyyy-MM-dd') : '',
    l.transaction_status,
  ]);
  const csv = [...meta, headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `financial-statement-${rangeStamp(range)}.csv`
  );
};
