"use client";

import useResponsive from "@/app/hooks/useResponsive";
import React, { useState, useEffect, useCallback } from "react";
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
} from "@mui/material";
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  LocationOn as LocationIcon,
  Image as ImageIcon,
  Map as MapIcon,
} from "@mui/icons-material";
import { styled } from "@mui/material/styles";
import Image from "next/image";

// تعريف الأنواع
interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

interface MeterReadingData {
  meterReading: string;
  chassisNumber: string;
  status: string;
  location: LocationData | null;
  locationImage: {
    filename: string;
    size: number;
    type: string;
    uploadedAt: string;
    path: string;
  } | null;
  timestamp: string;
  id: string;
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

        {/* الموقع */}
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

        {/* الصورة */}
        {data.locationImage && (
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
              <Typography variant="body2">
                {Math.round(data.locationImage.size / 1024)} KB
              </Typography>
            </Box>
            <Button
              size="small"
              variant="outlined"
              onClick={() => onViewImage(data.locationImage!.path)}
            >
              عرض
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
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error" | "info" | "warning",
  });

  const statusOptions = [
    { value: "سليم", label: "✅ سليم" },
    { value: "معطل", label: "⚠️ معطل" },
    { value: "سرقة", label: "🚨 سرقة" },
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
        setData(result.data);
        showSnackbar(`تم تحميل ${result.data.length} قراءة`, "success");
      } else {
        throw new Error(result.error || "فشل في تحميل البيانات");
      }
    } catch (error) {
      console.error("❌ خطأ في جلب البيانات:", error);
      showSnackbar("فشل في تحميل البيانات", "error");
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // مزامنة البيانات
  const syncData = async () => {
    setSyncing(true);
    await fetchData();
    setTimeout(() => setSyncing(false), 500);
  };

  // حذف عنصر
  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/API_Beam?id=${id}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (result.success) {
        setData(data.filter((item) => item.id !== id));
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

  // تحديث عنصر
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
        setData(
          data.map((item) =>
            item.id === selectedItem.id ? result.data : item,
          ),
        );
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

  // فتح نموذج التعديل
  const handleEditClick = (item: MeterReadingData) => {
    setSelectedItem({ ...item });
    setOpenDialog(true);
  };

  // فتح تأكيد الحذف
  const handleDeleteClick = (id: string) => {
    setItemToDelete(id);
    setOpenDeleteDialog(true);
  };

  // عرض الصورة
  const handleViewImage = (path: string) => {
    setSelectedImage(path);
    setOpenImageDialog(true);
  };

  // عرض الموقع
  const handleViewLocation = (location: LocationData) => {
    setSelectedLocation(location);
    setOpenLocationDialog(true);
  };

  // إغلاق الحوارات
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

  // عرض إشعار
  const showSnackbar = (
    message: string,
    severity: "success" | "error" | "info" | "warning",
  ) => {
    setSnackbar({ open: true, message, severity });
  };

  // جلب البيانات عند التحميل الأولي
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // التحميل الأولي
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

  return (
    <div style={{ padding: isMobile ? "16px" : "24px" }}>
      {/* شريط العنوان والإجراءات */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
      >
        <Typography
          variant={isMobile ? "h5" : "h4"}
          component="h1"
          sx={{ fontWeight: "bold" }}
        >
          📊 قراءات العدادات
        </Typography>

        <Box display="flex" gap={1}>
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

      {/* إحصائيات سريعة */}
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

      {/* عرض البيانات */}
      {data.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <Typography variant="h6" color="textSecondary" gutterBottom>
            📭 لا توجد قراءات متاحة
          </Typography>
          <Typography variant="body2" color="textSecondary" paragraph>
            لم يتم تسجيل أي قراءات حتى الآن
          </Typography>
          <Button variant="contained" sx={{ mt: 2 }} onClick={fetchData}>
            تحديث
          </Button>
        </Paper>
      ) : isMobile ? (
        // عرض للجوال
        <Box>
          {data.map((item) => (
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
        // عرض للشاشات الكبيرة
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
                  الصورة
                </TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                  التاريخ والوقت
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
              {data.map((item) => (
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
                    {item.locationImage ? (
                      <Box>
                        <Box display="flex" alignItems="center" gap={1} mb={1}>
                          <ImageIcon color="primary" fontSize="small" />
                          <Typography variant="body2">
                            {Math.round(item.locationImage.size / 1024)} KB
                          </Typography>
                        </Box>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() =>
                            handleViewImage(item.locationImage!.path)
                          }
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
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* حوار التعديل */}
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
                {statusOptions.map((option) => (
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

      {/* حوار تأكيد الحذف */}
      <Dialog open={openDeleteDialog} onClose={handleCloseDeleteDialog}>
        <DialogTitle sx={{ fontWeight: "bold" }}>⚠️ تأكيد الحذف</DialogTitle>
        <DialogContent>
          <Typography>هل أنت متأكد من حذف هذه القراءة؟</Typography>
          <Typography color="error" variant="body2" sx={{ mt: 1 }}>
            ⚠️ سيتم حذف الصورة المرتبطة أيضاً ولا يمكن التراجع عن هذا الإجراء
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

      {/* حوار عرض الصورة */}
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

      {/* حوار عرض الموقع */}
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

              {/* الخريطة المدمجة */}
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

      {/* إشعارات */}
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
