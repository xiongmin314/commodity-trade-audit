'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DataFilter } from '@/modules/data-filter/filter';
import { TransactionRecord, FilterCriteria, SuspiciousTransaction } from '@/types';
import { Download, Filter } from 'lucide-react';

interface DataFilterDashboardProps {
  transactions: TransactionRecord[];
}

export function DataFilterDashboard({ transactions }: DataFilterDashboardProps) {
  const [filteredTransactions, setFilteredTransactions] = useState<TransactionRecord[]>([]);
  const [suspiciousTransactions, setSuspiciousTransactions] = useState<SuspiciousTransaction[]>([]);
  const [criteria, setCriteria] = useState<FilterCriteria>({
    minAmount: 5000000,
    minFrequency: 10,
    maxCounterpartAge: 1
  });

  useEffect(() => {
    if (transactions.length > 0) {
      const filter = new DataFilter();
      const suspicious = filter.identifySuspiciousTradeActivities(transactions);
      setSuspiciousTransactions(suspicious);
      setFilteredTransactions(transactions);
    }
  }, [transactions]);

  const handleFilter = () => {
    const filter = new DataFilter();
    const filtered = filter.filterTransactions(transactions, criteria);
    const suspicious = filter.identifySuspiciousTradeActivities(filtered);
    setFilteredTransactions(filtered);
    setSuspiciousTransactions(suspicious);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">数据分析与筛选</h1>
          <p className="text-gray-600">
            根据配置参数筛选疑似贸易业务特征的项目
          </p>
        </div>
        <Button variant="outline">
          <Download className="w-4 h-4 mr-2" />
          导出结果
        </Button>
      </div>

      {/* 筛选条件 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            筛选条件配置
          </CardTitle>
          <CardDescription>
            设置筛选参数以识别符合特定条件的交易
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                单笔交易金额（万元）
              </label>
              <input
                type="number"
                value={criteria.minAmount ? criteria.minAmount / 10000 : ''}
                onChange={(e) => setCriteria(prev => ({
                  ...prev,
                  minAmount: parseFloat(e.target.value) * 10000
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="≥500万元"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                交易频率（次/月）
              </label>
              <input
                type="number"
                value={criteria.minFrequency || ''}
                onChange={(e) => setCriteria(prev => ({
                  ...prev,
                  minFrequency: parseInt(e.target.value)
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="≥10次"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                对手成立年限（年）
              </label>
              <input
                type="number"
                value={criteria.maxCounterpartAge || ''}
                onChange={(e) => setCriteria(prev => ({
                  ...prev,
                  maxCounterpartAge: parseInt(e.target.value)
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="≤1年"
              />
            </div>
          </div>
          <div className="mt-4">
            <Button onClick={handleFilter}>
              <Filter className="w-4 h-4 mr-2" />
              应用筛选
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 统计概览 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{transactions.length}</div>
            <div className="text-sm text-gray-600">总交易数</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{filteredTransactions.length}</div>
            <div className="text-sm text-gray-600">筛选结果</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">{suspiciousTransactions.length}</div>
            <div className="text-sm text-gray-600">疑似异常</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-red-600">
              {suspiciousTransactions.filter(t => t.riskLevel === 'high').length}
            </div>
            <div className="text-sm text-gray-600">高风险项</div>
          </CardContent>
        </Card>
      </div>

      {/* 疑似交易列表 */}
      <Card>
        <CardHeader>
          <CardTitle>疑似异常交易</CardTitle>
          <CardDescription>
            根据筛选条件识别的疑似贸易业务特征项目
          </CardDescription>
        </CardHeader>
        <CardContent>
          {suspiciousTransactions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              暂无疑似异常交易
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
                    <th className="px-4 py-2 text-left">异常原因</th>
                  </tr>
                </thead>
                <tbody>
                  {suspiciousTransactions.slice(0, 20).map((transaction, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2">{transaction.clientSupplier}</td>
                      <td className="px-4 py-2">
                        {transaction.type === 'sale' ? '销售' : '采购'}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {(transaction.amount / 10000).toFixed(0)}
                      </td>
                      <td className="px-4 py-2">{transaction.transactionDate}</td>
                      <td className="px-4 py-2">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          transaction.riskLevel === 'high' ? 'bg-red-100 text-red-700' :
                          transaction.riskLevel === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          {transaction.riskLevel === 'high' ? '高风险' :
                           transaction.riskLevel === 'medium' ? '中风险' : '低风险'}
                        </span>
                      </td>
                      <td className="px-4 py-2 max-w-xs truncate">
                        {transaction.suspiciousReason.join('; ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {suspiciousTransactions.length > 20 && (
                <div className="text-center py-4 text-gray-500">
                  显示前20条记录，共{suspiciousTransactions.length}条
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}