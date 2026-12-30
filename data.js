// اطلاعات کاتالوگ. قیمت‌ها به ریال هستند.
// turn: محصولی که مدل سه‌بعدی دارد و می‌چرخد (knob.js شکل و رنگ را از اسم فایل می‌خواند). عکسی که حامد می‌گذارد turn ندارد.
const START = {
  name: 'گروه صنعتی مولیبدن',
  nameEn: 'Molybden Industrial Group',
  updated: '2026-12-30T12:00:00',
  // متن پایین کاتالوگ؛ حامد از پنل عوضش می‌کند. هر خط، یک جمله
  notes: 'مبالغ فوق شامل 10% تخفیف نقدی می باشد.\nطلایی PVD مبلغ 100/000 ریال افزوده می گردد.',
  // هر محصول می‌تواند این دو را هم داشته باشد (اختیاری): specs: [{ name: 'عرض', value: '...' }] و desc: 'توضیح'
  products: [
    { id: 'round', name: 'دستگیره گرد', cat: 'دستگیره', on: true,
      photos: [
        { color: 'طلایی', src: 'images/round-gold.webp', turn: true },
        { color: 'نقره‌ای', src: 'images/round-silver.webp', turn: true },
        { color: 'مشکی', src: 'images/round-black.webp', turn: true },
        { color: 'سفید', src: 'images/round-white.webp', turn: true }],
      sizes: [{ size: '30', price: 680000, pack: 180 }, { size: '35', price: 820000, pack: 150 }, { size: '40', price: 940000, pack: 120 }] },
    { id: 'square', name: 'دستگیره مربع', cat: 'دستگیره', on: true,
      photos: [
        { color: 'نقره‌ای', src: 'images/square-silver.webp', turn: true },
        { color: 'طلایی', src: 'images/square-gold.webp', turn: true },
        { color: 'مشکی', src: 'images/square-black.webp', turn: true },
        { color: 'سفید', src: 'images/square-white.webp', turn: true }],
      sizes: [{ size: '30', price: 680000, pack: 180 }, { size: '35', price: 820000, pack: 150 }, { size: '40', price: 940000, pack: 120 }] }
  ]
};
// رنگ دایره‌های انتخاب رنگ
const COLORS = {
  'نقره‌ای': 'linear-gradient(135deg,#F1F1EF,#8D8F92 55%,#C9CACB)',
  'طلایی': 'linear-gradient(135deg,#F6D184,#A66A1E 55%,#D9A24C)',
  'مشکی': 'linear-gradient(135deg,#4A4D52,#0B0C0E 60%)',
  'سفید': 'linear-gradient(135deg,#FFFFFF,#D9DAD8)',
  'رزگلد': 'linear-gradient(135deg,#F3C9B8,#A8604B 55%,#D99C86)',
  'برنز': 'linear-gradient(135deg,#B58A5E,#4E3520 55%,#84613F)',
  'کروم': 'linear-gradient(135deg,#FFFFFF,#6B7278 50%,#E6EAED)'
};
