'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AnomalyDetector } from '@/modules/anomaly-detection/detector';
import { CSVFileHandler } from '@/utils/csv-parser';
import { TransactionRecord, SuspiciousTransaction, FinancialData } from '@/types';
import { Search, Download } from 'lucide-react';

interface AnomalyDetectionDashboardProps {
  transactions: TransactionRecord[];
  financialData: FinancialData | null;
}

export function AnomalyDetectionDashboard({ transactions, financialData }: AnomalyDetectionDashboardProps) {
  const [anomalies, setAnomalies] = useState<SuspiciousTransaction[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  const [summary, setSummary] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (transactions.length > 0) {
      const detector = new AnomalyDetector();
      const report = detector.generateAnomalyReport(transactions);
      setAnomalies(report.anomalies);
      setStatistics(report.statistics);
      setSummary(report.summary);
    }
  }, [transactions, financialData]);

  // 导出异常交易报告
  const handleExportReport = async () => {
    if (anomalies.length === 0) {
      alert('暂无异常交易数据可导出');
      return;
    }

    setIsExporting(true);
    try {
      const csvHandler = new CSVFileHandler();
      
      // 准备导出数据
      const exportData = {
        risks: [],
        suspiciousTransactions: anomalies.map(anomaly => ({
          id: anomaly.id,
          clientSupplier: anomaly.clientSupplier,
          type: anomaly.type,
          amount: anomaly.amount,
          transactionDate: anomaly.transactionDate,
          category: anomaly.category,
          riskLevel: anomaly.riskLevel,
          suspiciousReason: anomaly.suspiciousReason,
          anomalyScore: anomaly.anomalyScore,
          relatedTransactions: anomaly.relatedTransactions
        })),
        specialLists: []
      };

      // 生成CSV文件
      const csvFiles = csvHandler['parser'].exportAuditReportToCSV(exportData);
      
      // 下载文件
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
      const filename = `异常交易识别报告_${timestamp}`;
      csvHandler.exportAndDownloadCSV(csvFiles, filename);
      
    } catch (error) {
      console.error('导出失败:', error);
      alert('导出失败，请重试');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">异常交易识别</h1>
          <p className="text-gray-600">
            基于历史数据和行业基准识别金额骤增、新对手交易等异常项目
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={handleExportReport}
          disabled={anomalies.length === 0 || isExporting}
        >
          <Download className="w-4 h-4 mr-2" />
          {isExporting ? '导出中...' : '导出报告'}
        </Button>
      </div>

      {/* 检测统计 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">
              {statistics?.totalTransactions || 0}
            </div>
            <div className="text-sm text-gray-600">总交易数</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">
              {statistics?.anomalyCount || 0}
            </div>
            <div className="text-sm text-gray-600">异常交易</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-red-600">
              {statistics?.highRiskCount || 0}
            </div>
            <div className="text-sm text-gray-600">高风险</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">
              {statistics?.anomalyRate ? (statistics.anomalyRate * 100).toFixed(1) : 0}%
            </div>
            <div className="text-sm text-gray-600">异常率</div>
          </CardContent>
        </Card>
      </div>

      {/* 检测摘要 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Search className="w-5 h-5 mr-2" />
            异常检测摘要
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700">{summary}</p>
        </CardContent>
      </Card>

      {/* 异常交易列表 */}
      <Card>
        <CardHeader>
          <CardTitle>异常交易详情</CardTitle>
          <CardDescription>
            识别出的异常交易按风险等级排序
          </CardDescription>
        </CardHeader>
        <CardContent>
          {anomalies.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              未检测到异常交易
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">交易对手</th>
                    <th className="px-4 py-2 text-left">交易类型</th>
                    <th className="px-4 py-2 text-right">金额(万元)</th>
                    <th className="px-4 py-2 text-left">交易时间</th>
                    <th className="px-4 py-2 text-left">风险等级</th>
                    <th className="px-4 py-2 text-right">异常评分</th>
                    <th className="px-4 py-2 text-left">异常原因</th>
                  </tr>
                </thead>
                <tbody>
                  {anomalies.slice(0, 20).map((anomaly, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2">{anomaly.clientSupplier}</td>
                      <td className="px-4 py-2">
                        {anomaly.type === 'sale' ? '销售' : '采购'}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {(anomaly.amount / 10000).toFixed(0)}
                      </td>
                      <td className="px-4 py-2">{anomaly.transactionDate}</td>
                      <td className="px-4 py-2">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          anomaly.riskLevel === 'high' ? 'bg-red-100 text-red-700' :
                          anomaly.riskLevel === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          {anomaly.riskLevel === 'high' ? '高风险' :
                           anomaly.riskLevel === 'medium' ? '中风险' : '低风险'}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right">
                        {anomaly.anomalyScore}
                      </td>
                      <td className="px-4 py-2 max-w-xs truncate">
                        {anomaly.suspiciousReason.join('; ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {anomalies.length > 20 && (
                <div className="text-center py-4 text-gray-500">
                  显示前20条记录，共{anomalies.length}条异常交易
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}