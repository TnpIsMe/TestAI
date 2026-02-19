"use client";
import React, { useEffect, useState } from 'react';
import { listUploadedDocs, deleteDocument, downloadUrlFor, initAuthHeadersFromStorage } from '../services/api';
import { toast } from 'react-hot-toast';

export default function UploadedDocs() {
  // Only for teachers
  if (typeof window !== 'undefined' && (localStorage.getItem('X-User-Role') || 'student') !== 'teacher') {
    return null;
  }

  initAuthHeadersFromStorage();
  const [docs, setDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const data = await listUploadedDocs();
      setDocs(data || []);
    } catch (e) {
      console.error(e);
      toast.error('Không lấy được danh sách tài liệu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn chắc chắn muốn gỡ tài liệu này?')) return;
    setDeleting(id);
    try {
      await deleteDocument(id);
      toast.success('Đã gỡ tài liệu');
      setDocs((prev) => prev.filter(d => d.id !== id));
    } catch (e) {
      console.error(e);
      toast.error('Không thể gỡ tài liệu');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="p-4 bg-white rounded-md border border-slate-200">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold">Tài liệu đã nạp</h3>
        <button onClick={fetchDocs} className="text-xs text-slate-600 hover:underline">Làm mới</button>
      </div>

      {loading ? (
        <div className="text-xs text-slate-500">Đang tải...</div>
      ) : docs.length === 0 ? (
        <div className="text-xs text-slate-500">Chưa có tài liệu nào.</div>
      ) : (
        <div className="space-y-2">
          {docs.map(d => (
            <div key={d.id} className="flex items-center justify-between p-2 border rounded-md">
              <div>
                <div className="text-sm font-medium">{d.title}</div>
                <div className="text-[11px] text-slate-500">{d.subject} • bởi {d.uploader} • {(d.size/1024).toFixed(1)} KB</div>
              </div>
              <div className="flex items-center gap-2">
                <a href={downloadUrlFor(d.stored_name)} className="text-xs text-indigo-600 hover:underline">Tải</a>
                <button onClick={() => handleDelete(d.id)} disabled={deleting === d.id} className="text-xs text-red-600 hover:underline">{deleting === d.id ? 'Đang...' : 'Gỡ'}</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
