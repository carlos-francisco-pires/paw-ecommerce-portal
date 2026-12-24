import { MongoDocument } from './common';

export interface Category extends MongoDocument {
  nome: string;
  // Id of the parent category, or the parent itself when the API populates it
  categoriaPai?: string | Category | null;
}

// Body sent to create or edit a category
export interface CategoryInput {
  nome: string;
  categoriaPai?: string | null;
}
