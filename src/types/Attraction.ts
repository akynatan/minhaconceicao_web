import { Category } from "./Category";
import { Tag } from "./Tag";

export interface AttractionTag {
  id: string;
  attractionId: string;
  tagId: string;
  tag?: Tag;
}
export interface AttractionImage {
  id: string;
  image: string;
  imageUrl: string;
  attractionId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AttractionCategory {
  id: string;
  name: string;
  description?: string;
  icon: string;
  iconClass: string;
  colorPrimary: string;
  colorSecondary: string;
  type: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AttractionCategoryRelation {
  id: string;
  attractionId?: string;
  categoryId: string;
  category?: Category;
}

export interface AttractionSchedule {
  id: string;
  attractionId: string;
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isOpen: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type TrailFileType = "kmz" | "kml";

/** [longitude, latitude] ou [longitude, latitude, altitude] (padrão GeoJSON). */
export type TrailPosition = [number, number] | [number, number, number];

/** [oeste, sul, leste, norte] em graus. */
export type TrailBbox = [number, number, number, number];

export interface TrailSummary {
  distanceMeters: number;
  elevationGainMeters: number | null;
  trackCount: number;
  waypointCount: number;
  pointCount: number;
  bbox: TrailBbox;
  start: [number, number];
}

export type TrailFeature =
  | {
      type: "Feature";
      properties: {
        kind: "track";
        name: string | null;
        distanceMeters: number;
        elevationGainMeters: number | null;
      };
      geometry: { type: "LineString"; coordinates: TrailPosition[] };
    }
  | {
      type: "Feature";
      properties: { kind: "area"; name: string | null };
      geometry: { type: "Polygon"; coordinates: TrailPosition[][] };
    }
  | {
      type: "Feature";
      properties: { kind: "waypoint"; name: string | null };
      geometry: { type: "Point"; coordinates: TrailPosition };
    };

export interface TrailGeoJson {
  type: "FeatureCollection";
  bbox: TrailBbox;
  features: TrailFeature[];
}

/** Campos da trilha (KMZ/KML) devolvidos pela API. Todos opcionais. */
export interface AttractionTrailFields {
  trailFile?: string | null;
  trailFileName?: string | null;
  trailFileType?: TrailFileType | null;
  trailFileUrl?: string | null;
  trailSummary?: TrailSummary | null;
  trailGeoJson?: TrailGeoJson | null;
  trailUpdatedAt?: string | null;
}

export interface Attraction extends AttractionTrailFields {
  id: string;
  name: string;
  description: string;
  difficulty?: "easy" | "medium" | "hard" | null;
  estimatedTime?: number | null;
  distance?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  howToArrive: string;
  elevationGain?: number | null;
  tags?: AttractionTag[] | string[];
  isActive: boolean;
  photo?: string;
  photoUrl?: string;
  stampImage?: string;
  stampImageUrl?: string;
  images?: AttractionImage[];
  schedules: AttractionSchedule[];
  categoryId: string;
  category: Category;
  categories?: AttractionCategoryRelation[];
  placesToEat?: { placeToEatId: string }[];
  placesToSleep?: { placeToSleepId: string }[];
  guides?: { guideId: string }[];
  producers?: { producerId: string }[];
  artisans?: { artisanId: string }[];
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

export interface AttractionFormData
  extends Omit<Attraction, "categories" | "tags"> {
  categories?: string[];
  tags?: string[];
  placeToEatIds?: string[];
  placeToSleepIds?: string[];
  guideIds?: string[];
  producerIds?: string[];
  artisanIds?: string[];
}

export interface CreateAttractionData {
  name: string;
  description: string;
  difficulty?: "easy" | "medium" | "hard" | null;
  estimatedTime?: number | null;
  distance?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  howToArrive: string;
  elevationGain?: number | null;
  tags?: string[];
  categoryIds: string[];
}

export interface UpdateAttractionData extends CreateAttractionData {
  id: string;
}
