// app/Components/NavBar/menuSections.ts
import { IconType } from "react-icons";
import { GiSmartphone, GiDatabase } from "react-icons/gi";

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
  {
    label: "مزامنة البيانات",
    path: "/pages/DataSyncPage",
    icon: GiDatabase,
  },
];
