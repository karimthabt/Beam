// app/Components/NavBar/menuSections.ts
import { IconType } from "react-icons";
import { GiSmartphone } from "react-icons/gi";

export interface MenuSection {
  label: string;
  path: string;
  icon?: IconType;
}

export const menuSections: MenuSection[] = [
  {
    label: "قراء عدادات سمارت",
    path: "/pages/ReadingSmartMeters",
    icon: GiSmartphone,
  },
  {
    label: "جدول القراءات عدادات سمارت",
    path: "/pages/TableBeam",
    icon: GiSmartphone,
  },
];

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export interface ImageData {
  filename: string;
  size: number;
  type: string;
  uploadedAt: string;
  path: string;
  isSelected: boolean;
}

export interface MeterReadingData {
  meterReading: string;
  chassisNumber: string;
  status: string;
  location: LocationData | null;
  locationImages: ImageData[];
  timestamp: string;
  day: string;
  id: string;
}

export type SnackbarSeverity = "success" | "error" | "info" | "warning";

export interface SnackbarState {
  open: boolean;
  message: string;
  severity: SnackbarSeverity;
}

export interface DateFilterState {
  start: string;
  end: string;
}

export interface AdvancedFiltersState {
  minReading: string;
  maxReading: string;
  hasImages: string;
  hasLocation: string;
}

export interface SortByState {
  field: keyof MeterReadingData;
  direction: "asc" | "desc";
}

export interface StatusOption {
  value: string;
  label: string;
}

export interface SortOption {
  value: string;
  label: string;
}

// أنواع جديدة لاستيراد Excel
export interface ExcelImportStats {
  totalInFile: number;
  addedCount: number;
  duplicateCount: number;
  errors: string[];
}

export interface ExcelImportDialogState {
  open: boolean;
  file: File | null;
  isUploading: boolean;
  stats: ExcelImportStats | null;
}
