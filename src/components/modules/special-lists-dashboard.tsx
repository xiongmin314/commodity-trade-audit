'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SpecialListGenerator } from '@/modules/special-lists/generator';
import { CSVFileHandler } from '@/utils/csv-parser';
import { TransactionRecord, SpecialListItem } from '@/types';
import { FileText, Download } from 'lucide-react';

interface SpecialListsDashboardProps {
  transactions: TransactionRecord[];
}

export function SpecialListsDashboard({ transactions }: SpecialListsDashboardProps) {
  const [specialLists, setSpecialLists] = useState<{
    tradeBusinessList: SpecialListItem;
    netRevenueList: SpecialListItem;
    salesExpenseList: SpecialListItem;
    summary: string;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (transactions.length > 0) {
      const generator = new SpecialListGenerator();
      const lists = generator.generateAllSpecialLists(transactions);
      setSpecialLists(lists);
    }
  }, [transactions]);

  // 导出专项清单报告
  const handleExportSpecialLists = async () => {
    if (!specialLists) {
      alert('暂无专项清单数据可导出');
      return;
    }

    setIsExporting(true);
    try {
      const csvHandler = new CSVFileHandler();
      
      // 准备导出数据 - 专项清单格式
      const exportData = {
        risks: [],
        suspiciousTransactions: [],
        specialLists: [
          {
            type: 'tradeBusiness',
            title: specialLists.tradeBusinessList.title,
            riskRating: specialLists.tradeBusinessList.riskRating,
            items: specialLists.tradeBusinessList.items
          },
          {
            type: 'netRevenue',
            title: specialLists.netRevenueList.title,
            riskRating: specialLists.netRevenueList.riskRating,
            items: specialLists.netRevenueList.items
          },
          {
            type: 'salesExpense',
            title: specialLists.salesExpenseList.title,
            riskRating: specialLists.salesExpenseList.riskRating,
            items: specialLists.salesExpenseList.items
          }
        ]
      };

      // 生成CSV文件
      const csvFiles = csvHandler['parser'].exportAuditReportToCSV(exportData);
      
      // 下载文件
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
      const filename = `专项审计清单_${timestamp}`;
      csvHandler.exportAndDownloadCSV(csvFiles, filename);
      
    } catch (error) {
      console.error('导出失败:', error);
      alert('导出失败，请重试');
    } finally {
      setIsExporting(false);
    }
  };

  if (!specialLists) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">正在生成专项清单...</div>
      </div>
    );
  }

  const { tradeBusinessList, netRevenueList, salesExpenseList, summary } = specialLists;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">专项审计清单</h1>
          <p className="text-gray-600">
            生成疑似贸易业务、净额法收入问题、销售费用问题等专项清单
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={handleExportSpecialLists}
          disabled={!specialLists || isExporting}
        >
          <Download className="w-4 h-4 mr-2" />
          {isExporting ? '导出中...' : '导出清单'}
        </Button>
      </div>

      {/* 专项清单概览 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-l-4 border-red-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <FileText className="w-8 h-8 text-red-500" />
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                tradeBusinessList.riskRating === 'high' ? 'bg-red-100 text-red-700' :
                tradeBusinessList.riskRating === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                'bg-green-100 text-green-700'
              }`}>
                {tradeBusinessList.riskRating === 'high' ? '高风险' :
                 tradeBusinessList.riskRating === 'medium' ? '中风险' : '低风险'}
              </span>
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">疑似贸易业务清单</h3>
            <p className="text-sm text-gray-600 mb-4">{tradeBusinessList.description}</p>
            <div className="text-lg font-bold text-red-600">
              ¥{(tradeBusinessList.totalAmount / 10000).toFixed(0)}万
            </div>
            <div className="text-sm text-gray-500">
              {tradeBusinessList.items.length} 项问题
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-orange-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <FileText className="w-8 h-8 text-orange-500" />
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                netRevenueList.riskRating === 'high' ? 'bg-red-100 text-red-700' :
                netRevenueList.riskRating === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                'bg-green-100 text-green-700'
              }`}>
                {netRevenueList.riskRating === 'high' ? '高风险' :
                 netRevenueList.riskRating === 'medium' ? '中风险' : '低风险'}
              </span>
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">净额法收入问题清单</h3>
            <p className="text-sm text-gray-600 mb-4">{netRevenueList.description}</p>
            <div className="text-lg font-bold text-orange-600">
              ¥{(netRevenueList.totalAmount / 10000).toFixed(0)}万
            </div>
            <div className="text-sm text-gray-500">
              {netRevenueList.items.length} 项问题
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-blue-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <FileText className="w-8 h-8 text-blue-500" />
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                salesExpenseList.riskRating === 'high' ? 'bg-red-100 text-red-700' :
                salesExpenseList.riskRating === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                'bg-green-100 text-green-700'
              }`}>
                {salesExpenseList.riskRating === 'high' ? '高风险' :
                 salesExpenseList.riskRating === 'medium' ? '中风险' : '低风险'}
              </span>
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">销售费用问题清单</h3>
            <p className="text-sm text-gray-600 mb-4">{salesExpenseList.description}</p>
            <div className="text-lg font-bold text-blue-600">
              ¥{(salesExpenseList.totalAmount / 10000).toFixed(0)}万
            </div>
            <div className="text-sm text-gray-500">
              {salesExpenseList.items.length} 项问题
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 清单摘要 */}
      <Card>
        <CardHeader>
          <CardTitle>专项清单摘要</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700">{summary}</p>
        </CardContent>
      </Card>

      {/* 详细清单 */}
      <div className="space-y-6">
        {/* 疑似贸易业务清单 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="w-5 h-5 mr-2" />
              {tradeBusinessList.title}
            </CardTitle>
            <CardDescription>{tradeBusinessList.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">问题描述</th>
                    <th className="px-4 py-2 text-right">涉及金额(万元)</th>
                    <th className="px-4 py-2 text-left">建议措施</th>
                  </tr>
                </thead>
                <tbody>
                  {tradeBusinessList.items.slice(0, 10).map((item, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 max-w-md">{item.issue}</td>
                      <td className="px-4 py-2 text-right">
                        {(item.amount / 10000).toFixed(0)}
                      </td>
                      <td className="px-4 py-2 max-w-md">{item.recommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {tradeBusinessList.items.length > 10 && (
                <div className="text-center py-4 text-gray-500">
                  显示前10条记录，共{tradeBusinessList.items.length}项问题
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 净额法收入问题清单 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="w-5 h-5 mr-2" />
              {netRevenueList.title}
            </CardTitle>
            <CardDescription>{netRevenueList.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">问题描述</th>
                    <th className="px-4 py-2 text-right">涉及金额(万元)</th>
                    <th className="px-4 py-2 text-left">建议措施</th>
                  </tr>
                </thead>
                <tbody>
                  {netRevenueList.items.slice(0, 10).map((item, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 max-w-md">{item.issue}</td>
                      <td className="px-4 py-2 text-right">
                        {(item.amount / 10000).toFixed(0)}
                      </td>
                      <td className="px-4 py-2 max-w-md">{item.recommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {netRevenueList.items.length > 10 && (
                <div className="text-center py-4 text-gray-500">
                  显示前10条记录，共{netRevenueList.items.length}项问题
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 销售费用问题清单 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="w-5 h-5 mr-2" />
              {salesExpenseList.title}
            </CardTitle>
            <CardDescription>{salesExpenseList.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">问题描述</th>
                    <th className="px-4 py-2 text-right">涉及金额(万元)</th>
                    <th className="px-4 py-2 text-left">建议措施</th>
                  </tr>
                </thead>
                <tbody>
                  {salesExpenseList.items.slice(0, 10).map((item, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 max-w-md">{item.issue}</td>
                      <td className="px-4 py-2 text-right">
                        {(item.amount / 10000).toFixed(0)}
                      </td>
                      <td className="px-4 py-2 max-w-md">{item.recommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {salesExpenseList.items.length > 10 && (
                <div className="text-center py-4 text-gray-500">
                  显示前10条记录，共{salesExpenseList.items.length}项问题
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}