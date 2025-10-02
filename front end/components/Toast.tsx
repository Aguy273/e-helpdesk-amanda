import { useState } from 'react';
import { Check, X, Info, AlertTriangle } from 'lucide-react';

interface ToastProps {
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  isVisible: boolean;
  onClose: () => void;
}

export function Toast({ type, message, isVisible, onClose }: ToastProps) {
  if (!isVisible) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <Check className='h-5 w-5' />;
      case 'error':
        return <X className='h-5 w-5' />;
      case 'warning':
        return <AlertTriangle className='h-5 w-5' />;
      default:
        return <Info className='h-5 w-5' />;
    }
  };

  const getColorClasses = () => {
    switch (type) {
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'error':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      default:
        return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  return (
    <div
      className={`fixed top-4 right-4 z-50 max-w-md p-4 border rounded-lg shadow-lg ${getColorClasses()} animate-slide-in-right`}
    >
      <div className='flex items-start space-x-3'>
        <div className='flex-shrink-0'>{getIcon()}</div>
        <div className='flex-1'>
          <p className='text-sm font-medium'>{message}</p>
        </div>
        <button
          onClick={onClose}
          className='flex-shrink-0 text-current hover:opacity-70'
        >
          <X className='h-4 w-4' />
        </button>
      </div>
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = useState<{
    type: 'success' | 'error' | 'info' | 'warning';
    message: string;
    isVisible: boolean;
  }>({
    type: 'info',
    message: '',
    isVisible: false,
  });

  const showToast = (
    type: 'success' | 'error' | 'info' | 'warning',
    message: string,
    duration: number = 5000
  ) => {
    setToast({ type, message, isVisible: true });

    setTimeout(() => {
      setToast((prev) => ({ ...prev, isVisible: false }));
    }, duration);
  };

  const hideToast = () => {
    setToast((prev) => ({ ...prev, isVisible: false }));
  };

  return {
    toast,
    showToast,
    hideToast,
  };
}
