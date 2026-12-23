// Context shared by the entity parser and the illustration fallback.
export const absentBefore = (prefix) =>
  /(?:không có|chẳng có|không còn|thiếu|\bwithout|\bno)\s+(?:(?:một|con|chú|chiếc|cái|loài|a|an|any|the)\s+){0,2}$/u.test(
    prefix,
  );
export function excluded(key, prefix, suffix) {
  switch (key) {
    case "cá":
      return /^\s+(?:nhân|tính|biệt|thể|độ|sĩ|heo|mập|ngựa|sấu)(?!\p{L})/u.test(
        suffix,
      );
    case "mặt trời":
    case "sun":
      return /(?:tên|bài hát|bức tranh|biệt danh|hoa|song|title|painting)(?:\s+the)?[\s"'“‘]*$/u.test(
        prefix,
      );
    case "sao":
      return (
        /(?:vì|tại|làm|thì|ra|lý do|hiểu)\s+$/u.test(prefix) ||
        (!prefix.trim() && !/^\s+(?:trời|băng)/u.test(suffix))
      );
    case "bóng":
      return /^\s+tối/u.test(suffix);
    case "kiến":
      return (
        /(?:ý|sáng|định|chứng|dự)\s+$/u.test(prefix) ||
        /^\s+(?:thức|trúc|nghị)/u.test(suffix)
      );
    case "tơ":
      return /lông\s+$/u.test(prefix);
    case "mắt":
      return (
        /trước\s+$/u.test(prefix) && /^\s+(chúng ta|ta|mình)/u.test(suffix)
      );
    case "gà":
      return /da\s+$/u.test(prefix);
    case "bò":
      return (
        /^\s+(?:lên|xuống|trên|qua|vào|ra|theo|dọc|tới|tiếp|chậm|nhanh)(?!\p{L})/u.test(
          suffix,
        ) && !/(?:con|đàn|chú|cô|nuôi)\s+$/u.test(prefix)
      );
    case "mối":
      return /^\s+(?:quan hệ|liên hệ|liên kết)/u.test(suffix);
    case "người":
      return /^\s+ta/u.test(suffix);
    default:
      return false;
  }
}
