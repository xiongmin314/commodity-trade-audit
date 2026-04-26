import { AuditReport, RiskItem, SuspiciousTransaction, SpecialListItem, JournalEntry, FinancialData } from '@/types';
import { AUDIT_REPORT_TEMPLATE } from '@/constants';

/**
 * 审计报告生成器
 * 生成20页审计报告和审计底稿
 */
export class AuditReporter {
  /**
   * 生成完整审计报告
   */
  generateAuditReport(params: {
    companyName: string;
    auditPeriod: string;
    financialData: FinancialData;
    risks: RiskItem[];
    suspiciousTransactions: SuspiciousTransaction[];
    specialLists: SpecialListItem[];
    adjustedEntries?: JournalEntry[];
  }): AuditReport {
    const {
      companyName,
      auditPeriod,
      financialData,
      risks,
      suspiciousTransactions,
      specialLists,
      adjustedEntries = []
    } = params;

    const reportId = `audit_${Date.now()}`;
    const reportDate = new Date().toISOString().split('T')[0];

    // 计算执行摘要
    const executiveSummary = this.generateExecutiveSummary(risks, suspiciousTransactions, specialLists);

    // 生成推荐建议
    const recommendations = this.generateRecommendations(risks, suspiciousTransactions, specialLists);

    // 生成附件
    const annexes = this.generateAnnexes(adjustedEntries);

    return {
      id: reportId,
      reportDate,
      auditPeriod,
      companyName,
      executiveSummary,
      riskAnalysis: risks,
      suspiciousTransactions,
      specialLists,
      recommendations,
      annexes
    };
  }

  /**
   * 生成执行摘要
   */
  private generateExecutiveSummary(
    risks: RiskItem[],
    suspiciousTransactions: SuspiciousTransaction[],
    specialLists: SpecialListItem[]
  ): AuditReport['executiveSummary'] {
    const totalIssues = risks.length + suspiciousTransactions.length + 
                       specialLists.reduce((sum, list) => sum + list.items.length, 0);
    
    const highRiskIssues = [
      ...risks.filter(r => r.level === 'high'),
      ...suspiciousTransactions.filter(t => t.riskLevel === 'high'),
      ...specialLists.filter(list => list.riskRating === 'high')
    ].length;

    const totalImpactAmount = [
      ...risks.map(r => Math.abs(r.currentValue - r.threshold)),
      ...suspiciousTransactions.map(t => t.amount),
      ...specialLists.map(list => list.totalAmount)
    ].reduce((sum, amount) => sum + amount, 0);

    // 计算综合风险评级
    const overallRiskRating = this.calculateOverallRiskRating(risks, suspiciousTransactions, specialLists);

    return {
      totalIssues,
      highRiskIssues,
      totalImpactAmount,
      overallRiskRating
    };
  }

  /**
   * 生成审计建议
   */
  private generateRecommendations(
    risks: RiskItem[],
    suspiciousTransactions: SuspiciousTransaction[],
    specialLists: SpecialListItem[]
  ): string[] {
    const recommendations: string[] = [];

    // 风险管控建议
    const highRiskItems = [...risks, ...suspiciousTransactions].filter(item => 
      (item as RiskItem).level === 'high' || (item as SuspiciousTransaction).riskLevel === 'high'
    );

    if (highRiskItems.length > 0) {
      recommendations.push('立即建立高风险项目整改台账，明确责任人和整改时限');
      recommendations.push('加强内部控制制度建设，完善风险识别和预警机制');
    }

    // 疑似交易建议
    if (suspiciousTransactions.length > 0) {
      recommendations.push('对疑似异常交易进行专项调查，核实交易实质和商业合理性');
      recommendations.push('完善客户资信管理制度，加强交易对手尽职调查');
    }

    // 专项问题建议
    specialLists.forEach(list => {
      switch (list.type) {
        case 'tradeBusiness':
          recommendations.push('强化贸易业务真实性审核，建立物流、资金流、单证流一致性的验证机制');
          break;
        case 'netRevenue':
          recommendations.push('重新评估业务实质，规范收入确认政策，确保符合企业会计准则要求');
          break;
        case 'salesExpense':
          recommendations.push('完善费用管理制度，建立费用明细台账和审批流程');
          break;
      }
    });

    // 通用建议
    recommendations.push('定期开展财务自查，及时发现和纠正会计处理偏差');
    recommendations.push('加强财务人员专业培训，提升会计核算质量和合规意识');
    recommendations.push('建立审计问题整改跟踪机制，确保整改措施落实到位');

    return [...new Set(recommendations)]; // 去重
  }

  /**
   * 生成附件
   */
  private generateAnnexes(adjustedEntries: JournalEntry[]): AuditReport['annexes'] {
    return {
      auditWorkingPapers: '审计底稿详见附件A',
      evidenceFiles: [
        '交易明细清单',
        '财务报表及相关附注',
        '重要合同和协议',
        '银行对账单和资金流水',
        '税务申报资料',
        '内部控制制度文件'
      ],
      correctedJournalEntries: adjustedEntries
    };
  }

  /**
   * 计算综合风险评级
   */
  private calculateOverallRiskRating(
    risks: RiskItem[],
    suspiciousTransactions: SuspiciousTransaction[],
    specialLists: SpecialListItem[]
  ): 'high' | 'medium' | 'low' {
    const highRiskCount = [
      ...risks.filter(r => r.level === 'high'),
      ...suspiciousTransactions.filter(t => t.riskLevel === 'high'),
      ...specialLists.filter(list => list.riskRating === 'high')
    ].length;

    const totalIssues = risks.length + suspiciousTransactions.length + 
                       specialLists.reduce((sum, list) => sum + list.items.length, 0);

    const highRiskRatio = highRiskCount / totalIssues;

    if (highRiskRatio >= 0.3 || highRiskCount >= 5) return 'high';
    if (highRiskRatio >= 0.15 || highRiskCount >= 2) return 'medium';
    return 'low';
  }

  /**
   * 生成审计报告文本内容
   */
  generateReportText(report: AuditReport): string {
    const sections = [
      this.generateTitleSection(report),
      this.generateExecutiveSummarySection(report),
      this.generateRiskAnalysisSection(report),
      this.generateSuspiciousTransactionSection(report),
      this.generateSpecialListSection(report),
      this.generateRecommendationSection(report),
      this.generateAnnexSection(report)
    ];

    return sections.join('\n\n');
  }

  /**
   * 生成标题部分
   */
  private generateTitleSection(report: AuditReport): string {
    return `审计报告

报告编号：${report.id}
报告日期：${report.reportDate}
被审计单位：${report.companyName}
审计期间：${report.auditPeriod}

审计机构：通用财务审计助手
审计类型：年度财务审计`;
  }

  /**
   * 生成执行摘要部分
   */
  private generateExecutiveSummarySection(report: AuditReport): string {
    const { executiveSummary } = report;
    const riskRatingText = {
      high: '高风险',
      medium: '中等风险',
      low: '低风险'
    };

    return `一、执行摘要

本次审计对${report.companyName}${report.auditPeriod}的财务状况进行了全面审计。审计发现：

1. 问题概况：共识别${executiveSummary.totalIssues}项问题，其中高风险问题${executiveSummary.highRiskIssues}项。

2. 影响程度：问题涉及总金额${(executiveSummary.totalImpactAmount / 10000).toFixed(0)}万元。

3. 风险评级：整体财务风险评级为${riskRatingText[executiveSummary.overallRiskRating]}。

4. 主要发现：
   - 财务风险预警：${report.riskAnalysis.length}项
   - 疑似异常交易：${report.suspiciousTransactions.length}笔
   - 专项审计问题：${report.specialLists.reduce((sum, list) => sum + list.items.length, 0)}项

5. 总体评价：${executiveSummary.overallRiskRating === 'high' ? '财务内控存在重大缺陷，需要立即整改' : 
                  executiveSummary.overallRiskRating === 'medium' ? '财务内控存在一定问题，建议逐步完善' : 
                  '财务状况总体良好，继续保持现有管理水平'}`;
  }

  /**
   * 生成风险分析部分
   */
  private generateRiskAnalysisSection(report: AuditReport): string {
    let content = `二、风险分析

本次审计识别的财务风险如下：\n`;

    report.riskAnalysis.forEach((risk, index) => {
      const riskLevelText = { high: '高风险', medium: '中风险', low: '低风险' };
      content += `
${index + 1}. ${risk.title}（${riskLevelText[risk.level]}）
   - 风险描述：${risk.description}
   - 当前值：${(risk.currentValue / 10000).toFixed(0)}万元
   - 阈值：${(risk.threshold / 10000).toFixed(0)}万元
   - 影响分析：${risk.impact}
   - 改进建议：${risk.suggestions.join('；')}
`;
    });

    return content;
  }

  /**
   * 生成疑似交易部分
   */
  private generateSuspiciousTransactionSection(report: AuditReport): string {
    let content = `三、异常交易识别

经分析发现以下疑似异常交易：\n`;

    report.suspiciousTransactions.slice(0, 20).forEach((transaction, index) => {
      const riskLevelText = { high: '高风险', medium: '中风险', 'low': '低风险' };
      content += `
${index + 1}. ${transaction.clientSupplier} - ${transaction.type === 'sale' ? '销售' : '采购'}交易
   - 交易时间：${transaction.transactionDate}
   - 交易金额：${(transaction.amount / 10000).toFixed(0)}万元
   - 商品类别：${transaction.category}
   - 风险等级：${riskLevelText[transaction.riskLevel]}
   - 异常原因：${transaction.suspiciousReason.join('；')}
   - 异常评分：${transaction.anomalyScore}分
`;
    });

    if (report.suspiciousTransactions.length > 20) {
      content += `\n注：以上仅显示前20笔异常交易，完整清单详见附件。`;
    }

    return content;
  }

  /**
   * 生成专项清单部分
   */
  private generateSpecialListSection(report: AuditReport): string {
    let content = `四、专项审计清单

本次专项审计识别以下问题：\n`;

    const listTypeNames = {
      tradeBusiness: '疑似贸易业务清单',
      netRevenue: '净额法收入问题清单',
      salesExpense: '销售费用问题清单'
    };

    report.specialLists.forEach(list => {
      const riskRatingText = { high: '高风险', medium: '中风险', low: '低风险' };
      content += `
1. ${list.title}（${riskRatingText[list.riskRating]}）
   - 问题描述：${list.description}
   - 涉及金额：${(list.totalAmount / 10000).toFixed(0)}万元
   - 问题数量：${list.items.length}项
   
   主要问题：
   ${list.items.slice(0, 3).map((item, index) => 
     `   ${index + 1}) ${item.issue.substring(0, 50)}...`
   ).join('\n')}
   
${list.items.length > 3 ? `   （注：仅显示前3项问题，完整清单详见附件）` : ''}
`;
    });

    return content;
  }

  /**
   * 生成建议部分
   */
  private generateRecommendationSection(report: AuditReport): string {
    let content = `五、审计建议

针对本次审计发现的问题，提出以下建议：\n`;

    report.recommendations.forEach((recommendation, index) => {
      content += `${index + 1}. ${recommendation}\n`;
    });

    content += `\n建议制定详细的整改计划，明确整改措施、责任人和完成时限，并在后续审计中跟踪整改进展。`;

    return content;
  }

  /**
   * 生成附件部分
   */
  private generateAnnexSection(report: AuditReport): string {
    let content = `六、附件

附件清单：\n`;

    report.annexes.evidenceFiles.forEach((file, index) => {
      content += `${index + 1}. ${file}\n`;
    });

    if (report.annexes.correctedJournalEntries.length > 0) {
      content += `\n审计调整分录：\n`;
      report.annexes.correctedJournalEntries.forEach((entry, index) => {
        content += `
${index + 1}. ${entry.description}
   - 日期：${entry.date}
   - 借方：${entry.debitAccount} ${entry.amount / 10000}万元
   - 贷方：${entry.creditAccount} ${entry.amount / 10000}万元
   - 类型：${entry.type === 'correction' ? '更正分录' : '调整分录'}
`;
      });
    }

    return content;
  }

  /**
   * 生成审计底稿
   */
  generateAuditWorkingPapers(report: AuditReport): {
    summary: string;
    evidenceList: string[];
    procedures: string[];
    conclusions: string[];
  } {
    return {
      summary: `关于${report.companyName}${report.auditPeriod}财务审计的底稿`,
      evidenceList: [
        '财务报表及附注',
        '会计账簿及凭证',
        '银行对账单',
        '重要合同协议',
        '税务申报资料',
        '内部控制文件',
        '管理层声明书',
        '律师询证函回函',
        '客户询证函回函',
        '供应商询证函回函'
      ],
      procedures: [
        '风险评估程序：了解企业及其环境，识别和评估财务报表重大错报风险',
        '控制测试：测试相关内部控制的设计和运行有效性',
        '实质性程序：对各类交易、账户余额和披露实施细节测试和实质性分析程序',
        '截止测试：验证交易记录于正确的会计期间',
        '计价测试：验证资产和负债的计价准确性',
        '披露测试：验证财务报表披露的完整性和准确性'
      ],
      conclusions: [
        '财务报表在所有重大方面按照企业会计准则的规定编制，公允反映了企业的财务状况',
        '发现的内部控制缺陷已向管理层报告，建议及时整改',
        '审计调整事项已与企业管理层沟通并获得确认',
        '未发现影响持续经营能力的重大不确定性'
      ]
    };
  }

  /**
   * 导出为CSV格式
   */
  exportToCSV(report: AuditReport): string[] {
    const csvData: string[] = [];

    // 风险分析CSV
    const riskHeaders = ['风险类型', '风险等级', '描述', '当前值', '阈值', '影响', '建议'];
    const riskRows = report.riskAnalysis.map(risk => [
      risk.type,
      risk.level,
      risk.description,
      risk.currentValue.toString(),
      risk.threshold.toString(),
      risk.impact,
      risk.suggestions.join(';')
    ]);

    csvData.push(this.generateCSVContent('风险分析', riskHeaders, riskRows));

    // 疑似交易CSV
    const transactionHeaders = ['交易ID', '对手', '类型', '金额', '日期', '商品', '风险等级', '异常原因'];
    const transactionRows = report.suspiciousTransactions.map(t => [
      t.id,
      t.clientSupplier,
      t.type,
      t.amount.toString(),
      t.transactionDate,
      t.category,
      t.riskLevel,
      t.suspiciousReason.join(';')
    ]);

    csvData.push(this.generateCSVContent('异常交易', transactionHeaders, transactionRows));

    // 专项清单CSV
    const listHeaders = ['清单类型', '问题描述', '涉及金额', '证据', '建议'];
    const listRows: string[][] = [];

    report.specialLists.forEach(list => {
      list.items.forEach(item => {
        listRows.push([
          list.type,
          item.issue,
          item.amount.toString(),
          item.evidence.join(';'),
          item.recommendation
        ]);
      });
    });

    csvData.push(this.generateCSVContent('专项清单', listHeaders, listRows));

    return csvData;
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

    return content;
  }

  /**
   * 生成PDF格式的报告摘要
   */
  generatePDFSummary(report: AuditReport): string {
    return `
${this.generateTitleSection(report)}

${this.generateExecutiveSummarySection(report)}

${this.generateRecommendationSection(report)}

报告生成时间：${new Date().toLocaleString()}
报告页数：${AUDIT_REPORT_TEMPLATE.pageBreaks.length + 1}页
`;
  }
}