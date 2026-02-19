"use client";
import React, { useState } from 'react';
import LessonPlayer from '../../components/LessonPlayer';
import axios from 'axios';
import { Toaster, toast } from 'react-hot-toast';
import { Compass, Zap, Bot, Map, Sparkles, BookOpen, GraduationCap } from 'lucide-react';

const SUBJECTS = [
  "Vật lý", "Đại số tuyến tính", "Giải tích", "Tin học đại cương",
  "Chuyên đề giới thiệu ngành CNTT", "Ngôn ngữ lập trình C++",
  "Cấu trúc dữ liệu và giải thuật", "Hệ cơ sở dữ liệu", "Kiến trúc máy tính",
  "Xác suất thống kê", "Toán học tính toán", "Mạng máy tính",
  "PP lập trình hướng đối tượng", "Kỹ thuật truyền thông", "Cơ sở hệ điều hành"
];

export default function AdaptivePage() {
  const [selectedSubject, setSelectedSubject] = useState(SUBJECTS[11]);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [loadingMap, setLoadingMap] = useState(false);
  const [selectedStep, setSelectedStep] = useState<any | null>(null);

  const getRecommendations = async () => {
    setLoadingMap(true);
    try {
      const res = await axios.get(`http://localhost:8000/api/adaptive/recommend/${selectedSubject}`);
      setAnalysisResult(res.data);
      toast.success('Đã tạo lộ trình');
    } catch (e) {
      toast.error('Không thể tạo lộ trình');
    } finally {
      setLoadingMap(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#F8FAFC] font-sans text-slate-800 flex flex-col pt-[80px] pb-4 px-6 overflow-hidden">
      <Toaster position="top-center" />

      <div className="flex-1 grid grid-cols-2 gap-6 min-h-0 w-full max-w-[1600px] mx-auto">
        <div className="flex flex-col gap-4 h-full min-h-0">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm shrink-0">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-orange-50 text-orange-600 rounded-lg shadow-sm border border-orange-100">
                <Map className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-800 uppercase tracking-tight">Cá nhân hóa lộ trình</h2>
                <p className="text-[10px] text-slate-500 font-medium">Dữ liệu từ bài kiểm tra năng lực</p>
              </div>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="w-full py-2.5 pl-3 pr-8 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-orange-500 appearance-none cursor-pointer transition-all shadow-inner"
                >
                  {SUBJECTS.map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
                <BookOpen className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              </div>

              <button
                onClick={getRecommendations}
                disabled={loadingMap}
                className="px-4 py-2.5 bg-slate-900 text-white text-[10px] font-black uppercase tracking-wider rounded-lg hover:bg-black transition-all flex items-center gap-1.5 disabled:opacity-70 shadow-md active:scale-95"
              >
                {loadingMap ? 'Đang tạo...' : (<><Sparkles className="w-3.5 h-3.5 text-orange-400" /> Tạo lộ trình</>)}
              </button>
            </div>
          </div>

          <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
            <div className="p-3 border-b border-slate-100 bg-slate-50/50 shrink-0">
              <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" /> Kế hoạch đề xuất
              </h3>
            </div>

            <div className="flex-1 overflow-y-auto p-3 custom-scrollbar space-y-2">
              {analysisResult && Array.isArray(analysisResult) ? (
                analysisResult.map((item: any, idx: number) => (
                  <div
                    key={idx}
                    onClick={() => { setSelectedStep(item); }}
                    className="group p-4 rounded-xl border border-slate-100 hover:border-orange-400 hover:bg-orange-50/30 cursor-pointer transition-all relative overflow-hidden bg-white"
                  >
                    <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                      <Zap className="w-10 h-10 text-orange-500" />
                    </div>
                    <div className="relative z-10">
                      <span className="inline-block px-2 py-0.5 bg-orange-100 text-orange-700 rounded-md text-[9px] font-black uppercase tracking-widest mb-1.5">
                        GIAI ĐOẠN {idx + 1}
                      </span>
                      <h4 className="text-sm font-bold text-slate-800 mb-1 line-clamp-2">{item.topic}</h4>
                      <p className="text-[10px] text-slate-500 font-medium leading-relaxed line-clamp-3">{item.action}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 opacity-40">
                  <GraduationCap className="w-12 h-12 text-slate-300 mb-3" />
                  <p className="text-xs font-bold text-slate-400">Chưa có lộ trình</p>
                  <p className="text-[10px] text-slate-400 mt-1">Chọn môn & Bấm tạo lộ trình</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col bg-white rounded-xl border border-slate-200 shadow-lg shadow-slate-200/50 overflow-hidden h-full min-h-0">
          <div className="h-14 border-b border-slate-100 flex items-center justify-between px-4 bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-md shadow-indigo-200">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide">Gia sư AI</h3>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                  <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider">Trực tuyến</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 custom-scrollbar">
            {!analysisResult ? (
              <div className="h-full flex flex-col items-center justify-center opacity-40">
                <p className="text-sm font-bold">Vui lòng chọn môn và tạo lộ trình bên trái.</p>
              </div>
            ) : !selectedStep ? (
              <div className="h-full flex flex-col items-center justify-center opacity-70 text-center">
                <p className="text-sm font-bold">Chọn một lộ trình (giai đoạn) ở cột trái để bắt đầu bài học.</p>
                <p className="text-xs text-slate-500 mt-2">Sau khi chọn, bài học tương tác sẽ hiện bên này.</p>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm font-bold">Bài học: {selectedStep.topic}</p>
                    <p className="text-xs text-slate-500">{selectedStep.action}</p>
                  </div>
                  <button onClick={() => setSelectedStep(null)} className="text-xs bg-white border border-slate-200 rounded-md px-2 py-1">Chọn lại</button>
                </div>
                <LessonPlayer subject={selectedSubject} topic={selectedStep.topic} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
