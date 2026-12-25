import { Category } from "./Category";

export interface EventImage {
  id: string;
  image: string;
  imageUrl: string;
  eventId: string;
}

export interface EventCategoryRelation {
  id: string;
  eventId: string;
  categoryId: string;
  category?: Category;
}

export interface EventItem {
  id: string;
  name: string;
  slug?: string;
  description: string;
  date: string;
  endDate?: string | null;
  location: string;
  address: string;
  latitude?: number;
  longitude?: number;
  isActive: boolean;
  images?: EventImage[];
  categories?: EventCategoryRelation[];
  createdAt: string;
  updatedAt: string;
}

export interface EventFormData extends Omit<EventItem, "categories"> {
  categories?: string[];
}
