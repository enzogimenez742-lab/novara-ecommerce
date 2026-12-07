import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/Feedback';
import { Stars } from '@/components/ui/Media';
import { ratingOf } from '@/lib/catalog';
import { AppError, errorMessage } from '@/lib/errors';
import { formatDate, randomId } from '@/lib/format';
import { delay } from '@/services/net';
import { useDb } from '@/store/db';
import { useSession, useToasts } from '@/store/client';
import { Link } from 'react-router-dom';
import type { Review } from '@/types';

export function ReviewsSection({ productId }: { productId: string }) {
  const reviews = useDb((s) => s.reviews);
  const userId = useSession((s) => s.userId);
  const user = useDb((s) => s.users.find((u) => u.id === userId));
  const notify = useToasts((s) => s.notify);
  const [rating, setRating] = useState(0);
  const [author, setAuthor] = useState('');
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<{ rating?: string; author?: string; comment?: string }>({});
  const [saving, setSaving] = useState(false);

  const own = useMemo(() => reviews.filter((r) => r.productId === productId), [reviews, productId]);
  const summary = ratingOf(productId, reviews);
  const alreadyReviewed = !!user && own.some((r) => r.userId === user.id);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (rating < 1) next.rating = 'Elegí una calificación de 1 a 5.';
    const name = user ? user.name : author.trim();
    if (name.length < 3) next.author = 'Ingresá tu nombre (mínimo 3 caracteres).';
    if (comment.trim().length < 10) next.comment = 'Escribí al menos 10 caracteres.';
    if (comment.length > 500) next.comment = 'La valoración no puede superar 500 caracteres.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const review: Review = {
        id: randomId('rv'),
        productId,
        userId: user?.id,
        author: name,
        rating,
        comment: comment.trim(),
        createdAt: new Date().toISOString(),
      };
      await delay(() => useDb.getState().addReview(review));
      setRating(0);
      setComment('');
      setAuthor('');
      notify('success', '¡Gracias por tu valoración!');
    } catch (err) {
      notify('error', 'No se pudo publicar', err instanceof AppError ? err.message : errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="reseñas-titulo" className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-12">
      <div>
        <h2 id="reseñas-titulo" className="font-display text-2xl font-bold">Valoraciones</h2>
        {summary.count === 0 ? (
          <p className="mt-2 text-sm text-ink-500">Todavía no hay valoraciones para este producto.</p>
        ) : (
          <div className="mt-3 flex items-center gap-4">
            <p className="font-display text-4xl font-extrabold sm:text-5xl">{summary.average.toFixed(1)}</p>
            <div>
              <Stars value={summary.average} size="md" />
              <p className="text-sm text-ink-500">{summary.count} {summary.count === 1 ? 'opinión' : 'opiniones'}</p>
            </div>
          </div>
        )}

        <form onSubmit={onSubmit} noValidate className="mt-8 flex flex-col gap-5 rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6 md:mt-10">
          <p className="font-semibold">Dejá tu valoración</p>
          {alreadyReviewed ? (
            <p className="text-sm text-ink-500">Ya valoraste este producto. ¡Gracias!</p>
          ) : (
            <>
              <fieldset>
                <legend className="mb-2 text-xs font-medium text-ink-700">Calificación</legend>
                <div className="flex gap-1" role="radiogroup" aria-label="Calificación">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={rating === n}
                      aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
                      onClick={() => setRating(n)}
                      className={`-m-1 p-1 text-3xl leading-none transition hover:scale-110 sm:text-2xl ${n <= rating ? 'text-amber-400' : 'text-neutral-300'}`}
                    >
                      ★
                    </button>
                  ))}
                </div>
                {errors.rating && <p role="alert" className="mt-1 text-xs text-red-600">{errors.rating}</p>}
              </fieldset>

              {user ? (
                <p className="text-sm text-ink-500">Publicando como <span className="font-medium text-ink-900">{user.name}</span></p>
              ) : (
                <TextField label="Tu nombre" value={author} onChange={(e) => setAuthor(e.target.value)} error={errors.author} />
              )}

              <TextAreaField label="Tu opinión" value={comment} onChange={(e) => setComment(e.target.value)} error={errors.comment} maxLength={500} hint={`${comment.length}/500`} />

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" loading={saving}>Publicar valoración</Button>
                {!user && (
                  <p className="text-xs text-ink-500">
                    <Link to="/ingresar" className="text-violet-700 underline">Ingresá</Link> para publicar con tu cuenta.
                  </p>
                )}
              </div>
            </>
          )}
        </form>
      </div>

      <div>
        {own.length === 0 ? (
          <EmptyState title="Sé la primera persona en opinar" description="Tu experiencia ayuda a otros compradores a decidir." />
        ) : (
          <ul className="flex flex-col divide-y divide-neutral-200">
            {own.map((r) => (
              <li key={r.id} className="py-6 first:pt-0">
                <div className="flex items-center justify-between gap-4">
                  <Stars value={r.rating} />
                  <time dateTime={r.createdAt} className="text-xs text-ink-400">{formatDate(r.createdAt)}</time>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink-700">{r.comment}</p>
                <p className="mt-2 text-xs font-medium text-ink-500">{r.author}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
