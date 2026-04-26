'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AuditReporter } from '@/modules/audit-output/reporter';
import { RiskWarningAnalyzer } from '@/modules/risk-warning/analyzer';
import { DataFilter } from '@/modules/data-filter/filter';
import { AnomalyDetector } from '@/modules/anomaly-detection/detector';
import { SpecialListGenerator } from '@/modules/special-lists/generator';
import { TransactionRecord, FinancialData, AuditReport } from '@/types';
import { FileText, Download, Eye } from 'lucide-react';

interface AuditOutputDashboardProps {
  transactions: TransactionRecord[];
  financialData: FinancialData | null;
}

export function AuditOutputDashboard({ transactions, financialData }: AuditOutputDashboardProps) {
  const [auditReport, setAuditReport] = useState<AuditReport | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateAuditReport = async () => {
    if (!financialData) return;

    setIsGenerating(true);
    try {
      // 生成各项分析结果
      const riskAnalyzer = new RiskWarningAnalyzer();
      const riskReport = riskAnalyzer.generateRiskReport(financialData);

      const dataFilter = new DataFilter();
      const suspiciousTransactions = dataFilter.identifySuspiciousTradeActivities(transactions);

      const anomalyDetector = new AnomalyDetector();
      const anomalyReport = anomalyDetector.generateAnomalyReport(transactions);

      const specialListGenerator = new SpecialListGenerator();
      const specialLists = specialListGenerator.generateAllSpecialLists(transactions);

      // 生成审计报告
      const reporter = new AuditReporter();
      const report = reporter.generateAuditReport({
        companyName: '示例大宗商品贸易企业',
        auditPeriod: '2024年度',
        financialData,
        risks: riskReport.risks,
        suspiciousTransactions,
        specialLists: [
          specialLists.tradeBusinessList,
          specialLists.netRevenueList,
          specialLists.salesExpenseList
        ]
      });

      setAuditReport(report);
    } catch (error) {
      console.error('生成审计报告失败:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (financialData && transactions.length > 0) {
      generateAuditReport();
    }
  }, [financialData, transactions]);

  const exportReport = (format: 'csv' | 'pdf') => {
    if (!auditReport) return;

    if (format === 'csv') {
      const reporter = new AuditReporter();
      const csvData = reporter.exportToCSV(auditReport);
      
      csvData.forEach((content, index) => {
        const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        const filenames = ['风险分析', '异常交易', '专项清单'];
        link.setAttribute('href', url);
        link.setAttribute('download', `审计报告_${filenames[index]}_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      });
    } else {
      // PDF导出（简化实现）
      const reporter = new AuditReporter();
      const pdfSummary = reporter.generatePDFSummary(auditReport);
      
      const blob = new Blob([pdfSummary], { type: 'text/plain;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      
      link.setAttribute('href', url);
      link.setAttribute('download', `审计报告摘要_${new Date().toISOString().split('T')[0]}.txt`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const viewReportDetails = () => {
    if (!auditReport) return;
    
    const reporter = new AuditReporter();
    const reportText = reporter.generateReportText(auditReport);
    
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  if (!financialData) {
    return (
      <Card className="p-8 text-center">
        <FileText className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">请先上传财务数据</h3>
        <p className="text-gray-600">审计报告生成需要完整的财务数据支持</p>
      </Card>
    );
  }

  if (isGenerating) {
    return (
      <Card className="p-8 text-center">
        <div className="animate-spin w-12 h-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <h3 className="text-lg font-semibold mb-2">正在生成审计报告</h3>
        <p className="text-gray-600">请稍候，系统正在分析数据并生成报告...</p>
      </Card>
    );
  }

  if (!auditReport) {
    return (
      <Card className="p-8 text-center">
        <FileText className="w-12 h-12 text-gray-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">暂无审计报告</h3>
        <Button onClick={generateAuditReport}>
          生成审计报告
        </Button>
      </Card>
    );
  }

  const { executiveSummary, recommendations } = auditReport;
  const riskRatingText = {
    high: '高风险',
    medium: '中等风险',
    low: '低风险'
  };

  const riskRatingColor = {
    high: 'text-red-600',
    medium: 'text-yellow-600',
    low: 'text-green-600'
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">审计输出</h1>
          <p className="text-gray-600">
            生成20页审计报告和审计底稿，包含问题分析、影响金额、风险评级
          </p>
        </div>
        <div className="space-x-2">
          <Button variant="outline" onClick={viewReportDetails}>
            <Eye className="w-4 h-4 mr-2" />
            查看详情
          </Button>
          <Button variant="outline" onClick={() => exportReport('csv')}>
            <Download className="w-4 h-4 mr-2" />
            导出CSV
          </Button>
          <Button variant="outline" onClick={() => exportReport('pdf')}>
            <Download className="w-4 h-4 mr-2" />
            导出报告
          </Button>
        </div>
      </div>

      {/* 执行摘要 */}
      <Card>
        <CardHeader>
          <CardTitle>审计执行摘要</CardTitle>
          <CardDescription>
            报告编号: {auditReport.id} | 生成日期: {auditReport.reportDate}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">
                {executiveSummary.totalIssues}
              </div>
              <div className="text-sm text-gray-600">识别问题总数</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-red-600">
                {executiveSummary.highRiskIssues}
              </div>
              <div className="text-sm text-gray-600">高风险问题</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600">
                ¥{(executiveSummary.totalImpactAmount / 10000).toFixed(0)}万
              </div>
              <div className="text-sm text-gray-600">影响总金额</div>
            </div>
            <div className="text-center">
              <div className={`text-3xl font-bold ${riskRatingColor[executiveSummary.overallRiskRating]}`}>
                {riskRatingText[executiveSummary.overallRiskRating]}
              </div>
              <div className="text-sm text-gray-600">综合风险评级</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 审计建议 */}
      <Card>
        <CardHeader>
          <CardTitle>审计建议</CardTitle>
          <CardDescription>
            基于审计发现的问题提出的改进建议
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {recommendations.slice(0, 8).map((recommendation, index) => (
              <li key={index} className="flex items-start">
                <span className="text-blue-500 mr-3 font-bold flex-shrink-0">
                  {index + 1}.
                </span>
                <span className="text-gray-700">{recommendation}</span>
              </li>
            ))}
          </ul>
          {recommendations.length > 8 && (
            <div className="mt-4 text-center text-gray-500">
              还有 {recommendations.length - 8} 条建议，请查看完整报告
            </div>
          )}
        </CardContent>
      </Card>

      {/* 报告结构预览 */}
      <Card>
        <CardHeader>
          <CardTitle>审计报告结构</CardTitle>
          <CardDescription>
            20页完整审计报告包含以下内容
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-semibold">主要章节</h4>
              <ul className="space-y-1 text-sm">
                <li>• 执行摘要 (第1-2页)</li>
                <li>• 风险分析 (第3-7页)</li>
                <li>• 异常交易识别 (第8-12页)</li>
                <li>• 专项审计清单 (第13-17页)</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold">附件内容</h4>
              <ul className="space-y-1 text-sm">
                <li>• 审计建议 (第18-19页)</li>
                <li>• 附件清单 (第20页)</li>
                <li>• 审计底稿</li>
                <li>• 证据文件</li>
                <li>• 调整分录</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 审计统计 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <FileText className="w-12 h-12 text-blue-500 mx-auto mb-4" />
              <h3 className="font-semibold mb-2">审计底稿</h3>
              <p className="text-sm text-gray-600">
                完整的审计程序记录和证据链
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <FileText className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="font-semibold mb-2">调整分录</h3>
              <p className="text-sm text-gray-600">
                {auditReport.annexes.correctedJournalEntries.length} 项会计调整
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <FileText className="w-12 h-12 text-orange-500 mx-auto mb-4" />
              <h3 className="font-semibold mb-2">证据文件</h3>
              <p className="text-sm text-gray-600">
                {auditReport.annexes.evidenceFiles.length} 类支持文件
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}