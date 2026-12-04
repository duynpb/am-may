import { makeYardSite } from './yard.js';

export const SITE = makeYardSite({
  id: 'quangduc',
  name: 'Chùa Quảng Đức (Tánh Linh)',
  plaque: 'QUẢNG ĐỨC TỰ',
  front: 'pond',
  slots: { L: 'bell', R: 'bodhi', RL: 'stupa' },
  wall: '#e6d3a0',
  ground: '#86a05e',
  hill: { h: 14, color: '#6a8a4c' },
  trees: 'forest',
  loading: 'Nắng sớm đang lên trên vùng đồi Bình Thuận',
  hint: 'qua cầu đá hồ sen, ghé các điểm hai bên sân, rồi vào chánh điện',
  info: 'Chùa Quảng Đức (Tánh Linh) ở Tánh Linh, Lâm Đồng là ngôi chùa yên tĩnh bên quốc lộ 55 giữa vùng đồi rừng Tánh Linh. Qua cổng tam quan là hồ sen có cầu đá; bên trái có gác chuông, bên phải là cây bồ đề, góc sân có tháp nhỏ; cuối sân là chánh điện. (Dựng phỏng theo không khí chùa, không phải bản sao.)',
  tips: [
    ['Cầu đá hồ sen', 'Đi thẳng từ cổng qua cầu đá giữa hồ sen để tới chánh điện.'],
    ['Thắp nhang', 'Trong chánh điện thì thắp trước bàn thờ; ngoài sân thì ở lư hương đá giữa sân.'],
  ],
  says: ['Nam mô A Di Đà Phật', 'Đồi rừng Tánh Linh xanh ghê', 'Sen nở trong hồ'],
});
