import { TransactionRecord, FilterCriteria, SuspiciousTransaction } from '@/types';
import { DEFAULT_AUDIT_CONFIG } from '@/constants';

/**
 * 数据筛选器
 * 根据配置参数筛选疑似贸易业务特征的项目
 */
export class DataFilter {
  private config = DEFAULT_AUDIT_CONFIG;

  /**
   * 根据筛选条件过滤交易记录
   */
  filterTransactions(transactions: TransactionRecord[], criteria: FilterCriteria): TransactionRecord[] {
    return transactions.filter(transaction => this.matchesCriteria(transaction, criteria));
  }

  /**
   * 识别符合疑似贸易业务特征的项目
   */
  identifySuspiciousTradeActivities(transactions: TransactionRecord[]): SuspiciousTransaction[] {
    const suspicious: SuspiciousTransaction[] = [];

    // 按客户/供应商分组分析
    const counterpartGroups = this.groupByCounterpart(transactions);
    
    for (const [counterpart, groupTransactions] of Object.entries(counterpartGroups)) {
      const suspiciousItems = this.analyzeCounterpartTransactions(counterpart, groupTransactions);
      suspicious.push(...suspiciousItems);
    }

    // 识别闭环关联交易
    const circularTransactions = this.identifyCircularTransactions(transactions);
    suspicious.push(...circularTransactions);

    // 识别异常时间模式
    const timePatternAnomalies = this.identifyTimePatternAnomalies(transactions);
    suspicious.push(...timePatternAnomalies);

    return suspicious.sort((a, b) => b.anomalyScore - a.anomalyScore);
  }

  /**
   * 判断交易是否符合筛选条件
   */
  private matchesCriteria(transaction: TransactionRecord, criteria: FilterCriteria): boolean {
    // 金额筛选
    if (criteria.minAmount && transaction.amount < criteria.minAmount) return false;
    if (criteria.maxAmount && transaction.amount > criteria.maxAmount) return false;

    // 交易类型筛选
    if (criteria.transactionType && !criteria.transactionType.includes(transaction.type)) return false;

    // 客户筛选
    if (criteria.clients && criteria.clients.length > 0) {
      const clientMatch = criteria.clients.some(client => 
        transaction.clientSupplier.toLowerCase().includes(client.toLowerCase())
      );
      if (!clientMatch) return false;
    }

    // 商品类别筛选
    if (criteria.categories && criteria.categories.length > 0) {
      if (!criteria.categories.includes(transaction.category)) return false;
    }

    // 对手成立年份筛选
    if (criteria.maxCounterpartAge && transaction.counterpartEstablishedYear) {
      const currentYear = new Date().getFullYear();
      const counterpartAge = currentYear - transaction.counterpartEstablishedYear;
      if (counterpartAge > criteria.maxCounterpartAge) return false;
    }

    // 时间范围筛选
    if (criteria.dateRange) {
      const transactionDate = new Date(transaction.transactionDate);
      const startDate = new Date(criteria.dateRange.start);
      const endDate = new Date(criteria.dateRange.end);
      
      if (transactionDate < startDate || transactionDate > endDate) return false;
    }

    return true;
  }

  /**
   * 按客户/供应商分组
   */
  private groupByCounterpart(transactions: TransactionRecord[]): Record<string, TransactionRecord[]> {
    return transactions.reduce((groups, transaction) => {
      const counterpart = transaction.clientSupplier;
      if (!groups[counterpart]) {
        groups[counterpart] = [];
      }
      groups[counterpart].push(transaction);
      return groups;
    }, {} as Record<string, TransactionRecord[]>);
  }

  /**
   * 分析特定对手的交易模式
   */
  private analyzeCounterpartTransactions(counterpart: string, transactions: TransactionRecord[]): SuspiciousTransaction[] {
    const suspicious: SuspiciousTransaction[] = [];
    
    // 分析交易频率
    const monthlyFrequency = this.calculateMonthlyFrequency(transactions);
    if (monthlyFrequency >= this.config.filterDefaults.minFrequency!) {
      suspicious.push(...this.createSuspiciousTransactions(
        transactions.filter(t => this.isHighFrequencyTransaction(t, transactions)),
        `高频交易：${counterpart}月交易频率${monthlyFrequency.toFixed(1)}次，超过阈值`,
        'medium'
      ));
    }

    // 分析交易金额模式
    const largeAmountTransactions = transactions.filter(t => 
      t.amount >= this.config.filterDefaults.minAmount!
    );
    if (largeAmountTransactions.length > 0) {
      suspicious.push(...this.createSuspiciousTransactions(
        largeAmountTransactions,
        `大额交易：${counterpart}存在单笔金额≥${(this.config.filterDefaults.minAmount! / 10000).toFixed(0)}万元的交易`,
        'medium'
      ));
    }

    // 分析新成立对手
    const newCounterpartTransactions = transactions.filter(t => 
      t.counterpartEstablishedYear && 
      (new Date().getFullYear() - t.counterpartEstablishedYear) <= this.config.filterDefaults.maxCounterpartAge!
    );
    if (newCounterpartTransactions.length > 0) {
      suspicious.push(...this.createSuspiciousTransactions(
        newCounterpartTransactions,
        `新成立对手：${counterpart}成立时间≤${this.config.filterDefaults.maxCounterpartAge}年`,
        'high'
      ));
    }

    // 分析无物流记录
    const noLogisticsTransactions = transactions.filter(t => 
      t.deliveryStatus === 'none'
    );
    if (noLogisticsTransactions.length > 0) {
      suspicious.push(...this.createSuspiciousTransactions(
        noLogisticsTransactions,
        `无物流记录：${counterpart}的交易缺乏物流支撑`,
        'high'
      ));
    }

    // 分析虚拟地址
    const virtualAddressTransactions = transactions.filter(t => 
      t.counterpartAddress && this.isVirtualAddress(t.counterpartAddress)
    );
    if (virtualAddressTransactions.length > 0) {
      suspicious.push(...this.createSuspiciousTransactions(
        virtualAddressTransactions,
        `虚拟地址：${counterpart}地址信息可疑`,
        'high'
      ));
    }

    return suspicious;
  }

  /**
   * 识别闭环关联交易
   */
  private identifyCircularTransactions(transactions: TransactionRecord[]): SuspiciousTransaction[] {
    const suspicious: SuspiciousTransaction[] = [];
    
    // 按金额和时间分组寻找可能的闭环交易
    const amountGroups = this.groupByAmountRange(transactions);
    
    for (const [amountRange, groupTransactions] of Object.entries(amountGroups)) {
      if (groupTransactions && groupTransactions.length >= 3) {
        // 检查是否存在相同金额、相近时间的销售和采购交易
        const circularCandidates = this.findCircularTransactions(groupTransactions);
        
        if (circularCandidates.length > 0) {
          suspicious.push(...this.createSuspiciousTransactions(
            circularCandidates,
            `闭环关联交易：发现金额相近、时间相近的买卖对敲交易`,
            'high'
          ));
        }
      }
    }

    return suspicious;
  }

  /**
   * 识别异常时间模式
   */
  private identifyTimePatternAnomalies(transactions: TransactionRecord[]): SuspiciousTransaction[] {
    const suspicious: SuspiciousTransaction[] = [];
    
    // 分析节假日、深夜等异常时间的交易
    const oddTimeTransactions = transactions.filter(t => this.isOddTimeTransaction(t));
    
    if (oddTimeTransactions.length > 0) {
      suspicious.push(...this.createSuspiciousTransactions(
        oddTimeTransactions,
        '异常时间交易：交易发生在非正常工作时间',
        'medium'
      ));
    }

    // 分析月底、季末的集中交易
    const periodEndTransactions = this.findPeriodEndConcentration(transactions);
    
    if (periodEndTransactions.length > 0) {
      suspicious.push(...this.createSuspiciousTransactions(
        periodEndTransactions,
        '期末集中交易：月底、季末交易量异常集中',
        'medium'
      ));
    }

    return suspicious;
  }

  /**
   * 计算月交易频率
   */
  private calculateMonthlyFrequency(transactions: TransactionRecord[]): number {
    if (transactions.length === 0) return 0;

    const dates = transactions.map(t => new Date(t.transactionDate));
    const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
    
    const monthsDiff = (maxDate.getFullYear() - minDate.getFullYear()) * 12 + 
                      (maxDate.getMonth() - minDate.getMonth()) + 1;
    
    return transactions.length / monthsDiff;
  }

  /**
   * 判断是否为高频交易
   */
  private isHighFrequencyTransaction(transaction: TransactionRecord, allTransactions: TransactionRecord[]): boolean {
    const sameDayTransactions = allTransactions.filter(t => 
      t.transactionDate === transaction.transactionDate && 
      t.clientSupplier === transaction.clientSupplier
    );
    return sameDayTransactions.length > 3;
  }

  /**
   * 按金额范围分组
   */
  private groupByAmountRange(transactions: TransactionRecord[]): Record<string, TransactionRecord[]> {
    return transactions.reduce((groups, transaction) => {
      const amountRange = this.getAmountRange(transaction.amount);
      if (!groups[amountRange]) {
        groups[amountRange] = [];
      }
      groups[amountRange].push(transaction);
      return groups;
    }, {} as Record<string, TransactionRecord[]>);
  }

  /**
   * 获取金额范围
   */
  private getAmountRange(amount: number): string {
    if (amount < 1000000) return '0-100万';
    if (amount < 5000000) return '100-500万';
    if (amount < 10000000) return '500-1000万';
    if (amount < 50000000) return '1000-5000万';
    return '5000万+';
  }

  /**
   * 寻找闭环交易
   */
  private findCircularTransactions(transactions: TransactionRecord[]): TransactionRecord[] {
    const circular: TransactionRecord[] = [];
    const sales = transactions.filter(t => t.type === 'sale');
    const purchases = transactions.filter(t => t.type === 'purchase');
    
    for (const sale of sales) {
      for (const purchase of purchases) {
        const amountDiff = Math.abs(sale.amount - purchase.amount) / Math.max(sale.amount, purchase.amount);
        const daysDiff = Math.abs(new Date(sale.transactionDate).getTime() - 
                                  new Date(purchase.transactionDate).getTime()) / (1000 * 60 * 60 * 24);
        
        if (amountDiff < 0.05 && daysDiff <= 30) {
          circular.push(sale, purchase);
        }
      }
    }
    
    return circular;
  }

  /**
   * 判断是否为异常时间交易
   */
  private isOddTimeTransaction(transaction: TransactionRecord): boolean {
    const date = new Date(transaction.transactionDate);
    const hour = date.getHours();
    const day = date.getDay();
    
    // 工作时间外（22:00-6:00）或周末的交易
    return hour < 6 || hour > 22 || day === 0 || day === 6;
  }

  /**
   * 寻找期末集中交易
   */
  private findPeriodEndConcentration(transactions: TransactionRecord[]): TransactionRecord[] {
    const concentration: TransactionRecord[] = [];
    
    transactions.forEach(transaction => {
      const date = new Date(transaction.transactionDate);
      const dayOfMonth = date.getDate();
      
      // 月底最后3天或季末最后10天的交易
      const isMonthEnd = dayOfMonth >= 28;
      const isQuarterEnd = [3, 6, 9, 12].includes(date.getMonth()) && dayOfMonth >= 20;
      
      if (isMonthEnd || isQuarterEnd) {
        concentration.push(transaction);
      }
    });
    
    return concentration;
  }

  /**
   * 判断是否为虚拟地址
   */
  private isVirtualAddress(address: string): boolean {
    const suspiciousPatterns = [
      /虚拟|挂靠|代收|转寄/,
      /^\d+$/, // 纯数字
      /^[A-Za-z0-9]{10,}$/, // 长字符串
      /临时|待定|不详/
    ];
    
    return suspiciousPatterns.some(pattern => pattern.test(address));
  }

  /**
   * 创建可疑交易记录
   */
  private createSuspiciousTransactions(
    transactions: TransactionRecord[], 
    reason: string, 
    riskLevel: 'high' | 'medium' | 'low'
  ): SuspiciousTransaction[] {
    return transactions.map(transaction => ({
      ...transaction,
      suspiciousReason: [reason],
      riskLevel,
      anomalyScore: this.calculateAnomalyScore(transaction, riskLevel),
      relatedTransactions: []
    }));
  }

  /**
   * 计算异常评分
   */
  private calculateAnomalyScore(transaction: TransactionRecord, riskLevel: 'high' | 'medium' | 'low'): number {
    const baseScores = { high: 80, medium: 60, low: 40 };
    let score = baseScores[riskLevel];
    
    // 根据金额调整评分
    if (transaction.amount > 50000000) score += 10;
    else if (transaction.amount > 10000000) score += 5;
    
    return Math.min(100, score);
  }

  /**
   * 生成交易筛选报告
   */
  generateFilterReport(transactions: TransactionRecord[], criteria: FilterCriteria): {
    filteredTransactions: TransactionRecord[];
    suspiciousTransactions: SuspiciousTransaction[];
    summary: string;
    statistics: {
      totalTransactions: number;
      filteredCount: number;
      suspiciousCount: number;
      highRiskCount: number;
      totalAmount: number;
      suspiciousAmount: number;
    };
  } {
    const filteredTransactions = this.filterTransactions(transactions, criteria);
    const suspiciousTransactions = this.identifySuspiciousTradeActivities(filteredTransactions);
    
    const statistics = {
      totalTransactions: transactions.length,
      filteredCount: filteredTransactions.length,
      suspiciousCount: suspiciousTransactions.length,
      highRiskCount: suspiciousTransactions.filter(t => t.riskLevel === 'high').length,
      totalAmount: filteredTransactions.reduce((sum, t) => sum + t.amount, 0),
      suspiciousAmount: suspiciousTransactions.reduce((sum, t) => sum + t.amount, 0)
    };
    
    const summary = `根据筛选条件，从${statistics.totalTransactions}笔交易中筛选出${statistics.filteredCount}笔，识别${statistics.suspiciousCount}笔疑似异常交易，其中高风险${statistics.highRiskCount}笔，涉及金额${(statistics.suspiciousAmount / 10000).toFixed(0)}万元。`;
    
    return {
      filteredTransactions,
      suspiciousTransactions,
      summary,
      statistics
    };
  }
}