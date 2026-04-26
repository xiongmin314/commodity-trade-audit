// 财务审计核心类型定义

// 交易记录接口
export interface TransactionRecord {
  id: string;
  clientSupplier: string; // 客户/供应商
  amount: number; // 金额
  transactionDate: string; // 交易时间
  type: 'sale' | 'purchase'; // 销售或采购
  category: string; // 商品类别
  paymentStatus: 'paid' | 'unpaid' | 'partial'; // 付款状态
  contractId?: string; // 合同编号
  deliveryStatus?: 'delivered' | 'pending' | 'none'; // 物流状态
  counterpartEstablishedYear?: number; // 对手成立年份
  counterpartAddress?: string; // 对手地址
}

// 财务数据接口
export interface FinancialData {
  cashFlow: {
    operating: number; // 经营现金流
    investing: number; // 投资现金流
    financing: number; // 融资现金流
    netCash: number; // 净现金流
  };
  accountsReceivable: number; // 应收账款
  inventory: number; // 存货
  revenue: number; // 营业收入
  cost: number; // 营业成本
  grossProfit: number; // 毛利润
  grossMargin: number; // 毛利率
  totalAssets: number; // 总资产
  totalLiabilities: number; // 总负债
  equity: number; // 所有者权益
}

// 风险类型
export interface RiskItem {
  id: string;
  type: 'cashFlow' | 'receivables' | 'inventory' | 'profitability' | 'liquidity';
  level: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  currentValue: number;
  threshold: number;
  impact: string;
  suggestions: string[];
}

// 筛选参数接口
export interface FilterCriteria {
  minAmount?: number; // 单笔交易≥万元
  maxAmount?: number;
  minFrequency?: number; // 交易频率≥次/月
  maxCounterpartAge?: number; // 对手成立≤年
  transactionType?: ('sale' | 'purchase')[];
  dateRange?: {
    start: string;
    end: string;
  };
  clients?: string[];
  categories?: string[];
}

// 疑似交易项目
export interface SuspiciousTransaction extends TransactionRecord {
  suspiciousReason: string[];
  riskLevel: 'high' | 'medium' | 'low';
  anomalyScore: number;
  relatedTransactions: string[]; // 关联交易ID
}

// 专项清单项目
export interface SpecialListItem {
  id: string;
  type: 'tradeBusiness' | 'netRevenue' | 'salesExpense';
  title: string;
  description: string;
  items: SpecialListDetail[];
  totalAmount: number;
  riskRating: 'high' | 'medium' | 'low';
}

export interface SpecialListDetail {
  transactionId: string;
  issue: string;
  amount: number;
  evidence: string[];
  recommendation: string;
}

// 审计报告
export interface AuditReport {
  id: string;
  reportDate: string;
  auditPeriod: string;
  companyName: string;
  executiveSummary: {
    totalIssues: number;
    highRiskIssues: number;
    totalImpactAmount: number;
    overallRiskRating: 'high' | 'medium' | 'low';
  };
  riskAnalysis: RiskItem[];
  suspiciousTransactions: SuspiciousTransaction[];
  specialLists: SpecialListItem[];
  recommendations: string[];
  annexes: {
    auditWorkingPapers: string;
    evidenceFiles: string[];
    correctedJournalEntries: JournalEntry[];
  };
}

// 会计分录
export interface JournalEntry {
  id: string;
  date: string;
  description: string;
  debitAccount: string;
  creditAccount: string;
  amount: number;
  type: 'correction' | 'adjustment';
  reference: string;
}

// 行业基准
export interface IndustryBenchmark {
  industry: 'commodity_trading' | 'manufacturing' | 'service';
  grossMarginRange: {
    min: number;
    max: number;
  };
  inventoryTurnover: number;
  receivablesTurnover: number;
  debtToEquityRatio: number;
  currentRatio: number;
}

// 审计配置
export interface AuditConfig {
  riskThresholds: {
    cashFlowRatio: number;
    receivablesRatio: number;
    inventoryRatio: number;
    grossMarginDeviation: number;
  };
  filterDefaults: FilterCriteria;
  industryBenchmark: IndustryBenchmark;
}

// API 响应类型
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// 上传文件状态
export interface FileUpload {
  id: string;
  name: string;
  size: number;
  type: string;
  status: 'uploading' | 'completed' | 'error';
  progress: number;
  data?: TransactionRecord[] | FinancialData;
  error?: string;
}