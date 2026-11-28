import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AppShell } from './components/layout/AppShell';
import { PageHeader } from './components/layout/PageHeader';

interface PlaceholderSectionProps {
  title: string;
  subtitle: string;
}

function PlaceholderSection({ title, subtitle }: PlaceholderSectionProps) {
  return (
    <section>
      <PageHeader title={title} subtitle={subtitle} />
    </section>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route
            index
            element={
              <PlaceholderSection
                title="Tableau de bord"
                subtitle="Vue d'ensemble des ventes, commandes et alertes de stock"
              />
            }
          />
          <Route
            path="menu"
            element={
              <PlaceholderSection
                title="Menu & Catégories"
                subtitle="Gestion des catégories et des plats de la carte"
              />
            }
          />
          <Route
            path="orders"
            element={
              <PlaceholderSection
                title="Commandes"
                subtitle="Suivi des commandes et prise de commande"
              />
            }
          />
          <Route
            path="tables"
            element={
              <PlaceholderSection
                title="Tables & Réservations"
                subtitle="Gestion des tables en salle et réservations clients"
              />
            }
          />
          <Route
            path="deliveries"
            element={
              <PlaceholderSection
                title="Livraisons"
                subtitle="Dispatch des livraisons et disponibilité des livreurs"
              />
            }
          />
          <Route
            path="inventory"
            element={
              <PlaceholderSection
                title="Inventaire"
                subtitle="Suivi des stocks d'ingrédients et recettes des plats"
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
