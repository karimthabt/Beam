"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FiUpload,
  FiImage,
  FiFileText,
  FiRefreshCw,
  FiExternalLink,
} from "react-icons/fi";
import {
  MdCheckCircle,
  MdError,
  MdCloudUpload,
  MdLocationOn,
} from "react-icons/md";
import { FaTachometerAlt } from "react-icons/fa";

// تعريف أنواع البيانات من الـ JSON المرفق
interface BeamData {
  id: string;
  meterReading: string;
  chassisNumber: string;
  status: string;
  location: {
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: number;
  };
  locationImage: {
    filename: string;
    size: number;
    type: string;
    uploadedAt: string;
    path: string;
  } | null;
  timestamp: string;
  imageBase64?: string; // للإضافة من API
}

interface SyncProgress {
  current: number;
  total: number;
  status: "idle" | "syncing" | "completed" | "failed";
  currentRecord?: BeamData;
}

interface SyncResult {
  success: BeamData[];
  failed: Array<{
    record: BeamData;
    error: string;
  }>;
}

interface SyncStats {
  totalRecords: number;
  recordsWithImages: number;
  totalImageSize: string;
  lastUpdated: string | null;
  totalImagesSizeBytes: number;
}

interface ImagePreview {
  recordId: string;
  chassisNumber: string;
  imageUrl: string;
  imageSize: number;
}

export default function DataSyncPage() {
  const [serverUrl, setServerUrl] = useState("");
  const [localData, setLocalData] = useState<BeamData[]>([]);
  const [syncProgress, setSyncProgress] = useState<SyncProgress>({
    current: 0,
    total: 0,
    status: "idle",
  });
  const [syncResults, setSyncResults] = useState<SyncResult>({
    success: [],
    failed: [],
  });
  const [syncStats, setSyncStats] = useState<SyncStats>({
    totalRecords: 0,
    recordsWithImages: 0,
    totalImageSize: "0 KB",
    lastUpdated: null,
    totalImagesSizeBytes: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [imagePreviews, setImagePreviews] = useState<ImagePreview[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [syncEndpoint, setSyncEndpoint] = useState("/api/sync");

  // جلب البيانات المحلية مع الصور
  const fetchLocalData = useCallback(async (): Promise<BeamData[]> => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/API_Beam");
      if (!res.ok) throw new Error(`فشل جلب البيانات (${res.status})`);
      const result = await res.json();
      return result.data || [];
    } catch (error) {
      console.error("خطأ في جلب البيانات المحلية:", error);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  // تحويل مسار الصورة إلى URL كامل
  const getImageUrl = (imagePath: string | null): string | null => {
    if (!imagePath) return null;

    // إذا كان المسار يبدأ بـ /uploads
    if (imagePath.startsWith("/uploads/")) {
      return imagePath.replace("/uploads/", "/api/image?path=");
    }

    return imagePath;
  };

  // حساب إحصائيات البيانات
  const calculateStats = useCallback((data: BeamData[]) => {
    const recordsWithImages = data.filter((item) => item.locationImage).length;

    let totalImagesSizeBytes = 0;
    const previews: ImagePreview[] = [];

    data.forEach((item) => {
      if (item.locationImage) {
        totalImagesSizeBytes += item.locationImage.size;

        const imageUrl = getImageUrl(item.locationImage.path);
        if (imageUrl) {
          previews.push({
            recordId: item.id,
            chassisNumber: item.chassisNumber,
            imageUrl: imageUrl,
            imageSize: item.locationImage.size,
          });
        }
      }
    });

    const latestTimestamp =
      data.length > 0
        ? new Date(
            Math.max(...data.map((d) => new Date(d.timestamp).getTime())),
          ).toLocaleString("ar-SA")
        : null;

    setSyncStats({
      totalRecords: data.length,
      recordsWithImages,
      totalImageSize: `${Math.round(totalImagesSizeBytes / 1024)} KB`,
      lastUpdated: latestTimestamp,
      totalImagesSizeBytes,
    });

    setImagePreviews(previews);
  }, []);

  // تحميل البيانات عند فتح الصفحة
  useEffect(() => {
    loadLocalData();

    // التحقق من الاتصال بالإنترنت
    setIsOnline(navigator.onLine);
    window.addEventListener("online", () => setIsOnline(true));
    window.addEventListener("offline", () => setIsOnline(false));

    return () => {
      window.removeEventListener("online", () => setIsOnline(true));
      window.removeEventListener("offline", () => setIsOnline(false));
    };
  }, [fetchLocalData]);

  const loadLocalData = async () => {
    const data = await fetchLocalData();
    setLocalData(data);
    calculateStats(data);
    setSyncProgress({
      current: 0,
      total: data.length,
      status: "idle",
    });
  };

  // التحقق من صحة URL
  const isValidUrl = (urlString: string): boolean => {
    if (!urlString.trim()) return true;

    try {
      const url = new URL(urlString);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  };

  // اختبار اتصال السيرفر
  const testServerConnection = async () => {
    if (!serverUrl.trim()) {
      alert("يرجى إدخال رابط السيرفر أولاً");
      return;
    }

    if (!isValidUrl(serverUrl)) {
      alert("الرابط غير صالح. مثال: https://example.com/api");
      return;
    }

    try {
      const endpoint = `${serverUrl.replace(/\/$/, "")}/health`;
      const res = await fetch(endpoint, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (res.ok) {
        const data = await res.json();
        alert(`✅ الاتصال ناجح\nالحالة: ${data.status || "غير معروف"}`);
      } else {
        alert(`⚠️ السيرفر مستجيب ولكن بحالة خطأ: ${res.status}`);
      }
    } catch (error) {
      alert(
        `❌ فشل الاتصال بالسيرفر: ${error instanceof Error ? error.message : "خطأ غير معروف"}`,
      );
    }
  };

  // مزامنة البيانات
  const syncDataToServer = async () => {
    if (!isOnline) {
      alert("لا يوجد اتصال بالإنترنت. يرجى التحقق من الاتصال.");
      return;
    }

    if (localData.length === 0) {
      alert("لا توجد بيانات للمزامنة");
      return;
    }

    // التحقق من صحة URL إذا تم إدخاله
    if (serverUrl.trim() && !isValidUrl(serverUrl)) {
      alert(
        "الرابط المدخل غير صالح. يرجى إدخال رابط صحيح مثل: https://example.com/api",
      );
      return;
    }

    // إعادة ضبط النتائج
    setSyncResults({
      success: [],
      failed: [],
    });

    setSyncProgress({
      current: 0,
      total: localData.length,
      status: "syncing",
      currentRecord: localData[0],
    });

    const successRecords: BeamData[] = [];
    const failedRecords: Array<{ record: BeamData; error: string }> = [];

    // تحديد الـ endpoint
    const endpoint = serverUrl.trim()
      ? `${serverUrl.replace(/\/$/, "")}/sync`
      : syncEndpoint;

    // مزامنة كل سجل على حدة
    for (let i = 0; i < localData.length; i++) {
      const record = localData[i];

      setSyncProgress((prev) => ({
        ...prev,
        current: i + 1,
        currentRecord: record,
      }));

      try {
        // تحضير البيانات للإرسال
        const payload = {
          ...record,
          // إذا كان لدينا صورة كـ Base64، نرسلها
          imageData: record.imageBase64,
          syncTimestamp: new Date().toISOString(),
          source: "beam-meter-sync-app",
          deviceInfo: {
            userAgent: navigator.userAgent,
            platform: navigator.platform,
          },
        };

        // إعداد طلب مع مهلة زمنية
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 ثانية

        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-Version": "1.0",
            "X-Data-Source": "Beam-Meter-Sync",
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (res.ok) {
          const responseData = await res.json();
          successRecords.push(record);
          setSyncResults((prev) => ({
            ...prev,
            success: [...prev.success, record],
          }));
        } else {
          let errorText = `خطأ ${res.status}`;
          try {
            const errorData = await res.json();
            errorText = errorData.message || errorData.error || errorText;
          } catch {
            errorText = (await res.text()) || errorText;
          }

          failedRecords.push({
            record,
            error: errorText,
          });
          setSyncResults((prev) => ({
            ...prev,
            failed: [...prev.failed, { record, error: errorText }],
          }));
        }

        // تأخير لتجنب إغراق الخادم
        const delay = record.locationImage ? 500 : 100;
        await new Promise((resolve) => setTimeout(resolve, delay));
      } catch (error) {
        let errorMessage = "خطأ غير معروف";
        if (error instanceof DOMException && error.name === "AbortError") {
          errorMessage = "انتهت مهلة الطلب (60 ثانية)";
        } else if (error instanceof Error) {
          errorMessage = error.message;
        }

        failedRecords.push({
          record,
          error: errorMessage,
        });
        setSyncResults((prev) => ({
          ...prev,
          failed: [...prev.failed, { record, error: errorMessage }],
        }));
      }
    }

    // تحديث حالة المزامنة
    setSyncProgress((prev) => ({
      ...prev,
      status: failedRecords.length === 0 ? "completed" : "failed",
    }));

    // إشعار المستخدم بالنتيجة
    if (failedRecords.length === 0) {
      alert(`✅ تمت مزامنة ${successRecords.length} سجل بنجاح`);
    } else {
      alert(
        `⚠️ تمت مزامنة ${successRecords.length} سجل، وفشل ${failedRecords.length} سجل`,
      );
    }
  };

  // إعادة المحاولة للسجلات الفاشلة
  const retryFailed = () => {
    if (syncResults.failed.length === 0) return;

    const failedRecords = syncResults.failed.map((f) => f.record);
    setLocalData((prev) => [...prev, ...failedRecords]);
    setSyncResults((prev) => ({ ...prev, failed: [] }));
    calculateStats([...localData, ...failedRecords]);
  };

  // حساب النسبة المئوية للتقدم
  const progressPercentage =
    syncProgress.total > 0
      ? Math.round((syncProgress.current / syncProgress.total) * 100)
      : 0;

  // عرض معاينة الصورة
  const openImagePreview = (imageUrl: string, chassisNumber: string) => {
    setSelectedImage(imageUrl);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-6 space-y-6">
          {/* العنوان */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
                مزامنة بيانات قياس العداد
              </h1>
              <p className="text-gray-600 mt-1">
                مزامنة قراءات العدادات مع الصور والموقع الجغرافي إلى السيرفر
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div
                className={`flex items-center gap-2 px-4 py-2 rounded-full ${isOnline ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
              >
                <div
                  className={`w-2 h-2 rounded-full ${isOnline ? "bg-green-500" : "bg-red-500"}`}
                ></div>
                <span className="text-sm font-medium">
                  {isOnline ? "متصل بالإنترنت" : "غير متصل"}
                </span>
              </div>
              <button
                onClick={loadLocalData}
                disabled={isLoading || syncProgress.status === "syncing"}
                className="px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium hover:bg-blue-200 transition-colors flex items-center gap-2"
              >
                <FiRefreshCw className={isLoading ? "animate-spin" : ""} />
                تحديث البيانات
              </button>
            </div>
          </div>

          {/* إحصائيات البيانات */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FiFileText className="text-blue-600 text-xl" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">إجمالي السجلات</p>
                  <p className="text-2xl font-bold text-blue-700">
                    {syncStats.totalRecords}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-green-50 p-4 rounded-xl border border-green-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <FiImage className="text-green-600 text-xl" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">سجلات بالصور</p>
                  <p className="text-2xl font-bold text-green-700">
                    {syncStats.recordsWithImages}
                  </p>
                  <p className="text-xs text-gray-500">
                    ({syncStats.totalImageSize})
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-purple-50 p-4 rounded-xl border border-purple-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <MdLocationOn className="text-purple-600 text-xl" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">سجلات بالموقع</p>
                  <p className="text-2xl font-bold text-purple-700">
                    {localData.filter((d) => d.location).length}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 rounded-lg">
                  <FaTachometerAlt className="text-amber-600 text-xl" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">آخر تحديث</p>
                  <p className="text-sm font-bold text-amber-700 truncate">
                    {syncStats.lastUpdated || "لا يوجد"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* إعدادات السيرفر */}
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <h3 className="font-bold text-gray-700">إعدادات المزامنة</h3>
              <div className="flex items-center gap-2 text-sm">
                {/* <span className="text-gray-600">نقطة النهاية:</span>
                <select
                  value={syncEndpoint}
                  onChange={(e) => setSyncEndpoint(e.target.value)}
                  className="px-3 py-1 border rounded-lg bg-gray-50"
                >
                  <option value="/api/sync">/api/sync (افتراضي)</option>
                  <option value="/api/upload">/api/upload</option>
                  <option value="/api/data">/api/data</option>
                </select> */}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block font-medium text-gray-700">
                رابط السيرفر الهدف
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="https://your-server.com/api"
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  dir="ltr"
                />
                <div className="flex gap-2">
                  <button
                    onClick={testServerConnection}
                    className="px-4 py-3 bg-green-100 text-green-700 rounded-xl hover:bg-green-200 transition-colors font-medium"
                  >
                    اختبار الاتصال
                  </button>
                  <button
                    onClick={() => setServerUrl("")}
                    className="px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors"
                  >
                    إعادة تعيين
                  </button>
                </div>
              </div>
              <div className="text-sm space-y-1">
                <p className="text-gray-500">
                  اترك الحقل فارغاً لاستخدام السيرفر المحلي ({syncEndpoint})
                </p>
                {serverUrl.trim() && (
                  <p className="text-blue-600">
                    ⚠️ سيتم إرسال البيانات إلى: {serverUrl}/sync
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* معاينات الصور */}
          {imagePreviews.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-bold text-gray-700">
                معاينة الصور ({imagePreviews.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {imagePreviews.slice(0, 12).map((preview, index) => (
                  <div
                    key={index}
                    className="relative group cursor-pointer"
                    onClick={() =>
                      openImagePreview(preview.imageUrl, preview.chassisNumber)
                    }
                  >
                    <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden border">
                      <img
                        src={preview.imageUrl}
                        alt={`قراءة العداد ${preview.chassisNumber}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        loading="lazy"
                      />
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                      <p className="text-white text-xs font-medium truncate">
                        {preview.chassisNumber}
                      </p>
                      <p className="text-white/80 text-xs">
                        {Math.round(preview.imageSize / 1024)} KB
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {imagePreviews.length > 12 && (
                <p className="text-center text-gray-500 text-sm">
                  + {imagePreviews.length - 12} صورة إضافية
                </p>
              )}
            </div>
          )}

          {/* حالة المزامنة والتقدم */}
          {syncProgress.status !== "idle" && (
            <div className="bg-gray-50 p-5 rounded-xl border space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-gray-700">تقدم المزامنة</h3>
                <span className="text-sm font-medium text-gray-600">
                  {syncProgress.current} / {syncProgress.total} (
                  {progressPercentage}%)
                </span>
              </div>

              {/* شريط التقدم */}
              <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-300"
                  style={{ width: `${progressPercentage}%` }}
                ></div>
              </div>

              <div className="text-center">
                <p className="text-lg font-medium text-gray-700">
                  {syncProgress.status === "syncing" && "جاري المزامنة..."}
                  {syncProgress.status === "completed" &&
                    "✅ تمت المزامنة بنجاح"}
                  {syncProgress.status === "failed" &&
                    "⚠️ حدثت أخطاء أثناء المزامنة"}
                </p>
                {syncProgress.currentRecord && (
                  <div className="mt-2 p-3 bg-white rounded-lg border inline-block">
                    <div className="flex items-center gap-3">
                      <div className="text-left">
                        <p className="font-medium">
                          {syncProgress.currentRecord.chassisNumber}
                        </p>
                        <p className="text-sm text-gray-600">
                          قراءة: {syncProgress.currentRecord.meterReading}
                        </p>
                        {syncProgress.currentRecord.locationImage && (
                          <p className="text-xs text-blue-600">📸 مع صورة</p>
                        )}
                      </div>
                      {syncProgress.currentRecord.locationImage && (
                        <FiImage className="text-green-500 text-xl" />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* نتائج المزامنة */}
          {syncResults.success.length > 0 || syncResults.failed.length > 0 ? (
            <div className="space-y-4">
              <h3 className="font-bold text-gray-700 text-lg">
                نتائج المزامنة
              </h3>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* الناجحة */}
                <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <MdCheckCircle className="text-green-600 text-xl" />
                    <h4 className="font-bold text-green-700">
                      السجلات الناجحة
                    </h4>
                    <span className="bg-green-100 text-green-700 text-sm font-medium px-3 py-1 rounded-full">
                      {syncResults.success.length}
                    </span>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                    {syncResults.success.map((record, index) => (
                      <div
                        key={index}
                        className="bg-white p-3 rounded-lg border border-green-100"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-gray-800">
                              {record.chassisNumber}
                            </p>
                            <p className="text-sm text-gray-600">
                              قراءة: {record.meterReading}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full ${record.status === "سليم" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}
                              >
                                {record.status}
                              </span>
                              {record.locationImage && (
                                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                                  📸
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-right text-xs text-gray-500">
                            {new Date(record.timestamp).toLocaleTimeString(
                              "ar-SA",
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* الفاشلة */}
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <MdError className="text-red-600 text-xl" />
                      <h4 className="font-bold text-red-700">
                        السجلات الفاشلة
                      </h4>
                      {syncResults.failed.length > 0 && (
                        <span className="bg-red-100 text-red-700 text-sm font-medium px-3 py-1 rounded-full">
                          {syncResults.failed.length}
                        </span>
                      )}
                    </div>
                    {syncResults.failed.length > 0 && (
                      <button
                        onClick={retryFailed}
                        className="px-4 py-2 bg-red-100 text-red-700 text-sm rounded-lg hover:bg-red-200 transition-colors font-medium flex items-center gap-2"
                      >
                        <FiRefreshCw />
                        إعادة المحاولة
                      </button>
                    )}
                  </div>
                  <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                    {syncResults.failed.map((item, index) => (
                      <div
                        key={index}
                        className="bg-white p-3 rounded-lg border border-red-100"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-medium text-gray-800">
                              {item.record.chassisNumber}
                            </p>
                            <p className="text-sm text-gray-600">
                              قراءة: {item.record.meterReading}
                            </p>
                          </div>
                          {item.record.locationImage && (
                            <FiImage className="text-red-400 text-lg" />
                          )}
                        </div>
                        <p className="text-sm text-red-600 bg-red-50 p-2 rounded-lg">
                          ⚠️ {item.error}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* أزرار التحكم الرئيسية */}
          <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t">
            <button
              onClick={syncDataToServer}
              disabled={
                isLoading ||
                syncProgress.status === "syncing" ||
                localData.length === 0
              }
              className="flex-1 py-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:from-blue-600 hover:to-blue-700 transition-all flex justify-center items-center gap-3 shadow-lg"
            >
              {isLoading ? (
                <>
                  <FiRefreshCw className="animate-spin" />
                  جاري تحميل البيانات...
                </>
              ) : syncProgress.status === "syncing" ? (
                <>
                  <FiRefreshCw className="animate-spin" />
                  جاري المزامنة ({progressPercentage}%)
                </>
              ) : (
                <>
                  <FiUpload className="text-lg" />
                  <div className="text-center">
                    <div>بدء المزامنة</div>
                    <div className="text-sm font-normal opacity-90">
                      {localData.length} سجل | {syncStats.totalImageSize}
                    </div>
                  </div>
                </>
              )}
            </button>

            <button
              onClick={() => window.open("/api/API_Beam", "_blank")}
              className="px-6 py-4 bg-gray-800 text-white rounded-xl font-medium hover:bg-gray-900 transition-colors flex items-center justify-center gap-2"
            >
              <FiExternalLink />
              عرض البيانات الخام
            </button>
          </div>
        </div>
      </div>

      {/* نافذة معاينة الصورة */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="font-bold text-gray-800">معاينة الصورة</h3>
              <button
                onClick={() => setSelectedImage(null)}
                className="text-2xl text-gray-500 hover:text-gray-800"
              >
                ✕
              </button>
            </div>
            <div className="p-4">
              <img
                src={selectedImage}
                alt="معاينة الصورة"
                className="w-full h-auto max-h-[70vh] object-contain rounded-lg"
              />
            </div>
            <div className="p-4 border-t bg-gray-50">
              <button
                onClick={() => window.open(selectedImage, "_blank")}
                className="w-full py-3 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
              >
                <FiExternalLink />
                فتح الصورة في نافذة جديدة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
