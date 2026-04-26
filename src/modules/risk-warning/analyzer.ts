import { FinancialData, RiskItem } from '@/types';
import { DEFAULT_AUDIT_CONFIG, RISK_LEVEL_LABELS } from '@/constants';

/**
 * 风险预警分析器
 * 识别现金流紧张、应收账款过高、存货积压等财务风险
 */
export class RiskWarningAnalyzer {
  private config = DEFAULT_AUDIT_CONFIG;

  /**
   * 分析财务数据并生成风险预警
   */
  analyzeRisks(financialData: FinancialData): RiskItem[] {
    const risks: RiskItem[] = [];

    // 现金流风险分析
    const cashFlowRisk = this.analyzeCashFlowRisk(financialData);
    if (cashFlowRisk) risks.push(cashFlowRisk);

    // 应收账款风险分析
    const receivablesRisk = this.analyzeReceivablesRisk(financialData);
    if (receivablesRisk) risks.push(receivablesRisk);

    // 存货风险分析
    const inventoryRisk = this.analyzeInventoryRisk(financialData);
    if (inventoryRisk) risks.push(inventoryRisk);

    // 盈利能力风险分析
    const profitabilityRisk = this.analyzeProfitabilityRisk(financialData);
    if (profitabilityRisk) risks.push(profitabilityRisk);

    // 流动性风险分析
    const liquidityRisk = this.analyzeLiquidityRisk(financialData);
    if (liquidityRisk) risks.push(liquidityRisk);

    return risks.sort((a, b) => {
      const levelOrder = { high: 3, medium: 2, low: 1 };
      return levelOrder[b.level] - levelOrder[a.level];
    });
  }

  /**
   * 分析现金流风险
   */
  private analyzeCashFlowRisk(financialData: FinancialData): RiskItem | null {
    const { cashFlow, totalAssets } = financialData;
    const netCashRatio = Math.abs(cashFlow.netCash) / totalAssets;

    if (netCashRatio > this.config.riskThresholds.cashFlowRatio) {
      return {
        id: `cash_flow_${Date.now()}`,
        type: 'cashFlow',
        level: netCashRatio > 0.15 ? 'high' : 'medium',
        title: '现金流风险',
        description: cashFlow.netCash < 0 
          ? `净现金流为负数，经营现金流不足以支撑业务发展`
          : `净现金流波动较大，现金流管理需要加强`,
        currentValue: cashFlow.netCash,
        threshold: -totalAssets * this.config.riskThresholds.cashFlowRatio,
        impact: cashFlow.netCash < 0 
          ? '可能导致流动性危机，影响日常经营'
          : '影响投资和扩张计划',
        suggestions: [
          '加强应收账款管理，提高回款效率',
          '优化存货结构，减少资金占用',
          '合理控制资本支出，优先保障经营现金流',
          '建立现金流预警机制，定期监控现金流状况'
        ]
      };
    }

    return null;
  }

  /**
   * 分析应收账款风险
   */
  private analyzeReceivablesRisk(financialData: FinancialData): RiskItem | null {
    const { accountsReceivable, revenue, totalAssets } = financialData;
    const receivablesRatio = accountsReceivable / totalAssets;
    const receivablesTurnover = revenue / accountsReceivable;

    if (receivablesRatio > this.config.riskThresholds.receivablesRatio || 
        receivablesTurnover < 4) {
      return {
        id: `receivables_${Date.now()}`,
        type: 'receivables',
        level: receivablesRatio > 0.4 || receivablesTurnover < 2 ? 'high' : 'medium',
        title: '应收账款风险',
        description: `应收账款占总资产比例${(receivablesRatio * 100).toFixed(1)}%，周转率${receivablesTurnover.toFixed(1)}次`,
        currentValue: accountsReceivable,
        threshold: totalAssets * this.config.riskThresholds.receivablesRatio,
        impact: '资金占用过多，影响现金流，存在坏账风险',
        suggestions: [
          '建立客户信用评级体系，严格授信管理',
          '优化付款条件，缩短账期',
          '加强催收力度，建立逾期账款追收机制',
          '考虑应收账款保理或质押融资',
          '定期分析客户付款能力和信用状况'
        ]
      };
    }

    return null;
  }

  /**
   * 分析存货风险
   */
  private analyzeInventoryRisk(financialData: FinancialData): RiskItem | null {
    const { inventory, cost, totalAssets } = financialData;
    const inventoryRatio = inventory / totalAssets;
    const inventoryTurnover = cost / inventory;

    if (inventoryRatio > this.config.riskThresholds.inventoryRatio || 
        inventoryTurnover < 8) {
      return {
        id: `inventory_${Date.now()}`,
        type: 'inventory',
        level: inventoryRatio > 0.3 || inventoryTurnover < 4 ? 'high' : 'medium',
        title: '存货积压风险',
        description: `存货占总资产比例${(inventoryRatio * 100).toFixed(1)}%，周转率${inventoryTurnover.toFixed(1)}次`,
        currentValue: inventory,
        threshold: totalAssets * this.config.riskThresholds.inventoryRatio,
        impact: '资金占用过多，存在跌价风险，影响经营效率',
        suggestions: [
          '建立存货分类管理制度，ABC分类法管理',
          '优化采购计划，降低安全库存',
          '加强销售预测，提高存货周转效率',
          '建立存货盘点制度，定期清理滞销品',
          '考虑存货抵押融资，盘活库存资产'
        ]
      };
    }

    return null;
  }

  /**
   * 分析盈利能力风险
   */
  private analyzeProfitabilityRisk(financialData: FinancialData): RiskItem | null {
    const { grossMargin, revenue } = financialData;
    const benchmark = this.config.industryBenchmark.grossMarginRange;
    const deviation = Math.abs(grossMargin - (benchmark.min + benchmark.max) / 2);

    if (grossMargin < benchmark.min || deviation > this.config.riskThresholds.grossMarginDeviation) {
      return {
        id: `profitability_${Date.now()}`,
        type: 'profitability',
        level: grossMargin < benchmark.min - 0.02 ? 'high' : 'medium',
        title: '盈利能力风险',
        description: `毛利率${(grossMargin * 100).toFixed(1)}%，偏离行业基准`,
        currentValue: grossMargin,
        threshold: benchmark.min,
        impact: grossMargin < benchmark.min 
          ? '盈利能力低于行业水平，竞争压力大'
          : '毛利率波动大，经营稳定性不足',
        suggestions: [
          '优化产品结构，提高高毛利产品比例',
          '加强成本控制，降低采购和生产成本',
          '提高产品附加值，增强定价能力',
          '分析主要客户利润贡献，优化客户结构',
          '建立成本分析体系，定期审视成本结构'
        ]
      };
    }

    return null;
  }

  /**
   * 分析流动性风险
   */
  private analyzeLiquidityRisk(financialData: FinancialData): RiskItem | null {
    const { totalAssets, totalLiabilities, accountsReceivable, inventory } = financialData;
    const currentRatio = (accountsReceivable + inventory) / totalLiabilities;
    const debtToEquityRatio = totalLiabilities / (totalAssets - totalLiabilities);

    if (currentRatio < 1.0 || debtToEquityRatio > 3.0) {
      return {
        id: `liquidity_${Date.now()}`,
        type: 'liquidity',
        level: currentRatio < 0.8 || debtToEquityRatio > 4.0 ? 'high' : 'medium',
        title: '流动性风险',
        description: `流动比率${currentRatio.toFixed(2)}，资产负债率${(debtToEquityRatio * 100 / (1 + debtToEquityRatio)).toFixed(1)}%`,
        currentValue: currentRatio,
        threshold: 1.0,
        impact: '短期偿债压力大，存在资金链断裂风险',
        suggestions: [
          '优化负债结构，减少短期负债比例',
          '增加长期融资渠道，改善资本结构',
          '加快资产周转，提高流动性',
          '建立应急融资预案，防范资金风险',
          '定期进行压力测试，评估风险承受能力'
        ]
      };
    }

    return null;
  }

  /**
   * 计算综合风险评分
   */
  calculateRiskScore(risks: RiskItem[]): number {
    if (risks.length === 0) return 0;

    const weights = { high: 10, medium: 5, low: 1 };
    const totalScore = risks.reduce((sum, risk) => sum + weights[risk.level], 0);
    const maxScore = 10 * risks.length;

    return Math.round((totalScore / maxScore) * 100);
  }

  /**
   * 生成风险预警报告
   */
  generateRiskReport(financialData: FinancialData): {
    risks: RiskItem[];
    riskScore: number;
    summary: string;
    recommendations: string[];
  } {
    const risks = this.analyzeRisks(financialData);
    const riskScore = this.calculateRiskScore(risks);
    
    const summary = this.generateRiskSummary(risks, riskScore);
    const recommendations = this.generateOverallRecommendations(risks);

    return {
      risks,
      riskScore,
      summary,
      recommendations
    };
  }

  /**
   * 生成风险摘要
   */
  private generateRiskSummary(risks: RiskItem[], riskScore: number): string {
    const highRiskCount = risks.filter(r => r.level === 'high').length;
    const mediumRiskCount = risks.filter(r => r.level === 'medium').length;
    const lowRiskCount = risks.filter(r => r.level === 'low').length;

    let summary = `本次审计共识别${risks.length}项风险，综合风险评分${riskScore}分。`;
    
    if (highRiskCount > 0) {
      summary += `其中高风险${highRiskCount}项，`;
    }
    if (mediumRiskCount > 0) {
      summary += `中风险${mediumRiskCount}项，`;
    }
    if (lowRiskCount > 0) {
      summary += `低风险${lowRiskCount}项。`;
    }

    if (riskScore > 70) {
      summary += '整体风险水平较高，需要立即采取整改措施。';
    } else if (riskScore > 40) {
      summary += '整体风险水平中等，建议制定改进计划。';
    } else {
      summary += '整体风险水平较低，继续保持现有管理水平。';
    }

    return summary;
  }

  /**
   * 生成整体建议
   */
  private generateOverallRecommendations(risks: RiskItem[]): string[] {
    const allSuggestions = risks.flatMap(risk => risk.suggestions);
    
    // 去重并优先显示高频建议
    const suggestionCounts = allSuggestions.reduce((acc, suggestion) => {
      acc[suggestion] = (acc[suggestion] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(suggestionCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([suggestion]) => suggestion);
  }
}