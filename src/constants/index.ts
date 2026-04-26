import { IndustryBenchmark, AuditConfig } from '@/types';

// 国内大宗商品贸易行业基准数据
export const COMMODITY_TRADE_BENCHMARK: IndustryBenchmark = {
  industry: 'commodity_trading',
  grossMarginRange: {
    min: 0.05, // 5%
    max: 0.08  // 8%
  },
  inventoryTurnover: 12, // 年周转次数
  receivablesTurnover: 8, // 年周转次数
  debtToEquityRatio: 2.5, // 资产负债率
  currentRatio: 1.2 // 流动比率
};

// 默认审计配置
export const DEFAULT_AUDIT_CONFIG: AuditConfig = {
  riskThresholds: {
    cashFlowRatio: 0.1, // 现金流比率低于10%为风险
    receivablesRatio: 0.3, // 应收账款占总资产超过30%为风险
    inventoryRatio: 0.25, // 存货占总资产超过25%为风险
    grossMarginDeviation: 0.02 // 毛利率偏离行业基准超过2%为风险
  },
  filterDefaults: {
    minAmount: 5000000, // 500万元
    minFrequency: 10, // 10次/月
    maxCounterpartAge: 1, // 1年
    transactionType: ['sale', 'purchase']
  },
  industryBenchmark: COMMODITY_TRADE_BENCHMARK
};

// 风险等级颜色映射
export const RISK_LEVEL_COLORS = {
  high: '#ef4444', // red
  medium: '#f59e0b', // amber
  low: '#10b981' // emerald
};

// 风险等级标签
export const RISK_LEVEL_LABELS = {
  high: '高风险',
  medium: '中风险',
  low: '低风险'
};

// 交易类型标签
export const TRANSACTION_TYPE_LABELS = {
  sale: '销售',
  purchase: '采购'
};

// 付款状态标签
export const PAYMENT_STATUS_LABELS = {
  paid: '已付款',
  unpaid: '未付款',
  partial: '部分付款'
};

// 物流状态标签
export const DELIVERY_STATUS_LABELS = {
  delivered: '已交付',
  pending: '待交付',
  none: '无物流记录'
};

// 专项清单类型标签
export const SPECIAL_LIST_TYPE_LABELS = {
  tradeBusiness: '疑似贸易业务清单',
  netRevenue: '净额法收入问题清单',
  salesExpense: '销售费用问题清单'
};

// CSV文件列名映射
export const CSV_COLUMN_MAPPING = {
  // 交易明细文件
  '客户/供应商': 'clientSupplier',
  '金额': 'amount',
  '交易时间': 'transactionDate',
  '交易类型': 'type',
  '商品类别': 'category',
  '付款状态': 'paymentStatus',
  '合同编号': 'contractId',
  '物流状态': 'deliveryStatus',
  '对手成立年份': 'counterpartEstablishedYear',
  '对手地址': 'counterpartAddress',
  
  // 财务数据文件
  '经营现金流': 'operatingCashFlow',
  '投资现金流': 'investingCashFlow',
  '融资现金流': 'financingCashFlow',
  '应收账款': 'accountsReceivable',
  '存货': 'inventory',
  '营业收入': 'revenue',
  '营业成本': 'cost',
  '总资产': 'totalAssets',
  '总负债': 'totalLiabilities',
  '所有者权益': 'equity'
};

// 审计报告模板
export const AUDIT_REPORT_TEMPLATE = {
  sections: [
    '执行摘要',
    '风险分析',
    '异常交易识别',
    '专项审计清单',
    '审计建议',
    '附件'
  ],
  pageBreaks: [3, 8, 13, 16, 18, 20]
};

// 导出文件格式
export const EXPORT_FORMATS = {
  csv: 'CSV格式',
  excel: 'Excel格式',
  pdf: 'PDF格式'
};

// 错误消息
export const ERROR_MESSAGES = {
  fileUpload: '文件上传失败',
  dataParsing: '数据解析失败',
  validation: '数据验证失败',
  network: '网络连接错误',
  unknown: '未知错误'
};

// 成功消息
export const SUCCESS_MESSAGES = {
  fileUploaded: '文件上传成功',
  dataAnalyzed: '数据分析完成',
  reportGenerated: '审计报告生成成功',
  dataExported: '数据导出成功'
};

// 正则表达式验证
export const VALIDATION_RULES = {
  amount: /^\d+(\.\d{1,2})?$/,
  date: /^\d{4}-\d{2}-\d{2}$/,
  phone: /^1[3-9]\d{9}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
};

// 时间格式
export const DATE_FORMATS = {
  display: 'YYYY-MM-DD',
  storage: 'YYYY-MM-DD',
  report: 'YYYY年MM月DD日'
};