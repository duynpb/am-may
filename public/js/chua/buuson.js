import { makeYardSite } from './yard.js';

export const SITE = makeYardSite({
  id: 'buuson',
  name: 'Chùa Bửu Sơn',
  plaque: 'BỬU SƠN TỰ',
  front: 'pond',
  slots: { L: 'bell', R: 'stupa', RL: 'bodhi' },
  wall: '#e8d5a0',
  ground: '#a8a47a',
  hill: { h: 8, color: '#7a9a58' },
  trees: 'palm',
  loading: 'Nắng sớm đang lên trên phố biển Phan Thiết',
  hint: 'qua cầu đá hồ sen, ghé các điểm hai bên sân, rồi vào chánh điện',
  info: 'Chùa Bửu Sơn ở Phan Thiết, Lâm Đồng là ngôi chùa ở Phan Thiết, hồ sen và gác chuông. Qua cổng tam quan là hồ sen có cầu đá; bên trái có gác chuông, bên phải là tháp nhỏ, góc sân có cây bồ đề; cuối sân là chánh điện. (Dựng phỏng theo không khí chùa, không phải bản sao.)',
  tips: [
    ['Cầu đá hồ sen', 'Đi thẳng từ cổng qua cầu đá giữa hồ sen để tới chánh điện.'],
    ['Thắp nhang', 'Trong chánh điện thì thắp trước bàn thờ; ngoài sân thì ở lư hương đá giữa sân.'],
  ],
  says: ['Nam mô A Di Đà Phật', 'Gió biển mát quá', 'Chùa Phan Thiết yên bình'],
});
