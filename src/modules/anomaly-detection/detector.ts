import { TransactionRecord, FinancialData, SuspiciousTransaction, IndustryBenchmark } from '@/types';
import { DEFAULT_AUDIT_CONFIG } from '@/constants';

/**
 * 异常交易检测器
 * 基于历史数据和行业基准识别异常交易
 */
export class AnomalyDetector {
  private config = DEFAULT_AUDIT_CONFIG;
  private benchmark: IndustryBenchmark;

  constructor(benchmark?: IndustryBenchmark) {
    this.benchmark = benchmark || this.config.industryBenchmark;
  }

  /**
   * 全面检测异常交易
   */
  detectAnomalies(
    transactions: TransactionRecord[], 
    historicalData?: TransactionRecord[],
    financialData?: FinancialData
  ): SuspiciousTransaction[] {
    const anomalies: SuspiciousTransaction[] = [];

    // 金额骤增检测
    const amountSpikeAnomalies = this.detectAmountSpikes(transactions, historicalData);
    anomalies.push(...amountSpikeAnomalies);

    // 新对手交易检测
    const newCounterpartAnomalies = this.detectNewCounterparts(transactions, historicalData);
    anomalies.push(...newCounterpartAnomalies);

    // 毛利率异常检测
    if (financialData) {
      const marginAnomalies = this.detectMarginAnomalies(transactions, financialData);
      anomalies.push(...marginAnomalies);
    }

    // 交易模式异常检测
    const patternAnomalies = this.detectPatternAnomalies(transactions, historicalData);
    anomalies.push(...patternAnomalies);

    // 季节性异常检测
    const seasonalAnomalies = this.detectSeasonalAnomalies(transactions, historicalData);
    anomalies.push(...seasonalAnomalies);

    // 对手集中度异常检测
    const concentrationAnomalies = this.detectConcentrationAnomalies(transactions, historicalData);
    anomalies.push(...concentrationAnomalies);

    return this.deduplicateAnomalies(anomalies);
  }

  /**
   * 检测金额骤增异常
   */
  private detectAmountSpikes(
    currentTransactions: TransactionRecord[], 
    historicalData?: TransactionRecord[]
  ): SuspiciousTransaction[] {
    if (!historicalData || historicalData.length === 0) return [];

    const anomalies: SuspiciousTransaction[] = [];
    
    // 计算历史平均交易金额
    const historicalAmounts = historicalData.map(t => t.amount);
    const avgHistoricalAmount = historicalAmounts.reduce((a, b) => a + b, 0) / historicalAmounts.length;
    const stdDevAmount = this.calculateStandardDeviation(historicalAmounts);

    // 检测当前交易中的金额异常
    currentTransactions.forEach(transaction => {
      const zScore = (transaction.amount - avgHistoricalAmount) / stdDevAmount;
      
      if (zScore > 3) { // 超过3个标准差
        anomalies.push({
          ...transaction,
          suspiciousReason: [
            `金额骤增：交易金额${(transaction.amount / 10000).toFixed(0)}万元，超过历史均值${(avgHistoricalAmount / 10000).toFixed(0)}万元的${((zScore - 3) * 100).toFixed(0)}%`
          ],
          riskLevel: zScore > 5 ? 'high' : 'medium',
          anomalyScore: Math.min(100, 60 + zScore * 5),
          relatedTransactions: this.findRelatedTransactions(transaction, currentTransactions)
        });
      }
    });

    return anomalies;
  }

  /**
   * 检测新对手交易异常
   */
  private detectNewCounterparts(
    currentTransactions: TransactionRecord[], 
    historicalData?: TransactionRecord[]
  ): SuspiciousTransaction[] {
    if (!historicalData || historicalData.length === 0) return [];

    const anomalies: SuspiciousTransaction[] = [];
    const historicalCounterparts = new Set(historicalData.map(t => t.clientSupplier));

    currentTransactions.forEach(transaction => {
      if (!historicalCounterparts.has(transaction.clientSupplier)) {
        // 检查新对手的首次交易金额是否异常
        const sameTypeHistorical = historicalData.filter(t => t.type === transaction.type);
        const avgAmount = sameTypeHistorical.reduce((sum, t) => sum + t.amount, 0) / sameTypeHistorical.length;

        let riskLevel: 'high' | 'medium' | 'low' = 'medium';
        let anomalyScore = 60;

        if (transaction.amount > avgAmount * 2) {
          riskLevel = 'high';
          anomalyScore = 85;
        } else if (transaction.amount > avgAmount * 1.5) {
          anomalyScore = 70;
        }

        anomalies.push({
          ...transaction,
          suspiciousReason: [
            `新对手交易：${transaction.clientSupplier}为新增交易对手`,
            `首次交易金额${(transaction.amount / 10000).toFixed(0)}万元`
          ],
          riskLevel,
          anomalyScore,
          relatedTransactions: []
        });
      }
    });

    return anomalies;
  }

  /**
   * 检测毛利率异常
   */
  private detectMarginAnomalies(
    transactions: TransactionRecord[], 
    financialData: FinancialData
  ): SuspiciousTransaction[] {
    const anomalies: SuspiciousTransaction[] = [];
    const { grossMargin } = financialData;
    const { min: minMargin, max: maxMargin } = this.benchmark.grossMarginRange;

    // 按商品类别分析毛利率
    const categoryMargins = this.calculateCategoryMargins(transactions);

    for (const [category, margin] of Object.entries(categoryMargins)) {
      if (margin < minMargin - 0.02 || margin > maxMargin + 0.02) {
        const categoryTransactions = transactions.filter(t => t.category === category);
        
        const riskLevel = margin < minMargin - 0.05 ? 'high' : 
                         margin < minMargin - 0.02 ? 'medium' : 'low';
        
        const anomalyScore = riskLevel === 'high' ? 85 : 
                            riskLevel === 'medium' ? 65 : 45;

        categoryTransactions.forEach(transaction => {
          anomalies.push({
            ...transaction,
            suspiciousReason: [
              `毛利率异常：${category}类商品毛利率${(margin * 100).toFixed(1)}%，${margin < minMargin ? '低于' : '高于'}行业基准`,
              `行业基准毛利率范围：${(minMargin * 100).toFixed(1)}%-${(maxMargin * 100).toFixed(1)}%`
            ],
            riskLevel,
            anomalyScore,
            relatedTransactions: categoryTransactions.filter(t => t.id !== transaction.id).map(t => t.id)
          });
        });
      }
    }

    return anomalies;
  }

  /**
   * 检测交易模式异常
   */
  private detectPatternAnomalies(
    currentTransactions: TransactionRecord[], 
    historicalData?: TransactionRecord[]
  ): SuspiciousTransaction[] {
    const anomalies: SuspiciousTransaction[] = [];

    // 检测往返交易（短期内相同对手的买卖交易）
    const roundTripTransactions = this.detectRoundTripTransactions(currentTransactions);
    anomalies.push(...roundTripTransactions);

    // 检测整数金额异常
    const roundAmountAnomalies = this.detectRoundAmountAnomalies(currentTransactions);
    anomalies.push(...roundAmountAnomalies);

    // 检测异常时间间隔
    const timeIntervalAnomalies = this.detectTimeIntervalAnomalies(currentTransactions);
    anomalies.push(...timeIntervalAnomalies);

    return anomalies;
  }

  /**
   * 检测季节性异常
   */
  private detectSeasonalAnomalies(
    currentTransactions: TransactionRecord[], 
    historicalData?: TransactionRecord[]
  ): SuspiciousTransaction[] {
    if (!historicalData || historicalData.length === 0) return [];

    const anomalies: SuspiciousTransaction[] = [];
    const seasonalPattern = this.calculateSeasonalPattern(historicalData);

    currentTransactions.forEach(transaction => {
      const month = new Date(transaction.transactionDate).getMonth();
      const expectedRange = seasonalPattern[month];
      
      if (expectedRange && transaction.amount > expectedRange.upper) {
        anomalies.push({
          ...transaction,
          suspiciousReason: [
            `季节性异常：${month + 1}月份交易金额${(transaction.amount / 10000).toFixed(0)}万元，超过历史同期均值${((expectedRange.upper - transaction.amount) / 10000).toFixed(0)}万元`,
            `历史同期范围：${(expectedRange.lower / 10000).toFixed(0)}-${(expectedRange.upper / 10000).toFixed(0)}万元`
          ],
          riskLevel: transaction.amount > expectedRange.upper * 1.5 ? 'high' : 'medium',
          anomalyScore: Math.min(90, 60 + ((transaction.amount - expectedRange.upper) / expectedRange.upper) * 30),
          relatedTransactions: []
        });
      }
    });

    return anomalies;
  }

  /**
   * 检测对手集中度异常
   */
  private detectConcentrationAnomalies(
    currentTransactions: TransactionRecord[], 
    historicalData?: TransactionRecord[]
  ): SuspiciousTransaction[] {
    const anomalies: SuspiciousTransaction[] = [];
    const concentration = this.calculateConcentration(currentTransactions);

    // 检测单一对手集中度过高
    if (concentration.maxCounterpartRatio > 0.4) {
      const dominantCounterpart = concentration.maxCounterpart;
      const dominantTransactions = currentTransactions.filter(
        t => t.clientSupplier === dominantCounterpart
      );

      dominantTransactions.forEach(transaction => {
        anomalies.push({
          ...transaction,
          suspiciousReason: [
            `对手集中度异常：${dominantCounterpart}占总交易额${(concentration.maxCounterpartRatio * 100).toFixed(1)}%，超过40%阈值`,
            `存在依赖单一客户/供应商风险`
          ],
          riskLevel: concentration.maxCounterpartRatio > 0.6 ? 'high' : 'medium',
          anomalyScore: Math.min(85, 50 + concentration.maxCounterpartRatio * 50),
          relatedTransactions: dominantTransactions.filter(t => t.id !== transaction.id).map(t => t.id)
        });
      });
    }

    return anomalies;
  }

  /**
   * 检测往返交易
   */
  private detectRoundTripTransactions(transactions: TransactionRecord[]): SuspiciousTransaction[] {
    const anomalies: SuspiciousTransaction[] = [];
    const counterpartTransactions = this.groupByCounterpart(transactions);

    for (const [counterpart, counterTransactions] of Object.entries(counterpartTransactions)) {
      const sales = counterTransactions.filter(t => t.type === 'sale');
      const purchases = counterTransactions.filter(t => t.type === 'purchase');

      for (const sale of sales) {
        for (const purchase of purchases) {
          const daysDiff = this.calculateDaysDifference(sale.transactionDate, purchase.transactionDate);
          const amountRatio = Math.min(sale.amount, purchase.amount) / Math.max(sale.amount, purchase.amount);

          // 短期内相同金额的买卖交易
          if (daysDiff <= 30 && amountRatio >= 0.95) {
            [sale, purchase].forEach(transaction => {
              anomalies.push({
                ...transaction,
                suspiciousReason: [
                  `往返交易：与${counterpart}在${daysDiff}天内发生金额相近的买卖交易`,
                  `可能存在对敲或虚增交易嫌疑`
                ],
                riskLevel: 'high',
                anomalyScore: 90,
                relatedTransactions: [sale.id, purchase.id].filter(id => id !== transaction.id)
              });
            });
          }
        }
      }
    }

    return anomalies;
  }

  /**
   * 检测整数金额异常
   */
  private detectRoundAmountAnomalies(transactions: TransactionRecord[]): SuspiciousTransaction[] {
    return transactions.filter(transaction => {
      // 检测金额为整数或特殊数字的交易
      return transaction.amount % 1000000 === 0 || // 整数万元
             transaction.amount % 5000000 === 0;   // 整数500万元
    }).map(transaction => ({
      ...transaction,
      suspiciousReason: [
        `整数金额异常：交易金额${(transaction.amount / 10000).toFixed(0)}万元为整数，可能存在人为调整嫌疑`
      ],
      riskLevel: 'medium',
      anomalyScore: 55,
      relatedTransactions: []
    }));
  }

  /**
   * 检测异常时间间隔
   */
  private detectTimeIntervalAnomalies(transactions: TransactionRecord[]): SuspiciousTransaction[] {
    const anomalies: SuspiciousTransaction[] = [];
    const sortedTransactions = transactions.sort((a, b) => 
      new Date(a.transactionDate).getTime() - new Date(b.transactionDate).getTime()
    );

    for (let i = 1; i < sortedTransactions.length; i++) {
      const current = sortedTransactions[i];
      const previous = sortedTransactions[i - 1];
      
      // 检测同一对手的异常短间隔交易
      if (current.clientSupplier === previous.clientSupplier) {
        const hoursDiff = this.calculateHoursDifference(previous.transactionDate, current.transactionDate);
        
        if (hoursDiff < 1 && current.amount > 10000000) { // 1小时内大额交易
          anomalies.push({
            ...current,
            suspiciousReason: [
              `异常时间间隔：与${current.clientSupplier}在${hoursDiff.toFixed(1)}小时内连续发生大额交易`,
              `可能存在分拆交易嫌疑`
            ],
            riskLevel: 'medium',
            anomalyScore: 65,
            relatedTransactions: [previous.id]
          });
        }
      }
    }

    return anomalies;
  }

  /**
   * 计算标准差
   */
  private calculateStandardDeviation(values: number[]): number {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  /**
   * 查找关联交易
   */
  private findRelatedTransactions(transaction: TransactionRecord, allTransactions: TransactionRecord[]): string[] {
    return allTransactions
      .filter(t => 
        t.clientSupplier === transaction.clientSupplier && 
        t.id !== transaction.id &&
        Math.abs(new Date(t.transactionDate).getTime() - new Date(transaction.transactionDate).getTime()) <= 30 * 24 * 60 * 60 * 1000
      )
      .map(t => t.id);
  }

  /**
   * 按对手分组
   */
  private groupByCounterpart(transactions: TransactionRecord[]): Record<string, TransactionRecord[]> {
    return transactions.reduce((groups, transaction) => {
      if (!groups[transaction.clientSupplier]) {
        groups[transaction.clientSupplier] = [];
      }
      groups[transaction.clientSupplier].push(transaction);
      return groups;
    }, {} as Record<string, TransactionRecord[]>);
  }

  /**
   * 计算各类商品毛利率
   */
  private calculateCategoryMargins(transactions: TransactionRecord[]): Record<string, number> {
    const categoryData: Record<string, { revenue: number; cost: number; count: number }> = {};

    transactions.forEach(transaction => {
      if (!categoryData[transaction.category]) {
        categoryData[transaction.category] = { revenue: 0, cost: 0, count: 0 };
      }
      
      // 简化处理：销售为收入，采购为成本
      if (transaction.type === 'sale') {
        categoryData[transaction.category].revenue += transaction.amount;
      } else {
        categoryData[transaction.category].cost += transaction.amount;
      }
      categoryData[transaction.category].count++;
    });

    const margins: Record<string, number> = {};
    for (const [category, data] of Object.entries(categoryData)) {
      if (data.revenue > 0) {
        margins[category] = (data.revenue - data.cost) / data.revenue;
      }
    }

    return margins;
  }

  /**
   * 计算季节性模式
   */
  private calculateSeasonalPattern(historicalData: TransactionRecord[]): Record<number, { lower: number; upper: number }> {
    const monthlyData: Record<number, number[]> = {};

    historicalData.forEach(transaction => {
      const month = new Date(transaction.transactionDate).getMonth();
      if (!monthlyData[month]) {
        monthlyData[month] = [];
      }
      monthlyData[month].push(transaction.amount);
    });

    const pattern: Record<number, { lower: number; upper: number }> = {};
    for (const [month, amounts] of Object.entries(monthlyData)) {
      const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
      const stdDev = this.calculateStandardDeviation(amounts);
      pattern[parseInt(month)] = {
        lower: mean - 2 * stdDev,
        upper: mean + 2 * stdDev
      };
    }

    return pattern;
  }

  /**
   * 计算集中度指标
   */
  private calculateConcentration(transactions: TransactionRecord[]): {
    maxCounterpartRatio: number;
    maxCounterpart: string;
    herfindahlIndex: number;
  } {
    const amountsByCounterpart = this.groupByCounterpart(transactions);
    const totalAmount = transactions.reduce((sum, t) => sum + t.amount, 0);
    
    let maxRatio = 0;
    let maxCounterpart = '';
    let herfindahlSum = 0;

    for (const [counterpart, counterTransactions] of Object.entries(amountsByCounterpart)) {
      const counterpartAmount = counterTransactions.reduce((sum, t) => sum + t.amount, 0);
      const ratio = counterpartAmount / totalAmount;
      
      if (ratio > maxRatio) {
        maxRatio = ratio;
        maxCounterpart = counterpart;
      }
      
      herfindahlSum += Math.pow(ratio, 2);
    }

    return {
      maxCounterpartRatio: maxRatio,
      maxCounterpart,
      herfindahlIndex: herfindahlSum
    };
  }

  /**
   * 计算日期差（天数）
   */
  private calculateDaysDifference(date1: string, date2: string): number {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    return Math.abs((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
  }

  /**
   * 计算时间差（小时）
   */
  private calculateHoursDifference(date1: string, date2: string): number {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    return Math.abs((d2.getTime() - d1.getTime()) / (1000 * 60 * 60));
  }

  /**
   * 去重异常交易
   */
  private deduplicateAnomalies(anomalies: SuspiciousTransaction[]): SuspiciousTransaction[] {
    const unique = new Map<string, SuspiciousTransaction>();
    
    anomalies.forEach(anomaly => {
      const key = `${anomaly.id}_${anomaly.clientSupplier}_${anomaly.transactionDate}`;
      if (!unique.has(key) || unique.get(key)!.anomalyScore < anomaly.anomalyScore) {
        unique.set(key, anomaly);
      }
    });
    
    return Array.from(unique.values());
  }

  /**
   * 生成异常检测报告
   */
  generateAnomalyReport(
    transactions: TransactionRecord[], 
    historicalData?: TransactionRecord[],
    financialData?: FinancialData
  ): {
    anomalies: SuspiciousTransaction[];
    summary: string;
    statistics: {
      totalTransactions: number;
      anomalyCount: number;
      highRiskCount: number;
      mediumRiskCount: number;
      lowRiskCount: number;
      totalAnomalousAmount: number;
      anomalyRate: number;
    };
  } {
    const anomalies = this.detectAnomalies(transactions, historicalData, financialData);
    
    const statistics = {
      totalTransactions: transactions.length,
      anomalyCount: anomalies.length,
      highRiskCount: anomalies.filter(a => a.riskLevel === 'high').length,
      mediumRiskCount: anomalies.filter(a => a.riskLevel === 'medium').length,
      lowRiskCount: anomalies.filter(a => a.riskLevel === 'low').length,
      totalAnomalousAmount: anomalies.reduce((sum, a) => sum + a.amount, 0),
      anomalyRate: anomalies.length / transactions.length
    };
    
    const summary = `异常交易检测完成：从${statistics.totalTransactions}笔交易中识别${statistics.anomalyCount}笔异常交易，异常率${(statistics.anomalyRate * 100).toFixed(1)}%。其中高风险${statistics.highRiskCount}笔，中风险${statistics.mediumRiskCount}笔，低风险${statistics.lowRiskCount}笔，涉及异常金额${(statistics.totalAnomalousAmount / 10000).toFixed(0)}万元。`;
    
    return {
      anomalies,
      summary,
      statistics
    };
  }
}