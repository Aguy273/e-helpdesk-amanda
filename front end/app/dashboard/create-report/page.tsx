'use client';

import type React from 'react';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, ImageIcon } from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { Navbar } from '@/components/Navbar';

export default function CreateReportPage() {
  const { user, isAuthenticated, addReport } = useUserStore();
  const router = useRouter();
  const [formData, setFormData] = useState({
    problemType: '',
    description: '',
    reporterName: '',
    phoneNumber: '',
  });
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
    // Only staff can create reports
    if (user && user.role?.name !== 'STAFF') {
      router.push('/dashboard');
    }
  }, [isAuthenticated, user, router]);

  if (!isAuthenticated || !user || user.role?.name !== 'STAFF') {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
          <p className='mt-4 text-gray-600'>Memuat...</p>
        </div>
      </div>
    );
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (
      !formData.problemType ||
      !formData.description ||
      !formData.reporterName ||
      !formData.phoneNumber
    ) {
      alert('Semua field harus diisi.');
      setIsSubmitting(false);
      return;
    }

    try {
      // Import createReport API
      const { createReport } = await import('@/services/reports');

      // Create title based on problem type
      const title = `${
        formData.problemType === 'software'
          ? 'Software'
          : formData.problemType === 'hardware'
          ? 'Hardware'
          : 'Other'
      } Issue - ${formData.reporterName}`;

      // Prepare report data
      const reportData = {
        title: title,
        description: formData.description,
        userId: user!.id,
      };

      // Prepare files array (convert single selectedImage to array if exists)
      const files = selectedImage ? [selectedImage] : undefined;

      // Call backend API with FormData support
      const response = await createReport(reportData, files);

      if (response.success) {
        // Also add to local store for immediate UI update
        addReport({
          title: title,
          description: formData.description,
          userId: user!.id,
          status: 'PENDING',
          images: selectedImage ? [selectedImage.name] : [],
          updatedAt: new Date().toISOString(),
          user: {
            id: user!.id,
            name: user!.name,
            email: user!.email,
            role: user!.role,
          },
          responses: [],
          // Legacy fields untuk backward compatibility
          createdBy: user!.id,
          reporterName: formData.reporterName,
          phoneNumber: formData.phoneNumber,
          problemType: formData.problemType,
        });
        alert('Laporan berhasil dibuat!');
        router.push('/dashboard');
      } else {
        throw new Error(response.message || 'Failed to create report');
      }
    } catch (error) {
      console.error('Failed to create report:', error);
      alert('Gagal membuat laporan. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar showCreateReport />

      <main className='max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8'>
        <div className='mb-6 lg:mb-8 bg-white rounded-xl lg:rounded-2xl p-4 sm:p-6 shadow-sm'>
          <h1 className='text-2xl sm:text-3xl font-bold text-gray-900'>
            Buat Laporan Baru
          </h1>
          <p className='text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base'>
            Isi detail laporan Anda di bawah ini.
          </p>
        </div>

        <div className='bg-white rounded-xl lg:rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8'>
          <form onSubmit={handleSubmit}>
            <div className='grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8'>
              {/* Left Side - Image Upload */}
              <div className='flex flex-col items-center'>
                <div className='w-full max-w-md'>
                  <div
                    className={`
                      relative border-2 border-dashed border-gray-300 rounded-xl lg:rounded-2xl p-4 sm:p-6 lg:p-8 text-center
                      hover:border-gray-400 transition-colors duration-200 cursor-pointer
                      ${imagePreview ? 'border-blue-400' : ''}
                    `}
                    onClick={() =>
                      document.getElementById('image-upload')?.click()
                    }
                  >
                    {imagePreview ? (
                      <div className='relative'>
                        <img
                          src={imagePreview || '/placeholder.svg'}
                          alt='Preview'
                          className='w-full h-32 sm:h-40 lg:h-48 object-cover rounded-lg'
                        />
                        <div className='absolute inset-0 bg-black bg-opacity-50 rounded-lg flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-200'>
                          <span className='text-white text-xs sm:text-sm px-2 text-center'>
                            Klik untuk mengubah gambar
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className='py-8 sm:py-10 lg:py-12'>
                        <div className='w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 mx-auto mb-3 lg:mb-4 border-2 border-gray-400 rounded-lg flex items-center justify-center'>
                          <ImageIcon className='w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-gray-400' />
                        </div>
                        <p className='text-gray-600 text-base sm:text-lg mb-2'>
                          Upload Gambar
                        </p>
                        <p className='text-gray-400 text-xs sm:text-sm'>
                          Klik untuk memilih gambar
                        </p>
                      </div>
                    )}
                    <input
                      id='image-upload'
                      type='file'
                      accept='image/*'
                      onChange={handleImageChange}
                      className='hidden'
                    />
                  </div>

                  <button
                    type='button'
                    onClick={() =>
                      document.getElementById('image-upload')?.click()
                    }
                    className='w-full mt-3 sm:mt-4 bg-teal-700 text-white py-2 sm:py-3 px-4 sm:px-6 rounded-lg hover:bg-teal-800 transition-colors duration-200 flex items-center justify-center space-x-2 text-sm sm:text-base'
                  >
                    <Upload className='w-4 h-4 sm:w-5 sm:h-5' />
                    <span>Pilih Gambar</span>
                  </button>
                </div>
              </div>

              {/* Right Side - Form Fields */}
              <div className='space-y-4 sm:space-y-6'>
                {/* Nama Pembuat Laporan */}
                <div>
                  <label
                    htmlFor='reporterName'
                    className='block text-sm sm:text-base lg:text-lg font-medium text-gray-700 mb-2 sm:mb-3'
                  >
                    Nama Pembuat Laporan
                  </label>
                  <input
                    id='reporterName'
                    type='text'
                    value={formData.reporterName}
                    onChange={(e) =>
                      setFormData({ ...formData, reporterName: e.target.value })
                    }
                    className='w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-700 bg-gray-50 text-sm sm:text-base'
                    placeholder='Masukkan nama lengkap'
                    required
                  />
                </div>

                {/* Nomor Telepon/WhatsApp */}
                <div>
                  <label
                    htmlFor='phoneNumber'
                    className='block text-sm sm:text-base lg:text-lg font-medium text-gray-700 mb-2 sm:mb-3'
                  >
                    Nomor Telepon/WhatsApp
                  </label>
                  <input
                    id='phoneNumber'
                    type='tel'
                    value={formData.phoneNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, phoneNumber: e.target.value })
                    }
                    className='w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-700 bg-gray-50 text-sm sm:text-base'
                    placeholder='Contoh: 08123456789'
                    required
                  />
                </div>

                {/* Jenis Masalah */}
                <div>
                  <label
                    htmlFor='problemType'
                    className='block text-sm sm:text-base lg:text-lg font-medium text-gray-700 mb-2 sm:mb-3'
                  >
                    Jenis masalah
                  </label>
                  <select
                    id='problemType'
                    value={formData.problemType}
                    onChange={(e) =>
                      setFormData({ ...formData, problemType: e.target.value })
                    }
                    className='w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-700 bg-gray-50 text-sm sm:text-base'
                    required
                  >
                    <option value=''>Pilih jenis masalah</option>
                    <option value='software'>Software</option>
                    <option value='hardware'>Hardware</option>
                    <option value='other'>Dan lain-lain</option>
                  </select>
                </div>

                {/* Permasalahan */}
                <div>
                  <label
                    htmlFor='description'
                    className='block text-sm sm:text-base lg:text-lg font-medium text-gray-700 mb-2 sm:mb-3'
                  >
                    Permasalahan
                  </label>
                  <textarea
                    id='description'
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className='w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none bg-gray-50 text-sm sm:text-base'
                    rows={6}
                    placeholder='Masukkan deskripsi masalah...'
                    required
                  />
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className='flex justify-center sm:justify-end mt-6 sm:mt-8'>
              <button
                type='submit'
                disabled={isSubmitting}
                className='w-full sm:w-auto bg-teal-700 text-white py-2 sm:py-3 px-6 sm:px-8 rounded-lg hover:bg-teal-800 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base lg:text-lg font-medium'
              >
                {isSubmitting ? 'Mengirim...' : 'Submit'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
