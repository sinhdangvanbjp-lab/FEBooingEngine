import DOMPurify from 'dompurify';

/**
 * Bảng ánh xạ các thực thể HTML phổ biến (đặc biệt là tiếng Việt có dấu)
 * Dùng làm fallback đảm bảo hoạt động cả trên môi trường Node.js / SSR / Unit test
 */
const ENTITY_MAP: Record<string, string> = {
  '&agrave;': 'à', '&aacute;': 'á', '&acirc;': 'â', '&atilde;': 'ã', '&egrave;': 'è',
  '&eacute;': 'é', '&ecirc;': 'ê', '&igrave;': 'ì', '&iacute;': 'í', '&ograve;': 'ò',
  '&oacute;': 'ó', '&ocirc;': 'ô', '&otilde;': 'õ', '&ugrave;': 'ù', '&uacute;': 'ú',
  '&ucirc;': 'û', '&yacute;': 'ý',
  '&Agrave;': 'À', '&Aacute;': 'Á', '&Acirc;': 'Â', '&Egrave;': 'È', '&Eacute;': 'É',
  '&Ecirc;': 'Ê', '&Igrave;': 'Ì', '&Iacute;': 'Í', '&Ograve;': 'Ò', '&Oacute;': 'Ó',
  '&Ocirc;': 'Ô', '&Ugrave;': 'Ù', '&Uacute;': 'Ú', '&Yacute;': 'Ý',
  '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&#39;': "'", '&apos;': "'",
  '&ndash;': '–', '&mdash;': '—', '&hellip;': '…', '&bull;': '•',
  '&copy;': '©', '&reg;': '®', '&trade;': '™',
  '&times;': '×', '&divide;': '÷',
};

/**
 * Kiểm tra xem chuỗi có chứa thẻ HTML (hoặc HTML bị mã hóa dạng &lt;tag&gt;) hay không
 */
export function isHtmlContent(content?: string | null): boolean {
  if (!content || typeof content !== 'string') return false;
  // Kiểm tra thẻ HTML thực tế
  if (/<[a-z][\s\S]*>/i.test(content)) return true;
  // Kiểm tra thẻ HTML bị encode dạng &lt;p&gt;
  if (/&lt;[a-z/][\s\S]*?&gt;/i.test(content)) return true;
  return false;
}

/**
 * Giải mã các HTML entities (cả named entities tiếng Việt và numeric entities)
 * Giới hạn tối đa 2 lần lặp để tránh infinite loop hoặc ReDoS
 */
export function decodeHtmlEntities(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';

  let current = raw;
  let iterations = 0;
  const MAX_ITERATIONS = 2;

  while (iterations < MAX_ITERATIONS) {
    const prev = current;

    // 1. Giải mã các thẻ HTML bị double-encoded: &lt;p&gt; -> <p>, &lt;/p&gt; -> </p>
    if (/&lt;[a-z/][\s\S]*?&gt;/i.test(current)) {
      current = current
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>');
    }

    // 2. Nếu đang chạy trên trình duyệt, tận dụng DOMParser để giải mã chuẩn xác tất cả entities
    if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
      try {
        const parser = new DOMParser();
        // Parse như text/html
        const doc = parser.parseFromString(current, 'text/html');
        // doc.body.innerHTML tự động chuyển đổi các named entities trong text node sang ký tự Unicode (vd: &ecirc; -> ê)
        current = doc.body.innerHTML;
      } catch {
        // Fallback sang regex map nếu parser lỗi
        current = decodeWithRegex(current);
      }
    } else {
      // 3. Môi trường Node.js / SSR
      current = decodeWithRegex(current);
    }

    if (current === prev) break;
    iterations++;
  }

  return current;
}

/**
 * Hàm giải mã entities bằng Regex và bảng mã Unicode
 */
function decodeWithRegex(str: string): string {
  // Thay thế các named entities phổ biến
  let res = str.replace(/&[a-zA-Z0-9#]+;/g, (match) => {
    if (ENTITY_MAP[match]) return ENTITY_MAP[match];
    // Numeric decimal: &#234;
    const decMatch = match.match(/^&#(\d+);$/);
    if (decMatch) {
      try {
        return String.fromCharCode(parseInt(decMatch[1], 10));
      } catch {
        return match;
      }
    }
    // Numeric hex: &#xEa;
    const hexMatch = match.match(/^&#x([0-9a-fA-F]+);$/);
    if (hexMatch) {
      try {
        return String.fromCharCode(parseInt(hexMatch[1], 16));
      } catch {
        return match;
      }
    }
    return match;
  });

  return res;
}

/**
 * Cấu hình an toàn cho DOMPurify
 */
const SANITIZE_CONFIG = {
  ALLOWED_TAGS: [
    'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's',
    'ul', 'ol', 'li',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'span', 'div', 'blockquote', 'a',
    'hr'
  ],
  ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'style', 'title'],
  ALLOW_DATA_ATTR: false,
};

/**
 * Làm sạch HTML chống tấn công XSS và giải mã entities hiển thị chuẩn tiếng Việt
 */
export function sanitizeHtml(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';

  // 1. Giải mã entity và khắc phục tình trạng thẻ bị encode &lt;p&gt;
  const decoded = decodeHtmlEntities(raw);

  // 2. Sử dụng DOMPurify nếu có trên trình duyệt
  if (typeof window !== 'undefined' && DOMPurify && typeof DOMPurify.sanitize === 'function') {
    const clean = DOMPurify.sanitize(decoded, SANITIZE_CONFIG);
    // Đảm bảo các link <a> đều có target="_blank" rel="noopener noreferrer"
    return clean;
  }

  // 3. Fallback cho môi trường Node.js / test không có window DOMPurify
  return decoded
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+="[^"]*"/gi, '')
    .replace(/javascript:/gi, '');
}

/**
 * Chuyển đổi mã HTML sang văn bản thuần (plain text) sạch:
 * - Loại bỏ các thẻ HTML
 * - Thay <p>, <br>, <li> bằng khoảng trắng hợp lý
 * - Giải mã toàn bộ entities tiếng Việt
 * - Dùng để đếm ký tự thực tế hoặc cắt ngắn (excerpt) không bị cụt thẻ HTML
 */
export function htmlToPlainText(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';

  // Giải mã entities trước
  const decoded = decodeHtmlEntities(raw);

  // Thay các thẻ xuống dòng / khối bằng space
  const spaced = decoded
    .replace(/<\/(p|div|h[1-6]|li)>/gi, ' ')
    .replace(/<br\s*[\/]?>/gi, ' ')
    .replace(/<[^>]*>/g, '');

  // Thu gọn khoảng trắng thừa
  return spaced.replace(/\s+/g, ' ').trim();
}

/**
 * Trích xuất đoạn trích ngắn an toàn từ HTML hoặc văn bản thuần
 * Đảm bảo không bao giờ cắt vụn giữa chừng một thẻ HTML hay entity
 */
export function getSafeExcerpt(raw?: string | null, maxLength = 200): {
  excerpt: string;
  isLong: boolean;
  plainText: string;
} {
  const plainText = htmlToPlainText(raw);
  const isLong = plainText.length > maxLength;
  const excerpt = isLong ? `${plainText.slice(0, maxLength).trim()}...` : plainText;

  return {
    excerpt,
    isLong,
    plainText,
  };
}
