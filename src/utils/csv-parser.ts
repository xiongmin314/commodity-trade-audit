import { TransactionRecord, FinancialData, FileUpload } from '@/types';
import { CSV_COLUMN_MAPPING } from '@/constants';

/**
 * CSV文件解析器
 * 处理CSV格式的数据输入和输出
 */
export class CSVParser {
  /**
   * 解析交易明细CSV文件
   */
  parseTransactionCSV(csvContent: string): TransactionRecord[] {
    const lines = csvContent.split('\n').filter(line => line.trim());
    if (lines.length < 2) {
      throw new Error('CSV文件内容不完整');
    }

    const headers = this.parseCSVLine(lines[0]);
    const transactions: TransactionRecord[] = [];

    for (let i = 1; i < lines.length; i++) {
      try {
        const values = this.parseCSVLine(lines[i]);
        const transaction = this.mapToTransactionRecord(headers, values, i);
        if (transaction) {
          transactions.push(transaction);
        }
      } catch (error) {
        console.warn(`解析第${i + 1}行数据失败:`, error);
      }
    }

    return transactions;
  }

  /**
   * 解析财务数据CSV文件
   */
  parseFinancialDataCSV(csvContent: string): FinancialData {
    const lines = csvContent.split('\n').filter(line => line.trim());
    
    if (lines.length === 0) {
      throw new Error('CSV文件为空');
    }

    // 获取标题行
    const headers = this.parseCSVLine(lines[0]);
    
    // 检查是否有数据行
    if (lines.length < 2) {
      throw new Error('CSV文件缺少数据行');
    }

    // 使用第一行数据作为财务数据（最新的财务数据）
    const dataRow = this.parseCSVLine(lines[1]);
    const financialData: Partial<FinancialData> = {};

    headers.forEach((header, index) => {
      const value = dataRow[index]?.trim();
      if (!value) return;

      const mappedKey = CSV_COLUMN_MAPPING[header as keyof typeof CSV_COLUMN_MAPPING];
      if (!mappedKey) return;

      const numValue = parseFloat(value);
      if (isNaN(numValue)) return;

      // 映射到FinancialData结构
      switch (mappedKey) {
        case 'operatingCashFlow':
          if (!financialData.cashFlow) {
            financialData.cashFlow = { operating: 0, investing: 0, financing: 0, netCash: 0 };
          }
          financialData.cashFlow.operating = numValue;
          break;
        case 'investingCashFlow':
          if (!financialData.cashFlow) {
            financialData.cashFlow = { operating: 0, investing: 0, financing: 0, netCash: 0 };
          }
          financialData.cashFlow.investing = numValue;
          break;
        case 'financingCashFlow':
          if (!financialData.cashFlow) {
            financialData.cashFlow = { operating: 0, investing: 0, financing: 0, netCash: 0 };
          }
          financialData.cashFlow.financing = numValue;
          break;
        case 'accountsReceivable':
          financialData.accountsReceivable = numValue;
          break;
        case 'inventory':
          financialData.inventory = numValue;
          break;
        case 'revenue':
          financialData.revenue = numValue;
          break;
        case 'cost':
          financialData.cost = numValue;
          break;
        case 'totalAssets':
          financialData.totalAssets = numValue;
          break;
        case 'totalLiabilities':
          financialData.totalLiabilities = numValue;
          break;
        case 'equity':
          financialData.equity = numValue;
          break;
      }
    });

    // 计算衍生数据
    if (financialData.revenue && financialData.cost) {
      financialData.grossProfit = financialData.revenue - financialData.cost;
      financialData.grossMargin = financialData.grossProfit / financialData.revenue;
    }

    if (financialData.cashFlow) {
      financialData.cashFlow.netCash = 
        financialData.cashFlow.operating +
        (financialData.cashFlow.investing || 0) +
        (financialData.cashFlow.financing || 0);
    }

    // 验证必要字段
    this.validateFinancialData(financialData as FinancialData);

    return financialData as FinancialData;
  }

  /**
   * 导出交易记录为CSV
   */
  exportTransactionsToCSV(transactions: TransactionRecord[]): string {
    const headers = [
      '客户/供应商',
      '金额',
      '交易时间',
      '交易类型',
      '商品类别',
      '付款状态',
      '合同编号',
      '物流状态',
      '对手成立年份',
      '对手地址'
    ];

    const rows = transactions.map(transaction => [
      transaction.clientSupplier,
      transaction.amount.toString(),
      transaction.transactionDate,
      transaction.type === 'sale' ? '销售' : '采购',
      transaction.category,
      this.getPaymentStatusText(transaction.paymentStatus),
      transaction.contractId || '',
      this.getDeliveryStatusText(transaction.deliveryStatus),
      transaction.counterpartEstablishedYear?.toString() || '',
      transaction.counterpartAddress || ''
    ]);

    return this.generateCSVContent('交易明细', headers, rows);
  }

  /**
   * 导出审计报告为CSV
   */
  public exportAuditReportToCSV(reportData: {
    risks: any[];
    suspiciousTransactions: any[];
    specialLists: any[];
  }): string[] {
    const csvFiles: string[] = [];

    // 风险分析CSV
    if (reportData.risks.length > 0) {
      const riskHeaders = ['风险类型', '风险等级', '风险描述', '当前值', '阈值', '影响分析', '改进建议'];
      const riskRows = reportData.risks.map((risk: any) => [
        risk.type,
        risk.level,
        risk.description,
        risk.currentValue.toString(),
        risk.threshold.toString(),
        risk.impact,
        risk.suggestions.join('; ')
      ]);
      csvFiles.push(this.generateCSVContent('风险分析', riskHeaders, riskRows));
    }

    // 疑似交易CSV
    if (reportData.suspiciousTransactions.length > 0) {
      const transactionHeaders = [
        '交易ID', '对手', '交易类型', '金额', '交易时间', '商品类别', 
        '风险等级', '异常原因', '异常评分'
      ];
      const transactionRows = reportData.suspiciousTransactions.map((t: any) => [
        t.id,
        t.clientSupplier,
        t.type === 'sale' ? '销售' : '采购',
        t.amount.toString(),
        t.transactionDate,
        t.category,
        t.riskLevel,
        t.suspiciousReason.join('; '),
        t.anomalyScore.toString()
      ]);
      csvFiles.push(this.generateCSVContent('异常交易', transactionHeaders, transactionRows));
    }

    // 专项清单CSV
    if (reportData.specialLists.length > 0) {
      const listHeaders = ['清单类型', '问题标题', '问题描述', '涉及金额', '风险等级', '证据', '建议'];
      const listRows: string[][] = [];

      reportData.specialLists.forEach((list: any) => {
        list.items.forEach((item: any) => {
          listRows.push([
            list.type,
            list.title,
            item.issue,
            item.amount.toString(),
            list.riskRating,
            item.evidence.join('; '),
            item.recommendation
          ]);
        });
      });

      if (listRows.length > 0) {
        csvFiles.push(this.generateCSVContent('专项清单', listHeaders, listRows));
      }
    }

    return csvFiles;
  }

  /**
   * 验证CSV文件格式
   */
  validateTransactionCSV(csvContent: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    try {
      const lines = csvContent.split('\n').filter(line => line.trim());
      if (lines.length < 2) {
        errors.push('CSV文件行数不足，至少需要标题行和一行数据');
        return { valid: false, errors };
      }

      const headers = this.parseCSVLine(lines[0]);
      const requiredHeaders = ['客户/供应商', '金额', '交易时间', '交易类型'];
      
      for (const requiredHeader of requiredHeaders) {
        if (!headers.includes(requiredHeader)) {
          errors.push(`缺少必要列: ${requiredHeader}`);
        }
      }

      // 检查数据行格式
      for (let i = 1; i < Math.min(lines.length, 6); i++) { // 只检查前5行
        try {
          const values = this.parseCSVLine(lines[i]);
          if (values.length !== headers.length) {
            errors.push(`第${i + 1}行列数不匹配`);
          }

          // 验证金额格式
          const amountIndex = headers.indexOf('金额');
          if (amountIndex >= 0) {
            const amount = parseFloat(values[amountIndex]);
            if (isNaN(amount) || amount < 0) {
              errors.push(`第${i + 1}行金额格式错误`);
            }
          }

          // 验证日期格式
          const dateIndex = headers.indexOf('交易时间');
          if (dateIndex >= 0) {
            const date = new Date(values[dateIndex]);
            if (isNaN(date.getTime())) {
              errors.push(`第${i + 1}行日期格式错误`);
            }
          }

          // 验证交易类型
          const typeIndex = headers.indexOf('交易类型');
          if (typeIndex >= 0) {
            const type = values[typeIndex];
            if (!['销售', '采购', 'sale', 'purchase'].includes(type.toLowerCase())) {
              errors.push(`第${i + 1}行交易类型错误`);
            }
          }
        } catch (error) {
          errors.push(`第${i + 1}行解析失败`);
        }
      }
    } catch (error) {
      errors.push('CSV文件解析失败');
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * 验证财务数据CSV格式
   */
  validateFinancialDataCSV(csvContent: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    try {
      const lines = csvContent.split('\n').filter(line => line.trim());
      if (lines.length < 2) {
        errors.push('财务数据CSV至少需要标题行和一行数据');
        return { valid: false, errors };
      }

      const headers = this.parseCSVLine(lines[0]);
      const requiredFields = [
        '经营现金流', '应收账款', '存货', 
        '营业收入', '营业成本', '总资产', '总负债', '所有者权益'
      ];

      // 检查是否包含所有必要字段
      requiredFields.forEach(field => {
        if (!headers.includes(field)) {
          errors.push(`缺少必要字段: ${field}`);
        }
      });

      // 检查数据行格式
      if (lines.length > 1) {
        for (let i = 1; i < Math.min(lines.length, 2); i++) { // 只检查第一行数据
          try {
            const values = this.parseCSVLine(lines[i]);
            if (values.length !== headers.length) {
              errors.push(`第${i + 1}行列数不匹配`);
            }

            // 验证数值字段
            requiredFields.forEach((field, fieldIndex) => {
              const headerIndex = headers.indexOf(field);
              if (headerIndex >= 0 && values[headerIndex]) {
                const value = parseFloat(values[headerIndex]);
                if (isNaN(value)) {
                  errors.push(`第${i + 1}行"${field}"字段数值格式错误`);
                }
              }
            });
          } catch (error) {
            errors.push(`第${i + 1}行解析失败`);
          }
        }
      }
    } catch (error) {
      errors.push('财务数据CSV解析失败');
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * 解析CSV行
   */
  private parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    result.push(current.trim());
    return result;
  }

  /**
   * 映射到交易记录
   */
  private mapToTransactionRecord(
    headers: string[], 
    values: string[], 
    rowIndex: number
  ): TransactionRecord | null {
    try {
      const record: Partial<TransactionRecord> = {
        id: `txn_${Date.now()}_${rowIndex}`
      };

      headers.forEach((header, index) => {
        const value = values[index]?.trim();
        if (!value) return;

        const mappedField = CSV_COLUMN_MAPPING[header as keyof typeof CSV_COLUMN_MAPPING];
        if (!mappedField) return;

        switch (mappedField) {
          case 'clientSupplier':
            record.clientSupplier = value;
            break;
          case 'amount':
            record.amount = parseFloat(value);
            break;
          case 'transactionDate':
            record.transactionDate = value;
            break;
          case 'type':
            record.type = value.toLowerCase().includes('销') ? 'sale' : 'purchase';
            break;
          case 'category':
            record.category = value;
            break;
          case 'paymentStatus':
            record.paymentStatus = this.parsePaymentStatus(value);
            break;
          case 'contractId':
            record.contractId = value;
            break;
          case 'deliveryStatus':
            record.deliveryStatus = this.parseDeliveryStatus(value);
            break;
          case 'counterpartEstablishedYear':
            record.counterpartEstablishedYear = parseInt(value);
            break;
          case 'counterpartAddress':
            record.counterpartAddress = value;
            break;
        }
      });

      // 验证必要字段
      if (!record.clientSupplier || !record.amount || !record.transactionDate || !record.type) {
        throw new Error('缺少必要字段');
      }

      // 设置默认值
      record.category = record.category || '其他';
      record.paymentStatus = record.paymentStatus || 'unpaid';
      record.deliveryStatus = record.deliveryStatus || 'none';

      return record as TransactionRecord;
    } catch (error) {
      console.warn(`映射第${rowIndex + 1}行数据失败:`, error);
      return null;
    }
  }

  /**
   * 解析付款状态
   */
  private parsePaymentStatus(status: string): 'paid' | 'unpaid' | 'partial' {
    const s = status.toLowerCase();
    if (s.includes('已') || s.includes('paid')) return 'paid';
    if (s.includes('部分') || s.includes('partial')) return 'partial';
    return 'unpaid';
  }

  /**
   * 解析物流状态
   */
  private parseDeliveryStatus(status: string): 'delivered' | 'pending' | 'none' {
    const s = status.toLowerCase();
    if (s.includes('已') || s.includes('delivered')) return 'delivered';
    if (s.includes('待') || s.includes('pending')) return 'pending';
    return 'none';
  }

  /**
   * 获取付款状态文本
   */
  private getPaymentStatusText(status: string): string {
    const statusMap = {
      'paid': '已付款',
      'unpaid': '未付款',
      'partial': '部分付款'
    };
    return statusMap[status as keyof typeof statusMap] || status;
  }

  /**
   * 获取物流状态文本
   */
  private getDeliveryStatusText(status?: string): string {
    const statusMap = {
      'delivered': '已交付',
      'pending': '待交付',
      'none': '无物流记录'
    };
    return statusMap[status as keyof typeof statusMap] || status || '';
  }

  /**
   * 生成CSV内容
   */
  private generateCSVContent(sheetName: string, headers: string[], rows: string[][]): string {
    const content = [
      `#${sheetName}`,
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    return '\ufeff' + content; // 添加BOM以支持中文
  }

  /**
   * 验证财务数据完整性
   */
  private validateFinancialData(data: FinancialData): void {
    const requiredFields = [
      'cashFlow', 'accountsReceivable', 'inventory', 
      'revenue', 'cost', 'totalAssets', 'totalLiabilities', 'equity'
    ];

    for (const field of requiredFields) {
      if (!(field in data) || data[field as keyof FinancialData] === undefined) {
        throw new Error(`缺少必要字段: ${field}`);
      }
    }

    // 验证资产平衡
    if (data.totalAssets !== data.totalLiabilities + data.equity) {
      console.warn('资产平衡公式不匹配: 总资产 ≠ 总负债 + 所有者权益');
    }
  }
}

/**
 * CSV文件上传处理器
 */
export class CSVFileHandler {
  private parser = new CSVParser();

  /**
   * 处理交易文件上传
   */
  async handleTransactionFileUpload(file: File): Promise<FileUpload> {
    const uploadId = `upload_${Date.now()}`;
    
    try {
      const content = await this.readFileAsText(file);
      
      // 验证文件格式
      const validation = this.parser.validateTransactionCSV(content);
      if (!validation.valid) {
        return {
          id: uploadId,
          name: file.name,
          size: file.size,
          type: file.type,
          status: 'error',
          progress: 100,
          data: undefined,
          error: validation.errors.join('; ')
        };
      }

      // 解析数据
      const transactions = this.parser.parseTransactionCSV(content);

      return {
        id: uploadId,
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'completed',
        progress: 100,
        data: transactions
      };
    } catch (error) {
      console.error('文件处理失败:', error);
      return {
        id: uploadId,
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'error',
        progress: 100,
        data: undefined,
        error: error instanceof Error ? error.message : '文件处理失败'
      };
    }
  }

  /**
   * 处理财务数据文件上传
   */
  async handleFinancialDataFileUpload(file: File): Promise<FileUpload> {
    const uploadId = `upload_${Date.now()}`;
    
    try {
      const content = await this.readFileAsText(file);
      
      // 验证文件格式
      const validation = this.parser.validateFinancialDataCSV(content);
      if (!validation.valid) {
        return {
          id: uploadId,
          name: file.name,
          size: file.size,
          type: file.type,
          status: 'error',
          progress: 100,
          data: undefined,
          error: validation.errors.join('; ')
        };
      }

      // 解析数据
      const financialData = this.parser.parseFinancialDataCSV(content);

      return {
        id: uploadId,
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'completed',
        progress: 100,
        data: financialData
      };
    } catch (error) {
      console.error('文件处理失败:', error);
      return {
        id: uploadId,
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'error',
        progress: 100,
        data: undefined,
        error: error instanceof Error ? error.message : '文件处理失败'
      };
    }
  }

  /**
   * 读取文件为文本
   */
  private readFileAsText(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = (e) => reject(new Error('文件读取失败'));
      reader.readAsText(file, 'UTF-8');
    });
  }

  /**
   * 导出数据为CSV文件并下载
   */
  exportAndDownloadCSV(data: string[], filename: string): void {
    data.forEach((content, index) => {
      const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      
      const actualFilename = data.length === 1 ? filename : `${filename}_${index + 1}.csv`;
      
      link.setAttribute('href', url);
      link.setAttribute('download', actualFilename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    });
  }
}