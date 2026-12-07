export type StatutCommande =
  | 'EN_ATTENTE'
  | 'EN_PREPARATION'
  | 'PRETE'
  | 'LIVREE'
  | 'ANNULEE';

export type TypeCommande = 'SUR_PLACE' | 'A_EMPORTER' | 'LIVRAISON';

export type StatutReservation = 'EN_ATTENTE' | 'CONFIRMEE' | 'ANNULEE';

export type StatutLivraison = 'EN_ATTENTE' | 'EN_COURS' | 'LIVREE';

export interface Categorie {
  id: number;
  nom: string;
  description: string | null;
}

export interface Plat {
  id: number;
  nom: string;
  description: string | null;
  prix: number;
  disponible: boolean;
  categorie: Categorie | null;
}

export interface PlatInput {
  nom: string;
  description?: string | null;
  prix: number;
  disponible?: boolean;
  categorie?: { id: number } | null;
}

export interface LigneCommande {
  id: number;
  quantite: number;
  prixUnitaire: number;
  sousTotal: number;
  plat: Plat;
}

export interface Commande {
  id: number;
  nomClient: string;
  telephoneClient: string;
  dateHeureCommande: string;
  statut: StatutCommande;
  typeCommande: TypeCommande;
  total: number;
  lignesCommande: LigneCommande[];
}

export interface CommandeCreateInput {
  nomClient: string;
  telephoneClient: string;
  typeCommande: TypeCommande;
  lignesCommande: Array<{
    quantite: number;
    plat: { id: number };
  }>;
}

export interface AjoutLigneRequest {
  platId: number;
  quantite: number;
}

export interface TableRestaurant {
  id: number;
  numero: number;
  capacite: number;
  emplacement: string | null;
  disponible: boolean;
}

export interface Reservation {
  id: number;
  dateHeure: string;
  nbPersonnes: number;
  nomClient: string;
  telephone: string | null;
  statut: StatutReservation;
  tableRestaurant: TableRestaurant | null;
}

export interface Livreur {
  id: number;
  nom: string;
  telephone: string | null;
  disponible: boolean;
}

export interface Livraison {
  id: number;
  adresse: string;
  dateCreation: string;
  statut: StatutLivraison;
  livreur: Livreur | null;
}

export interface Ingredient {
  id: number;
  nom: string;
  unite: string | null;
  quantiteStock: number;
  seuilAlerte: number;
}

export interface RevenuStatsDTO {
  totalRevenu: number;
  nombreCommandes: number;
}

export interface TopPlatDTO {
  nomPlat: string;
  quantiteVendue: number;
  chiffreAffaires: number;
}

export interface StatutCommandeDTO {
  statut: StatutCommande;
  count: number;
}

export interface ApiErrorPayload {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}
