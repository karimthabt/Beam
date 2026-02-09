"use client";

import useResponsive from "@/app/hooks/useResponsive";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  MenuItem,
  Snackbar,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  Tooltip,
  Pagination,
  Select,
  InputLabel,
  FormControl,
  InputAdornment,
  SelectChangeEvent,
  DialogContentText,
  LinearProgress,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
} from "@mui/material";
import { FaSearch } from "react-icons/fa";
import { FcStatistics } from "react-icons/fc";

import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  LocationOn as LocationIcon,
  Image as ImageIcon,
  Map as MapIcon,
  Download as DownloadIcon,
  Search as SearchIcon,
  Clear as ClearIcon,
  UploadFile as UploadFileIcon,
  Close as CloseIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
} from "@mui/icons-material";
import { styled } from "@mui/material/styles";
import Image from "next/image";
import * as XLSX from "xlsx";

// تعريف الأنواع المعدلة
interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

interface ImageData {
  filename: string;
  size: number;
  type: string;
  uploadedAt: string;
  path: string;
  isSelected: boolean;
}

interface MeterReadingData {
  meterReading: string;
  chassisNumber: string;
  status: string;
  location: LocationData | null;
  locationImages: ImageData[];
  timestamp: string;
  day: string;
  id: string;
}

type SnackbarSeverity = "success" | "error" | "info" | "warning";

interface SnackbarState {
  open: boolean;
  message: string;
  severity: SnackbarSeverity;
}

interface DateFilterState {
  start: string;
  end: string;
}

interface AdvancedFiltersState {
  minReading: string;
  maxReading: string;
  hasImages: string;
  hasLocation: string;
}

interface SortByState {
  field: keyof MeterReadingData;
  direction: "asc" | "desc";
}

interface StatusOption {
  value: string;
  label: string;
}

interface SortOption {
  value: string;
  label: string;
}

// أنواع جديدة لاستيراد Excel
interface ExcelImportStats {
  totalInFile: number;
  addedCount: number;
  duplicateCount: number;
  errors: string[];
}

interface ExcelImportDialogState {
  open: boolean;
  file: File | null;
  isUploading: boolean;
  stats: ExcelImportStats | null;
}

// مكونات مخصصة
const StyledTableRow = styled(TableRow)(({ theme }) => ({
  "&:nth-of-type(odd)": {
    backgroundColor: theme.palette.action.hover,
  },
  "&:hover": {
    backgroundColor: theme.palette.action.selected,
  },
}));

const StatusChip = ({ status }: { status: string }) => {
  const getColor = (): "success" | "error" | "warning" | "default" => {
    switch (status) {
      case "سليم":
        return "success";
      case "معطل":
        return "error";
      case "سرقة":
        return "error";
      case "بحاجة لإصلاح":
        return "warning";
      default:
        return "default";
    }
  };

  const getIcon = () => {
    switch (status) {
      case "سليم":
        return "✅";
      case "معطل":
        return "⚠️";
      case "سرقة":
        return "🚨";
      default:
        return "";
    }
  };

  return (
    <Chip
      label={`${getIcon()} ${status}`}
      color={getColor()}
      size="small"
      sx={{ fontWeight: "bold" }}
    />
  );
};

const MobileCard = ({
  data,
  onEdit,
  onDelete,
  onViewImage,
  onViewLocation,
}: {
  data: MeterReadingData;
  onEdit: (data: MeterReadingData) => void;
  onDelete: (id: string) => void;
  onViewImage: (path: string) => void;
  onViewLocation: (location: LocationData) => void;
}) => {
  const getSelectedImage = (): ImageData | null => {
    if (!data.locationImages || data.locationImages.length === 0) return null;
    const selected = data.locationImages.find((img) => img.isSelected);
    return selected || data.locationImages[0];
  };

  const selectedImage = getSelectedImage();

  return (
    <Card sx={{ mb: 2, position: "relative" }}>
      <CardContent>
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="flex-start"
        >
          <Box flex={1}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: "bold" }}>
              🔧 {data.chassisNumber}
            </Typography>
            <Typography color="textSecondary" gutterBottom>
              🔢 القراءة: <strong>{data.meterReading} kWh</strong>
            </Typography>
            <Box sx={{ mt: 1 }}>
              <StatusChip status={data.status} />
            </Box>
            <Typography
              variant="caption"
              display="block"
              sx={{ mt: 1, color: "text.secondary" }}
            >
              📅{" "}
              {new Date(data.timestamp).toLocaleString("ar-EG", {
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Typography>
          </Box>

          <Box display="flex" flexDirection="column" gap={1}>
            <Tooltip title="تعديل">
              <IconButton
                size="small"
                color="primary"
                onClick={() => onEdit(data)}
              >
                <EditIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="حذف">
              <IconButton
                size="small"
                color="error"
                onClick={() => onDelete(data.id)}
              >
                <DeleteIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {data.location && (
          <Box
            sx={{
              mt: 2,
              p: 1.5,
              bgcolor: "green.50",
              borderRadius: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
            }}
          >
            <Box display="flex" alignItems="center" gap={1} flex={1}>
              <LocationIcon color="success" fontSize="small" />
              <Typography variant="body2" sx={{ fontSize: "0.75rem" }}>
                {data.location.latitude.toFixed(4)},{" "}
                {data.location.longitude.toFixed(4)}
              </Typography>
            </Box>
            <Tooltip title="عرض على الخريطة">
              <IconButton
                size="small"
                color="primary"
                onClick={() => onViewLocation(data.location!)}
              >
                <MapIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        )}

        {selectedImage && (
          <Box
            sx={{
              mt: 1,
              p: 1.5,
              bgcolor: "blue.50",
              borderRadius: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Box display="flex" alignItems="center" gap={1}>
              <ImageIcon color="primary" fontSize="small" />
              <Box>
                <Typography variant="body2">
                  {Math.round(selectedImage.size / 1024)} KB
                </Typography>
                {data.locationImages && data.locationImages.length > 1 && (
                  <Typography variant="caption" color="text.secondary">
                    ({data.locationImages.length} صور)
                  </Typography>
                )}
              </Box>
            </Box>
            <Button
              size="small"
              variant="outlined"
              onClick={() => onViewImage(selectedImage.path)}
            >
              عرض الصورة
            </Button>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default function ComTableBeam() {
  const { isMobile } = useResponsive();
  const [data, setData] = useState<MeterReadingData[]>([]);
  const [filteredData, setFilteredData] = useState<MeterReadingData[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openImageDialog, setOpenImageDialog] = useState(false);
  const [openLocationDialog, setOpenLocationDialog] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MeterReadingData | null>(
    null,
  );
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(
    null,
  );
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "success",
  });

  // حالة استيراد Excel
  const [excelImport, setExcelImport] = useState<ExcelImportDialogState>({
    open: false,
    file: null,
    isUploading: false,
    stats: null,
  });

  // إعدادات البحث والتصفية
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("الكل");
  const [dateFilter, setDateFilter] = useState<DateFilterState>({
    start: "",
    end: "",
  });
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFiltersState>({
    minReading: "",
    maxReading: "",
    hasImages: "الكل",
    hasLocation: "الكل",
  });
  const [sortBy, setSortBy] = useState<SortByState>({
    field: "timestamp",
    direction: "desc",
  });
  const [openSearch, setOpenSearch] = useState(false);
  const [openStatistics, setOpenStatistics] = useState(false);

  // إعدادات Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const statusOptions: StatusOption[] = [
    { value: "الكل", label: "الكل" },
    { value: "سليم", label: "✅ سليم" },
    { value: "معطل", label: "⚠️ معطل" },
    { value: "سرقة", label: "🚨 سرقة" },
  ];

  const hasOptions: StatusOption[] = [
    { value: "الكل", label: "الكل" },
    { value: "نعم", label: "نعم" },
    { value: "لا", label: "لا" },
  ];

  const sortOptions: SortOption[] = [
    { value: "timestamp-desc", label: "الأحدث أولاً" },
    { value: "timestamp-asc", label: "الأقدم أولاً" },
    { value: "meterReading-desc", label: "القراءة الأعلى" },
    { value: "meterReading-asc", label: "القراءة الأقل" },
    { value: "chassisNumber-asc", label: "رقم الشاسيه (أ-ي)" },
  ];

  // جلب البيانات من API
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/API_Beam");

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        const fetchedData: MeterReadingData[] = result.data;
        setData(fetchedData);
        setFilteredData(fetchedData);
        showSnackbar(`تم تحميل ${fetchedData.length} قراءة`, "success");
      } else {
        throw new Error(result.error || "فشل في تحميل البيانات");
      }
    } catch (error) {
      console.error("❌ خطأ في جلب البيانات:", error);
      showSnackbar("فشل في تحميل البيانات", "error");
      setData([]);
      setFilteredData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // تطبيق جميع الفلاتر والبحث
  const applyFilters = useMemo(() => {
    return () => {
      let result = [...data];

      // البحث العام
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        result = result.filter(
          (item) =>
            item.chassisNumber.toLowerCase().includes(query) ||
            item.meterReading.includes(query) ||
            item.status.toLowerCase().includes(query) ||
            new Date(item.timestamp)
              .toLocaleDateString("ar-EG")
              .includes(query) ||
            item.id.toLowerCase().includes(query),
        );
      }

      // فلتر الحالة
      if (statusFilter !== "الكل") {
        result = result.filter((item) => item.status === statusFilter);
      }

      // فلتر التاريخ
      if (dateFilter.start) {
        const startDate = new Date(dateFilter.start);
        result = result.filter((item) => new Date(item.timestamp) >= startDate);
      }

      if (dateFilter.end) {
        const endDate = new Date(dateFilter.end);
        endDate.setHours(23, 59, 59, 999);
        result = result.filter((item) => new Date(item.timestamp) <= endDate);
      }

      // فلتر القراءة
      if (advancedFilters.minReading) {
        const min = parseFloat(advancedFilters.minReading);
        result = result.filter((item) => parseFloat(item.meterReading) >= min);
      }

      if (advancedFilters.maxReading) {
        const max = parseFloat(advancedFilters.maxReading);
        result = result.filter((item) => parseFloat(item.meterReading) <= max);
      }

      // فلتر الصور
      if (advancedFilters.hasImages !== "الكل") {
        const hasImg = advancedFilters.hasImages === "نعم";
        result = result.filter(
          (item) =>
            (item.locationImages && item.locationImages.length > 0) === hasImg,
        );
      }

      // فلتر الموقع
      if (advancedFilters.hasLocation !== "الكل") {
        const hasLoc = advancedFilters.hasLocation === "نعم";
        result = result.filter((item) => !!item.location === hasLoc);
      }

      // الترتيب
      result.sort((a, b) => {
        let aValue: string | number = a[sortBy.field] as string | number;
        let bValue: string | number = b[sortBy.field] as string | number;

        if (sortBy.field === "timestamp") {
          aValue = new Date(aValue as string).getTime();
          bValue = new Date(bValue as string).getTime();
        } else if (sortBy.field === "meterReading") {
          aValue = parseFloat(aValue as string);
          bValue = parseFloat(bValue as string);
        }

        if (sortBy.direction === "asc") {
          return aValue > bValue ? 1 : -1;
        } else {
          return aValue < bValue ? 1 : -1;
        }
      });

      return result;
    };
  }, [data, searchQuery, statusFilter, dateFilter, advancedFilters, sortBy]);

  // تحديث البيانات المصفاة
  useEffect(() => {
    const filtered = applyFilters();
    setFilteredData(filtered);
    setPage(0); // العودة إلى الصفحة الأولى عند التصفية
  }, [applyFilters]);

  // مسح جميع الفلاتر
  const clearAllFilters = () => {
    setSearchQuery("");
    setStatusFilter("الكل");
    setDateFilter({ start: "", end: "" });
    setAdvancedFilters({
      minReading: "",
      maxReading: "",
      hasImages: "الكل",
      hasLocation: "الكل",
    });
    setSortBy({ field: "timestamp", direction: "desc" });
  };

  // إحصاءات البحث
  const searchStats = useMemo(() => {
    const activeFilters = [
      searchQuery && "بحث",
      statusFilter !== "الكل" && "حالة",
      dateFilter.start && "تاريخ بدء",
      dateFilter.end && "تاريخ انتهاء",
      advancedFilters.minReading && "الحد الأدنى",
      advancedFilters.maxReading && "الحد الأقصى",
      advancedFilters.hasImages !== "الكل" && "صور",
      advancedFilters.hasLocation !== "الكل" && "موقع",
    ].filter(Boolean);

    return {
      activeFilters: activeFilters.length,
      totalItems: data.length,
      filteredItems: filteredData.length,
      filterText:
        activeFilters.length > 0 ? ` (${activeFilters.join("، ")})` : "",
    };
  }, [
    data.length,
    filteredData.length,
    searchQuery,
    statusFilter,
    dateFilter,
    advancedFilters,
  ]);

  // فتح حوار استيراد Excel
  const handleOpenExcelDialog = () => {
    setExcelImport({
      open: true,
      file: null,
      isUploading: false,
      stats: null,
    });
  };

  // إغلاق حوار استيراد Excel
  const handleCloseExcelDialog = () => {
    setExcelImport({
      open: false,
      file: null,
      isUploading: false,
      stats: null,
    });
  };

  // اختيار ملف Excel
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const file = files[0];

      // التحقق من نوع الملف
      const validTypes = [
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
        "text/csv",
      ];

      if (
        !validTypes.includes(file.type) &&
        !file.name.endsWith(".xlsx") &&
        !file.name.endsWith(".xls") &&
        !file.name.endsWith(".csv")
      ) {
        showSnackbar(
          "الرجاء اختيار ملف Excel صالح (.xlsx, .xls, .csv)",
          "error",
        );
        return;
      }

      setExcelImport((prev) => ({ ...prev, file, stats: null }));
    }
  };

  // استيراد البيانات من Excel
  // استيراد البيانات من Excel
  const handleImportExcel = async () => {
    if (!excelImport.file) {
      showSnackbar("الرجاء اختيار ملف Excel", "error");
      return;
    }

    setExcelImport((prev) => ({ ...prev, isUploading: true }));

    try {
      const formData = new FormData();
      formData.append("excelFile", excelImport.file);

      // استخدام API استيراد Excel الجديد
      const response = await fetch("/api/import-excel", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        const stats: ExcelImportStats = {
          totalInFile: result.totalInFile || 0,
          addedCount: result.addedCount || 0,
          duplicateCount: result.duplicateCount || 0,
          errors: result.errors || [],
        };

        setExcelImport((prev) => ({ ...prev, stats, isUploading: false }));

        // تحديث البيانات
        await fetchData();

        if (stats.addedCount > 0) {
          showSnackbar(`تم استيراد ${stats.addedCount} قراءة بنجاح`, "success");
        } else {
          showSnackbar("لم تتم إضافة أي قراءات جديدة", "info");
        }
      } else {
        throw new Error(
          result.error || result.details || "فشل في استيراد الملف",
        );
      }
    } catch (error) {
      setExcelImport((prev) => ({ ...prev, isUploading: false }));
      showSnackbar(`فشل في استيراد ملف Excel: ${error}`, "error");
    }
  };
  const syncData = async () => {
    setSyncing(true);
    await fetchData();
    setTimeout(() => setSyncing(false), 500);
  };

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/API_Beam?id=${id}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (result.success) {
        const newData = data.filter((item) => item.id !== id);
        setData(newData);
        showSnackbar("تم حذف القراءة بنجاح", "success");
        setOpenDeleteDialog(false);
        setItemToDelete(null);
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error("❌ خطأ في الحذف:", error);
      showSnackbar("فشل في حذف القراءة", "error");
    }
  };

  const handleUpdate = async () => {
    if (!selectedItem) return;

    try {
      const bodyData = {
        meterReading: selectedItem.meterReading,
        chassisNumber: selectedItem.chassisNumber,
        status: selectedItem.status,
        location: selectedItem.location,
      };

      const response = await fetch(`/api/API_Beam?id=${selectedItem.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyData),
      });

      const result = await response.json();

      if (result.success) {
        const updatedData = data.map((item) =>
          item.id === selectedItem.id ? result.data : item,
        );
        setData(updatedData);
        showSnackbar("تم تحديث القراءة بنجاح", "success");
        setOpenDialog(false);
        setSelectedItem(null);
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error("❌ خطأ في التحديث:", error);
      showSnackbar("فشل في تحديث القراءة", "error");
    }
  };

  const handleEditClick = (item: MeterReadingData) => {
    setSelectedItem({ ...item });
    setOpenDialog(true);
  };

  const handleDeleteClick = (id: string) => {
    setItemToDelete(id);
    setOpenDeleteDialog(true);
  };

  const handleViewImage = (path: string) => {
    setSelectedImage(path);
    setOpenImageDialog(true);
  };

  const handleViewLocation = (location: LocationData) => {
    setSelectedLocation(location);
    setOpenLocationDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedItem(null);
  };

  const handleCloseDeleteDialog = () => {
    setOpenDeleteDialog(false);
    setItemToDelete(null);
  };

  const handleCloseImageDialog = () => {
    setOpenImageDialog(false);
    setSelectedImage(null);
  };

  const handleCloseLocationDialog = () => {
    setOpenLocationDialog(false);
    setSelectedLocation(null);
  };
  const handleOpenSearch = () => {
    setOpenSearch((pare) => !pare);
  };
  const handleOpenStatistics = () => {
    setOpenStatistics((pare) => !pare);
  };

  // معالجة Pagination
  const handleChangePage = (
    _event: React.ChangeEvent<unknown>,
    newPage: number,
  ) => {
    setPage(newPage);
  };

  // حساب البيانات للصفحة الحالية
  const getCurrentPageData = (): MeterReadingData[] => {
    const startIndex = page * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    return filteredData.slice(startIndex, endIndex);
  };

  // تصدير البيانات إلى Excel
  const exportToExcel = () => {
    if (filteredData.length === 0) {
      showSnackbar("لا توجد بيانات للتصدير", "warning");
      return;
    }

    try {
      const formattedData = filteredData.map((item, index) => ({
        "#": index + 1,
        "رقم الشاسيه": item.chassisNumber,
        "قراءة العداد (kWh)": item.meterReading,
        الحالة: item.status,
        "خط العرض": item.location?.latitude?.toFixed(6) || "غير متوفر",
        "خط الطول": item.location?.longitude?.toFixed(6) || "غير متوفر",
        "الدقة (متر)": item.location?.accuracy?.toFixed(0) || "غير متوفر",
        "عدد الصور": item.locationImages?.length || 0,
        "مسارات الصور":
          item.locationImages?.map((img) => img.path).join(", ") || "غير متوفر", // ← هنا
        "التاريخ والوقت": new Date(item.timestamp).toLocaleString("ar-EG", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        "معرف السجل": item.id,
        اليوم: item.day,
      }));

      const worksheet = XLSX.utils.json_to_sheet(formattedData);
      const wscols = [
        { wch: 5 },
        { wch: 15 },
        { wch: 12 },
        { wch: 12 },
        { wch: 15 },
        { wch: 15 },
        { wch: 12 },
        { wch: 10 },
        { wch: 25 },
        { wch: 15 },
      ];
      worksheet["!cols"] = wscols;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "قراءات العدادات");

      const statsData = [
        ["إحصائيات قراءات العدادات"],
        ["", ""],
        ["إجمالي القراءات", filteredData.length],
        [
          "عدادات سليمة",
          filteredData.filter((d) => d.status === "سليم").length,
        ],
        [
          "عدادات معطلة",
          filteredData.filter((d) => d.status === "معطل").length,
        ],
        ["عدادات سرقة", filteredData.filter((d) => d.status === "سرقة").length],
        ["", ""],
        ["تاريخ التصدير", new Date().toLocaleString("ar-EG")],
      ];

      const statsSheet = XLSX.utils.aoa_to_sheet(statsData);
      XLSX.utils.book_append_sheet(workbook, statsSheet, "الإحصائيات");

      const dateTime = new Date()
        .toISOString()
        .replace(/[:.]/g, "-")
        .slice(0, 19);
      const filename = `قراءات-العدادات-${dateTime}.xlsx`;

      XLSX.writeFile(workbook, filename);
      showSnackbar(`تم تصدير ${filteredData.length} سجل إلى Excel`, "success");
    } catch (error) {
      console.error("❌ خطأ في التصدير:", error);
      showSnackbar("فشل في تصدير البيانات", "error");
    }
  };

  const showSnackbar = (message: string, severity: SnackbarSeverity) => {
    setSnackbar({ open: true, message, severity });
  };

  const getSelectedImageForItem = (
    item: MeterReadingData,
  ): ImageData | null => {
    if (!item.locationImages || item.locationImages.length === 0) return null;
    const selected = item.locationImages.find((img) => img.isSelected);
    return selected || item.locationImages[0];
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <Box
        display="flex"
        flexDirection="column"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
        gap={2}
      >
        <CircularProgress size={60} />
        <Typography variant="h6" color="textSecondary">
          جاري تحميل البيانات...
        </Typography>
      </Box>
    );
  }

  const currentPageData = getCurrentPageData();
  const searchFitler = (
    <Paper sx={{ p: 2, mb: 3, borderRadius: 2, boxShadow: 1 }}>
      <Box display="flex" alignItems="center" gap={2} mb={2}>
        <SearchIcon color="action" />
        <Typography variant="h6" sx={{ fontWeight: "bold" }}>
          🔍 البحث والتصفية المتقدم
        </Typography>
      </Box>

      {/* البحث العام */}
      <TextField
        fullWidth
        variant="outlined"
        placeholder="ابحث في جميع الحقول: رقم الشاسيه، القراءة، الحالة، التاريخ..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        sx={{ mb: 2 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
          endAdornment: searchQuery && (
            <InputAdornment position="end">
              <IconButton onClick={() => setSearchQuery("")} size="small">
                <ClearIcon />
              </IconButton>
            </InputAdornment>
          ),
        }}
      />

      {/* الفلاتر الأساسية */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            md: "repeat(4, 1fr)",
          },
          gap: 2,
          mb: 2,
        }}
      >
        <Box>
          <FormControl fullWidth size="small">
            <InputLabel>فلتر الحالة</InputLabel>
            <Select
              value={statusFilter}
              label="فلتر الحالة"
              onChange={(e: SelectChangeEvent) =>
                setStatusFilter(e.target.value)
              }
            >
              {statusOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <Box>
          <TextField
            fullWidth
            label="من تاريخ"
            type="date"
            value={dateFilter.start}
            onChange={(e) =>
              setDateFilter({ ...dateFilter, start: e.target.value })
            }
            size="small"
            InputLabelProps={{ shrink: true }}
          />
        </Box>

        <Box>
          <TextField
            fullWidth
            label="إلى تاريخ"
            type="date"
            value={dateFilter.end}
            onChange={(e) =>
              setDateFilter({ ...dateFilter, end: e.target.value })
            }
            size="small"
            InputLabelProps={{ shrink: true }}
          />
        </Box>

        <Box>
          <FormControl fullWidth size="small">
            <InputLabel>ترتيب النتائج</InputLabel>
            <Select
              value={`${sortBy.field}-${sortBy.direction}`}
              label="ترتيب النتائج"
              onChange={(e: SelectChangeEvent) => {
                const [field, direction] = e.target.value.split("-");
                setSortBy({
                  field: field as keyof MeterReadingData,
                  direction: direction as "asc" | "desc",
                });
              }}
            >
              {sortOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </Box>

      {/* الفلاتر المتقدمة */}
      <Box
        sx={{
          p: 2,
          bgcolor: "grey.50",
          borderRadius: 1,
          mb: 2,
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: "bold" }}>
          ⚙️ فلاتر متقدمة
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              md: "repeat(4, 1fr)",
            },
            gap: 2,
          }}
        >
          <Box>
            <TextField
              fullWidth
              label="الحد الأدنى للقراءة (kWh)"
              type="number"
              value={advancedFilters.minReading}
              onChange={(e) =>
                setAdvancedFilters({
                  ...advancedFilters,
                  minReading: e.target.value,
                })
              }
              size="small"
              InputProps={{ inputProps: { min: 0 } }}
            />
          </Box>

          <Box>
            <TextField
              fullWidth
              label="الحد الأقصى للقراءة (kWh)"
              type="number"
              value={advancedFilters.maxReading}
              onChange={(e) =>
                setAdvancedFilters({
                  ...advancedFilters,
                  maxReading: e.target.value,
                })
              }
              size="small"
              InputProps={{ inputProps: { min: 0 } }}
            />
          </Box>

          <Box>
            <FormControl fullWidth size="small">
              <InputLabel>يحتوي على صور</InputLabel>
              <Select
                value={advancedFilters.hasImages}
                label="يحتوي على صور"
                onChange={(e: SelectChangeEvent) =>
                  setAdvancedFilters({
                    ...advancedFilters,
                    hasImages: e.target.value,
                  })
                }
              >
                {hasOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box>
            <FormControl fullWidth size="small">
              <InputLabel>يحتوي على موقع</InputLabel>
              <Select
                value={advancedFilters.hasLocation}
                label="يحتوي على موقع"
                onChange={(e: SelectChangeEvent) =>
                  setAdvancedFilters({
                    ...advancedFilters,
                    hasLocation: e.target.value,
                  })
                }
              >
                {hasOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </Box>
      </Box>

      {/* إحصائيات وزر المسح */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mt={2}
        flexWrap="wrap"
        gap={1}
      >
        <Box display="flex" alignItems="center" gap={1}>
          <Typography variant="body2" color="textSecondary">
            <strong>{filteredData.length}</strong> نتيجة من أصل{" "}
            <strong>{data.length}</strong>
          </Typography>
          {searchStats.activeFilters > 0 && (
            <Chip
              label={`${searchStats.activeFilters} فلتر نشط`}
              color="primary"
              size="small"
              variant="outlined"
            />
          )}
        </Box>

        <Button
          startIcon={<ClearIcon />}
          onClick={clearAllFilters}
          variant="outlined"
          color="error"
          size="small"
          disabled={
            !searchQuery &&
            statusFilter === "الكل" &&
            !dateFilter.start &&
            !dateFilter.end &&
            !advancedFilters.minReading &&
            !advancedFilters.maxReading &&
            advancedFilters.hasImages === "الكل" &&
            advancedFilters.hasLocation === "الكل"
          }
        >
          مسح جميع الفلاتر
        </Button>
      </Box>
    </Paper>
  );
  const statistics = (
    <Box display="flex" gap={2} mb={3} flexWrap="wrap">
      <Card sx={{ flex: 1, minWidth: 150 }}>
        <CardContent sx={{ textAlign: "center" }}>
          <Typography variant="h4" color="primary">
            {data.length}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            إجمالي القراءات
          </Typography>
        </CardContent>
      </Card>
      <Card sx={{ flex: 1, minWidth: 150 }}>
        <CardContent sx={{ textAlign: "center" }}>
          <Typography variant="h4" color="success.main">
            {data.filter((d) => d.status === "سليم").length}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            عدادات سليمة
          </Typography>
        </CardContent>
      </Card>
      <Card sx={{ flex: 1, minWidth: 150 }}>
        <CardContent sx={{ textAlign: "center" }}>
          <Typography variant="h4" color="error.main">
            {data.filter((d) => d.status === "معطل").length}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            عدادات معطلة
          </Typography>
        </CardContent>
      </Card>
      <Card sx={{ flex: 1, minWidth: 150 }}>
        <CardContent sx={{ textAlign: "center" }}>
          <Typography variant="h4" color="error.main">
            {data.filter((d) => d.status === "سرقة").length}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            عدادات سرقة
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
  return (
    <div style={{ padding: isMobile ? "16px" : "24px" }}>
      {/* شريط العنوان والإجراءات */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
        flexWrap="wrap"
        gap={2}
      >
        <Typography
          variant={isMobile ? "h5" : "h4"}
          component="h1"
          sx={{ fontWeight: "bold" }}
        >
          📊 قراءات العدادات
        </Typography>

        <Box display="flex" gap={1} flexWrap="wrap">
          {/* زر تحديث من Excel */}
          <Tooltip title="تحديث من ملف Excel">
            <Button
              variant="contained"
              color="warning"
              startIcon={<UploadFileIcon />}
              onClick={handleOpenExcelDialog}
              size={isMobile ? "small" : "medium"}
            >
              {isMobile ? "Excel" : "تحديث من Excel"}
            </Button>
          </Tooltip>
          <Tooltip title="تصدير إلى Excel">
            <Button
              variant="contained"
              color="success"
              startIcon={<DownloadIcon />}
              onClick={exportToExcel}
              disabled={filteredData.length === 0}
              size={isMobile ? "small" : "medium"}
            >
              {isMobile ? "Excel" : "تصدير إلى Excel"}
            </Button>
          </Tooltip>
          <Tooltip title="البحث والتصفية المتقدم">
            <Button
              variant="contained"
              color="success"
              startIcon={<FaSearch />}
              onClick={handleOpenSearch}
              disabled={filteredData.length === 0}
              size={isMobile ? "small" : "medium"}
            >
              {isMobile ? "البحث" : "البحث والتصفية المتقدم"}
            </Button>
          </Tooltip>
          <Tooltip title=" إحصائيات">
            <Button
              variant="contained"
              color="success"
              startIcon={<FcStatistics />}
              onClick={handleOpenStatistics}
              disabled={filteredData.length === 0}
              size={isMobile ? "small" : "medium"}
            >
              {isMobile ? "إحصائيات" : "إحصائيات"}
            </Button>
          </Tooltip>
          <Tooltip title="تحديث البيانات">
            <Button
              variant="outlined"
              startIcon={
                <RefreshIcon
                  sx={{
                    animation: syncing ? "spin 1s linear infinite" : "none",
                    "@keyframes spin": {
                      "0%": { transform: "rotate(0deg)" },
                      "100%": { transform: "rotate(360deg)" },
                    },
                  }}
                />
              }
              onClick={syncData}
              disabled={syncing}
              size={isMobile ? "small" : "medium"}
            >
              {isMobile ? "" : "تحديث"}
            </Button>
          </Tooltip>
        </Box>
      </Box>
      {/* شريط البحث الرئيسي */}
      {openSearch && searchFitler}
      {/* إحصائيات سريعة */}
      {openStatistics && statistics}

      {/* عرض البيانات */}
      {filteredData.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          {data.length === 0 ? (
            <>
              <Typography variant="h6" color="textSecondary" gutterBottom>
                📭 لا توجد قراءات متاحة
              </Typography>
              <Typography variant="body2" color="textSecondary" paragraph>
                لم يتم تسجيل أي قراءات حتى الآن
              </Typography>
              <Button variant="contained" sx={{ mt: 2 }} onClick={fetchData}>
                تحديث
              </Button>
            </>
          ) : (
            <>
              <Typography variant="h6" color="textSecondary" gutterBottom>
                🔍 لم يتم العثور على نتائج
              </Typography>
              <Typography variant="body2" color="textSecondary" paragraph>
                لا توجد نتائج تطابق معايير البحث الحالية
              </Typography>
              <Button
                variant="outlined"
                sx={{ mt: 2 }}
                onClick={clearAllFilters}
              >
                مسح جميع الفلاتر
              </Button>
            </>
          )}
        </Paper>
      ) : isMobile ? (
        <Box>
          {currentPageData.map((item) => (
            <MobileCard
              key={item.id}
              data={item}
              onEdit={handleEditClick}
              onDelete={handleDeleteClick}
              onViewImage={handleViewImage}
              onViewLocation={handleViewLocation}
            />
          ))}
        </Box>
      ) : (
        <TableContainer component={Paper} sx={{ boxShadow: 3 }}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: "primary.main" }}>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  رقم الشاسيه
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  قراءة العداد
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  الحالة
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  الموقع
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  الصور
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  التاريخ والوقت
                </TableCell>{" "}
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  اليوم
                </TableCell>
                <TableCell
                  sx={{
                    color: "white",
                    fontWeight: "bold",
                    textAlign: "center",
                  }}
                >
                  الإجراءات
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {currentPageData.map((item) => {
                const selectedImage = getSelectedImageForItem(item);
                return (
                  <StyledTableRow key={item.id}>
                    <TableCell sx={{ fontWeight: "bold" }}>
                      🔧 {item.chassisNumber}
                    </TableCell>
                    <TableCell>
                      <strong>{item.meterReading}</strong> kWh
                    </TableCell>
                    <TableCell>
                      <StatusChip status={item.status} />
                    </TableCell>
                    <TableCell>
                      {item.location ? (
                        <Box>
                          <Tooltip
                            title={`دقة: ${item.location.accuracy.toFixed(0)} متر`}
                          >
                            <Box display="flex" alignItems="center" gap={1}>
                              <LocationIcon color="success" fontSize="small" />
                              <Typography
                                variant="body2"
                                sx={{ fontFamily: "monospace" }}
                              >
                                {item.location.latitude.toFixed(4)},{" "}
                                {item.location.longitude.toFixed(4)}
                              </Typography>
                            </Box>
                          </Tooltip>
                          <Button
                            size="small"
                            startIcon={<MapIcon />}
                            onClick={() => handleViewLocation(item.location!)}
                            sx={{ mt: 0.5 }}
                          >
                            عرض
                          </Button>
                        </Box>
                      ) : (
                        <Typography color="textSecondary" variant="body2">
                          غير متوفر
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {selectedImage ? (
                        <Box>
                          <Box
                            display="flex"
                            alignItems="center"
                            gap={1}
                            mb={1}
                          >
                            <ImageIcon color="primary" fontSize="small" />
                            <Typography variant="body2">
                              {Math.round(selectedImage.size / 1024)} KB
                              {item.locationImages.length > 1 && (
                                <span
                                  style={{ color: "#666", fontSize: "0.8rem" }}
                                >
                                  {" "}
                                  ({item.locationImages.length})
                                </span>
                              )}
                            </Typography>
                          </Box>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => handleViewImage(selectedImage.path)}
                          >
                            عرض الصورة
                          </Button>
                        </Box>
                      ) : (
                        <Typography color="textSecondary" variant="body2">
                          لا توجد صورة
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {new Date(item.timestamp).toLocaleString("ar-EG", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Typography>
                    </TableCell>
                    {/* خلية اليوم */}
                    <TableCell>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: "bold",
                          color: "primary.main",
                          textAlign: "center",
                        }}
                      >
                        {item.day}
                      </Typography>
                    </TableCell>
                    {/* خلية الإجراءات */}
                    <TableCell>
                      <Box display="flex" gap={1} justifyContent="center">
                        <Tooltip title="تعديل">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleEditClick(item)}
                          >
                            <EditIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="حذف">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDeleteClick(item.id)}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </StyledTableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {/* Pagination */}
      {filteredData.length > 0 && (
        <Paper
          sx={{
            p: 2,
            mt: 2,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Typography variant="body2" color="textSecondary">
            عرض{" "}
            {Math.min(rowsPerPage, filteredData.length - page * rowsPerPage)} من{" "}
            {filteredData.length} نتيجة
            {searchStats.filterText}
          </Typography>

          <Box display="flex" alignItems="center" gap={2}>
            <FormControl size="small" sx={{ minWidth: 100 }}>
              <InputLabel>عرض</InputLabel>
              <Select
                value={rowsPerPage.toString()}
                label="عرض"
                onChange={(e: SelectChangeEvent) => {
                  setRowsPerPage(parseInt(e.target.value, 10));
                  setPage(0);
                }}
              >
                {[5, 10, 25, 50, 100].map((option) => (
                  <MenuItem key={option} value={option.toString()}>
                    {option} لكل صفحة
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Pagination
              count={Math.ceil(filteredData.length / rowsPerPage)}
              page={page + 1}
              onChange={(e, value) => handleChangePage(e, value - 1)}
              color="primary"
              showFirstButton
              showLastButton
              size={isMobile ? "small" : "medium"}
            />
          </Box>
        </Paper>
      )}
      {/* حوار استيراد Excel */}
      <Dialog
        open={excelImport.open}
        onClose={handleCloseExcelDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: "bold" }}>
          📤 استيراد بيانات من ملف Excel
        </DialogTitle>

        <DialogContent>
          {excelImport.isUploading ? (
            <Box sx={{ py: 4 }}>
              <LinearProgress />
              <Typography align="center" sx={{ mt: 2 }}>
                جاري معالجة الملف...
              </Typography>
            </Box>
          ) : excelImport.stats ? (
            <Box>
              <Box
                sx={{
                  p: 3,
                  bgcolor:
                    excelImport.stats.addedCount > 0
                      ? "success.light"
                      : "info.light",
                  borderRadius: 2,
                  textAlign: "center",
                  mb: 3,
                }}
              >
                {excelImport.stats.addedCount > 0 ? (
                  <CheckCircleIcon
                    sx={{ fontSize: 60, color: "success.main", mb: 2 }}
                  />
                ) : (
                  <ErrorIcon sx={{ fontSize: 60, color: "info.main", mb: 2 }} />
                )}

                <Typography variant="h6" gutterBottom>
                  {excelImport.stats.addedCount > 0
                    ? `تم استيراد ${excelImport.stats.addedCount} قراءة بنجاح`
                    : "لم تتم إضافة أي قراءات جديدة"}
                </Typography>

                <Typography variant="body2" color="textSecondary">
                  عدد السجلات في الملف: {excelImport.stats.totalInFile}
                </Typography>

                {excelImport.stats.duplicateCount > 0 && (
                  <Typography
                    variant="body2"
                    color="warning.main"
                    sx={{ mt: 1 }}
                  >
                    ⚠️ تم تجاهل {excelImport.stats.duplicateCount} سجل مكرر
                  </Typography>
                )}
              </Box>

              {excelImport.stats.errors.length > 0 && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle2" gutterBottom color="error">
                    الأخطاء:
                  </Typography>
                  <List dense>
                    {excelImport.stats.errors
                      .slice(0, 5)
                      .map((error, index) => (
                        <ListItem key={index}>
                          <ListItemAvatar>
                            <Avatar
                              sx={{
                                bgcolor: "error.main",
                                width: 24,
                                height: 24,
                              }}
                            >
                              <CloseIcon fontSize="small" />
                            </Avatar>
                          </ListItemAvatar>
                          <ListItemText primary={error} />
                        </ListItem>
                      ))}

                    {excelImport.stats.errors.length > 5 && (
                      <Typography variant="caption" color="textSecondary">
                        ...و {excelImport.stats.errors.length - 5} أخطاء أخرى
                      </Typography>
                    )}
                  </List>
                </Box>
              )}
            </Box>
          ) : (
            <Box sx={{ py: 2 }}>
              <DialogContentText gutterBottom>
                اختر ملف Excel يحتوي على بيانات قراءات العدادات. يجب أن يحتوي
                الملف على الأعمدة التالية:
              </DialogContentText>

              <Box sx={{ p: 2, bgcolor: "grey.50", borderRadius: 1, mb: 3 }}>
                <Typography variant="caption" component="div">
                  • <strong>رقم الشاسيه</strong> أو{" "}
                  <strong>chassisNumber</strong>
                </Typography>
                <Typography variant="caption" component="div">
                  • <strong>قراءة العداد</strong> أو{" "}
                  <strong>meterReading</strong>
                </Typography>
                <Typography variant="caption" component="div">
                  • <strong>الحالة</strong> أو <strong>status</strong> (اختياري)
                </Typography>
                <Typography variant="caption" component="div">
                  • <strong>خط العرض</strong> و<strong>خط الطول</strong>{" "}
                  (اختياري)
                </Typography>
              </Box>

              <Box
                sx={{
                  border: "2px dashed",
                  borderColor: "primary.main",
                  borderRadius: 2,
                  p: 4,
                  textAlign: "center",
                  cursor: "pointer",
                  "&:hover": {
                    bgcolor: "primary.light",
                    borderColor: "primary.dark",
                  },
                }}
                onClick={() =>
                  document.getElementById("excel-file-input")?.click()
                }
              >
                <UploadFileIcon
                  sx={{ fontSize: 48, color: "primary.main", mb: 2 }}
                />
                <Typography variant="h6" gutterBottom>
                  انقر لاختيار ملف Excel
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  أو اسحب وأفلت الملف هنا
                </Typography>
                {excelImport.file && (
                  <Typography variant="body2" sx={{ mt: 2 }}>
                    الملف المحدد: <strong>{excelImport.file.name}</strong>
                  </Typography>
                )}
              </Box>

              <input
                id="excel-file-input"
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileSelect}
                style={{ display: "none" }}
              />
            </Box>
          )}
        </DialogContent>

        <DialogActions>
          {excelImport.stats ? (
            <>
              <Button onClick={handleCloseExcelDialog}>إغلاق</Button>
              <Button
                variant="contained"
                onClick={() => {
                  handleCloseExcelDialog();
                  fetchData();
                }}
              >
                عرض البيانات المحدثة
              </Button>
            </>
          ) : (
            <>
              <Button onClick={handleCloseExcelDialog}>إلغاء</Button>
              <Button
                variant="contained"
                onClick={handleImportExcel}
                disabled={!excelImport.file || excelImport.isUploading}
              >
                {excelImport.isUploading
                  ? "جاري الاستيراد..."
                  : "بدء الاستيراد"}
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>
      {/* باقي الحوارات */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: "bold" }}>
          ✏️ تعديل قراءة العداد
        </DialogTitle>
        <DialogContent>
          {selectedItem && (
            <Box sx={{ mt: 2 }}>
              <TextField
                fullWidth
                label="رقم الشاسيه"
                value={selectedItem.chassisNumber}
                onChange={(e) =>
                  setSelectedItem({
                    ...selectedItem,
                    chassisNumber: e.target.value,
                  })
                }
                margin="normal"
                required
              />
              <TextField
                fullWidth
                type="number"
                label="قراءة العداد (kWh)"
                value={selectedItem.meterReading}
                onChange={(e) =>
                  setSelectedItem({
                    ...selectedItem,
                    meterReading: e.target.value,
                  })
                }
                margin="normal"
                required
                inputProps={{ step: "0.01", min: "0" }}
              />
              <TextField
                fullWidth
                select
                label="الحالة"
                value={selectedItem.status}
                onChange={(e) =>
                  setSelectedItem({
                    ...selectedItem,
                    status: e.target.value,
                  })
                }
                margin="normal"
                required
              >
                {statusOptions
                  .filter((opt) => opt.value !== "الكل")
                  .map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
              </TextField>

              {selectedItem.location && (
                <Box sx={{ mt: 2, p: 2, bgcolor: "grey.100", borderRadius: 1 }}>
                  <Typography
                    variant="subtitle2"
                    gutterBottom
                    sx={{ fontWeight: "bold" }}
                  >
                    📍 معلومات الموقع
                  </Typography>
                  <Typography variant="body2">
                    خط العرض:{" "}
                    <strong>{selectedItem.location.latitude.toFixed(6)}</strong>
                  </Typography>
                  <Typography variant="body2">
                    خط الطول:{" "}
                    <strong>
                      {selectedItem.location.longitude.toFixed(6)}
                    </strong>
                  </Typography>
                  <Typography variant="body2">
                    الدقة:{" "}
                    <strong>
                      {selectedItem.location.accuracy.toFixed(0)} متر
                    </strong>
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>إلغاء</Button>
          <Button onClick={handleUpdate} variant="contained" color="primary">
            حفظ التغييرات
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={openDeleteDialog} onClose={handleCloseDeleteDialog}>
        <DialogTitle sx={{ fontWeight: "bold" }}>⚠️ تأكيد الحذف</DialogTitle>
        <DialogContent>
          <Typography>هل أنت متأكد من حذف هذه القراءة؟</Typography>
          <Typography color="error" variant="body2" sx={{ mt: 1 }}>
            ⚠️ سيتم حذف الصور المرتبطة أيضاً ولا يمكن التراجع عن هذا الإجراء
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDeleteDialog}>إلغاء</Button>
          <Button
            onClick={() => itemToDelete && handleDelete(itemToDelete)}
            color="error"
            variant="contained"
          >
            حذف نهائياً
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={openImageDialog}
        onClose={handleCloseImageDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: "bold" }}>🖼️ صورة العداد</DialogTitle>
        <DialogContent>
          {selectedImage && (
            <Box
              sx={{
                position: "relative",
                width: "100%",
                height: "500px",
                bgcolor: "grey.100",
                borderRadius: 1,
                overflow: "hidden",
              }}
            >
              <Image
                src={selectedImage}
                alt="صورة العداد"
                fill
                style={{ objectFit: "contain" }}
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseImageDialog}>إغلاق</Button>
          {selectedImage && (
            <Button
              variant="contained"
              href={selectedImage}
              target="_blank"
              download
            >
              تحميل الصورة
            </Button>
          )}
        </DialogActions>
      </Dialog>
      <Dialog
        open={openLocationDialog}
        onClose={handleCloseLocationDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: "bold" }}>📍 موقع العداد</DialogTitle>
        <DialogContent>
          {selectedLocation && (
            <Box>
              <Box sx={{ mb: 2, p: 2, bgcolor: "grey.100", borderRadius: 1 }}>
                <Typography variant="body1" gutterBottom>
                  <strong>خط العرض:</strong>{" "}
                  {selectedLocation.latitude.toFixed(6)}
                </Typography>
                <Typography variant="body1" gutterBottom>
                  <strong>خط الطول:</strong>{" "}
                  {selectedLocation.longitude.toFixed(6)}
                </Typography>
                <Typography variant="body1" gutterBottom>
                  <strong>الدقة:</strong> {selectedLocation.accuracy.toFixed(0)}{" "}
                  متر
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  <strong>التوقيت:</strong>{" "}
                  {new Date(selectedLocation.timestamp).toLocaleString("ar-EG")}
                </Typography>
              </Box>

              <Box
                sx={{
                  width: "100%",
                  height: "400px",
                  borderRadius: 1,
                  overflow: "hidden",
                  border: "1px solid",
                  borderColor: "grey.300",
                }}
              >
                <iframe
                  src={`https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&q=${selectedLocation.latitude},${selectedLocation.longitude}&zoom=15`}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseLocationDialog}>إغلاق</Button>
          {selectedLocation && (
            <Button
              variant="contained"
              href={`https://www.google.com/maps?q=${selectedLocation.latitude},${selectedLocation.longitude}`}
              target="_blank"
            >
              فتح في Google Maps
            </Button>
          )}
        </DialogActions>
      </Dialog>
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </div>
  );
}
