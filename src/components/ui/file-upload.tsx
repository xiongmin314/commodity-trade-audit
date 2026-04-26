'use client';

import { useState, useCallback, useRef } from 'react';
import { CSVFileHandler } from '@/utils/csv-parser';
import { type TransactionRecord, type FinancialData, type FileUpload } from '@/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle, Upload, FileText, Download, X } from 'lucide-react';

interface FileUploadProps {
  onDataUpload: (transactions: TransactionRecord[], financialData?: FinancialData) => void;
  transactions: TransactionRecord[];
  financialData: FinancialData | null;
}

const csvHandler = new CSVFileHandler();

export function FileUpload({ onDataUpload, transactions, financialData }: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [transactionUpload, setTransactionUpload] = useState<FileUpload | null>(null);
  const [financialUpload, setFinancialUpload] = useState<FileUpload | null>(null);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  
  const transactionFileInputRef = useRef<HTMLInputElement>(null);
  const financialFileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState<{ [key: string]: boolean }>({});

  // 文件验证函数
  const validateFile = (file: File): string | null => {
    // 检查文件类型
    if (!file.name.toLowerCase().endsWith('.csv')) {
      return '请选择CSV格式的文件';
    }
    
    // 检查文件大小 (限制为10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return '文件大小不能超过10MB';
    }
    
    return null;
  };

  const handleTransactionFileUpload = useCallback(async (file: File) => {
    // 清除之前的错误
    setErrors(prev => ({ ...prev, transaction: '' }));
    
    // 验证文件
    const validationError = validateFile(file);
    if (validationError) {
      setErrors(prev => ({ ...prev, transaction: validationError }));
      return;
    }

    setUploading(true);
    try {
      const result = await csvHandler.handleTransactionFileUpload(file);
      setTransactionUpload(result);
      
      if (result.status === 'completed' && result.data) {
        // 如果财务数据已存在，直接调用回调
        if (financialData) {
          onDataUpload(result.data as TransactionRecord[], financialData);
        }
      } else {
        setErrors(prev => ({ 
          ...prev, 
          transaction: result.error || '文件解析失败，请检查文件格式' 
        }));
      }
    } catch (error) {
      console.error('交易文件上传失败:', error);
      setErrors(prev => ({ 
        ...prev, 
        transaction: error instanceof Error ? error.message : '文件上传失败' 
      }));
    } finally {
      setUploading(false);
    }
  }, [financialData, onDataUpload]);

  const handleFinancialDataFileUpload = useCallback(async (file: File) => {
    // 清除之前的错误
    setErrors(prev => ({ ...prev, financial: '' }));
    
    // 验证文件
    const validationError = validateFile(file);
    if (validationError) {
      setErrors(prev => ({ ...prev, financial: validationError }));
      return;
    }

    setUploading(true);
    try {
      const result = await csvHandler.handleFinancialDataFileUpload(file);
      setFinancialUpload(result);
      
      if (result.status === 'completed' && result.data) {
        // 如果交易数据已存在，直接调用回调
        if (transactions.length > 0) {
          onDataUpload(transactions, result.data as FinancialData);
        }
      } else {
        setErrors(prev => ({ 
          ...prev, 
          financial: result.error || '文件解析失败，请检查文件格式' 
        }));
      }
    } catch (error) {
      console.error('财务数据文件上传失败:', error);
      setErrors(prev => ({ 
        ...prev, 
        financial: error instanceof Error ? error.message : '文件上传失败' 
      }));
    } finally {
      setUploading(false);
    }
  }, [transactions, onDataUpload]);

  // 拖拽处理函数
  const handleDragOver = useCallback((e: React.DragEvent, type: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(prev => ({ ...prev, [type]: true }));
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent, type: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(prev => ({ ...prev, [type]: false }));
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, type: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(prev => ({ ...prev, [type]: false }));

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (type === 'transaction') {
        handleTransactionFileUpload(file);
      } else {
        handleFinancialDataFileUpload(file);
      }
    }
  }, [handleTransactionFileUpload, handleFinancialDataFileUpload]);

  const handleStartAnalysis = () => {
    if (transactionUpload?.data && financialUpload?.data) {
      onDataUpload(
        transactionUpload.data as TransactionRecord[],
        financialUpload.data as FinancialData
      );
    }
  };

  const downloadTemplate = (type: 'transaction' | 'financial') => {
    const templateData = type === 'transaction' 
      ? generateTransactionTemplate()
      : generateFinancialDataTemplate();
    
    const blob = new Blob([templateData], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${type === 'transaction' ? '交易明细模板' : '财务数据模板'}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const clearFile = (type: 'transaction' | 'financial') => {
    if (type === 'transaction') {
      setTransactionUpload(null);
      setErrors(prev => ({ ...prev, transaction: '' }));
      if (transactionFileInputRef.current) {
        transactionFileInputRef.current.value = '';
      }
    } else {
      setFinancialUpload(null);
      setErrors(prev => ({ ...prev, financial: '' }));
      if (financialFileInputRef.current) {
        financialFileInputRef.current.value = '';
      }
    }
  };

  const allFilesUploaded = transactionUpload?.status === 'completed' && 
                          financialUpload?.status === 'completed';

  return (
    <div className="space-y-8">
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-orange-400 to-amber-400 rounded-2xl mb-4">
          <Upload className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent mb-3">
          数据上传
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          请上传CSV格式的交易明细和财务数据文件，支持大额贸易业务审计分析
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 交易明细上传 */}
        <Card className="p-6 border-l-4 border-blue-400">
          <div className="flex items-center mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-cyan-400 rounded-lg flex items-center justify-center mr-3">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">交易明细文件</h2>
          </div>
          
          <div className="space-y-4">
            <div 
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
                isDragging['transaction'] 
                  ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-cyan-50 scale-[1.02]' 
                  : 'border-orange-300 hover:border-orange-400 hover:bg-orange-50'
              }`}
              onDragOver={(e) => handleDragOver(e, 'transaction')}
              onDragLeave={(e) => handleDragLeave(e, 'transaction')}
              onDrop={(e) => handleDrop(e, 'transaction')}
            >
              <div className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center transition-colors ${
                isDragging['transaction'] 
                  ? 'bg-gradient-to-br from-blue-500 to-cyan-500' 
                  : 'bg-gradient-to-br from-orange-200 to-amber-200'
              }`}>
                <Upload className={`w-10 h-10 transition-colors ${
                  isDragging['transaction'] ? 'text-white' : 'text-orange-600'
                }`} />
              </div>
              <p className={`text-base font-medium mb-3 ${
                isDragging['transaction'] ? 'text-blue-700' : 'text-gray-700'
              }`}>
                {isDragging['transaction'] ? '松开鼠标上传文件' : '拖拽文件到此处或点击选择文件'}
              </p>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleTransactionFileUpload(file);
                }}
                disabled={uploading}
                className="hidden"
                id="transaction-file"
                ref={transactionFileInputRef}
              />
              <Button
                variant="outline"
                disabled={uploading}
                className="cursor-pointer"
                onClick={() => {
                  if (!uploading && transactionFileInputRef.current) {
                    transactionFileInputRef.current.click();
                  }
                }}
              >
                {uploading ? '上传中...' : '选择文件'}
              </Button>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">支持格式：CSV (最大10MB)</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => downloadTemplate('transaction')}
              >
                <Download className="w-4 h-4 mr-1" />
                下载模板
              </Button>
            </div>

            {/* 错误信息 */}
            {errors.transaction && (
              <div className="p-3 rounded-lg bg-red-50 text-red-700">
                <div className="flex items-center">
                  <AlertCircle className="w-5 h-5 mr-2" />
                  <p className="text-sm">{errors.transaction}</p>
                </div>
              </div>
            )}

            {/* 上传结果 */}
            {transactionUpload && (
              <div className={`p-3 rounded-lg ${
                transactionUpload.status === 'completed' 
                  ? 'bg-green-50 text-green-700' 
                  : 'bg-red-50 text-red-700'
              }`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center">
                    {transactionUpload.status === 'completed' ? (
                      <CheckCircle className="w-5 h-5 mr-2 flex-shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 mr-2 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-medium">
                        {transactionUpload.status === 'completed' ? '上传成功' : '上传失败'}
                      </p>
                      <p className="text-sm">
                        {transactionUpload.name} ({(transactionUpload.size / 1024).toFixed(1)} KB)
                      </p>
                      {transactionUpload.status === 'completed' && (
                        <p className="text-sm mt-1">
                          解析到 {Array.isArray(transactionUpload.data) ? transactionUpload.data.length : 0} 条交易记录
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => clearFile('transaction')}
                    className="ml-2"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* 财务数据上传 */}
        <Card className="p-6 border-l-4 border-green-400">
          <div className="flex items-center mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-emerald-400 rounded-lg flex items-center justify-center mr-3">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">财务数据文件</h2>
          </div>
          
          <div className="space-y-4">
            <div 
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                isDragging['financial'] 
                  ? 'border-green-500 bg-green-50' 
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              onDragOver={(e) => handleDragOver(e, 'financial')}
              onDragLeave={(e) => handleDragLeave(e, 'financial')}
              onDrop={(e) => handleDrop(e, 'financial')}
            >
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-2">
                {isDragging['financial'] ? '松开鼠标上传文件' : '拖拽文件到此处或点击选择文件'}
              </p>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFinancialDataFileUpload(file);
                }}
                disabled={uploading}
                className="hidden"
                id="financial-file"
                ref={financialFileInputRef}
              />
              <Button
                variant="outline"
                disabled={uploading}
                className="cursor-pointer"
                onClick={() => {
                  if (!uploading && financialFileInputRef.current) {
                    financialFileInputRef.current.click();
                  }
                }}
              >
                {uploading ? '上传中...' : '选择文件'}
              </Button>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">支持格式：CSV (最大10MB)</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => downloadTemplate('financial')}
              >
                <Download className="w-4 h-4 mr-1" />
                下载模板
              </Button>
            </div>

            {/* 错误信息 */}
            {errors.financial && (
              <div className="p-3 rounded-lg bg-red-50 text-red-700">
                <div className="flex items-center">
                  <AlertCircle className="w-5 h-5 mr-2" />
                  <p className="text-sm">{errors.financial}</p>
                </div>
              </div>
            )}

            {/* 上传结果 */}
            {financialUpload && (
              <div className={`p-3 rounded-lg ${
                financialUpload.status === 'completed' 
                  ? 'bg-green-50 text-green-700' 
                  : 'bg-red-50 text-red-700'
              }`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center">
                    {financialUpload.status === 'completed' ? (
                      <CheckCircle className="w-5 h-5 mr-2 flex-shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 mr-2 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-medium">
                        {financialUpload.status === 'completed' ? '上传成功' : '上传失败'}
                      </p>
                      <p className="text-sm">
                        {financialUpload.name} ({(financialUpload.size / 1024).toFixed(1)} KB)
                      </p>
                      {financialUpload.status === 'completed' && (
                        <p className="text-sm mt-1">
                          财务数据解析完成
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => clearFile('financial')}
                    className="ml-2"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* 操作按钮 */}
      <div className="flex justify-center mt-8">
        <Button
          size="lg"
          onClick={handleStartAnalysis}
          disabled={!allFilesUploaded}
          className="px-8"
        >
          {allFilesUploaded ? '开始审计分析' : '请先上传完整数据'}
        </Button>
      </div>

      {/* 数据格式说明 */}
      <Card className="p-8 bg-gradient-to-br from-orange-50 via-amber-50 to-orange-50 border-orange-200">
        <div className="flex items-center mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-amber-400 rounded-xl flex items-center justify-center mr-4">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">数据格式说明</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white rounded-xl p-6 border border-orange-100">
            <h4 className="font-semibold text-gray-900 mb-4 flex items-center">
              <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
              交易明细文件要求：
            </h4>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-start">
                <span className="text-blue-500 mr-2 font-bold">•</span>
                <span>客户/供应商（必填）</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-500 mr-2 font-bold">•</span>
                <span>金额（必填，数字格式）</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-500 mr-2 font-bold">•</span>
                <span>交易时间（必填，YYYY-MM-DD）</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>交易类型（销售/采购）</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>商品类别</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>付款状态</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>合同编号</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>物流状态</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>对手成立年份</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>对手地址</span>
              </li>
            </ul>
          </div>
          <div className="bg-white rounded-xl p-6 border border-orange-100">
            <h4 className="font-semibold text-gray-900 mb-4 flex items-center">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
              财务数据文件要求：
            </h4>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-start">
                <span className="text-green-500 mr-2 font-bold">•</span>
                <span>经营现金流</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2 font-bold">•</span>
                <span>投资现金流</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2 font-bold">•</span>
                <span>融资现金流</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>应收账款</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>存货</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>营业收入</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>营业成本</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>总资产</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>总负债</span>
              </li>
              <li className="flex items-start">
                <span className="text-orange-500 mr-2 font-bold">•</span>
                <span>所有者权益</span>
              </li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}

function generateTransactionTemplate(): string {
  return '\ufeff客户/供应商,金额,交易时间,交易类型,商品类别,付款状态,合同编号,物流状态,对手成立年份,对手地址\n' +
         '示例客户A,5000000,2024-01-15,销售,金属,已付款,CT202401001,已交付,2020,北京市朝阳区\n' +
         '示例供应商B,3000000,2024-01-20,采购,化工,未付款,PO202401002,待交付,2019,上海市浦东新区';
}

function generateFinancialDataTemplate(): string {
  return '\ufeff经营现金流,10000000\n' +
         '投资现金流,-5000000\n' +
         '融资现金流,2000000\n' +
         '应收账款,15000000\n' +
         '存货,20000000\n' +
         '营业收入,80000000\n' +
         '营业成本,72000000\n' +
         '总资产,100000000\n' +
         '总负债,60000000\n' +
         '所有者权益,40000000';
}