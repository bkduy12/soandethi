
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { 
  FileUp, 
  Settings, 
  FileText, 
  Download, 
  Loader2, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle,
  Copy,
  Printer,
  BookOpen,
  FileType,
  Type
} from 'lucide-react';
import { ExamConfig, GeneratedExamsResponse } from './types';
import { generateExams } from './services/geminiService';
import { exportToWord } from './services/wordExportService';
import ExamContent from './components/ExamContent';

const App: React.FC = () => {
  const [fileContent, setFileContent] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<GeneratedExamsResponse | null>(null);
  const [activeVersionIndex, setActiveVersionIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [config, setConfig] = useState<ExamConfig>({
    numPart1: 5,
    numPart2: 2,
    numPart3: 3,
    numPart4: 1,
    numVersions: 2,
    codeLength: 3,
    showSolutions: true,
    examScope: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setIsProcessing(true);
    setError(null);

    try {
      const reader = new FileReader();
      
      if (file.type === 'application/pdf') {
        // Simple PDF text extraction via pdf.js
        reader.onload = async (e) => {
          try {
            const typedarray = new Uint8Array(e.target?.result as ArrayBuffer);
            const pdfjsLib = (window as any).pdfjsLib;
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
            const pdf = await pdfjsLib.getDocument(typedarray).promise;
            let text = '';
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const content = await page.getTextContent();
              // Add Page Marker for AI context
              const pageText = content.items.map((item: any) => item.str).join(' ');
              text += `--- TRANG ${i} ---\n${pageText}\n\n`;
            }
            setFileContent(text);
            setIsProcessing(false);
          } catch (err) {
            console.error(err);
            setError('Lỗi khi đọc file PDF. Thử lại với định dạng khác hoặc sao chép văn bản.');
            setIsProcessing(false);
          }
        };
        reader.readAsArrayBuffer(file);
      } else if (file.name.endsWith('.docx')) {
        // DOCX extraction via mammoth
        reader.onload = async (e) => {
          try {
            const arrayBuffer = e.target?.result as ArrayBuffer;
            const mammoth = (window as any).mammoth;
            const result = await mammoth.extractRawText({ arrayBuffer });
            setFileContent(result.value);
            setIsProcessing(false);
          } catch (err) {
            setError('Lỗi khi đọc file DOCX.');
            setIsProcessing(false);
          }
        };
        reader.readAsArrayBuffer(file);
      } else {
        // Assume text file
        reader.onload = (e) => {
          setFileContent(e.target?.result as string);
          setIsProcessing(false);
        };
        reader.readAsText(file);
      }
    } catch (err) {
      setError('Lỗi không xác định khi tải file.');
      setIsProcessing(false);
    }
  };

  const handleGenerate = async () => {
    if (!fileContent) {
      setError('Vui lòng tải lên tài liệu trước.');
      return;
    }

    setIsGenerating(true);
    setError(null);
    setGeneratedResult(null);

    try {
      const result = await generateExams(fileContent, config);
      setGeneratedResult(result);
      setActiveVersionIndex(0);
    } catch (err: any) {
      console.error(err);
      setError('Có lỗi xảy ra trong quá trình tạo đề: ' + (err.message || 'Lỗi API'));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyAll = () => {
    if (!generatedResult) return;
    const text = JSON.stringify(generatedResult, null, 2);
    navigator.clipboard.writeText(text).then(() => {
        alert('Đã sao chép nội dung JSON của tất cả đề thi vào bộ nhớ tạm.');
    }).catch(err => {
        alert('Không thể sao chép. Vui lòng thử lại.');
        console.error('Copy failed', err);
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadWord = async () => {
    if (!generatedResult) return;
    const currentExam = generatedResult.exams[activeVersionIndex];
    setIsDownloading(true);
    try {
        await exportToWord(currentExam, config);
    } catch (err) {
        console.error("Export Word failed", err);
        alert("Có lỗi khi tạo file Word. Vui lòng thử lại.");
    } finally {
        setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-50 shadow-sm no-print">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <BookOpen className="text-white w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            EduGenius
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500 font-medium">Hệ thống tạo đề thi AI</span>
          <div className="h-4 w-[1px] bg-gray-300"></div>
          <button 
            onClick={() => window.location.reload()}
            className="text-gray-600 hover:text-indigo-600 font-medium text-sm transition-colors"
          >
            Làm mới
          </button>
        </div>
      </nav>

      <main className="flex-1 container mx-auto p-6 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Sidebar Config - Only visible when not printing */}
          <div className="lg:col-span-4 space-y-6 no-print">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center gap-2 mb-6 text-indigo-700 font-bold text-lg">
                <FileUp className="w-5 h-5" />
                <span>1. Tải tài liệu</span>
              </div>
              
              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  fileContent ? 'border-green-200 bg-green-50' : 'border-gray-200 hover:border-indigo-300 hover:bg-indigo-50'
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload}
                  className="hidden" 
                  accept=".pdf,.docx,.txt"
                />
                {isProcessing ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                    <p className="text-sm text-gray-500">Đang xử lý tài liệu...</p>
                  </div>
                ) : fileContent ? (
                  <div className="flex flex-col items-center gap-2">
                    <CheckCircle2 className="w-8 h-8 text-green-500" />
                    <p className="text-sm font-semibold text-green-700 truncate max-w-full px-2">{fileName}</p>
                    <button className="text-xs text-indigo-600 underline">Thay đổi file</button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <FileUp className="w-8 h-8 text-gray-400" />
                    <p className="text-sm font-medium text-gray-600">Click để tải file lên</p>
                    <p className="text-xs text-gray-400">PDF, DOCX hoặc TXT</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center gap-2 mb-6 text-indigo-700 font-bold text-lg">
                <Settings className="w-5 h-5" />
                <span>2. Cấu hình đề thi</span>
              </div>

              <div className="space-y-4">
                {/* Exam Scope Input */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-1">
                    <Type className="w-4 h-4 text-gray-500" />
                    Tên bài / Phạm vi kiến thức
                  </label>
                  <input 
                    type="text" 
                    placeholder="Ví dụ: Bài 12 hoặc Trang 5-10"
                    value={config.examScope}
                    onChange={e => setConfig({...config, examScope: e.target.value})}
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm"
                  />
                  <p className="text-xs text-gray-400 mt-1">Nhập tên bài hoặc số trang để AI lọc nội dung.</p>
                </div>

                <div className="h-px bg-gray-100 my-2"></div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Số câu Trắc nghiệm (A,B,C,D)</label>
                  <input 
                    type="number" 
                    value={config.numPart1} 
                    onChange={e => setConfig({...config, numPart1: parseInt(e.target.value)})}
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Số câu Đúng/Sai</label>
                  <input 
                    type="number" 
                    value={config.numPart2} 
                    onChange={e => setConfig({...config, numPart2: parseInt(e.target.value)})}
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Số câu Trả lời ngắn</label>
                  <input 
                    type="number" 
                    value={config.numPart3} 
                    onChange={e => setConfig({...config, numPart3: parseInt(e.target.value)})}
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Số câu Tự luận</label>
                  <input 
                    type="number" 
                    value={config.numPart4} 
                    onChange={e => setConfig({...config, numPart4: parseInt(e.target.value)})}
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
                <div className="pt-4 border-t border-gray-100 grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Số mã đề</label>
                    <input 
                      type="number" 
                      max="10"
                      value={config.numVersions} 
                      onChange={e => setConfig({...config, numVersions: parseInt(e.target.value)})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Độ dài mã</label>
                    <select 
                      value={config.codeLength}
                      onChange={e => setConfig({...config, codeLength: parseInt(e.target.value) as 3|4})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    >
                      <option value={3}>3 số</option>
                      <option value={4}>4 số</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center gap-2 py-2">
                  <input 
                    type="checkbox" 
                    id="showSolutions"
                    checked={config.showSolutions}
                    onChange={e => setConfig({...config, showSolutions: e.target.checked})}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="showSolutions" className="text-sm font-medium text-gray-700 cursor-pointer">
                    Hiển thị lời giải chi tiết
                  </label>
                </div>
              </div>

              <button 
                onClick={handleGenerate}
                disabled={isGenerating || !fileContent}
                className={`w-full mt-6 py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md ${
                  isGenerating || !fileContent 
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                    : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95'
                }`}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Đang tạo đề...</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-5 h-5" />
                    <span>Bắt đầu tạo đề thi</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Main Content Display Area */}
          <div className="lg:col-span-8">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-3 animate-pulse">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            {!generatedResult && !isGenerating && (
              <div className="bg-white rounded-2xl h-[600px] flex flex-col items-center justify-center border-2 border-dashed border-gray-200 text-gray-400 p-12 text-center">
                <div className="bg-gray-50 p-6 rounded-full mb-6">
                  <FileText className="w-16 h-16 text-gray-300" />
                </div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">Chưa có đề thi được tạo</h3>
                <p className="max-w-md">Tải tài liệu và nhấn "Bắt đầu tạo đề thi" để xem kết quả tại đây.</p>
              </div>
            )}

            {isGenerating && (
              <div className="bg-white rounded-2xl h-[600px] flex flex-col items-center justify-center border border-gray-100 shadow-sm p-12 text-center animate-in fade-in duration-500">
                <div className="relative mb-8">
                  <div className="w-24 h-24 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
                  <BookOpen className="w-10 h-10 text-indigo-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-4">AI đang phân tích & soạn đề</h3>
                <div className="space-y-3 text-gray-500 text-sm max-w-sm">
                  <p className="flex items-center gap-2 justify-center"><ChevronRight className="w-4 h-4 text-green-500" /> Đọc nội dung từ {fileName}</p>
                  <p className="flex items-center gap-2 justify-center"><ChevronRight className="w-4 h-4 text-green-500" /> Đang soạn các câu hỏi trắc nghiệm</p>
                  <p className="flex items-center gap-2 justify-center"><ChevronRight className="w-4 h-4 text-indigo-500 animate-pulse" /> Đang thiết lập các phiên bản mã đề</p>
                  <p className="text-xs italic mt-4">Quá trình này có thể mất 30-60 giây tùy độ dài tài liệu...</p>
                </div>
              </div>
            )}

            {generatedResult && (
              <div className="space-y-6">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-wrap items-center justify-between gap-4 no-print">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-600">CHỌN MÃ ĐỀ:</span>
                    <div className="flex gap-2">
                      {generatedResult.exams.map((exam, idx) => (
                        <button
                          key={idx}
                          onClick={() => setActiveVersionIndex(idx)}
                          className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${
                            activeVersionIndex === idx
                              ? 'bg-indigo-600 text-white shadow-md'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {exam.code}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={handleDownloadWord}
                      disabled={isDownloading}
                      className={`flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 shadow-sm active:scale-95 transition-all ${isDownloading ? 'opacity-70 cursor-wait' : ''}`}
                    >
                      {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileType className="w-4 h-4" />}
                      {isDownloading ? 'Đang tạo...' : 'Tải về file Word'}
                    </button>
                    <button 
                      onClick={handleCopyAll}
                      className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-100 border border-gray-200"
                      title="Sao chép toàn bộ JSON"
                    >
                      <Copy className="w-4 h-4" /> Copy JSON
                    </button>
                    <button 
                      onClick={handlePrint}
                      className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-sm font-medium hover:bg-green-100 border border-green-200"
                    >
                      <Printer className="w-4 h-4" /> In / PDF
                    </button>
                  </div>
                </div>

                <div className="print-area">
                  <ExamContent 
                    exam={generatedResult.exams[activeVersionIndex]} 
                    config={config}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-50 border-t border-gray-200 py-8 px-6 no-print">
        <div className="container mx-auto text-center space-y-4">
          <p className="text-gray-500 text-sm">
            &copy; 2024 EduGenius AI. Được thiết kế cho các nhà giáo dục chuyên nghiệp.
          </p>
          <div className="flex justify-center gap-6">
            <a href="#" className="text-xs text-gray-400 hover:text-indigo-600 transition-colors">Hướng dẫn sử dụng</a>
            <a href="#" className="text-xs text-gray-400 hover:text-indigo-600 transition-colors">Điều khoản dịch vụ</a>
            <a href="#" className="text-xs text-gray-400 hover:text-indigo-600 transition-colors">Hỗ trợ kỹ thuật</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
