import { makeYardSite } from './yard.js';

export const SITE = makeYardSite({
  id: 'kimson',
  name: 'Chùa Kim Sơn',
  plaque: 'KIM SƠN TỰ',
  front: 'ponds',
  slots: { L: 'bell', R: 'tower', RL: 'bodhi' },
  wall: '#e8cf9a',
  ground: '#86a05e',
  hill: { h: 10, color: '#6a8a4c' },
  trees: 'forest',
  loading: 'Nắng sớm đang lên trên vùng đồi Bình Thuận',
  hint: 'đi giữa hai hồ sen, ghé các điểm hai bên sân, rồi vào chánh điện',
  info: 'Chùa Kim Sơn ở Tân Lập, Lâm Đồng là ngôi chùa bên quốc lộ 1, hai hồ sen trước sân. Qua cổng tam quan là lối đi giữa hai hồ sen; bên trái có gác chuông, bên phải là bảo tháp, góc sân có cây bồ đề; cuối sân là chánh điện. (Dựng phỏng theo không khí chùa, không phải bản sao.)',
  tips: [
    ['Giữa hai hồ sen', 'Đi thẳng từ cổng theo lối giữa hai hồ sen để tới chánh điện.'],
    ['Thắp nhang', 'Trong chánh điện thì thắp trước bàn thờ; ngoài sân thì ở lư hương đá giữa sân.'],
  ],
  says: ['Nam mô A Di Đà Phật', 'Hai hồ sen thơm ghê', 'Bảo tháp cao thiệt'],
});
