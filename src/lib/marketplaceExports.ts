import type { CampaignCollaboration, MarketplaceCampaign } from '@/types/marketplace';
import { formatINR } from '@/types/marketplace';

export const exportCampaignPerformanceCSV = (
  campaign: MarketplaceCampaign,
  collaborations: CampaignCollaboration[]
) => {
  const headers = [
    'Campaign Code',
    'Campaign Title',
    'Creator Name',
    'Agreed Amount (INR)',
    'Deliverables Completed',
    'Total Deliverables',
    'Collaboration Status',
    'Payment Status',
    'Reach',
    'Impressions',
    'Engagement',
    'Clicks',
    'Conversions',
    'Revenue (INR)',
  ];

  const rows = collaborations.map((col) => [
    campaign.campaign_code,
    `"${campaign.title.replace(/"/g, '""')}"`,
    `"${[col.influencer_user?.first_name, col.influencer_user?.last_name].filter(Boolean).join(' ') || col.influencer_user_id}"`,
    col.agreed_amount,
    col.completed_deliverables_count,
    col.total_deliverables_count,
    col.collaboration_status,
    col.payment_status,
    col.metrics?.reach ?? 0,
    col.metrics?.impressions ?? 0,
    col.metrics?.engagement ?? 0,
    col.metrics?.clicks ?? 0,
    col.metrics?.conversions ?? 0,
    col.metrics?.revenue ?? 0,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${campaign.campaign_code}-performance-report.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const exportCampaignPerformancePrintablePDF = (
  campaign: MarketplaceCampaign,
  collaborations: CampaignCollaboration[]
) => {
  const totalReach = collaborations.reduce((sum, c) => sum + (c.metrics?.reach || 0), 0);
  const totalImpressions = collaborations.reduce((sum, c) => sum + (c.metrics?.impressions || 0), 0);
  const totalEngagement = collaborations.reduce((sum, c) => sum + (c.metrics?.engagement || 0), 0);
  const totalClicks = collaborations.reduce((sum, c) => sum + (c.metrics?.clicks || 0), 0);
  const totalConversions = collaborations.reduce((sum, c) => sum + (c.metrics?.conversions || 0), 0);
  const totalSpend = collaborations.reduce((sum, c) => sum + (c.agreed_amount || 0), 0);
  const totalRevenue = collaborations.reduce((sum, c) => sum + (c.metrics?.revenue || 0), 0);
  const roi = totalSpend > 0 && totalRevenue > 0 ? `${(((totalRevenue - totalSpend) / totalSpend) * 100).toFixed(1)}%` : 'Insufficient data';

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>${campaign.title} - Performance Report</title>
  <style>
    body { font-family: Inter, -apple-system, sans-serif; padding: 32px; color: #111827; }
    h1 { font-size: 22px; margin-bottom: 4px; }
    .meta { color: #6b7280; font-size: 13px; margin-bottom: 24px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; }
    .label { font-size: 11px; color: #6b7280; text-transform: uppercase; }
    .val { font-size: 18px; font-weight: 700; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; }
    th { background: #f9fafb; }
  </style>
</head>
<body>
  <h1>${campaign.title}</h1>
  <div class="meta">Campaign ID: ${campaign.campaign_code} &bull; Category: ${campaign.category} &bull; Generated: ${new Date().toLocaleDateString()}</div>
  <div class="grid">
    <div class="card"><div class="label">Total Applications</div><div class="val">${campaign.applicant_count}</div></div>
    <div class="card"><div class="label">Selected Influencers</div><div class="val">${campaign.accepted_count} / ${campaign.required_influencer_count}</div></div>
    <div class="card"><div class="label">Total Spend</div><div class="val">${formatINR(totalSpend)}</div></div>
    <div class="card"><div class="label">Campaign ROI</div><div class="val">${roi}</div></div>
    <div class="card"><div class="label">Total Reach</div><div class="val">${totalReach.toLocaleString()}</div></div>
    <div class="card"><div class="label">Impressions</div><div class="val">${totalImpressions.toLocaleString()}</div></div>
    <div class="card"><div class="label">Engagement</div><div class="val">${totalEngagement.toLocaleString()}</div></div>
    <div class="card"><div class="label">Clicks / Conversions</div><div class="val">${totalClicks.toLocaleString()} / ${totalConversions.toLocaleString()}</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Creator</th>
        <th>Agreed Fee</th>
        <th>Deliverables</th>
        <th>Status</th>
        <th>Reach</th>
        <th>Engagement</th>
        <th>Clicks</th>
      </tr>
    </thead>
    <tbody>
      ${collaborations.map((c) => `<tr>
        <td>${[c.influencer_user?.first_name, c.influencer_user?.last_name].filter(Boolean).join(' ') || 'Creator'}</td>
        <td>${formatINR(c.agreed_amount)}</td>
        <td>${c.completed_deliverables_count} / ${c.total_deliverables_count}</td>
        <td>${c.collaboration_status}</td>
        <td>${(c.metrics?.reach || 0).toLocaleString()}</td>
        <td>${(c.metrics?.engagement || 0).toLocaleString()}</td>
        <td>${(c.metrics?.clicks || 0).toLocaleString()}</td>
      </tr>`).join('')}
    </tbody>
  </table>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=960,height=720');
  if (w) {
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 250);
  }
};
