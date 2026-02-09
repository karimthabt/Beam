"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Camera,
  XCircle,
  CheckCircle,
  MapPin,
  Loader2,
  ImageIcon,
  Upload,
  CheckSquare,
  Square,
} from "lucide-react";
import useResponsive from "@/app/hooks/useResponsive";
import Image from "next/image";

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

interface ImageInfo {
  filename: string;
  path: string;
  url: string;
  size: number;
  lastModified: number;
  createdAt: number;
}

// واجهة جديدة لبيانات الصورة المحلية
interface LocalImageData {
  file: File;
  preview: string;
  isSelected: boolean; // حالة الاختيار
}

export default function ComReadingSmartMeters() {
  const { isMobile } = useResponsive();
  const [formData, setFormData] = useState({
    meterReading: "",
    chassisNumber: "",
    status: "سليم",
    localImages: [] as LocalImageData[], // تغيير البنية لتشمل حالة الاختيار
    location: null as LocationData | null,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<{
    type: "success" | "error" | "info" | null;
    text: string;
  }>({ type: null, text: "" });

  // حالات معرض الصور
  const [showGallery, setShowGallery] = useState(false);
  const [galleryImages, setGalleryImages] = useState<ImageInfo[]>([]);
  const [selectedGalleryImages, setSelectedGalleryImages] = useState<
    ImageInfo[]
  >([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryPage, setGalleryPage] = useState(1);
  const [galleryTotalPages, setGalleryTotalPages] = useState(1);
  const [selectAllImages, setSelectAllImages] = useState(false);

  // حالة جديدة: هل تم رفع الصور ونحن في مرحلة الاختيار؟
  const [isInSelectionMode, setIsInSelectionMode] = useState(false);

  const meterReadingInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);

  // مرجع للاحتفاظ بـ blob URLs لتجنب إعادة إنشائها
  const blobUrlsRef = useRef<Map<string, string>>(new Map());

  const statusOptions = [
    { value: "سليم", label: "✅ سليم", color: "text-green-600" },
    { value: "سرقة", label: "🚨 سرقة", color: "text-red-600" },
    { value: "معطل", label: "⚠️ معطل", color: "text-yellow-600" },
  ];

  // Auto-focus على أول input في الموبايل
  useEffect(() => {
    if (isMobile && meterReadingInputRef.current) {
      const timer = setTimeout(() => {
        meterReadingInputRef.current?.focus();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isMobile]);

  // الحصول على الموقع تلقائياً عند تحميل الصفحة
  useEffect(() => {
    getCurrentLocation();
  }, []);

  // تنظيف URL عند unmount
  useEffect(() => {
    return () => {
      // تنظيف جميع blob URLs عند unmount
      blobUrlsRef.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });
      blobUrlsRef.current.clear();
    };
  }, []);

  // دالة لجلب الصور من المعرض
  const fetchGalleryImages = async (page = 1) => {
    try {
      setGalleryLoading(true);
      const response = await fetch(`/api/images?page=${page}&pageSize=12`);
      const data = await response.json();

      if (data.success) {
        setGalleryImages(data.data);
        setGalleryPage(data.pagination.page);
        setGalleryTotalPages(data.pagination.totalPages);
      } else {
        setSubmitMessage({
          type: "error",
          text: `❌ ${data.error || "فشل في جلب الصور"}`,
        });
      }
    } catch (error) {
      setSubmitMessage({
        type: "error",
        text: "❌ خطأ في الاتصال بخادم الصور",
      });
      console.error("❌ خطأ في جلب الصور:", error);
    } finally {
      setGalleryLoading(false);
    }
  };

  // دالة الحصول على الموقع الجغرافي
  const getCurrentLocation = () => {
    setIsGettingLocation(true);

    if (!navigator.geolocation) {
      setSubmitMessage({
        type: "error",
        text: "❌ المتصفح لا يدعم تحديد الموقع الجغرافي",
      });
      setIsGettingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const locationData: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        };

        setFormData((prev) => ({
          ...prev,
          location: locationData,
        }));

        setSubmitMessage({
          type: "success",
          text: `✅ تم تحديد الموقع بنجاح (دقة: ${Math.round(position.coords.accuracy)}م)`,
        });

        setIsGettingLocation(false);
      },
      (error) => {
        let errorMessage = "❌ فشل في تحديد الموقع";

        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage =
              "❌ تم رفض إذن الوصول للموقع. يرجى تفعيل GPS والسماح بالوصول للموقع";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "❌ الموقع غير متاح حالياً";
            break;
          case error.TIMEOUT:
            errorMessage = "❌ انتهت مهلة تحديد الموقع";
            break;
        }

        setSubmitMessage({
          type: "error",
          text: errorMessage,
        });

        setIsGettingLocation(false);
        console.error("❌ خطأ في تحديد الموقع:", error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const newImages: LocalImageData[] = fileArray.map((file) => {
      // إنشاء معرف فريد للملف
      const fileId = `${file.name}-${file.size}-${file.lastModified}`;

      // إعادة استخدام blob URL إذا كان موجود، وإلا إنشاء واحد جديد
      let blobUrl = blobUrlsRef.current.get(fileId);
      if (!blobUrl) {
        blobUrl = URL.createObjectURL(file);
        blobUrlsRef.current.set(fileId, blobUrl);
      }

      return {
        file,
        preview: blobUrl,
        isSelected: false,
      };
    });

    // إضافة الصور الجديدة للصور الموجودة بدلاً من استبدالها
    setFormData((prev) => ({
      ...prev,
      localImages: [...prev.localImages, ...newImages],
    }));

    setIsInSelectionMode(true);

    const totalImages = formData.localImages.length + fileArray.length;
    setSubmitMessage({
      type: "info",
      text: `📸 تم إضافة ${fileArray.length} صورة - الإجمالي ${totalImages} صورة - اختر الصور الصحيحة بالضغط عليها ✓`,
    });
  };

  // دالة لرفع صور متعددة إلى المعرض
  const handleGalleryUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append("images", files[i]);
    }

    try {
      const response = await fetch("/api/images", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        setSubmitMessage({
          type: "success",
          text: `✅ ${data.message}`,
        });
        fetchGalleryImages(galleryPage);
      } else {
        setSubmitMessage({
          type: "error",
          text: `❌ ${data.error}`,
        });
      }
    } catch (error) {
      setSubmitMessage({
        type: "error",
        text: "❌ فشل في رفع الصور",
      });
      console.error("❌ خطأ في رفع الصور:", error);
    } finally {
      if (galleryFileInputRef.current) {
        galleryFileInputRef.current.value = "";
      }
    }
  };

  const testAPI = async () => {
    try {
      console.log("🔍 جاري اختبار الاتصال بالخادم...");
      const response = await fetch("/api/API_Beam");
      const data = await response.json();
      console.log("✅ استجابة الخادم:", data);
      return data;
    } catch (error) {
      console.error("❌ خطأ في الاتصال بالخادم:", error);
      return null;
    }
  };

  // دالة لتحديد/إلغاء تحديد صورة
  const toggleImageSelection = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      localImages: prev.localImages.map((img, i) =>
        i === index ? { ...img, isSelected: !img.isSelected } : img,
      ),
    }));
  };

  // دالة لتحديد جميع الصور
  const selectAllLocalImages = () => {
    setFormData((prev) => ({
      ...prev,
      localImages: prev.localImages.map((img) => ({
        ...img,
        isSelected: true,
      })),
    }));
  };

  // دالة لإلغاء تحديد جميع الصور
  const deselectAllLocalImages = () => {
    setFormData((prev) => ({
      ...prev,
      localImages: prev.localImages.map((img) => ({
        ...img,
        isSelected: false,
      })),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // التحقق من البيانات الأساسية
    if (!formData.meterReading || !formData.chassisNumber || !formData.status) {
      setSubmitMessage({
        type: "error",
        text: "❌ يرجى ملء جميع الحقول المطلوبة: القراءة، رقم الشاسيه، والحالة",
      });
      return;
    }

    // التحقق من وجود صور
    if (formData.localImages.length === 0) {
      setSubmitMessage({
        type: "error",
        text: "❌ يرجى رفع صور للعداد أولاً",
      });
      return;
    }

    // التحقق من اختيار صورة واحدة على الأقل
    const selectedImages = formData.localImages.filter((img) => img.isSelected);
    if (selectedImages.length === 0) {
      setSubmitMessage({
        type: "error",
        text: "❌ يرجى اختيار صورة واحدة على الأقل بالضغط على علامة ✓",
      });
      return;
    }

    // التحقق من وجود الموقع
    if (!formData.location) {
      setSubmitMessage({
        type: "error",
        text: "❌ يرجى تحديد الموقع الجغرافي أولاً",
      });
      return;
    }

    setIsSubmitting(true);
    setSubmitMessage({ type: "info", text: "⏳ جاري حفظ البيانات..." });

    try {
      const apiTest = await testAPI();
      if (!apiTest) {
        throw new Error("تعذر الاتصال بالخادم");
      }

      // إنشاء FormData لإرسالها للخادم
      const formDataToSend = new FormData();
      formDataToSend.append("meterReading", formData.meterReading);
      formDataToSend.append("chassisNumber", formData.chassisNumber);
      formDataToSend.append("status", formData.status);
      formDataToSend.append("location", JSON.stringify(formData.location));

      // إرسال الصور المختارة فقط
      const selectedImages = formData.localImages.filter(
        (img) => img.isSelected,
      );
      selectedImages.forEach((image, index) => {
        formDataToSend.append(`locationImage${index}`, image.file);
      });

      formDataToSend.append("totalImages", selectedImages.length.toString());
      // كل الصور المرسلة محددة، فنرسل مؤشرات من 0 إلى length-1
      const selectedIndices = Array.from(
        { length: selectedImages.length },
        (_, i) => i,
      );
      formDataToSend.append(
        "selectedImageIndices",
        JSON.stringify(selectedIndices),
      );

      const response = await fetch("/api/API_Beam", {
        method: "POST",
        body: formDataToSend,
      });

      const result = await response.json();
      console.log("📥 استجابة الخادم:", result);

      if (response.status === 409) {
        setSubmitMessage({
          type: "error",
          text: `❌ ${result.error} (مسجل بتاريخ: ${result.duplicateData?.existingDate || "غير معروف"})`,
        });
        return;
      }

      if (!response.ok) {
        throw new Error(
          `خطأ في الخادم: ${response.status} ${response.statusText}`,
        );
      }

      if (result.success) {
        console.log("📁 مسارات الصور المحفوظة:", result.savedImagePaths);

        // تحديث الـ state بشكل آمن
        setFormData((currentState) => {
          // حفظ الصور الغير محددة
          const remainingImages = currentState.localImages.filter(
            (img) => !img.isSelected,
          );

          // تنظيف blob URLs للصور المختارة فقط من الـ cache
          currentState.localImages
            .filter((img) => img.isSelected)
            .forEach((img) => {
              const fileId = `${img.file.name}-${img.file.size}-${img.file.lastModified}`;
              const cachedUrl = blobUrlsRef.current.get(fileId);
              if (cachedUrl) {
                URL.revokeObjectURL(cachedUrl);
                blobUrlsRef.current.delete(fileId);
              }
            });

          // تحديث رسائل النجاح ووضع الاختيار
          setTimeout(() => {
            if (remainingImages.length > 0) {
              setIsInSelectionMode(true);
              setSubmitMessage({
                type: "info",
                text: `✅ تم الحفظ بنجاح! متبقي ${remainingImages.length} صورة - اختر الصور للقراءة التالية`,
              });
            } else {
              setIsInSelectionMode(false);
              setSubmitMessage({
                type: "success",
                text: `✅ ${result.message} - تم حفظ ${result.selectedImagesCount} صورة`,
              });
              setTimeout(() => {
                getCurrentLocation();
              }, 1000);
            }

            if (isMobile) {
              meterReadingInputRef.current?.focus();
            }
          }, 100);

          // إرجاع الـ state الجديد
          return {
            meterReading: "",
            chassisNumber: "",
            status: "سليم",
            localImages: remainingImages,
            location: currentState.location,
          };
        });
      } else {
        setSubmitMessage({
          type: "error",
          text: `❌ ${result.error || "فشل في حفظ البيانات"}`,
        });
      }
    } catch (error) {
      console.error("❌ خطأ في إرسال البيانات:", error);

      let errorMessage = "❌ حدث خطأ في الاتصال بالخادم";

      if (error instanceof Error) {
        if (error.message.includes("Failed to fetch")) {
          errorMessage = "❌ تعذر الاتصال بالخادم. تأكد من تشغيل السيرفر.";
        } else if (error.message.includes("404")) {
          errorMessage = "❌ رابط API غير موجود. تأكد من صحة المسار.";
        } else {
          errorMessage = `❌ ${error.message}`;
        }
      }

      setSubmitMessage({
        type: "error",
        text: errorMessage,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const triggerGalleryUpload = () => {
    if (galleryFileInputRef.current) {
      galleryFileInputRef.current.click();
    }
  };

  const removeImage = (index: number) => {
    const imageToRemove = formData.localImages[index];
    const fileId = `${imageToRemove.file.name}-${imageToRemove.file.size}-${imageToRemove.file.lastModified}`;

    // حذف من الـ cache
    const cachedUrl = blobUrlsRef.current.get(fileId);
    if (cachedUrl) {
      URL.revokeObjectURL(cachedUrl);
      blobUrlsRef.current.delete(fileId);
    }

    setFormData((prev) => ({
      ...prev,
      localImages: prev.localImages.filter((_, i) => i !== index),
    }));

    // إذا لم يتبق صور، الخروج من وضع الاختيار
    if (formData.localImages.length === 1) {
      setIsInSelectionMode(false);
    }
  };

  const removeAllImages = () => {
    // حذف كل blob URLs من الـ cache
    formData.localImages.forEach((img) => {
      const fileId = `${img.file.name}-${img.file.size}-${img.file.lastModified}`;
      const cachedUrl = blobUrlsRef.current.get(fileId);
      if (cachedUrl) {
        URL.revokeObjectURL(cachedUrl);
        blobUrlsRef.current.delete(fileId);
      }
    });

    setFormData((prev) => ({
      ...prev,
      localImages: [],
    }));

    setIsInSelectionMode(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setSubmitMessage({
      type: "info",
      text: "🗑️ تم حذف جميع الصور - يمكنك رفع صور جديدة",
    });
  };

  // دالة لاختيار صورة من المعرض
  const toggleGalleryImageSelection = (image: ImageInfo) => {
    setSelectedGalleryImages((prev) => {
      const exists = prev.find((img) => img.filename === image.filename);
      if (exists) {
        return prev.filter((img) => img.filename !== image.filename);
      } else {
        return [...prev, image];
      }
    });
  };

  // دالة لتحديد أو إلغاء تحديد جميع صور المعرض
  const toggleSelectAllImages = () => {
    if (selectAllImages) {
      setSelectedGalleryImages([]);
      setSelectAllImages(false);
    } else {
      setSelectedGalleryImages([...galleryImages]);
      setSelectAllImages(true);
    }
  };

  // دالة لتأكيد اختيار الصور من المعرض
  const confirmGallerySelection = async () => {
    if (selectedGalleryImages.length === 0) {
      setSubmitMessage({
        type: "error",
        text: "❌ لم يتم اختيار أي صورة",
      });
      return;
    }

    try {
      const imagePromises = selectedGalleryImages.map(async (image) => {
        const response = await fetch(image.url);
        const blob = await response.blob();
        return new File([blob], image.filename, {
          type: blob.type,
          lastModified: image.lastModified,
        });
      });

      const files = await Promise.all(imagePromises);

      const newImages: LocalImageData[] = files.map((file) => {
        // إنشاء معرف فريد للملف
        const fileId = `${file.name}-${file.size}-${file.lastModified}`;

        // إعادة استخدام blob URL إذا كان موجود، وإلا إنشاء واحد جديد
        let blobUrl = blobUrlsRef.current.get(fileId);
        if (!blobUrl) {
          blobUrl = URL.createObjectURL(file);
          blobUrlsRef.current.set(fileId, blobUrl);
        }

        return {
          file,
          preview: blobUrl,
          isSelected: false,
        };
      });

      // إضافة الصور الجديدة للصور الموجودة
      setFormData((prev) => ({
        ...prev,
        localImages: [...prev.localImages, ...newImages],
      }));

      setIsInSelectionMode(true);

      const totalImages =
        formData.localImages.length + selectedGalleryImages.length;
      setSubmitMessage({
        type: "info",
        text: `📸 تم إضافة ${selectedGalleryImages.length} صورة من المعرض - الإجمالي ${totalImages} صورة - اختر الصور الصحيحة ✓`,
      });

      setShowGallery(false);
      setSelectedGalleryImages([]);
      setSelectAllImages(false);
    } catch (error) {
      setSubmitMessage({
        type: "error",
        text: "❌ فشل في تحميل الصور من المعرض",
      });
      console.error("❌ خطأ في تحميل الصور:", error);
    }
  };

  // عدد الصور المختارة
  const selectedCount = formData.localImages.filter(
    (img) => img.isSelected,
  ).length;

  // معرض الصور
  const galleryModal = showGallery && (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-6xl h-[90vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <div className="flex items-center gap-4">
            <h3 className="text-xl font-bold text-gray-800">
              📁 معرض صور العدادات
            </h3>
            {selectedGalleryImages.length > 0 && (
              <span className="text-sm bg-amber-100 text-amber-800 px-3 py-1 rounded-full">
                {selectedGalleryImages.length} مختارة
              </span>
            )}
          </div>
          <button
            onClick={() => {
              setShowGallery(false);
              setSelectedGalleryImages([]);
              setSelectAllImages(false);
            }}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        <div className="p-4 border-b">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={triggerGalleryUpload}
              className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors"
            >
              <Upload className="w-5 h-5" />
              <span>رفع صور جديدة</span>
            </button>

            <input
              ref={galleryFileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleGalleryUpload}
              className="hidden"
            />

            <div className="flex-1" />

            <div className="flex gap-2">
              <button
                onClick={() => fetchGalleryImages(galleryPage - 1)}
                disabled={galleryPage <= 1 || galleryLoading}
                className="px-3 py-2 border rounded-lg disabled:opacity-50 hover:bg-gray-50"
              >
                السابق
              </button>
              <span className="px-3 py-2 flex items-center">
                صفحة {galleryPage} من {galleryTotalPages}
              </span>
              <button
                onClick={() => fetchGalleryImages(galleryPage + 1)}
                disabled={galleryPage >= galleryTotalPages || galleryLoading}
                className="px-3 py-2 border rounded-lg disabled:opacity-50 hover:bg-gray-50"
              >
                التالي
              </button>
            </div>
          </div>

          {galleryImages.length > 0 && (
            <div className="mt-3">
              <button
                onClick={toggleSelectAllImages}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800"
              >
                {selectAllImages ? (
                  <CheckSquare className="w-5 h-5 text-amber-500" />
                ) : (
                  <Square className="w-5 h-5" />
                )}
                <span>
                  {selectAllImages ? "إلغاء تحديد الكل" : "تحديد الكل"}
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {galleryLoading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            </div>
          ) : galleryImages.length === 0 ? (
            <div className="text-center py-16">
              <ImageIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">لا توجد صور في المعرض</p>
              <button
                onClick={triggerGalleryUpload}
                className="mt-4 px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600"
              >
                رفع صور جديدة
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {galleryImages.map((image) => (
                <div
                  key={image.filename}
                  className={`relative border-2 rounded-lg overflow-hidden cursor-pointer transition-all ${
                    selectedGalleryImages.find(
                      (img) => img.filename === image.filename,
                    )
                      ? "border-amber-500 ring-2 ring-amber-200"
                      : "border-gray-200 hover:border-amber-300"
                  }`}
                  onClick={() => toggleGalleryImageSelection(image)}
                >
                  <div className="relative h-40 w-full">
                    <Image
                      src={image.url}
                      alt={image.filename}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 50vw, 25vw"
                    />
                    {selectedGalleryImages.find(
                      (img) => img.filename === image.filename,
                    ) && (
                      <div className="absolute inset-0 bg-amber-500/20 flex items-center justify-center">
                        <div className="bg-amber-500 text-white p-2 rounded-full">
                          <CheckCircle className="w-6 h-6" />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="p-2 bg-white">
                    <p className="text-xs truncate text-gray-600">
                      {image.filename}
                    </p>
                    <p className="text-xs text-gray-400">
                      {new Date(image.createdAt).toLocaleDateString("ar-SA")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t flex justify-between">
          <button
            onClick={() => {
              setShowGallery(false);
              setSelectedGalleryImages([]);
              setSelectAllImages(false);
            }}
            className="px-6 py-2 border rounded-lg hover:bg-gray-50"
          >
            إلغاء
          </button>

          <div className="flex gap-3">
            {selectedGalleryImages.length > 0 && (
              <button
                onClick={confirmGallerySelection}
                className="flex items-center gap-2 px-6 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600"
              >
                <CheckCircle className="w-5 h-5" />
                <span>اختيار ({selectedGalleryImages.length})</span>
              </button>
            )}
            <button
              onClick={triggerFileInput}
              className="flex items-center gap-2 px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
            >
              <Camera className="w-5 h-5" />
              <span>رفع صورة جديدة</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // عرض الصور المحلية مع خاصية الاختيار
  const imagePreviews = formData.localImages.length > 0 && (
    <div
      className={`relative rounded-xl overflow-hidden border-2 ${
        isInSelectionMode ? "border-blue-400" : "border-amber-300"
      } ${isMobile ? "w-full min-h-[200px] mb-4" : "w-[50%] h-[87vh]"}`}
    >
      <div
        className={`p-2 border-b flex justify-between items-center ${
          isInSelectionMode
            ? "bg-blue-50 border-blue-200"
            : "bg-amber-50 border-amber-200"
        }`}
      >
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium text-gray-700">
            🖼️ {formData.localImages.length} صورة
          </span>
          {isInSelectionMode && (
            <span className="text-xs text-blue-600">
              ✓ {selectedCount} مختارة - اضغط على الصور للاختيار
            </span>
          )}
        </div>
        <div className="flex gap-2">
          {isInSelectionMode && (
            <>
              <button
                type="button"
                onClick={selectAllLocalImages}
                className="text-xs px-2 py-1 bg-green-500 text-white rounded hover:bg-green-600"
              >
                تحديد الكل
              </button>
              <button
                type="button"
                onClick={deselectAllLocalImages}
                className="text-xs px-2 py-1 bg-gray-500 text-white rounded hover:bg-gray-600"
              >
                إلغاء الكل
              </button>
              <button
                type="button"
                onClick={triggerFileInput}
                className="text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-1"
              >
                <Camera className="w-3 h-3" />
                إضافة صور
              </button>
            </>
          )}
          <button
            type="button"
            onClick={removeAllImages}
            className="text-sm text-red-500 hover:text-red-700"
          >
            حذف الكل
          </button>
        </div>
      </div>

      <div
        className={`overflow-y-auto ${
          isMobile ? "h-[180px]" : "h-[calc(85vh-60px)]"
        }`}
      >
        <div
          className={`grid gap-2 p-2 ${
            isMobile ? "grid-cols-2" : "grid-cols-1"
          }`}
        >
          {formData.localImages.map((imageData, index) => (
            <div
              key={index}
              className={`relative rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
                imageData.isSelected
                  ? "border-green-500 ring-2 ring-green-200"
                  : "border-gray-200 hover:border-blue-300"
              }`}
              onClick={() => isInSelectionMode && toggleImageSelection(index)}
            >
              <div className="relative h-190 w-full">
                <Image
                  src={imageData.preview}
                  alt={`صورة العداد ${index + 1}`}
                  fill
                  className="object-cover"
                  sizes={isMobile ? "50vw" : "100%"}
                />

                {/* علامة الاختيار */}
                {isInSelectionMode && (
                  <div
                    className={`absolute top-2 left-2 p-2 rounded-full ${
                      imageData.isSelected
                        ? "bg-green-500 text-white"
                        : "bg-white/80 text-gray-400"
                    }`}
                  >
                    {imageData.isSelected ? (
                      <CheckCircle className="w-6 h-6" />
                    ) : (
                      <Square className="w-6 h-6" />
                    )}
                  </div>
                )}

                {/* زر الحذف */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeImage(index);
                  }}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors shadow-lg"
                  title="حذف الصورة"
                >
                  ✕
                </button>

                {/* طبقة شفافة للصور المختارة */}
                {imageData.isSelected && (
                  <div className="absolute inset-0 bg-green-500/10" />
                )}
              </div>
              <div className="p-2 bg-white">
                <p className="text-xs text-gray-600">
                  الصورة {index + 1}
                  {imageData.isSelected && (
                    <span className="text-green-600 font-bold"> ✓ محددة</span>
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {galleryModal}

      <div
        className={`w-full bg-gradient-to-br from-amber-50 to-yellow-50 ${
          isMobile ? "min-h-screen p-3" : " p-3 md:p-2"
        }`}
      >
        <div className="w-full h-full overflow-auto flex justify-center items-start gap-4">
          {!isMobile && imagePreviews}

          <div
            className={`bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-amber-200 ${
              isMobile
                ? "p-4 w-full max-w-md"
                : "p-2 md:p-2 w-[50%] h-[88vh] overflow-y-auto"
            }`}
          >
            {isMobile && imagePreviews}

            <form onSubmit={handleSubmit} className="space-y-2">
              {/* رسالة النتيجة */}
              {submitMessage.type && (
                <div
                  className={`p-3 rounded-lg text-center ${
                    submitMessage.type === "success"
                      ? "bg-green-100 text-green-800 border border-green-200"
                      : submitMessage.type === "error"
                        ? "bg-red-100 text-red-800 border border-red-200"
                        : "bg-blue-100 text-blue-800 border border-blue-200"
                  }`}
                  role="alert"
                >
                  <div className="flex items-center justify-center gap-2">
                    {submitMessage.type === "success" && (
                      <CheckCircle className="w-5 h-5" />
                    )}
                    {submitMessage.type === "error" && (
                      <XCircle className="w-5 h-5" />
                    )}
                    {submitMessage.type === "info" && (
                      <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    )}
                    <span className="text-sm">{submitMessage.text}</span>
                  </div>
                </div>
              )}
              {/* حالة الموقع الجغرافي */}
              <div
                className={`p-4 rounded-xl border-2 ${
                  formData.location
                    ? "bg-green-50 border-green-300"
                    : "bg-amber-50 border-amber-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin
                      className={`w-5 h-5 ${
                        formData.location ? "text-green-600" : "text-amber-600"
                      }`}
                    />
                    <span className="text-sm font-medium">
                      {formData.location
                        ? "✅ تم تحديد الموقع"
                        : "📍 الموقع الجغرافي"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={getCurrentLocation}
                    disabled={isGettingLocation}
                    className="flex items-center gap-1 px-3 py-1 bg-amber-500 text-white rounded-lg text-sm hover:bg-amber-600 disabled:opacity-50 transition-colors"
                  >
                    {isGettingLocation ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جاري...</span>
                      </>
                    ) : (
                      <>
                        <MapPin className="w-4 h-4" />
                        <span>تحديث</span>
                      </>
                    )}
                  </button>
                </div>
                {formData.location && (
                  <div className="mt-2 text-xs text-gray-600 space-y-1">
                    <div className="flex justify-between">
                      <span>خط العرض:</span>
                      <span className="font-mono">
                        {formData.location.latitude.toFixed(6)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>خط الطول:</span>
                      <span className="font-mono">
                        {formData.location.longitude.toFixed(6)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>الدقة:</span>
                      <span>{Math.round(formData.location.accuracy)} متر</span>
                    </div>
                  </div>
                )}
              </div>
              {formData.localImages.length === 0 && (
                <div className="space-y-3">
                  <div className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={triggerFileInput}
                      className={`flex w-full border-2 border-dashed border-amber-400 rounded-xl hover:bg-amber-50 transition-colors cursor-pointer group bg-white ${
                        isMobile
                          ? "flex-row items-center justify-start gap-3 p-4"
                          : "flex-col items-center justify-center p-6"
                      }`}
                      aria-label="رفع صور العداد"
                    >
                      <Camera
                        className={`text-amber-600 group-hover:scale-110 transition-transform ${
                          isMobile ? "w-10 h-10" : "w-12 h-12"
                        }`}
                      />
                      <div
                        className={
                          isMobile ? "text-right flex-1" : "text-center mt-4"
                        }
                      >
                        <span
                          className={`font-medium text-gray-700 block ${
                            isMobile ? "text-base" : "text-lg"
                          }`}
                        >
                          📸 رفع صور جديدة
                        </span>
                        <span className="text-sm text-gray-500 mt-1 block">
                          {isMobile
                            ? "رفع صور متعددة"
                            : "اضغط هنا لرفع صور متعددة"}
                        </span>
                      </div>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileChange}
                      className="hidden"
                      aria-label="اختيار ملفات الصور"
                      multiple
                    />
                  </div>
                </div>
              )}
              {/* قراءة العداد */}
              <div>
                <label
                  htmlFor="meterReading"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  {isMobile
                    ? "🔢 قراءة العداد"
                    : "🔢 قراءة العداد الحالية (كيلوواط/ساعة)"}
                </label>
                <div className="relative">
                  <input
                    id="meterReading"
                    ref={meterReadingInputRef}
                    type="text"
                    name="meterReading"
                    value={formData.meterReading}
                    onChange={handleInputChange}
                    placeholder="أدخل قراءة العداد"
                    required
                    inputMode="decimal"
                    className="w-full px-13 py-3 pr-16 rounded-xl border border-amber-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all bg-amber-50/50"
                    min="0"
                    step="0.01"
                    disabled={isSubmitting}
                  />
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                    kWh
                  </div>
                </div>
              </div>
              {/* رقم الشاسيه */}
              <div>
                <label
                  htmlFor="chassisNumber"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  {isMobile
                    ? "🔧 رقم الشاسيه"
                    : "🔧 رقم الشاسيه (الرقم التسلسلي)"}
                </label>
                <input
                  id="chassisNumber"
                  type="text"
                  name="chassisNumber"
                  value={formData.chassisNumber}
                  onChange={handleInputChange}
                  placeholder="مثال: 31013180"
                  required
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className="w-full px-4 py-3 rounded-xl border border-amber-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all bg-amber-50/50"
                  disabled={isSubmitting}
                />
              </div>
              {/* حالة العداد */}
              <div>
                <label
                  htmlFor="status"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  📊 حالة العداد
                </label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-amber-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all bg-amber-50/50 appearance-none cursor-pointer"
                  disabled={isSubmitting}
                >
                  {statusOptions.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                      className={option.color}
                    >
                      {isMobile ? option.value : option.label}
                    </option>
                  ))}
                </select>
              </div>
              {/* أزرار التنفيذ */}
              <div className="pt-6 border-t border-amber-200 flex flex-col gap-3">
                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    formData.localImages.length === 0 ||
                    selectedCount === 0 ||
                    !formData.location
                  }
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-yellow-500 text-white py-3 px-6 rounded-xl font-medium hover:from-amber-600 hover:to-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span className={isMobile ? "text-sm" : ""}>
                        جاري الحفظ...
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      <span className={isMobile ? "text-sm" : ""}>
                        ✅ حفظ قراءة العداد ({selectedCount} صورة)
                      </span>
                    </>
                  )}
                </button>

                {(!formData.location ||
                  formData.localImages.length === 0 ||
                  selectedCount === 0) && (
                  <div className="text-center text-sm text-amber-600 bg-amber-50 p-2 rounded-lg">
                    {!formData.location &&
                      "⚠️ يرجى تحديد الموقع الجغرافي أولاً"}
                    {formData.location &&
                      formData.localImages.length === 0 &&
                      "⚠️ يرجى رفع صور للعداد"}
                    {formData.location &&
                      formData.localImages.length > 0 &&
                      selectedCount === 0 &&
                      "⚠️ يرجى اختيار صورة واحدة على الأقل بالضغط على علامة ✓"}
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
