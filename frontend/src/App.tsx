import { useEffect, useState } from 'react';
import { ApiError, apiRequest } from './api/client';
import type { Categorie } from './types/api';

export function App() {
  const [categories, setCategories] = useState<Categorie[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    apiRequest<Categorie[]>('/api/categories')
      .then((data) => {
        if (active) {
          setCategories(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError) {
          setError(err.message);
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Erreur inconnue lors du chargement des catégories.');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen p-8">
      <div className="mx-auto max-w-2xl rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-[var(--wf-ink)]">
          Well Fed — Gestion Restaurant
        </h1>
        <p className="mt-2 text-sm text-[var(--wf-ink-muted)]">
          Vérification de la passerelle API Spring Boot
        </p>

        {error !== null && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-[var(--wf-danger)]"
          >
            {error}
          </div>
        )}

        {error === null && categories === null && (
          <p className="mt-4 text-sm text-[var(--wf-ink-muted)]">
            Chargement des catégories…
          </p>
        )}

        {categories !== null && (
          <p className="mt-4 text-sm font-medium text-[var(--wf-success)]">
            {categories.length} catégorie(s) chargée(s) depuis /api/categories
          </p>
        )}
      </div>
    </main>
  );
}

export default App;
