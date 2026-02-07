"use client";

import React, { useState, useRef, useEffect } from "react";
import { Camera, XCircle, CheckCircle, MapPin, Loader2 } from "lucide-react";
import useResponsive from "@/app/hooks/useResponsive";
import Image from "next/image";

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export default function ComReadingSmartMeters() {
  const { isMobile } = useResponsive();
  const [formData, setFormData] = useState({
    meterReading: "",
    chassisNumber: "",
    status: "سليم",
    locationImage: null as File | null,
    previewImage: null as string | null,
    location: null as LocationData | null,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<{
    type: "success" | "error" | "info" | null;
    text: string;
  }>({ type: null, text: "" });

  const meterReadingInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      if (formData.previewImage) {
        URL.revokeObjectURL(formData.previewImage);
      }
    };
  }, [formData.previewImage]);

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

        console.log("📍 الموقع:", locationData);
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
        enableHighAccuracy: true, // استخدام GPS للدقة العالية
        timeout: 10000, // 10 ثواني
        maximumAge: 0, // عدم استخدام موقع مخزن قديم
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
    const file = e.target.files?.[0];
    if (file) {
      // تنظيف الصورة القديمة
      if (formData.previewImage) {
        URL.revokeObjectURL(formData.previewImage);
      }

      setFormData((prev) => ({
        ...prev,
        locationImage: file,
        previewImage: URL.createObjectURL(file),
      }));

      setSubmitMessage({
        type: "success",
        text: "✅ تم رفع الصورة بنجاح!",
      });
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

    // التحقق من وجود صورة
    if (!formData.locationImage) {
      setSubmitMessage({
        type: "error",
        text: "❌ يرجى رفع صورة للعداد قبل الحفظ",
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
      // اختبار الاتصال أولاً
      const apiTest = await testAPI();
      if (!apiTest) {
        throw new Error("تعذر الاتصال بالخادم");
      }

      // إنشاء FormData لإرسالها للخادم
      const formDataToSend = new FormData();
      formDataToSend.append("meterReading", formData.meterReading);
      formDataToSend.append("chassisNumber", formData.chassisNumber);
      formDataToSend.append("status", formData.status);

      // إضافة بيانات الموقع كـ JSON
      formDataToSend.append("location", JSON.stringify(formData.location));

      if (formData.locationImage) {
        formDataToSend.append("locationImage", formData.locationImage);
        console.log("🖼️ حجم الصورة:", formData.locationImage.size, "bytes");
      }

      console.log("📤 جاري إرسال البيانات للخادم...");
      console.log("📍 الموقع المُرسل:", formData.location);

      // إرسال البيانات للـ API
      const response = await fetch("/api/API_Beam", {
        method: "POST",
        body: formDataToSend,
      });

      if (!response.ok) {
        throw new Error(
          `خطأ في الخادم: ${response.status} ${response.statusText}`,
        );
      }

      const result = await response.json();
      console.log("📥 استجابة الخادم:", result);

      if (result.success) {
        setSubmitMessage({
          type: "success",
          text: `✅ ${result.message} (رقم المرجع: ${result.data.id})`,
        });

        // تنظيف URL المؤقت للصورة القديمة
        if (formData.previewImage) {
          URL.revokeObjectURL(formData.previewImage);
        }

        // إعادة تعيين النموذج
        setFormData({
          meterReading: "",
          chassisNumber: "",
          status: "سليم",
          locationImage: null,
          previewImage: null,
          location: null,
        });

        // إعادة تعيين input الملف
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        // الحصول على موقع جديد للقراءة التالية
        setTimeout(() => {
          getCurrentLocation();
        }, 1000);

        // إعادة التركيز على أول input بعد الحفظ
        if (isMobile) {
          setTimeout(() => {
            meterReadingInputRef.current?.focus();
          }, 100);
        }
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

  const removeImage = () => {
    if (formData.previewImage) {
      URL.revokeObjectURL(formData.previewImage);
    }
    setFormData((prev) => ({
      ...prev,
      previewImage: null,
      locationImage: null,
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const imagePreview = formData.previewImage && (
    <div
      className={`relative rounded-xl overflow-hidden border-2 border-amber-300 ${
        isMobile ? "w-full h-[200px] mb-4" : "w-[50%] h-[82vh]"
      }`}
    >
      <Image
        src={formData.previewImage}
        alt="معاينة صورة العداد"
        fill
        className="object-cover"
        sizes={isMobile ? "100vw" : "50vw"}
        priority
      />
      <button
        type="button"
        onClick={removeImage}
        className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors shadow-lg z-10"
        title="حذف الصورة"
        aria-label="حذف الصورة"
      >
        ✕
      </button>
    </div>
  );

  return (
    <div
      className={`w-full bg-gradient-to-br from-amber-50 to-yellow-50 ${
        isMobile ? "min-h-screen p-3" : "h-screen p-4 md:p-6"
      }`}
    >
      <div className="w-full h-full overflow-auto flex justify-center items-start gap-4">
        {!isMobile && imagePreview}

        <div
          className={`bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-amber-200 ${
            isMobile
              ? "p-4 w-full max-w-md"
              : "p-6 md:p-8 w-[50%] h-[82vh] overflow-y-auto"
          }`}
        >
          {isMobile && imagePreview}

          <form onSubmit={handleSubmit} className="space-y-5">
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

            {/* زر رفع الصورة */}
            {!formData.previewImage && (
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={triggerFileInput}
                  className={`flex w-full border-2 border-dashed border-amber-400 rounded-xl hover:bg-amber-50 transition-colors cursor-pointer group bg-white ${
                    isMobile
                      ? "flex-row items-center justify-start gap-3 p-4"
                      : "flex-col items-center justify-center p-6"
                  }`}
                  aria-label="رفع صورة العداد"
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
                      📸 رفع صورة العداد
                    </span>
                    <span className="text-sm text-gray-500 mt-1 block">
                      {isMobile
                        ? "اضغط لرفع صورة العداد"
                        : "اضغط هنا لرفع صورة العداد من الملفات"}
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
                  aria-label="اختيار ملف الصورة"
                />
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
                  type="number"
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
                  isSubmitting || !formData.locationImage || !formData.location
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
                      ✅ حفظ قراءة العداد
                    </span>
                  </>
                )}
              </button>

              {(!formData.locationImage || !formData.location) && (
                <div className="text-center text-sm text-amber-600 bg-amber-50 p-2 rounded-lg">
                  {!formData.location && "⚠️ يرجى تحديد الموقع الجغرافي أولاً"}
                  {formData.location &&
                    !formData.locationImage &&
                    "⚠️ يرجى رفع صورة للعداد"}
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
