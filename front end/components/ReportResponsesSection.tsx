'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { Send, User } from 'lucide-react';
import type { Report, ReportResponse, User as UserType } from '@/types';
import { addReportResponse } from '@/services/reports';

interface ReportResponsesSectionProps {
  report: Report;
  currentUser: UserType;
  onResponseAdded?: (response: ReportResponse) => void;
}

export function ReportResponsesSection({
  report,
  currentUser,
  onResponseAdded,
}: ReportResponsesSectionProps) {
  const { toast } = useToast();
  const [newResponse, setNewResponse] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canAddResponse =
    currentUser.role.name === 'ADMIN' || currentUser.role.name === 'MASTER';

  const handleSubmitResponse = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newResponse.trim()) {
      toast({
        title: 'Error',
        description: 'Pesan response tidak boleh kosong',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await addReportResponse(report.id, {
        message: newResponse,
        adminId: currentUser.id,
      });

      if (response.success) {
        toast({
          title: 'Berhasil',
          description: 'Response berhasil ditambahkan',
        });

        setNewResponse('');

        if (onResponseAdded) {
          onResponseAdded(response.data);
        }
      } else {
        throw new Error(response.message);
      }
    } catch (error) {
      console.error('Error adding response:', error);
      toast({
        title: 'Error',
        description: 'Gagal menambahkan response',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd MMM yyyy, HH:mm', { locale: id });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <User className='h-5 w-5' />
          Responses ({report.responses?.length || 0})
        </CardTitle>
      </CardHeader>
      <CardContent className='space-y-4'>
        {/* Existing Responses */}
        {report.responses && report.responses.length > 0 ? (
          <div className='space-y-3'>
            {report.responses.map((response) => (
              <div
                key={response.id}
                className='border-l-4 border-blue-500 pl-4 py-2'
              >
                <div className='flex items-start justify-between'>
                  <div className='flex-1'>
                    <div className='flex items-center gap-2 mb-2'>
                      <Badge variant='outline'>{response.admin.name}</Badge>
                      <span className='text-sm text-muted-foreground'>
                        {formatDate(response.createdAt)}
                      </span>
                    </div>
                    <p className='text-sm leading-relaxed'>
                      {response.message}
                    </p>
                    {response.images && response.images.length > 0 && (
                      <div className='mt-2'>
                        <span className='text-xs text-muted-foreground'>
                          Attachments: {response.images.length} file(s)
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className='text-center text-muted-foreground py-6'>
            <User className='h-12 w-12 mx-auto mb-2 opacity-50' />
            <p>Belum ada response untuk laporan ini</p>
          </div>
        )}

        {/* Add New Response Form (Only for Admin/Master) */}
        {canAddResponse && (
          <form
            onSubmit={handleSubmitResponse}
            className='space-y-3 border-t pt-4'
          >
            <div>
              <Textarea
                placeholder='Tulis response untuk laporan ini...'
                value={newResponse}
                onChange={(e) => setNewResponse(e.target.value)}
                disabled={isSubmitting}
                rows={3}
                className='resize-none'
              />
            </div>
            <div className='flex justify-end'>
              <Button
                type='submit'
                disabled={isSubmitting || !newResponse.trim()}
                className='flex items-center gap-2'
              >
                <Send className='h-4 w-4' />
                {isSubmitting ? 'Mengirim...' : 'Kirim Response'}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
