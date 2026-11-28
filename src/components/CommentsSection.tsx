import { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { CommentRecord, RW_OPTIONS, formatShortDate } from '../types';

interface CommentsSectionProps {
  comments: CommentRecord[];
  onSubmitComment: (payload: { name: string; rw: string; message: string }) => Promise<void>;
}

export default function CommentsSection({
  comments,
  onSubmitComment,
}: CommentsSectionProps) {
  const [name, setName] = useState('');
  const [rw, setRw] = useState('RW 015');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSent(false);

    if (!name.trim()) {
      setError('Mohon isi nama lengkap Anda.');
      return;
    }
    if (!message.trim()) {
      setError('Mohon tulis komentar atau pesan dukungan Anda.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitComment({
        name: name.trim(),
        rw: rw.trim(),
        message: message.trim(),
      });
      setName('');
      setMessage('');
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim komentar.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="dukungan" className="border-t border-white/10 bg-[#0A101E] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-blue-400">Suara dan Dukungan Warga</p>
          <h2 className="mt-1.5 font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            Komentar &amp; Dukungan Warga
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Bagikan semangat dan dukungan untuk Kontingen RW favorit Anda, atau masukan bagi Panitia
            PORDUS II.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Left Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0E1628] p-5 sm:p-6 space-y-4"
          >
            <div>
              <label htmlFor="comment-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                Nama Lengkap
              </label>
              <input
                id="comment-name"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh : Budi Santoso"
                className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none min-h-[44px]"
              />
            </div>

            <div>
              <label htmlFor="comment-rw" className="block text-xs font-medium text-slate-300 mb-1.5">
                Kontingen / Asal RW
              </label>
              <select
                id="comment-rw"
                value={rw}
                onChange={(e) => setRw(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none min-h-[44px]"
              >
                {RW_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
                <option value="Umum / Warga Wanajaya">Umum / Warga Wanajaya</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="comment-body" className="text-xs font-medium text-slate-300">
                  Komentar / Pesan Dukungan
                </label>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {message.length}/500
                </span>
              </div>
              <textarea
                id="comment-body"
                rows={4}
                maxLength={500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tulis dukungan Anda untuk tim RW atau panitia turnamen"
                className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none resize-y"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </p>
            )}

            {sent && (
              <p className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-200">
                Terima kasih! Dukungan Anda sudah ditampilkan.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50 min-h-[46px]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Mengirim...' : 'Kirim Komentar'}</span>
            </button>
          </form>

          {/* Right List */}
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0E1628] p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <h3 className="font-display text-base font-semibold text-white">Komentar Warga</h3>
              <span className="font-mono text-xs text-blue-300 tabular-nums">
                {comments.length} dukungan
              </span>
            </div>

            {comments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <MessageSquare className="h-9 w-9 text-slate-500" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-white">Belum ada Komentar</p>
                <p className="mt-1 max-w-sm text-xs text-slate-400">
                  Jadilah yang pertama memberikan dukungan untuk kontingen RW Anda!
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3 max-h-[440px] overflow-y-auto pr-1">
                {comments.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-white/10 bg-[#090F1D] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-white">{item.name}</span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="text-xs font-medium text-blue-400">{item.rw}</span>
                      </div>
                      <span className="text-xs text-slate-500">
                        {formatShortDate(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">{item.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
