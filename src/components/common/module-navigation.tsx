'use client';

import { cn } from '@/lib/utils';

type ActiveModule = 'upload' | 'risk-warning' | 'data-filter' | 'anomaly-detection' | 'special-lists' | 'audit-output';

interface ModuleNavigationProps {
  activeModule: ActiveModule;
  onModuleChange: (module: ActiveModule) => void;
  hasTransactions: boolean;
  hasFinancialData: boolean;
}

const modules = [
  {
    id: 'upload' as ActiveModule,
    name: '数据上传',
    icon: '📁',
    description: '上传CSV格式的交易明细和财务数据',
    requiredData: false
  },
  {
    id: 'risk-warning' as ActiveModule,
    name: '风险预警',
    icon: '⚠️',
    description: '识别现金流紧张、应收账款过高等风险',
    requiredData: true
  },
  {
    id: 'data-filter' as ActiveModule,
    name: '数据分析与筛选',
    icon: '📊',
    description: '筛选疑似贸易业务特征的项目',
    requiredData: true
  },
  {
    id: 'anomaly-detection' as ActiveModule,
    name: '异常交易识别',
    icon: '🔍',
    description: '识别金额骤增、新对手交易等异常',
    requiredData: true
  },
  {
    id: 'special-lists' as ActiveModule,
    name: '专项清单',
    icon: '📋',
    description: '生成各类疑似问题清单',
    requiredData: true
  },
  {
    id: 'audit-output' as ActiveModule,
    name: '审计输出',
    icon: '📄',
    description: '生成审计报告和底稿',
    requiredData: true
  }
];

export function ModuleNavigation({
  activeModule,
  onModuleChange,
  hasTransactions,
  hasFinancialData
}: ModuleNavigationProps) {
  return (
    <nav className="p-4 space-y-2">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
          <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
          功能模块
        </h2>
        <div className={`text-sm px-3 py-2 rounded-lg ${
          hasTransactions && hasFinancialData 
            ? 'bg-green-50 text-green-700 border border-green-200'
            : 'bg-orange-50 text-orange-700 border border-orange-200'
        }`}>
          {hasTransactions && hasFinancialData 
            ? '✅ 数据完整，可使用全部功能'
            : '📋 请先上传数据文件'
          }
        </div>
      </div>
      
      {modules.map((module) => {
        const isAvailable = !module.requiredData || (hasTransactions && hasFinancialData);
        const isActive = activeModule === module.id;
        
        return (
          <button
            key={module.id}
            onClick={() => isAvailable && onModuleChange(module.id)}
            disabled={!isAvailable}
            className={cn(
              'w-full text-left p-3 rounded-lg transition-all duration-200 border',
              isActive
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg border-orange-400 transform scale-[1.02]'
                : isAvailable
                ? 'hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200 text-gray-700'
                : 'text-gray-400 cursor-not-allowed bg-gray-50 border-gray-200'
            )}
          >
            <div className="flex items-start space-x-3">
              <span className="text-xl">{module.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="font-medium">{module.name}</div>
                <div className="text-sm opacity-75 mt-1">
                  {module.description}
                </div>
              </div>
            </div>
          </button>
        );
      })}
      
      <div className="mt-8 p-4 bg-gradient-to-br from-orange-50 to-amber-50 rounded-lg border border-orange-200">
        <h3 className="font-medium text-gray-900 mb-2 flex items-center">
          <span className="w-2 h-2 bg-orange-400 rounded-full mr-2"></span>
          使用说明
        </h3>
        <ul className="text-sm text-gray-700 space-y-1">
          <li className="flex items-start">
            <span className="text-orange-500 mr-2">•</span>
            上传CSV格式的数据文件
          </li>
          <li className="flex items-start">
            <span className="text-orange-500 mr-2">•</span>
            支持交易明细和财务数据
          </li>
          <li className="flex items-start">
            <span className="text-orange-500 mr-2">•</span>
            按顺序完成各模块分析
          </li>
          <li className="flex items-start">
            <span className="text-orange-500 mr-2">•</span>
            生成完整的审计报告
          </li>
        </ul>
      </div>
    </nav>
  );
}