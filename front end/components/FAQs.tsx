'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, ChevronDown, ChevronUp } from 'lucide-react';
import { getActiveFAQs as getActiveBackendFAQs } from '@/services/faqs';
import { FAQFile } from '@/types';
import Image from 'next/image';

// Interface untuk FAQ berdasarkan struktur data dari backend
interface FAQ {
  id: string;
  question: string;
  answer: string;
  type: string;
  files: any[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export function FAQs() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFAQs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getActiveBackendFAQs();
      console.log('Fetched FAQs:', response);

      // Mengecek apakah response memiliki struktur yang benar
      if (response && response.success && response.data) {
        setFaqs(
          response.data.map((faq: any) => ({
            ...faq,
            files: faq.files ?? [],
          }))
        );
        console.log('data faqs:', response.data);
      } else {
        // Jika response tidak sesuai format yang diharapkan
        setError('Format data tidak sesuai');
      }
    } catch (error) {
      console.error('Error fetching FAQs:', error);
      setError('Gagal memuat FAQ. Silakan coba lagi nanti.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFAQs();
  }, [fetchFAQs]);

  const filteredFAQs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleFAQ = (faqId: string) => {
    setExpandedFAQ(expandedFAQ === faqId ? null : faqId);
  };

  // Function untuk memformat teks answer yang mungkin memiliki line breaks
  const formatAnswer = (answer: string) => {
    return answer.split('\n').map((line, index) => (
      <span key={index}>
        {line}
        {index < answer.split('\n').length - 1 && <br />}
      </span>
    ));
  };

  // Function untuk mendapatkan badge color berdasarkan type
  const getTypeBadgeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'file':
        return 'bg-green-100 text-green-800';
      case 'article':
        return 'bg-blue-100 text-blue-800';
      case 'text':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className='space-y-6'>
      <div>
        <h2 className='text-2xl font-bold text-gray-900 mb-2'>
          Frequently Asked Questions
        </h2>
        <p className='text-gray-600'>
          Temukan jawaban untuk pertanyaan yang sering diajukan
        </p>
      </div>

      <div className='relative'>
        <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5' />
        <input
          type='text'
          placeholder='Cari FAQ...'
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
        />
      </div>

      {/* Tambahkan tombol refresh */}
      <div className='flex justify-end'>
        <button
          onClick={fetchFAQs}
          disabled={isLoading}
          className='px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200'
        >
          {isLoading ? 'Memuat...' : 'Refresh FAQ'}
        </button>
      </div>

      <div className='space-y-4'>
        {isLoading ? (
          <div className='text-center py-8'>
            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2'></div>
            <p className='text-gray-500'>Memuat FAQ...</p>
          </div>
        ) : error ? (
          <div className='text-center py-8'>
            <div className='bg-red-50 border border-red-200 rounded-lg p-4'>
              <p className='text-red-600'>{error}</p>
              <button
                onClick={fetchFAQs}
                className='mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200'
              >
                Coba Lagi
              </button>
            </div>
          </div>
        ) : filteredFAQs.length === 0 ? (
          <div className='text-center py-8'>
            <p className='text-gray-500'>
              {searchTerm
                ? 'Tidak ada FAQ yang sesuai dengan pencarian Anda'
                : 'Belum ada FAQ yang tersedia'}
            </p>
          </div>
        ) : (
          filteredFAQs.map((faq) => (
            <div
              key={faq.id}
              className='border border-gray-200 rounded-lg overflow-hidden'
            >
              <button
                onClick={() => toggleFAQ(faq.id)}
                className='w-full px-6 py-4 text-left bg-gray-50 hover:bg-gray-100 transition-colors duration-200 flex items-center justify-between'
              >
                <div className='flex-1'>
                  <h3 className='text-lg font-medium text-gray-900 mb-2'>
                    {faq.question}
                  </h3>
                  <div className='flex items-center gap-2'>
                    <span
                      className={`inline-block px-2 py-1 text-xs rounded-full ${getTypeBadgeColor(
                        faq.type
                      )}`}
                    >
                      {faq.type}
                    </span>
                    {faq.files && faq.files.length > 0 && (
                      <span className='inline-block px-2 py-1 text-xs bg-orange-100 text-orange-800 rounded-full'>
                        {faq.files.length} file(s)
                      </span>
                    )}
                  </div>
                </div>
                {expandedFAQ === faq.id ? (
                  <ChevronUp className='w-5 h-5 text-gray-500 flex-shrink-0 ml-4' />
                ) : (
                  <ChevronDown className='w-5 h-5 text-gray-500 flex-shrink-0 ml-4' />
                )}
              </button>
              {expandedFAQ === faq.id && (
                <div className='px-6 py-4 bg-white border-t border-gray-200'>
                  <div className='text-gray-700 leading-relaxed mb-4'>
                    {formatAnswer(faq.answer)}
                  </div>

                  <Image
                    src={faq.files[0]}
                    alt={'faq-image-' + faq.id}
                    width={500}
                    height={300}
                  />

                  {/* Menampilkan informasi tambahan */}
                  <div className='text-xs text-gray-500 border-t border-gray-100 pt-3 mt-3'>
                    <div className='flex flex-wrap gap-4'>
                      <span>
                        Dibuat:{' '}
                        {new Date(faq.createdAt).toLocaleDateString('id-ID')}
                      </span>
                      <span>
                        Diperbarui:{' '}
                        {new Date(faq.updatedAt).toLocaleDateString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Menampilkan total FAQ */}
      {!isLoading && !error && (
        <div className='text-center text-sm text-gray-500'>
          Menampilkan {filteredFAQs.length} dari {faqs.length} FAQ
          {searchTerm && ` untuk "${searchTerm}"`}
        </div>
      )}
    </div>
  );
}
