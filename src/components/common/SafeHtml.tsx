import React, { useMemo } from 'react';
import { sanitizeHtml, isHtmlContent, htmlToPlainText, decodeHtmlEntities } from '../../utils/htmlHelper';

interface SafeHtmlProps {
  content?: string | null;
  className?: string;
  as?: 'div' | 'span' | 'p';
  /** Nếu true, loại bỏ toàn bộ thẻ HTML và render dạng văn bản thuần sạch */
  plainTextOnly?: boolean;
  /** Giới hạn số ký tự (cắt an toàn theo văn bản thuần, không cắt gãy thẻ HTML) */
  maxChars?: number;
}

/**
 * Component hiển thị nội dung HTML an toàn từ API:
 * 1. Tự động giải mã HTML Entities tiếng Việt (&ecirc;, &agrave;, &ocirc;, ...)
 * 2. Khắc phục thẻ bị escape dạng &lt;p&gt;
 * 3. Chống XSS qua DOMPurify
 * 4. Hỗ trợ hiển thị đúng định dạng cấu trúc đoạn văn (<p>), danh sách (<ul>, <li>), tiêu đề
 * 5. Tự động fallback sang text thường nếu không có thẻ HTML
 */
export const SafeHtml: React.FC<SafeHtmlProps> = ({
  content,
  className = '',
  as: Component = 'div',
  plainTextOnly = false,
  maxChars,
}) => {
  const hasContent = Boolean(content && content.trim().length > 0);

  const renderedContent = useMemo(() => {
    if (!hasContent) return '';

    // Nếu chỉ yêu cầu văn bản thuần hoặc cắt ngắn theo số ký tự
    if (plainTextOnly || (maxChars && maxChars > 0)) {
      const plain = htmlToPlainText(content);
      if (maxChars && plain.length > maxChars) {
        return `${plain.slice(0, maxChars).trim()}...`;
      }
      return plain;
    }

    // Nếu không chứa thẻ HTML, chỉ cần decode entity và render văn bản
    if (!isHtmlContent(content)) {
      return decodeHtmlEntities(content);
    }

    // Làm sạch và xử lý HTML an toàn
    return sanitizeHtml(content);
  }, [content, plainTextOnly, maxChars, hasContent]);

  if (!hasContent) return null;

  // Nếu là văn bản thuần hoặc đã strip thẻ
  if (plainTextOnly || (maxChars && maxChars > 0) || !isHtmlContent(content)) {
    return <Component className={className}>{renderedContent}</Component>;
  }

  // Render HTML an toàn
  return (
    <Component
      className={`prose prose-sm prose-slate max-w-none text-slate-600 [&>p]:leading-relaxed [&>p]:mb-2.5 [&>p:last-child]:mb-0 [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:mb-2.5 [&>ol]:list-decimal [&>ol]:pl-5 [&>ol]:mb-2.5 [&>li]:mb-1 [&>h1]:text-lg [&>h1]:font-bold [&>h2]:text-base [&>h2]:font-bold [&>h3]:text-sm [&>h3]:font-bold [&>h3]:text-slate-900 [&>strong]:font-semibold [&>strong]:text-slate-800 ${className}`}
      dangerouslySetInnerHTML={{ __html: renderedContent }}
    />
  );
};
