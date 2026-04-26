'use client';

import { useState } from 'react';
import { FileUpload } from '@/components/ui/file-upload';
import { ModuleNavigation } from '@/components/common/module-navigation';
import { RiskWarningDashboard } from '@/components/modules/risk-warning-dashboard';
import { DataFilterDashboard } from '@/components/modules/data-filter-dashboard';
import { AnomalyDetectionDashboard } from '@/components/modules/anomaly-detection-dashboard';
import { SpecialListsDashboard } from '@/components/modules/special-lists-dashboard';
import { AuditOutputDashboard } from '@/components/modules/audit-output-dashboard';
import { TransactionRecord, FinancialData } from '@/types';

type ActiveModule = 'upload' | 'risk-warning' | 'data-filter' | 'anomaly-detection' | 'special-lists' | 'audit-output';

export default function Home() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('upload');
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [financialData, setFinancialData] = useState<FinancialData | null>(null);

  const handleDataUpload = (newTransactions: TransactionRecord[], newFinancialData?: FinancialData) => {
    setTransactions(newTransactions);
    if (newFinancialData) {
      setFinancialData(newFinancialData);
    }
    // 自动跳转到风险预警模块
    setActiveModule('risk-warning');
  };

  const renderActiveModule = () => {
    switch (activeModule) {
      case 'upload':
        return (
          <FileUpload
            onDataUpload={handleDataUpload}
            transactions={transactions}
            financialData={financialData}
          />
        );
      case 'risk-warning':
        return (
          <RiskWarningDashboard
            financialData={financialData}
            transactions={transactions}
          />
        );
      case 'data-filter':
        return (
          <DataFilterDashboard
            transactions={transactions}
          />
        );
      case 'anomaly-detection':
        return (
          <AnomalyDetectionDashboard
            transactions={transactions}
            financialData={financialData}
          />
        );
      case 'special-lists':
        return (
          <SpecialListsDashboard
            transactions={transactions}
          />
        );
      case 'audit-output':
        return (
          <AuditOutputDashboard
            transactions={transactions}
            financialData={financialData}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
      {/* 头部导航 */}
      <header className="bg-gradient-to-r from-orange-500 to-amber-500 shadow-lg border-b border-orange-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center mr-3">
                <span className="text-orange-500 font-bold text-xl">📊</span>
              </div>
              <h1 className="text-2xl font-bold text-white">
                大宗商品贸易企业财务审计助手
              </h1>
            </div>
            <div className="text-sm text-orange-100 bg-white/20 px-3 py-1 rounded-full">
              年度财务审计场景 | 支持CSV格式数据输入输出
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* 左侧模块导航 */}
        <aside className="w-64 bg-white shadow-xl border-r border-orange-100 min-h-screen">
          <ModuleNavigation
            activeModule={activeModule}
            onModuleChange={setActiveModule}
            hasTransactions={transactions.length > 0}
            hasFinancialData={!!financialData}
          />
        </aside>

        {/* 主要内容区域 */}
        <main className="flex-1 p-6">
          <div className="max-w-7xl mx-auto">
            {renderActiveModule()}
          </div>
        </main>
      </div>
    </div>
  );
}