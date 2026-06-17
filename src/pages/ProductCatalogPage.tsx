import { useState, useEffect, useCallback } from 'react';
import { Upload, FileText, Calendar, CheckCircle, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useNotification } from '../hooks/useNotification';
import api from '../services/api';

interface CatalogUpload {
  _id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  createdAt: string;
}

export default function ProductCatalogPage() {
  const { notify, NotificationBanner } = useNotification();
  const [uploads, setUploads] = useState<CatalogUpload[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fetchUploads = useCallback(async () => {
    try {
      const res = await api.get('/vendor-catalog-requests/my-uploads');
      setUploads(res.data.data || []);
    } catch {
      notify.error('Failed to fetch uploads');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUploads(); }, [fetchUploads]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploading(true);
      await api.post('/vendor-catalog-requests/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      notify.success('File uploaded successfully');
      fetchUploads();
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  return (
    <div className="p-6">
      {NotificationBanner}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FileText size={28} />
          Product Catalog
        </h1>
        <p className="text-gray-600 mt-1">Upload your product catalog files</p>
      </div>

      {/* Upload Section */}
      <div className="bg-white rounded-lg shadow p-8 mb-6">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-8 cursor-pointer hover:border-violet-500 transition-colors">
          {uploading ? (
            <Loader2 className="w-12 h-12 text-violet-500 animate-spin mb-3" />
          ) : (
            <Upload className="w-12 h-12 text-gray-400 mb-3" />
          )}
          <span className="text-lg font-medium text-gray-700">
            {uploading ? 'Uploading...' : 'Click to upload a file'}
          </span>
          <span className="text-sm text-gray-500 mt-1">
            PDF, Excel, CSV, Word, or Image files (max 10MB)
          </span>
          <input
            type="file"
            className="hidden"
            onChange={handleUpload}
            disabled={uploading}
            accept=".pdf,.xlsx,.xls,.csv,.doc,.docx,.jpg,.jpeg,.png"
          />
        </label>
      </div>

      {/* Uploaded Files */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Uploaded Files</h2>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500" />
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        ) : uploads.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">No files uploaded yet</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {uploads.map((file) => (
              <div key={file._id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <CheckCircle className="text-green-500" size={20} />
                  <div>
                    <p className="font-medium text-gray-900">{file.fileName}</p>
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar size={14} />
                        {format(new Date(file.createdAt), 'MMM dd, yyyy hh:mm a')}
                      </span>
                      {file.fileSize && <span>{formatSize(file.fileSize)}</span>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
