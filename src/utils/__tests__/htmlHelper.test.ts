import assert from 'node:assert';
import {
  isHtmlContent,
  decodeHtmlEntities,
  sanitizeHtml,
  htmlToPlainText,
  getSafeExcerpt,
} from '../htmlHelper';

console.log('--- TEST BẮT ĐẦU: htmlHelper Unit Tests ---');

// 1. Kiểm thử isHtmlContent
{
  assert.strictEqual(isHtmlContent('<p>Đoạn văn</p>'), true, 'Nhận diện được thẻ <p>');
  assert.strictEqual(isHtmlContent('&lt;p&gt;Đoạn văn&lt;/p&gt;'), true, 'Nhận diện được thẻ encode &lt;p&gt;');
  assert.strictEqual(isHtmlContent('Văn bản thông thường không có HTML'), false, 'Văn bản thuần trả về false');
  assert.strictEqual(isHtmlContent(null), false, 'null trả về false');
  assert.strictEqual(isHtmlContent(''), false, 'Chuỗi rỗng trả về false');
  console.log('✓ Test isHtmlContent thành công');
}

// 2. Kiểm thử decodeHtmlEntities
{
  // Test các ký tự tiếng Việt có dấu từ PMS
  const pmsString = 'Nằm b&ecirc;n th&agrave;nh phố biển Quy Nhơn, kh&ocirc;ng gian lưu tr&uacute; ấm c&uacute;ng &nbsp;';
  const decoded = decodeHtmlEntities(pmsString);
  assert.strictEqual(decoded.includes('&ecirc;'), false, 'Không còn &ecirc;');
  assert.strictEqual(decoded.includes('bên thành phố biển Quy Nhơn'), true, 'Giải mã chính xác: bên thành phố biển Quy Nhơn');
  assert.strictEqual(decoded.includes('không gian lưu trú ấm cúng'), true, 'Giải mã chính xác: không gian lưu trú ấm cúng');

  // Test thẻ HTML bị encode dạng &lt;p&gt;
  const encodedHtml = '&lt;p&gt;Ph&ograve;ng 28m2 c&oacute; bếp&lt;/p&gt;';
  const decodedHtml = decodeHtmlEntities(encodedHtml);
  assert.strictEqual(decodedHtml.includes('<p>'), true, 'Giải mã &lt;p&gt; thành <p>');
  assert.strictEqual(decodedHtml.includes('Phòng 28m2 có bếp'), true, 'Giải mã entity tiếng Việt trong thẻ');
  assert.strictEqual(decodedHtml.includes('</p>'), true, 'Giải mã &lt;/p&gt; thành </p>');

  // Test bảo vệ không lặp vô hạn
  const benignEntity = '&amp;amp;';
  const safeDecoded = decodeHtmlEntities(benignEntity);
  assert.strictEqual(typeof safeDecoded, 'string', 'decodeHtmlEntities kết thúc an toàn với nested entities');

  console.log('✓ Test decodeHtmlEntities thành công');
}

// 3. Kiểm thử htmlToPlainText
{
  const htmlInput = '<p>Quy Nhon Sea Hotel</p><p>Nằm b&ecirc;n th&agrave;nh phố</p><ul><li>Địa chỉ: 12 H&agrave;n Mặc Tử</li></ul>';
  const plainText = htmlToPlainText(htmlInput);
  assert.strictEqual(plainText.includes('<p>'), false, 'Không còn thẻ <p>');
  assert.strictEqual(plainText.includes('<ul>'), false, 'Không còn thẻ <ul>');
  assert.strictEqual(plainText.includes('<li>'), false, 'Không còn thẻ <li>');
  assert.strictEqual(plainText.includes('bên thành phố'), true, 'Giải mã tiếng Việt chuẩn');
  assert.strictEqual(plainText.includes('Địa chỉ: 12 Hàn Mặc Tử'), true, 'Giữ nội dung danh sách sạch');
  console.log('✓ Test htmlToPlainText thành công');
}

// 4. Kiểm thử getSafeExcerpt
{
  const longHtml = '<p>Ph&ograve;ng 28m2 đầy đủ tiện nghi, c&oacute; bếp, m&aacute;y giặt, vệ sinh kh&eacute;p k&iacute;n, c&oacute; cửa sổ tho&aacute;ng m&aacute;t đ&oacute;n &aacute;nh s&aacute;ng. Rất rộng rãi và thoáng mát.</p>';
  const excerptResult = getSafeExcerpt(longHtml, 40);
  assert.strictEqual(excerptResult.isLong, true, 'Xác định đúng là chuỗi dài');
  assert.strictEqual(excerptResult.excerpt.endsWith('...'), true, 'Cắt ngắn có đuôi ...');
  assert.strictEqual(excerptResult.excerpt.includes('<p>'), false, 'Excerpt không chứa thẻ HTML');
  assert.strictEqual(excerptResult.excerpt.includes('&ograve;'), false, 'Excerpt đã giải mã entity');
  console.log('✓ Test getSafeExcerpt thành công');
}

// 5. Kiểm thử sanitizeHtml phòng chống XSS
{
  const maliciousHtml = '<p>Phòng đẹp <script>alert("xss")</script><img src="x" onerror="alert(1)"> b&ecirc;n biển</p>';
  const sanitized = sanitizeHtml(maliciousHtml);
  assert.strictEqual(sanitized.includes('<script>'), false, 'Đã loại bỏ script độc hại');
  assert.strictEqual(sanitized.includes('onerror='), false, 'Đã loại bỏ handler onerror độc hại');
  assert.strictEqual(sanitized.includes('bên biển'), true, 'Giải mã đúng tiếng Việt');
  console.log('✓ Test sanitizeHtml phòng chống XSS thành công');
}

console.log('--- TẤT CẢ UNIT TESTS htmlHelper ĐÃ VƯỢT QUA ---');
