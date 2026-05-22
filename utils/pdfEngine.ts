// utils/pdfEngine.ts
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

// 1. Just generates the HTML string for the preview
export function generateReportHTML(report: any, clientName: string) {
  const reels = report.reels_data || [];
  const posts = report.carousels_data || [];
  const ads = report.ads_data || [];

  const totalOrganicViews = 
    reels.reduce((sum: number, item: any) => sum + (Number(item.views) || 0), 0) + 
    posts.reduce((sum: number, item: any) => sum + (Number(item.views) || 0), 0);
  
  const totalAdSpend = ads.reduce((sum: number, item: any) => sum + (Number(item.ad_spend) || 0), 0);
  const dateString = new Date(report.week_start_date).toLocaleDateString('en-IN', { month: 'long', day: 'numeric', year: 'numeric' });

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
        <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #ffffff; color: #1C1C1C; margin: 0; padding: 24px; }
            .header { border-bottom: 2px solid #1C1C1C; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: flex-start; }
            .logo { font-size: 28px; font-weight: 900; letter-spacing: -1px; margin: 0; }
            .logo-accent { color: #0055FF; }
            .subtitle { font-size: 10px; font-weight: 700; color: #0055FF; text-transform: uppercase; letter-spacing: 2px; margin-top: 4px; }
            .client-info { text-align: right; }
            .client-name { font-size: 18px; font-weight: 700; margin: 0; }
            .report-date { font-size: 12px; color: #64748b; margin-top: 4px; }
            
            .section-title { font-size: 13px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; }
            .summary { font-size: 14px; line-height: 1.6; color: #334155; margin-bottom: 30px; }
            
            .metrics-grid { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 30px; }
            .metric-box { flex: 1 1 45%; background-color: #F7F7F8; padding: 16px; border-radius: 12px; }
            .metric-label { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 6px; }
            .metric-value { font-size: 20px; font-weight: 800; color: #1C1C1C; margin: 0; }
            .metric-value.highlight { color: #0055FF; }
            
            table { border-collapse: collapse; margin-bottom: 30px; width: 100%; }
            th { text-align: left; padding: 10px 4px; font-size: 11px; color: #94a3b8; text-transform: uppercase; border-bottom: 2px solid #f1f5f9; }
            td { padding: 12px 4px; font-size: 13px; color: #334155; border-bottom: 1px solid #f1f5f9; line-height: 1.4; }
            .text-right { text-align: right; }
            
            .strategy-box { background-color: #1C1C1C; color: #ffffff; padding: 20px; border-radius: 12px; margin-bottom: 40px; page-break-inside: avoid; }
            .strategy-title { font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; margin-bottom: 10px; }
            .strategy-text { font-size: 14px; line-height: 1.6; margin: 0; }
            
            .footer { margin-top: 30px; text-align: center; font-size: 9px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 20px; }
        </style>
    </head>
    <body>
        <div class="header">
            <div>
                <h1 class="logo">Adver<span class="logo-accent">gent</span></h1>
                <div class="subtitle">Performance Report</div>
            </div>
            <div class="client-info">
                <h2 class="client-name">${clientName}</h2>
                <div class="report-date">Week of ${dateString}</div>
            </div>
        </div>

        <div class="section-title">Executive Summary</div>
        <p class="summary">${report.progress_notes || 'No executive summary provided for this period.'}</p>

        <div class="metrics-grid">
            <div class="metric-box">
                <div class="metric-label">Organic Views</div>
                <h3 class="metric-value">${totalOrganicViews.toLocaleString('en-IN')}</h3>
            </div>
            <div class="metric-box">
                <div class="metric-label">Content Assets</div>
                <h3 class="metric-value">${reels.length + posts.length}</h3>
            </div>
            <div class="metric-box">
                <div class="metric-label">Ad Spend</div>
                <h3 class="metric-value highlight">₹${totalAdSpend.toLocaleString('en-IN')}</h3>
            </div>
        </div>

        ${(reels.length > 0 || posts.length > 0) ? `
        <div class="section-title">Content Log</div>
        <table>
            <thead>
                <tr>
                    <th>Asset Name</th>
                    <th class="text-right">Views</th>
                    <th class="text-right">Eng. Rate</th>
                </tr>
            </thead>
            <tbody>
                ${[...reels, ...posts].map(item => `
                    <tr>
                        <td><strong>${item.name || 'Unnamed Asset'}</strong></td>
                        <td class="text-right">${Number(item.views || 0).toLocaleString('en-IN')}</td>
                        <td class="text-right">${item.engagement_rate || 0}%</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        ` : ''}

        <div class="strategy-box">
            <div class="strategy-title">Strategy for Next Week</div>
            <p class="strategy-text">${report.recommendations || 'Continue monitoring baseline metrics.'}</p>
        </div>

        <div class="footer">Confidential • Prepared by Advergent Marketers</div>
    </body>
    </html>
  `;
}

// 2. Compiles the HTML into a PDF and opens the share sheet
export async function sharePDF(htmlContent: string, dateString: string) {
  try {
    const { uri } = await Print.printToFileAsync({ html: htmlContent, base64: false });
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Advergent_Report_${dateString.replace(/ /g, '_')}.pdf`,
      UTI: 'com.adobe.pdf'
    });
  } catch (error) {
    console.error("PDF Error: ", error);
    Alert.alert('Error', 'Failed to generate the PDF report.');
  }
}