import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import * as XLSX from "xlsx";

// أنواع البيانات المتوافقة مع الـ API الرئيسي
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
  date: string;
  id: string;
  day?: string;
  // إضافة الحقول الجديدة
  imagePath?: string; // مسار الصورة الرئيسية
  additionalImages?: string[]; // مسارات الصور الإضافية
}

interface ExcelRowData {
  "قراءة العداد"?: string | number;
  meterReading?: string | number;
  "رقم الشاسيه"?: string | number;
  chassisNumber?: string | number;
  الحالة?: string;
  status?: string;
  "خط العرض"?: string | number;
  latitude?: string | number;
  "خط الطول"?: string | number;
  longitude?: string | number;
  الدقة?: string | number;
  accuracy?: string | number;
  "التاريخ والوقت"?: string | number;
  timestamp?: string | number;
  التاريخ?: string | number;
  الوقت?: string | number;
  اليوم?: string;
  day?: string;
  "مسار الصورة"?: string | number;
  imagePath?: string | number;
  "صور إضافية"?: string | number;
  additionalImages?: string | number;
  [key: string]: string | number | undefined;
}

interface ImportResponse {
  success: boolean;
  message?: string;
  error?: string;
  details?: string;
  addedCount?: number;
  duplicateCount?: number;
  totalInFile?: number;
  errors?: string[];
  totalRecords?: number;
}

// مسار ملف JSON للتخزين (نفس مسار API الرئيسي)
const DATA_FILE_PATH = path.join(process.cwd(), "data", "Data_Beam.json");

// مسار مجلد الصور الافتراضي
const UPLOADS_DIR = path.join(process.cwd(), "uploads");

// دالة للحصول على اسم اليوم بالعربية
function getDayName(date: Date): string {
  const daysInArabic: string[] = [
    "الأحد",
    "الاثنين",
    "الثلاثاء",
    "الأربعاء",
    "الخميس",
    "الجمعة",
    "السبت",
  ];
  return daysInArabic[date.getDay()];
}

// قاموس لتحويل الأرقام العربية إلى إنجليزية
const arabicToEnglishNumbers: { [key: string]: string } = {
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

// قاموس لتحويل أسماء الأشهر العربية إلى إنجليزية
const arabicMonths: { [key: string]: string } = {
  يناير: "January",
  فبراير: "February",
  مارس: "March",
  أبريل: "April",
  مايو: "May",
  يونيو: "June",
  يوليو: "July",
  أغسطس: "August",
  سبتمبر: "September",
  أكتوبر: "October",
  نوفمبر: "November",
  ديسمبر: "December",
};

// قاموس عكسي لأيام الأسبوع من عربي إلى إنجليزي
const arabicToEnglishDays: { [key: string]: string } = {
  الاحد: "Sunday",
  الاثنين: "Monday",
  الثلاثاء: "Tuesday",
  الاربعاء: "Wednesday",
  الخميس: "Thursday",
  الجمعة: "Friday",
  السبت: "Saturday",
};

// دالة لتحويل النص العربي إلى إنجليزية
function convertArabicToEnglish(text: string): string {
  let result = text;

  // تحويل الأرقام العربية إلى إنجليزية
  for (const [arabic, english] of Object.entries(arabicToEnglishNumbers)) {
    result = result.replace(new RegExp(arabic, "g"), english);
  }

  return result;
}

// دالة لتحويل التاريخ العربي الموجود في ملفك إلى إنجليزية
function convertArabicDateTime(arabicDateTime: string): string {
  let result = arabicDateTime.trim();

  // تحويل الأرقام العربية إلى إنجليزية أولاً
  result = convertArabicToEnglish(result);

  // النمط: "8 فبراير 2026 في 11:59:45 م"
  const arabicPattern =
    /(\d{1,2})\s+([\u0600-\u06FF]+)\s+(\d{4})\s+في\s+(\d{1,2}):(\d{2}):(\d{2})\s+(م|ص)/;
  const match = result.match(arabicPattern);

  if (match) {
    const [, day, arabicMonth, year, hour, minute, second, period] = match;

    // تحويل اسم الشهر العربي إلى إنجليزي
    const englishMonth = arabicMonths[arabicMonth] || arabicMonth;

    // تحويل الفترة (ص/م) إلى AM/PM
    const ampm = period === "ص" ? "AM" : "PM";

    // بناء تاريخ بالإنجليزية
    const englishDateTime = `${englishMonth} ${day}, ${year} ${hour}:${minute}:${second} ${ampm}`;

    return englishDateTime;
  }

  // إذا كان التاريخ بالعربية بدون "في"
  const arabicPattern2 =
    /(\d{1,2})\s+([\u0600-\u06FF]+)\s+(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})\s+(م|ص)/;
  const match2 = result.match(arabicPattern2);

  if (match2) {
    const [, day, arabicMonth, year, hour, minute, second, period] = match2;
    const englishMonth = arabicMonths[arabicMonth] || arabicMonth;
    const ampm = period === "ص" ? "AM" : "PM";
    const englishDateTime = `${englishMonth} ${day}, ${year} ${hour}:${minute}:${second} ${ampm}`;

    return englishDateTime;
  }

  // إذا كان التاريخ يحتوي على أيام عربية
  for (const [arabicDay] of Object.entries(arabicToEnglishDays)) {
    if (result.includes(arabicDay)) {
      // إزالة اسم اليوم لأنه غير ضروري للتحليل
      result = result.replace(arabicDay, "").trim();
      break;
    }
  }

  // محاولة تحويل أسماء الأشهر المتبقية
  for (const [arabicMonth, englishMonth] of Object.entries(arabicMonths)) {
    if (result.includes(arabicMonth)) {
      result = result.replace(arabicMonth, englishMonth);
    }
  }

  // تحويل ص/م إلى AM/PM
  result = result.replace(/\s+م\b/, " PM").replace(/\s+ص\b/, " AM");

  // إزالة كلمة "في"
  result = result.replace(/\s+في\s+/, " ");

  return result;
}

// دالة لتحويل التاريخ العربي أو الإنجليزي إلى كائن Date
function parseDate(dateString: string | number): Date | null {
  try {
    if (!dateString) return null;

    let str = String(dateString).trim();

    // إذا كان التاريخ في شكل timestamp
    if (/^\d+$/.test(str)) {
      const timestamp = parseInt(str);
      if (!isNaN(timestamp) && timestamp > 0) {
        return new Date(timestamp);
      }
    }

    // إذا كان التاريخ في شكل ISO
    if (str.includes("T") && /^\d{4}-\d{2}-\d{2}/.test(str)) {
      const date = new Date(str);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }

    // إذا كان التاريخ يحتوي على نص عربي (أرقام أو أحرف عربية)
    const hasArabic = /[\u0600-\u06FF]/.test(str) || /[٠-٩]/.test(str);

    if (hasArabic) {
      str = convertArabicDateTime(str);
    }

    // محاولة تحليل التاريخ بالإنجليزية
    // النمط: "February 8, 2026 11:59:45 PM"
    const patterns = [
      /([a-zA-Z]+)\s+(\d{1,2}),?\s+(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})\s+(AM|PM)/i,
      /(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2}):(\d{2})/,
      /(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})\s*(AM|PM)?/i,
    ];

    for (const pattern of patterns) {
      const match = str.match(pattern);
      if (match) {
        let date: Date | null = null;

        if (pattern === patterns[0]) {
          // النمط: "February 8, 2026 11:59:45 PM"
          const [, month, day, year, hour, minute, second, ampm] = match;
          const monthNames = [
            "January",
            "February",
            "March",
            "April",
            "May",
            "June",
            "July",
            "August",
            "September",
            "October",
            "November",
            "December",
          ];
          const monthIndex = monthNames.findIndex(
            (m) => m.toLowerCase() === month.toLowerCase(),
          );

          if (monthIndex !== -1) {
            let hourNum = parseInt(hour);
            if (ampm?.toUpperCase() === "PM" && hourNum < 12) hourNum += 12;
            if (ampm?.toUpperCase() === "AM" && hourNum === 12) hourNum = 0;

            date = new Date(
              parseInt(year),
              monthIndex,
              parseInt(day),
              hourNum,
              parseInt(minute),
              parseInt(second),
            );
          }
        } else if (pattern === patterns[1]) {
          // النمط: "2024-03-15 14:30:00"
          const [, year, month, day, hour, minute, second] = match;
          date = new Date(
            parseInt(year),
            parseInt(month) - 1,
            parseInt(day),
            parseInt(hour),
            parseInt(minute),
            parseInt(second),
          );
        } else if (pattern === patterns[2]) {
          // النمط: "3/15/2024 14:30:00"
          const [, month, day, year, hour, minute, second, ampm] = match;
          let hourNum = parseInt(hour);
          if (ampm?.toUpperCase() === "PM" && hourNum < 12) hourNum += 12;
          if (ampm?.toUpperCase() === "AM" && hourNum === 12) hourNum = 0;

          date = new Date(
            parseInt(year),
            parseInt(month) - 1,
            parseInt(day),
            hourNum,
            parseInt(minute),
            parseInt(second),
          );
        }

        if (date && !isNaN(date.getTime())) {
          return date;
        }
      }
    }

    // محاولة استخدام Date.parse مباشرة
    const parsedDate = new Date(str);
    if (!isNaN(parsedDate.getTime())) {
      return parsedDate;
    }

    return null;
  } catch (error) {
    console.error(`❌ خطأ في تحويل التاريخ: "${dateString}"`, error);
    return null;
  }
}

// دالة للحصول على التاريخ مع اليوم
function getDateWithDay(dateInput: string | Date): {
  date: string;
  day: string;
} {
  let date: Date;

  if (dateInput instanceof Date) {
    date = dateInput;
  } else {
    const parsedDate = parseDate(dateInput);
    date = parsedDate || new Date();
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(date.getDate()).padStart(2, "0");

  return {
    date: `${year}-${month}-${dayOfMonth}`,
    day: getDayName(date),
  };
}

// دالة لمعالجة مسار الصور وتحويله من مسار نسبي إلى مسار مطلق
function processImagePath(imagePath: string | undefined): string {
  if (!imagePath) return "";

  const pathStr = String(imagePath).trim();

  if (!pathStr) return "";

  // إذا كان المسار يحتوي على "uploads/"، احتفظ به كما هو
  if (pathStr.includes("uploads/")) {
    return pathStr;
  }

  // إذا كان المسار يبدأ بـ "/uploads/"، أضفه كما هو
  if (pathStr.startsWith("/uploads/")) {
    return pathStr;
  }

  // إذا كان المسار يحتوي فقط على اسم الملف، أضفه إلى مجلد uploads
  if (!pathStr.includes("/") && pathStr.includes(".")) {
    return `/uploads/${pathStr}`;
  }

  // إذا كان المسار يبدأ بـ "./" أو "../"، قم بتعديله
  if (pathStr.startsWith("./") || pathStr.startsWith("../")) {
    // إزالة النقاط من بداية المسار
    const cleanPath = pathStr.replace(/^(\.\.\/|\.\/)+/, "");
    return `/uploads/${cleanPath}`;
  }

  // إذا لم يكن أي مما سبق، افترض أنه مسار نسبي
  return `/uploads/${pathStr}`;
}

// دالة لمعالجة الصور الإضافية (إذا كانت موجودة كسلسلة نصية مفصولة بفواصل)
function processAdditionalImages(imagesStr: string | undefined): string[] {
  if (!imagesStr) return [];

  const str = String(imagesStr).trim();
  if (!str) return [];

  // تقسيم السلسلة إلى مصفوفة (يمكن أن تكون مفصولة بفواصل، أو نقطتين، أو شرطات)
  const separators = /[,;،؛\n\r\t|]+/;
  const images = str
    .split(separators)
    .map((img) => img.trim())
    .filter((img) => img.length > 0)
    .map(processImagePath);

  return images;
}

// دالة لقراءة البيانات من ملف JSON
async function readData(): Promise<MeterReadingData[]> {
  try {
    await fs.mkdir(path.dirname(DATA_FILE_PATH), { recursive: true });
    const fileContent = await fs.readFile(DATA_FILE_PATH, "utf-8");
    const data = JSON.parse(fileContent) as MeterReadingData[];

    // إضافة اليوم إذا لم يكن موجوداً
    return data.map((item) => {
      if (!item.day && item.timestamp) {
        const { day } = getDateWithDay(item.timestamp);
        return { ...item, day };
      }
      return item;
    });
  } catch (error: unknown) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      return [];
    }
    console.error("خطأ في قراءة الملف:", error);
    return [];
  }
}

// دالة لحفظ البيانات في ملف JSON
async function writeData(data: MeterReadingData[]): Promise<void> {
  try {
    await fs.mkdir(path.dirname(DATA_FILE_PATH), { recursive: true });
    await fs.writeFile(DATA_FILE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (error: unknown) {
    throw new Error(`فشل في كتابة البيانات: ${(error as Error).message}`);
  }
}

// دالة لتحليل ملف Excel
async function parseExcelFile(file: File): Promise<MeterReadingData[]> {
  try {
    // قراءة ملف Excel
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];

    // تحويل إلى JSON - استخدام raw: true للحفاظ على القيم الأصلية
    const jsonData = XLSX.utils.sheet_to_json<ExcelRowData>(worksheet, {
      raw: true, // تغيير من false إلى true للحفاظ على القيم الأصلية
      defval: "",
    });

    if (jsonData.length === 0) {
      throw new Error("الملف لا يحتوي على بيانات");
    }

    const meterReadings: MeterReadingData[] = [];

    for (let i = 0; i < jsonData.length; i++) {
      const row = jsonData[i];

      // البحث عن الأعمدة بأسماء مختلفة
      const meterReading = String(
        row["قراءة العداد"] ||
          row["meterReading"] ||
          row["قراءة العداد (kWh)"] ||
          row["القراءة"] ||
          row["قراءة"] ||
          "",
      ).trim();

      const chassisNumber = String(
        row["رقم الشاسيه"] ||
          row["chassisNumber"] ||
          row["شاسيه"] ||
          row["رقم_الشاسيه"] ||
          row["الشاسيه"] ||
          "",
      ).trim();

      const status = String(
        row["الحالة"] ||
          row["status"] ||
          row["حالة العداد"] ||
          row["حالة"] ||
          "سليم",
      ).trim();

      // البحث عن التاريخ والوقت من الملف
      const timestampFromFile = String(
        row["التاريخ والوقت"] ||
          row["timestamp"] ||
          row["التاريخ"] ||
          row["الوقت"] ||
          "",
      ).trim();

      // البحث عن اليوم من الملف
      const dayFromFile = String(row["اليوم"] || row["day"] || "").trim();

      // البحث عن مسار الصورة من الملف
      const imagePathFromFile = String(
        row["مسار الصورة"] ||
          row["imagePath"] ||
          row["الصورة"] ||
          row["صورة"] ||
          "",
      ).trim();

      // البحث عن الصور الإضافية من الملف
      const additionalImagesFromFile = String(
        row["صور إضافية"] ||
          row["additionalImages"] ||
          row["الصور"] ||
          row["صور"] ||
          "",
      ).trim();

      // التحقق من البيانات الأساسية
      if (!meterReading || !chassisNumber) {
        console.warn(
          `⚠️ صف ${i + 1}: بيانات ناقصة (رقم شاسيه: ${chassisNumber}, قراءة: ${meterReading})، تم تخطيه`,
        );
        continue;
      }

      // التحقق من صحة قراءة العداد
      if (!/^\d+(\.\d+)?$/.test(meterReading)) {
        console.warn(
          `⚠️ صف ${i + 1}: قراءة العداد غير صالحة "${meterReading}"، تم تخطيه`,
        );
        continue;
      }

      // معالجة الموقع (اختياري)
      let location: LocationData | null = null;

      const latitudeStr = String(
        row["خط العرض"] ||
          row["latitude"] ||
          row["lat"] ||
          row["Latitude"] ||
          "",
      ).trim();

      const longitudeStr = String(
        row["خط الطول"] ||
          row["longitude"] ||
          row["lng"] ||
          row["Longitude"] ||
          "",
      ).trim();

      if (latitudeStr && longitudeStr) {
        const latitude = parseFloat(latitudeStr);
        const longitude = parseFloat(longitudeStr);

        if (!isNaN(latitude) && !isNaN(longitude)) {
          location = {
            latitude,
            longitude,
            accuracy: 0,
            timestamp: Date.now(),
          };
        }
      }

      // معالجة مسار الصورة
      const processedImagePath = processImagePath(imagePathFromFile);
      const processedAdditionalImages = processAdditionalImages(
        additionalImagesFromFile,
      );

      // تحديد التاريخ والوقت واليوم
      let timestamp: string;
      let date: string;
      let day: string;

      if (timestampFromFile && timestampFromFile !== "") {
        // محاولة تحويل التاريخ من الملف
        const parsedDate = parseDate(timestampFromFile);
        if (parsedDate) {
          timestamp = parsedDate.toISOString();
          const dateInfo = getDateWithDay(parsedDate);
          date = dateInfo.date;

          // استخدم اليوم من الملف إذا كان موجوداً، وإلا استخدم اليوم المحسوب
          day = dayFromFile || dateInfo.day;
        } else {
          // إذا فشل تحليل التاريخ، استخدم التاريخ الحالي
          const now = new Date();
          timestamp = now.toISOString();
          const dateInfo = getDateWithDay(now);
          date = dateInfo.date;
          day = dayFromFile || dateInfo.day;
        }
      } else {
        // إذا لم يكن هناك تاريخ في الملف، استخدم التاريخ الحالي
        const now = new Date();
        timestamp = now.toISOString();
        const dateInfo = getDateWithDay(now);
        date = dateInfo.date;
        day = dayFromFile || dateInfo.day;
      }

      // إنشاء بيانات locationImages من مسارات الصور
      const locationImages: ImageData[] = [];

      if (processedImagePath) {
        const filename = path.basename(processedImagePath);
        locationImages.push({
          filename,
          size: 0, // حجم افتراضي
          type: "image/jpeg", // نوع افتراضي
          uploadedAt: new Date().toISOString(),
          path: processedImagePath,
          isSelected: true, // الصورة الرئيسية محددة
        });
      }

      // إضافة الصور الإضافية
      processedAdditionalImages.forEach((imgPath, index) => {
        const filename = path.basename(imgPath);
        locationImages.push({
          filename,
          size: 0,
          type: "image/jpeg",
          uploadedAt: new Date().toISOString(),
          path: imgPath,
          isSelected: false, // الصور الإضافية غير محددة
        });
      });

      meterReadings.push({
        meterReading,
        chassisNumber,
        status: status || "سليم",
        location,
        locationImages,
        timestamp,
        date,
        day,
        imagePath: processedImagePath || undefined,
        additionalImages:
          processedAdditionalImages.length > 0
            ? processedAdditionalImages
            : undefined,
        id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 10)}`,
      });
    }

    return meterReadings;
  } catch (error: unknown) {
    console.error("❌ خطأ في تحليل ملف Excel:", error);
    throw new Error(`فشل في تحليل ملف Excel: ${(error as Error).message}`);
  }
}

export async function POST(
  request: NextRequest,
): Promise<NextResponse<ImportResponse>> {
  try {
    // التحقق من نوع المحتوى
    const contentType = request.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json(
        {
          success: false,
          error: "نوع المحتوى يجب أن يكون multipart/form-data",
        },
        { status: 400 },
      );
    }

    const formData = await request.formData();
    const excelFile = formData.get("excelFile") as File | null;

    if (!excelFile || excelFile.size === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "لم يتم رفع أي ملف",
        },
        { status: 400 },
      );
    }

    // التحقق من نوع الملف
    const validExtensions = [".xlsx", ".xls", ".csv"];
    const fileExtension = excelFile.name
      .toLowerCase()
      .slice(excelFile.name.lastIndexOf("."));

    if (!validExtensions.includes(fileExtension)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "نوع الملف غير مدعوم. الرجاء رفع ملف Excel (.xlsx, .xls, .csv)",
        },
        { status: 400 },
      );
    }

    // قراءة وتحليل ملف Excel
    const excelData = await parseExcelFile(excelFile);

    if (excelData.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "لا توجد بيانات صالحة في ملف Excel",
        },
        { status: 400 },
      );
    }

    // قراءة البيانات الحالية
    const currentData = await readData();

    let addedCount = 0;
    let duplicateCount = 0;
    const errors: string[] = [];

    // دمج البيانات الجديدة مع الحالية
    for (const newItem of excelData) {
      // التحقق من عدم وجود تكرار في رقم الشاسيه
      const duplicateChassis = currentData.find(
        (item) => item.chassisNumber === newItem.chassisNumber,
      );

      // التحقق من عدم وجود تكرار في قراءة العداد
      const duplicateReading = currentData.find(
        (item) => item.meterReading === newItem.meterReading,
      );

      if (!duplicateChassis && !duplicateReading) {
        currentData.push(newItem);
        addedCount++;
      } else {
        duplicateCount++;
        if (duplicateChassis) {
          errors.push(`رقم الشاسيه "${newItem.chassisNumber}" مكرر`);
        }
        if (duplicateReading) {
          errors.push(`قراءة العداد "${newItem.meterReading}" مكررة`);
        }
      }
    }

    // حفظ البيانات المحدثة
    if (addedCount > 0) {
      await writeData(currentData);
    }

    return NextResponse.json({
      success: true,
      message:
        addedCount > 0
          ? `تم استيراد ${addedCount} قراءة بنجاح`
          : "لم تتم إضافة أي قراءات جديدة",
      addedCount,
      duplicateCount,
      totalInFile: excelData.length,
      totalRecords: currentData.length,
      errors: errors.length > 0 ? errors.slice(0, 10) : undefined,
    });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "خطأ غير معروف";

    return NextResponse.json(
      {
        success: false,
        error: "فشل في استيراد ملف Excel",
        details: errorMessage,
      },
      { status: 500 },
    );
  }
}

// دالة GET للتحقق من حالة API
export async function GET(): Promise<NextResponse<ImportResponse>> {
  return NextResponse.json({
    success: true,
    message: "API استيراد Excel يعمل بشكل صحيح",
  });
}
