'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RiskWarningAnalyzer } from '@/modules/risk-warning/analyzer';
import { RiskItem, FinancialData, TransactionRecord } from '@/types';
import { RISK_LEVEL_COLORS, RISK_LEVEL_LABELS } from '@/constants';
import { AlertTriangle, TrendingDown, TrendingUp, Shield, Download } from 'lucide-react';

interface RiskWarningDashboardProps {
  financialData: FinancialData | null;
  transactions: TransactionRecord[];
}

export function RiskWarningDashboard({ financialData, transactions }: RiskWarningDashboardProps) {
  const [risks, setRisks] = useState<RiskItem[]>([]);
  const [riskScore, setRiskScore] = useState(0);
  const [summary, setSummary] = useState('');
  const [recommendations, setRecommendations] = useState<string[]>([]);

  useEffect(() => {
    if (financialData) {
      const analyzer = new RiskWarningAnalyzer();
      const report = analyzer.generateRiskReport(financialData);
      setRisks(report.risks);
      setRiskScore(report.riskScore);
      setSummary(report.summary);
      setRecommendations(report.recommendations);
    }
  }, [financialData]);

  const getRiskLevelIcon = (level: string) => {
    switch (level) {
      case 'high':
        return <AlertTriangle className="w-5 h-5" />;
      case 'medium':
        return <TrendingDown className="w-5 h-5" />;
      case 'low':
        return <TrendingUp className="w-5 h-5" />;
      default:
        return <Shield className="w-5 h-5" />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-red-600';
    if (score >= 40) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 70) return '高风险';
    if (score >= 40) return '中等风险';
    return '低风险';
  };

  const exportRiskReport = () => {
    const csvContent = generateRiskCSV(risks, summary, recommendations);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `风险预警报告_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!financialData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="p-12 text-center max-w-md border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50">
          <div className="w-20 h-20 bg-gradient-to-br from-orange-400 to-amber-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-10 h-10 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-3">请先上传财务数据</h3>
          <p className="text-gray-600">风险预警分析需要完整的财务数据支持</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">风险预警分析</h1>
          <p className="text-gray-600">
            基于财务数据识别现金流、应收账款、存货等关键风险点
          </p>
        </div>
        <Button onClick={exportRiskReport} variant="outline">
          <Download className="w-4 h-4 mr-2" />
          导出报告
        </Button>
      </div>

      {/* 风险评分概览 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-gradient-to-r from-blue-50 to-blue-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-600 text-sm font-medium">综合风险评分</p>
                <p className={`text-3xl font-bold ${getScoreColor(riskScore)}`}>
                  {riskScore}
                </p>
                <p className={`text-sm ${getScoreColor(riskScore)}`}>
                  {getScoreLabel(riskScore)}
                </p>
              </div>
              <Shield className="w-12 h-12 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-orange-50 to-orange-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-600 text-sm font-medium">识别风险数量</p>
                <p className="text-3xl font-bold text-orange-600">
                  {risks.length}
                </p>
                <p className="text-sm text-orange-500">
                  高风险: {risks.filter(r => r.level === 'high').length}
                </p>
              </div>
              <AlertTriangle className="w-12 h-12 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-green-50 to-green-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-600 text-sm font-medium">交易数据量</p>
                <p className="text-3xl font-bold text-green-600">
                  {transactions.length}
                </p>
                <p className="text-sm text-green-500">笔交易记录</p>
              </div>
              <TrendingUp className="w-12 h-12 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 风险摘要 */}
      <Card>
        <CardHeader>
          <CardTitle>风险分析摘要</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700 leading-relaxed">{summary}</p>
        </CardContent>
      </Card>

      {/* 详细风险列表 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {risks.map((risk) => (
          <Card key={risk.id} className="border-l-4" style={{ borderLeftColor: RISK_LEVEL_COLORS[risk.level] }}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div style={{ color: RISK_LEVEL_COLORS[risk.level] }}>
                    {getRiskLevelIcon(risk.level)}
                  </div>
                  <CardTitle className="text-lg">{risk.title}</CardTitle>
                </div>
                <span 
                  className="px-2 py-1 rounded-full text-xs font-medium text-white"
                  style={{ backgroundColor: RISK_LEVEL_COLORS[risk.level] }}
                >
                  {RISK_LEVEL_LABELS[risk.level]}
                </span>
              </div>
              <CardDescription>{risk.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">当前值：</span>
                  <span className="font-medium ml-1">
                    ¥{(risk.currentValue / 10000).toFixed(0)}万
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">阈值：</span>
                  <span className="font-medium ml-1">
                    ¥{(risk.threshold / 10000).toFixed(0)}万
                  </span>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium text-sm mb-2">影响分析：</h4>
                <p className="text-sm text-gray-600">{risk.impact}</p>
              </div>

              <div>
                <h4 className="font-medium text-sm mb-2">改进建议：</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  {risk.suggestions.map((suggestion, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-blue-500 mr-2">•</span>
                      {suggestion}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 整体建议 */}
      <Card>
        <CardHeader>
          <CardTitle>整体建议</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {recommendations.map((recommendation, index) => (
              <li key={index} className="flex items-start">
                <span className="text-blue-500 mr-2 font-bold">{index + 1}.</span>
                <span className="text-gray-700">{recommendation}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function generateRiskCSV(risks: RiskItem[], summary: string, recommendations: string[]): string {
  let content = '\ufeff风险类型,风险等级,风险描述,当前值,阈值,影响分析,改进建议\n';
  
  risks.forEach(risk => {
    content += `"${risk.type}","${risk.level}","${risk.description}",${risk.currentValue},${risk.threshold},"${risk.impact}","${risk.suggestions.join('; ')}"\n`;
  });

  content += `\n风险分析摘要\n"${summary}"\n\n`;
  content += '整体建议\n';
  recommendations.forEach((rec, index) => {
    content += `"${index + 1}. ${rec}"\n`;
  });

  return content;
}