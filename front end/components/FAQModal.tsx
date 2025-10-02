'use client';

import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, FileText, Trash2, Download } from 'lucide-react';
import type { FAQItem, FAQFile } from '@/types';

interface FAQModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any, files?: File[]) => void;
  editingFAQ?: FAQItem | null;
  title: string;
}

export function FAQModal({
  isOpen,
  onClose,
  onSubmit,
  editingFAQ,
  title,
}: FAQModalProps) {
  const [formData, setFormData] = useState({
    question: '',
    answer: '',
    content: '',
    category: '',
    type: 'TEXT' as 'TEXT' | 'ARTICLE' | 'FILE',
    isActive: true,
  });

  const [files, setFiles] = useState<File[]>([]);
  const [existingFiles, setExistingFiles] = useState<FAQFile[]>([]);
  const [filesToRemove, setFilesToRemove] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingFAQ) {
      setFormData({
        question: editingFAQ.question || '',
        answer: editingFAQ.answer || '',
        content: editingFAQ.content || '',
        category: editingFAQ.category || '',
        type: editingFAQ.type || 'TEXT',
        isActive: editingFAQ.isActive ?? true,
      });
      setExistingFiles(editingFAQ.files || []);
      setFiles([]);
      setFilesToRemove([]);
    } else {
      setFormData({
        question: '',
        answer: '',
        content: '',
        category: '',
        type: 'TEXT',
        isActive: true,
      });
      setExistingFiles([]);
      setFiles([]);
      setFilesToRemove([]);
    }
  }, [editingFAQ, isOpen]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...selectedFiles]);
  };

  const removeNewFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingFile = (fileId: string) => {
    setFilesToRemove((prev) => [...prev, fileId]);
    setExistingFiles((prev) => prev.filter((file) => file.id !== fileId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const submitData = {
      ...formData,
      filesToRemove: filesToRemove.length > 0 ? filesToRemove : undefined,
    };

    onSubmit(submitData, files.length > 0 ? files : undefined);
    onClose();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return (
      Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    );
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return '🖼️';
    if (mimeType.startsWith('video/')) return '🎥';
    if (mimeType.includes('pdf')) return '📄';
    if (mimeType.includes('word') || mimeType.includes('doc')) return '📝';
    return '📁';
  };

  return (
    <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
      <div className='bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto'>
        <div className='sticky top-0 bg-white border-b border-gray-200 p-6'>
          <div className='flex items-center justify-between'>
            <h2 className='text-xl font-semibold text-gray-900'>{title}</h2>
            <button
              onClick={onClose}
              className='text-gray-400 hover:text-gray-600 transition-colors duration-200'
            >
              <X className='w-6 h-6' />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className='p-6 space-y-6'>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-3'>
              Jenis FAQ
            </label>
            <div className='grid grid-cols-3 gap-4'>
              <button
                type='button'
                onClick={() => setFormData({ ...formData, type: 'TEXT' })}
                className={`p-4 border-2 rounded-lg text-center transition-all duration-200 ${
                  formData.type === 'TEXT'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <FileText className='w-8 h-8 mx-auto mb-2' />
                <div className='font-medium'>Text FAQ</div>
                <div className='text-xs text-gray-500'>
                  Pertanyaan & jawaban teks
                </div>
              </button>

              <button
                type='button'
                onClick={() => setFormData({ ...formData, type: 'ARTICLE' })}
                className={`p-4 border-2 rounded-lg text-center transition-all duration-200 ${
                  formData.type === 'ARTICLE'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <FileText className='w-8 h-8 mx-auto mb-2' />
                <div className='font-medium'>Artikel</div>
                <div className='text-xs text-gray-500'>
                  Konten artikel lengkap
                </div>
              </button>

              <button
                type='button'
                onClick={() => setFormData({ ...formData, type: 'FILE' })}
                className={`p-4 border-2 rounded-lg text-center transition-all duration-200 ${
                  formData.type === 'FILE'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <Upload className='w-8 h-8 mx-auto mb-2' />
                <div className='font-medium'>File & Media</div>
                <div className='text-xs text-gray-500'>
                  Dengan lampiran file
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className='block text-sm font-medium text-gray-700 mb-2'>
              Kategori
            </label>
            <input
              type='text'
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
              placeholder='Masukkan kategori FAQ...'
            />
          </div>

          <div>
            <label className='block text-sm font-medium text-gray-700 mb-2'>
              {formData.type === 'ARTICLE' ? 'Judul Artikel' : 'Pertanyaan'}
            </label>
            <input
              type='text'
              value={formData.question}
              onChange={(e) =>
                setFormData({ ...formData, question: e.target.value })
              }
              className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
              placeholder={
                formData.type === 'ARTICLE'
                  ? 'Masukkan judul artikel...'
                  : 'Masukkan pertanyaan...'
              }
              required
            />
          </div>

          {formData.type === 'TEXT' && (
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-2'>
                Jawaban
              </label>
              <textarea
                value={formData.answer}
                onChange={(e) =>
                  setFormData({ ...formData, answer: e.target.value })
                }
                className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                rows={4}
                placeholder='Masukkan jawaban...'
                required
              />
            </div>
          )}

          {formData.type === 'ARTICLE' && (
            <>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>
                  Ringkasan
                </label>
                <textarea
                  value={formData.answer}
                  onChange={(e) =>
                    setFormData({ ...formData, answer: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                  rows={2}
                  placeholder='Ringkasan singkat artikel...'
                  required
                />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>
                  Konten Artikel
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                  rows={8}
                  placeholder='Tulis konten artikel lengkap di sini...'
                />
              </div>
            </>
          )}

          {formData.type === 'FILE' && (
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-2'>
                Deskripsi
              </label>
              <textarea
                value={formData.answer}
                onChange={(e) =>
                  setFormData({ ...formData, answer: e.target.value })
                }
                className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
                rows={3}
                placeholder='Deskripsi file atau media...'
                required
              />
            </div>
          )}

          {(formData.type === 'FILE' || formData.type === 'ARTICLE') && (
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-2'>
                {formData.type === 'ARTICLE'
                  ? 'Gambar Pendukung (Opsional)'
                  : 'Upload File/Media'}
              </label>

              <div className='border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors'>
                <input
                  ref={fileInputRef}
                  type='file'
                  multiple
                  accept='image/*,video/*,.pdf,.doc,.docx,.txt'
                  onChange={handleFileUpload}
                  className='hidden'
                />
                <Upload className='w-12 h-12 mx-auto text-gray-400 mb-4' />
                <p className='text-gray-600 mb-2'>
                  Klik untuk upload file atau drag & drop
                </p>
                <p className='text-sm text-gray-500'>
                  Mendukung: Gambar, Video, PDF, DOC, TXT
                </p>
                <button
                  type='button'
                  onClick={() => fileInputRef.current?.click()}
                  className='mt-4 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors'
                >
                  Pilih File
                </button>
              </div>

              {existingFiles.length > 0 && (
                <div className='mt-4 space-y-2'>
                  <h4 className='font-medium text-gray-700'>File Tersimpan:</h4>
                  {existingFiles.map((file) => (
                    <div
                      key={file.id}
                      className='flex items-center justify-between p-3 bg-gray-50 rounded-lg'
                    >
                      <div className='flex items-center space-x-3'>
                        <div className='w-12 h-12 bg-blue-100 rounded flex items-center justify-center text-2xl'>
                          {getFileIcon(file.mimeType)}
                        </div>
                        <div>
                          <p className='font-medium text-gray-900'>
                            {file.originalName}
                          </p>
                          <p className='text-sm text-gray-500'>
                            {formatFileSize(file.size)}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <button
                          type='button'
                          onClick={() => window.open(file.filePath, '_blank')}
                          className='text-blue-600 hover:text-blue-800'
                        >
                          <Download className='w-4 h-4' />
                        </button>
                        <button
                          type='button'
                          onClick={() => removeExistingFile(file.id)}
                          className='text-red-600 hover:text-red-800'
                        >
                          <Trash2 className='w-4 h-4' />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {files.length > 0 && (
                <div className='mt-4 space-y-2'>
                  <h4 className='font-medium text-gray-700'>
                    File Baru (Akan Diupload):
                  </h4>
                  {files.map((file, index) => (
                    <div
                      key={index}
                      className='flex items-center justify-between p-3 bg-green-50 rounded-lg'
                    >
                      <div className='flex items-center space-x-3'>
                        <div className='w-12 h-12 bg-green-100 rounded flex items-center justify-center text-2xl'>
                          {getFileIcon(file.type)}
                        </div>
                        <div>
                          <p className='font-medium text-gray-900'>
                            {file.name}
                          </p>
                          <p className='text-sm text-gray-500'>
                            {formatFileSize(file.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        type='button'
                        onClick={() => removeNewFile(index)}
                        className='text-red-600 hover:text-red-800'
                      >
                        <Trash2 className='w-4 h-4' />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className='flex items-center'>
            <input
              type='checkbox'
              id='isActive'
              checked={formData.isActive}
              onChange={(e) =>
                setFormData({ ...formData, isActive: e.target.checked })
              }
              className='mr-2'
            />
            <label htmlFor='isActive' className='text-sm text-gray-700'>
              FAQ Aktif (Tampil untuk staff)
            </label>
          </div>

          <div className='flex space-x-3 pt-4 border-t border-gray-200'>
            <button
              type='button'
              onClick={onClose}
              className='flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors duration-200'
            >
              Batal
            </button>
            <button
              type='submit'
              className='flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-200'
            >
              {editingFAQ ? 'Update FAQ' : 'Buat FAQ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
