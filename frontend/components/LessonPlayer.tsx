"use client";
import React, { useState } from 'react';
import api, { startLesson, submitLessonAnswer } from '../services/api';
import { toast } from 'react-hot-toast';

interface Props {
  subject: string;
  topic?: string | null;
}

export default function LessonPlayer({ subject, topic = null }: Props) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [question, setQuestion] = useState<any | null>(null);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<any | null>(null);
  const [finished, setFinished] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const handleStart = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await startLesson(subject, 8, topic || undefined);
      if (res && res.session_id) {
        setSessionId(res.session_id);
        setQuestion(res.first_question || null);
        setFinished(false);
        toast.success('Bắt đầu bài học');
      } else {
        toast.error('Không thể bắt đầu bài học');
      }
    } catch (e) {
      console.error(e);
      toast.error('Lỗi khi bắt đầu bài học');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!sessionId || !question) return;
    if (!answer.trim()) {
      toast.error('Vui lòng nhập đáp án.');
      return;
    }
    setLoading(true);
    try {
      const res = await submitLessonAnswer(sessionId, answer);
      if (res.error) {
        toast.error(res.error);
      } else {
        setFeedback(res);
        setFinished(Boolean(res.finished));
        setQuestion(res.next_question || null);
        setAnswer('');
      }
    } catch (e) {
      console.error(e);
      toast.error('Lỗi khi gửi đáp án');
    } finally {
      setLoading(false);
    }
  };

  const handleRestart = () => {
    setSessionId(null);
    setQuestion(null);
    setAnswer('');
    setFeedback(null);
    setFinished(false);
  };

  return (
    <div className="p-4">
      {!sessionId ? (
        <div className="space-y-3">
          <p className="text-sm font-bold">Bài học tương tác: {subject}</p>
          <p className="text-xs text-slate-500">AI sẽ sinh câu hỏi từng bước, bạn trả lời, AI chấm và hỏi tiếp.</p>
          <div className="flex gap-2">
            <button onClick={handleStart} disabled={loading} className="py-2 px-3 bg-indigo-600 text-white rounded-md text-xs font-bold cursor-pointer">Bắt đầu bài học</button>
            <button onClick={() => handleStart()} disabled={loading} className="py-2 px-3 bg-white border border-slate-200 rounded-md text-xs cursor-pointer">Bắt đầu (8 câu)</button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {question ? (
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">Câu hỏi {question.position}/{question.total}</p>
                  <p className="text-xs text-slate-500">{subject}{topic ? ` — ${topic}` : ''}</p>
                </div>
                <div>
                  <span className="text-xs px-2 py-1 rounded-md border">
                    {question.difficulty === 'easy' ? 'Dễ' : question.difficulty === 'medium' ? 'Trung bình' : 'Khó'}
                  </span>
                </div>
              </div>

              <div className="mt-2 p-3 bg-white border border-slate-200 rounded-md text-sm">{question.question}</div>

              <div className="mt-2 flex gap-2">
                <button onClick={() => setShowHint((s) => !s)} className="py-1 px-2 bg-yellow-100 border border-yellow-300 text-xs rounded-md cursor-pointer">Gợi ý</button>
                <button onClick={handleSubmit} disabled={loading} className="py-1 px-3 bg-emerald-600 text-white rounded-md text-xs font-bold cursor-pointer">Nộp</button>
                <button onClick={handleRestart} className="py-1 px-3 bg-white border border-slate-200 rounded-md text-xs cursor-pointer">Kết thúc</button>
              </div>

              {showHint && (
                <div className="mt-2 p-3 bg-slate-50 border border-slate-100 rounded-md text-sm">
                  <p className="text-xs text-slate-600 font-medium">Gợi ý:</p>
                  <p className="text-sm mt-1">{(question.followups && question.followups.length > 0) ? question.followups[0] : 'Không có gợi ý.'}</p>
                </div>
              )}

              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                rows={4}
                className="w-full mt-2 p-2 border border-slate-200 rounded-md text-sm"
                placeholder="Viết đáp án của bạn ở đây..."
              />
            </div>
          ) : (
            <div className="p-3 bg-slate-50 rounded-md text-sm">
              {finished ? (
                <div>
                  <p className="font-bold">Bài học kết thúc 🎉</p>
                  <p className="text-xs text-slate-600 mt-1">Bạn có thể bắt đầu lại hoặc chuyển sang chủ đề khác.</p>
                  <div className="mt-2">
                    <button onClick={handleRestart} className="py-2 px-3 bg-indigo-600 text-white rounded-md text-xs font-bold cursor-pointer">Bắt đầu lại</button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-600">Đang chờ câu hỏi tiếp theo...</p>
              )}
            </div>
          )}

          {feedback && (
            <div className="mt-2 p-3 bg-white border border-slate-200 rounded-md text-sm">
              <p className="font-bold">Phản hồi:</p>
              <p className="text-sm mt-1">{feedback.feedback || JSON.stringify(feedback)}</p>
              <div className="flex gap-3 mt-2 text-xs text-slate-500">
                <div>Điểm: {feedback.score ?? '-'}</div>
                <div>Gợi ý: {feedback.suggestion}</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
