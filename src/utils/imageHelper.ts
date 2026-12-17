/**
 * @file imageHelper.ts
 * @description Tiện ích nén và chuẩn hóa ảnh chứng từ chuyển khoản sang Base64 Data URL
 * để tránh lỗi 413 Payload Too Large khi gửi lên PMS API.
 */

export interface CompressImageOptions {
  /** Kích thước cạnh tối đa (px). Mặc định 1280px. */
  maxDimension?: number;
  /** Độ dài chuỗi Data URL tối đa (bytes/ký tự). Mặc định 450KB để an toàn với giới hạn 1MB của nginx/API. */
  maxDataUrlLength?: number;
}

const DEFAULT_MAX_DIMENSION = 1280;
const DEFAULT_MAX_DATA_URL_LENGTH = 450 * 1024; // ~450 KB Base64 (~330 KB nhị phân)

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Không thể đọc dữ liệu ảnh.'));
      }
    };
    reader.onerror = () => reject(new Error('Lỗi khi đọc file ảnh.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Định dạng ảnh không được trình duyệt hỗ trợ.'));
    img.src = src;
  });
}

function renderScaledJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  if (!naturalW || !naturalH) {
    throw new Error('Kích thước ảnh không hợp lệ.');
  }

  const ratio = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
  const targetW = Math.max(1, Math.round(naturalW * ratio));
  const targetH = Math.max(1, Math.round(naturalH * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ canvas 2D.');
  }

  // Nền trắng cho ảnh PNG trong suốt khi chuyển sang JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Nén ảnh chứng từ thành chuỗi `data:image/...;base64,...` có dung lượng nhỏ gọn
 * nhưng vẫn đảm bảo đọc rõ nội dung chuyển khoản.
 */
export async function compressImageToDataUrl(
  file: File,
  options: CompressImageOptions = {}
): Promise<string> {
  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const maxDataUrlLength = options.maxDataUrlLength ?? DEFAULT_MAX_DATA_URL_LENGTH;

  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WEBP...).');
  }

  // Nếu file gốc vốn đã nhỏ (<= ~250KB nhị phân) và là định dạng phổ biến, đọc nhanh DataURL trước
  if (file.size <= 250 * 1024) {
    const directDataUrl = await readFileAsDataUrl(file);
    if (directDataUrl.length <= maxDataUrlLength) {
      return directDataUrl;
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);

    // Thử giảm dần chất lượng & kích thước đến khi đạt ngưỡng an toàn
    const dimensionSteps = [maxDimension, Math.min(maxDimension, 960), 768, 600];
    const qualitySteps = [0.82, 0.7, 0.58, 0.45];

    let smallestCandidate = '';

    for (const dim of dimensionSteps) {
      for (const quality of qualitySteps) {
        const candidate = renderScaledJpeg(img, dim, quality);
        if (!smallestCandidate || candidate.length < smallestCandidate.length) {
          smallestCandidate = candidate;
        }
        if (candidate.length <= maxDataUrlLength) {
          return candidate;
        }
      }
    }

    if (smallestCandidate && smallestCandidate.length <= maxDataUrlLength * 1.5) {
      return smallestCandidate;
    }

    throw new Error('Dung lượng ảnh quá lớn sau khi nén. Vui lòng chọn ảnh nhỏ hơn.');
  } catch (err) {
    // Fallback nếu trình duyệt không decode được qua canvas nhưng file gốc đủ nhỏ
    const fallbackUrl = await readFileAsDataUrl(file).catch(() => '');
    if (fallbackUrl && fallbackUrl.length <= maxDataUrlLength) {
      return fallbackUrl;
    }
    throw err instanceof Error
      ? err
      : new Error('Không thể xử lý ảnh. Vui lòng thử lại với ảnh khác.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
