import { TransactionRecord, SpecialListItem, SpecialListDetail, JournalEntry } from '@/types';
import { DEFAULT_AUDIT_CONFIG } from '@/constants';

/**
 * 专项清单生成器
 * 生成疑似贸易业务清单、净额法收入问题清单、销售费用问题清单
 */
export class SpecialListGenerator {
  private config = DEFAULT_AUDIT_CONFIG;

  /**
   * 生成所有专项清单
   */
  generateAllSpecialLists(
    transactions: TransactionRecord[]
  ): {
    tradeBusinessList: SpecialListItem;
    netRevenueList: SpecialListItem;
    salesExpenseList: SpecialListItem;
    summary: string;
  } {
    const tradeBusinessList = this.generateTradeBusinessList(transactions);
    const netRevenueList = this.generateNetRevenueList(transactions);
    const salesExpenseList = this.generateSalesExpenseList(transactions);

    const summary = this.generateSpecialListSummary([
      tradeBusinessList,
      netRevenueList,
      salesExpenseList
    ]);

    return {
      tradeBusinessList,
      netRevenueList,
      salesExpenseList,
      summary
    };
  }

  /**
   * 生成疑似贸易业务清单
   */
  generateTradeBusinessList(transactions: TransactionRecord[]): SpecialListItem {
    const suspiciousTradeDetails: SpecialListDetail[] = [];
    
    // 识别无物流记录的交易
    const noLogisticsTransactions = transactions.filter(t => 
      t.deliveryStatus === 'none' && t.type === 'sale'
    );
    
    noLogisticsTransactions.forEach(transaction => {
      suspiciousTradeDetails.push({
        transactionId: transaction.id,
        issue: `销售交易无物流记录：${transaction.clientSupplier}的${transaction.category}销售缺乏物流支撑`,
        amount: transaction.amount,
        evidence: [
          `交易时间：${transaction.transactionDate}`,
          `交易金额：${(transaction.amount / 10000).toFixed(0)}万元`,
          `物流状态：${transaction.deliveryStatus}`,
          `合同编号：${transaction.contractId || '无'}`
        ],
        recommendation: '核实交易真实性，补充物流单据或其他履约证明'
      });
    });

    // 识别虚拟地址对手的交易
    const virtualAddressTransactions = transactions.filter(t => 
      t.counterpartAddress && this.isVirtualAddress(t.counterpartAddress)
    );

    virtualAddressTransactions.forEach(transaction => {
      suspiciousTradeDetails.push({
        transactionId: transaction.id,
        issue: `交易对手地址异常：${transaction.clientSupplier}地址${transaction.counterpartAddress}疑似虚拟地址`,
        amount: transaction.amount,
        evidence: [
          `对手地址：${transaction.counterpartAddress}`,
          `交易金额：${(transaction.amount / 10000).toFixed(0)}万元`,
          `成立年份：${transaction.counterpartEstablishedYear || '未知'}`
        ],
        recommendation: '实地核实对手地址，查询企业工商信息'
      });
    });

    // 识别新成立大额对手交易
    const newCounterpartTransactions = transactions.filter(t => 
      t.counterpartEstablishedYear && 
      (new Date().getFullYear() - t.counterpartEstablishedYear) <= 1 &&
      t.amount >= 10000000 // 1000万以上
    );

    newCounterpartTransactions.forEach(transaction => {
      suspiciousTradeDetails.push({
        transactionId: transaction.id,
        issue: `新成立对手大额交易：${transaction.clientSupplier}成立${new Date().getFullYear() - transaction.counterpartEstablishedYear!}年，首次交易金额${(transaction.amount / 10000).toFixed(0)}万元`,
        amount: transaction.amount,
        evidence: [
          `对手成立年份：${transaction.counterpartEstablishedYear}`,
          `交易金额：${transaction.amount / 10000}万元`,
          `交易类型：${transaction.type === 'sale' ? '销售' : '采购'}`
        ],
        recommendation: '核实对手经营实质，评估履约能力和商业合理性'
      });
    });

    // 识别往返交易
    const roundTripPairs = this.identifyRoundTripPairs(transactions);
    roundTripPairs.forEach(pair => {
      suspiciousTradeDetails.push({
        transactionId: pair.sale.id,
        issue: `往返交易嫌疑：与${pair.sale.clientSupplier}在短期内发生金额相近的买卖交易`,
        amount: Math.min(pair.sale.amount, pair.purchase.amount),
        evidence: [
          `销售时间：${pair.sale.transactionDate}，金额：${pair.sale.amount / 10000}万元`,
          `采购时间：${pair.purchase.transactionDate}，金额：${pair.purchase.amount / 10000}万元`,
          `时间间隔：${this.calculateDaysDifference(pair.sale.transactionDate, pair.purchase.transactionDate)}天`
        ],
        recommendation: '核实交易背景，检查是否存在虚构交易或对敲行为'
      });
    });

    // 计算风险评级
    const totalAmount = suspiciousTradeDetails.reduce((sum, detail) => sum + detail.amount, 0);
    const riskRating = this.calculateRiskRating(suspiciousTradeDetails, totalAmount);

    return {
      id: `trade_business_${Date.now()}`,
      type: 'tradeBusiness',
      title: '疑似贸易业务清单',
      description: '识别无物流记录、虚拟地址对手、新成立大额对手等疑似虚构贸易业务',
      items: suspiciousTradeDetails,
      totalAmount,
      riskRating
    };
  }

  /**
   * 生成净额法收入问题清单
   */
  generateNetRevenueList(transactions: TransactionRecord[]): SpecialListItem {
    const netRevenueIssues: SpecialListDetail[] = [];

    // 识别代理业务错用总额法
    const potentialAgencyTransactions = this.identifyPotentialAgencyTransactions(transactions);
    
    potentialAgencyTransactions.forEach(transaction => {
      netRevenueIssues.push({
        transactionId: transaction.id,
        issue: `疑似代理业务错用总额法：${transaction.clientSupplier}的${transaction.category}交易可能为代理业务，但按总额法确认收入`,
        amount: transaction.amount,
        evidence: [
          `交易金额：${(transaction.amount / 10000).toFixed(0)}万元`,
          `商品类别：${transaction.category}`,
          `毛利测算：${transaction.amount * 0.02 / 10000}万元（约2%）`,
          `付款状态：${transaction.paymentStatus}`
        ],
        recommendation: '核实业务实质，如为代理业务应按净额法确认收入'
      });
    });

    // 识别异常低毛利交易
    const lowMarginTransactions = this.identifyLowMarginTransactions(transactions);
    
    lowMarginTransactions.forEach(transaction => {
      netRevenueIssues.push({
        transactionId: transaction.id,
        issue: `异常低毛利交易：${transaction.category}销售毛利率异常偏低，可能存在收入确认问题`,
        amount: transaction.amount * 0.95, // 假设应按净额法确认
        evidence: [
          `交易金额：${(transaction.amount / 10000).toFixed(0)}万元`,
          `估算毛利率：${this.estimateMargin(transaction.category) * 100}%`,
          `行业基准毛利率：5%-8%`,
          `可能影响金额：${(transaction.amount * 0.05 / 10000).toFixed(0)}万元`
        ],
        recommendation: '重新评估业务实质，调整收入确认方法'
      });
    });

    // 识别账期异常长的交易
    const longCreditTransactions = transactions.filter(t => 
      t.type === 'sale' && 
      t.paymentStatus === 'unpaid' &&
      this.isLongCreditTransaction(t)
    );

    longCreditTransactions.forEach(transaction => {
      netRevenueIssues.push({
        transactionId: transaction.id,
        issue: `长账期销售：${transaction.clientSupplier}销售回款账期异常，可能存在收入确认时点问题`,
        amount: transaction.amount,
        evidence: [
          `交易时间：${transaction.transactionDate}`,
          `当前状态：${transaction.paymentStatus}`,
          `账期估算：${this.calculateCreditDays(transaction)}天`,
          `合同编号：${transaction.contractId || '无'}`
        ],
        recommendation: '核实收入确认条件，评估坏账准备计提充分性'
      });
    });

    // 计算风险评级
    const totalAmount = netRevenueIssues.reduce((sum, detail) => sum + detail.amount, 0);
    const riskRating = this.calculateRiskRating(netRevenueIssues, totalAmount);

    return {
      id: `net_revenue_${Date.now()}`,
      type: 'netRevenue',
      title: '净额法收入问题清单',
      description: '识别代理业务错用总额法、异常低毛利交易、长账期销售等收入确认问题',
      items: netRevenueIssues,
      totalAmount,
      riskRating
    };
  }

  /**
   * 生成销售费用问题清单
   */
  generateSalesExpenseList(transactions: TransactionRecord[]): SpecialListItem {
    const salesExpenseIssues: SpecialListDetail[] = [];

    // 识别无明细的高额销售费用（通过采购交易模式推断）
    const highExpenseTransactions = transactions.filter(t => 
      t.type === 'purchase' &&
      t.category.includes('费用') || 
      t.category.includes('佣金') ||
      t.category.includes('服务费')
    ).filter(t => t.amount >= 1000000); // 100万以上

    highExpenseTransactions.forEach(transaction => {
      salesExpenseIssues.push({
        transactionId: transaction.id,
        issue: `高额${transaction.category}：${transaction.clientSupplier}支出${(transaction.amount / 10000).toFixed(0)}万元，缺乏费用明细`,
        amount: transaction.amount,
        evidence: [
          `交易时间：${transaction.transactionDate}`,
          `交易金额：${(transaction.amount / 10000).toFixed(0)}万元`,
          `费用类型：${transaction.category}`,
          `付款状态：${transaction.paymentStatus}`
        ],
        recommendation: '索取费用明细和 supporting documents，核实费用合理性'
      });
    });

    // 识别异常时间费用支出
    const oddTimeExpenseTransactions = transactions.filter(t => 
      t.type === 'purchase' &&
      (t.category.includes('费用') || t.category.includes('佣金')) &&
      this.isOddTimeTransaction(t)
    );

    oddTimeExpenseTransactions.forEach(transaction => {
      salesExpenseIssues.push({
        transactionId: transaction.id,
        issue: `异常时间费用支出：${transaction.category}支出发生在非正常工作时间${transaction.transactionDate}`,
        amount: transaction.amount,
        evidence: [
          `支出时间：${transaction.transactionDate}`,
          `支出金额：${(transaction.amount / 10000).toFixed(0)}万元`,
          `收款方：${transaction.clientSupplier}`,
          `付款状态：${transaction.paymentStatus}`
        ],
        recommendation: '核实费用发生的真实性和商业合理性'
      });
    });

    // 识别关联方费用支出（通过名称模式识别）
    const relatedPartyExpenses = this.identifyRelatedPartyExpenses(transactions);
    
    relatedPartyExpenses.forEach(transaction => {
      salesExpenseIssues.push({
        transactionId: transaction.id,
        issue: `疑似关联方费用支出：${transaction.clientSupplier}名称存在关联特征，可能为关联交易`,
        amount: transaction.amount,
        evidence: [
          `交易对手：${transaction.clientSupplier}`,
          `支出金额：${(transaction.amount / 10000).toFixed(0)}万元`,
          `费用类型：${transaction.category}`,
          `交易时间：${transaction.transactionDate}`
        ],
        recommendation: '核实关联关系，评估定价公允性'
      });
    });

    // 计算风险评级
    const totalAmount = salesExpenseIssues.reduce((sum, detail) => sum + detail.amount, 0);
    const riskRating = this.calculateRiskRating(salesExpenseIssues, totalAmount);

    return {
      id: `sales_expense_${Date.now()}`,
      type: 'salesExpense',
      title: '销售费用问题清单',
      description: '识别无明细高额支出、异常时间费用、关联方费用等销售费用问题',
      items: salesExpenseIssues,
      totalAmount,
      riskRating
    };
  }

  /**
   * 判断是否为虚拟地址
   */
  private isVirtualAddress(address: string): boolean {
    const suspiciousPatterns = [
      /虚拟|挂靠|代收|转寄/,
      /^\d+$/, // 纯数字
      /^[A-Za-z0-9]{10,}$/, // 长字符串
      /临时|待定|不详/,
      /邮箱|QQ|微信/,
      /自贸区|保税区.{0,10}$/ // 自贸区地址过于简短
    ];
    
    return suspiciousPatterns.some(pattern => pattern.test(address));
  }

  /**
   * 识别往返交易对
   */
  private identifyRoundTripPairs(transactions: TransactionRecord[]): Array<{
    sale: TransactionRecord;
    purchase: TransactionRecord;
  }> {
    const pairs: Array<{ sale: TransactionRecord; purchase: TransactionRecord }> = [];
    const counterpartGroups = this.groupByCounterpart(transactions);

    for (const [counterpart, counterTransactions] of Object.entries(counterpartGroups)) {
      const sales = counterTransactions.filter(t => t.type === 'sale');
      const purchases = counterTransactions.filter(t => t.type === 'purchase');

      for (const sale of sales) {
        for (const purchase of purchases) {
          const daysDiff = this.calculateDaysDifference(sale.transactionDate, purchase.transactionDate);
          const amountRatio = Math.min(sale.amount, purchase.amount) / Math.max(sale.amount, purchase.amount);

          if (daysDiff <= 30 && amountRatio >= 0.95) {
            pairs.push({ sale, purchase });
          }
        }
      }
    }

    return pairs;
  }

  /**
   * 识别潜在代理交易
   */
  private identifyPotentialAgencyTransactions(transactions: TransactionRecord[]): TransactionRecord[] {
    return transactions.filter(t => {
      if (t.type !== 'sale') return false;
      
      // 基于商品类别判断可能的代理业务
      const agencyCategories = ['代理', '经销', '代销', '分销'];
      const isAgencyCategory = agencyCategories.some(cat => 
        t.category.includes(cat)
      );
      
      // 基于毛利率判断（低毛利可能是代理）
      const estimatedMargin = this.estimateMargin(t.category);
      const isLowMargin = estimatedMargin < 0.03; // 3%以下
      
      return isAgencyCategory || isLowMargin;
    });
  }

  /**
   * 识别异常低毛利交易
   */
  private identifyLowMarginTransactions(transactions: TransactionRecord[]): TransactionRecord[] {
    return transactions.filter(t => {
      if (t.type !== 'sale') return false;
      return this.estimateMargin(t.category) < 0.02; // 2%以下
    });
  }

  /**
   * 判断是否为长账期交易
   */
  private isLongCreditTransaction(transaction: TransactionRecord): boolean {
    const transactionDate = new Date(transaction.transactionDate);
    const currentDate = new Date();
    const daysDiff = (currentDate.getTime() - transactionDate.getTime()) / (1000 * 60 * 60 * 24);
    
    return daysDiff > 90; // 超过90天
  }

  /**
   * 计算账期天数
   */
  private calculateCreditDays(transaction: TransactionRecord): number {
    const transactionDate = new Date(transaction.transactionDate);
    const currentDate = new Date();
    return Math.floor((currentDate.getTime() - transactionDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  /**
   * 判断是否为异常时间交易
   */
  private isOddTimeTransaction(transaction: TransactionRecord): boolean {
    const date = new Date(transaction.transactionDate);
    const hour = date.getHours();
    const day = date.getDay();
    
    return hour < 6 || hour > 22 || day === 0 || day === 6;
  }

  /**
   * 识别关联方费用支出
   */
  private identifyRelatedPartyExpenses(transactions: TransactionRecord[]): TransactionRecord[] {
    return transactions.filter(t => {
      if (t.type !== 'purchase') return false;
      if (!t.category.includes('费用') && !t.category.includes('佣金')) return false;
      
      // 通过名称模式识别可能的关联方
      const relatedPatterns = [
        /投资|控股|集团|母公司|子公司/,
        /科技|实业|发展|建设/,
        /有限公司.*分公司/,
        /同一地区.*同一行业/
      ];
      
      return relatedPatterns.some(pattern => pattern.test(t.clientSupplier));
    });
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
   * 估算毛利率
   */
  private estimateMargin(category: string): number {
    // 简化的毛利率估算，实际应用中应该基于历史数据
    const marginMap: Record<string, number> = {
      '金属': 0.06,
      '化工': 0.07,
      '能源': 0.05,
      '农产品': 0.08,
      '代理': 0.02,
      '经销': 0.03,
      '代销': 0.01
    };
    
    for (const [key, margin] of Object.entries(marginMap)) {
      if (category.includes(key)) {
        return margin;
      }
    }
    
    return 0.05; // 默认5%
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
   * 计算风险评级
   */
  private calculateRiskRating(items: SpecialListDetail[], totalAmount: number): 'high' | 'medium' | 'low' {
    if (items.length >= 10 || totalAmount >= 50000000) return 'high';
    if (items.length >= 5 || totalAmount >= 20000000) return 'medium';
    return 'low';
  }

  /**
   * 生成专项清单摘要
   */
  private generateSpecialListSummary(lists: SpecialListItem[]): string {
    const totalItems = lists.reduce((sum, list) => sum + list.items.length, 0);
    const totalAmount = lists.reduce((sum, list) => sum + list.totalAmount, 0);
    const highRiskLists = lists.filter(list => list.riskRating === 'high').length;
    
    return `专项审计清单生成完成：共识别${totalItems}项问题，涉及金额${(totalAmount / 10000).toFixed(0)}万元。其中高风险清单${highRiskLists}项，需要重点关注。`;
  }

  /**
   * 生成审计调整分录
   */
  generateAuditAdjustments(lists: SpecialListItem[]): JournalEntry[] {
    const adjustments: JournalEntry[] = [];
    
    lists.forEach(list => {
      list.items.forEach(item => {
        if (item.issue.includes('净额法') || item.issue.includes('代理业务')) {
          // 生成收入调整分录
          adjustments.push({
            id: `adj_${item.transactionId}`,
            date: new Date().toISOString().split('T')[0],
            description: `调整${item.issue.split('：')[0]}`,
            debitAccount: '主营业务收入',
            creditAccount: '应收账款',
            amount: item.amount * 0.05, // 假设调整5%
            type: 'correction',
            reference: item.transactionId
          });
        }
        
        if (item.issue.includes('关联方') || item.issue.includes('费用')) {
          // 生成费用调整分录
          adjustments.push({
            id: `adj_${item.transactionId}`,
            date: new Date().toISOString().split('T')[0],
            description: `调整${item.issue.split('：')[0]}`,
            debitAccount: '销售费用',
            creditAccount: '其他应付款',
            amount: item.amount * 0.1, // 假设调整10%
            type: 'correction',
            reference: item.transactionId
          });
        }
      });
    });
    
    return adjustments;
  }
}