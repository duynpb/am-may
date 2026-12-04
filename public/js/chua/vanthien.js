import { makeYardSite } from './yard.js';

export const SITE = makeYardSite({
  id: 'vanthien',
  name: 'Chùa Vạn Thiện',
  plaque: 'VẠN THIỆN TỰ',
  front: 'none',
  slots: { L: 'bell', R: 'bodhi', RL: 'stupa' },
  wall: '#e3cf9a',
  ground: '#a8a47a',
  hill: { h: 6, color: '#7a9a58' },
  trees: 'palm',
  loading: 'Nắng sớm đang lên trên phố biển Phan Thiết',
  hint: 'đi vào sân rộng, ghé các điểm hai bên sân, rồi lên chánh điện',
  info: 'Chùa Vạn Thiện ở Phan Thiết, Lâm Đồng là ngôi chùa nhỏ giữa phố biển Phan Thiết, sân có cây bồ đề. Qua cổng tam quan là sân rộng; bên trái có gác chuông, bên phải là cây bồ đề, góc sân có tháp nhỏ; cuối sân là chánh điện. (Dựng phỏng theo không khí chùa, không phải bản sao.)',
  tips: [
    ['Sân chùa', 'Đi thẳng từ cổng vào sân rộng, ghé các điểm hai bên rồi lên chánh điện.'],
    ['Thắp nhang', 'Trong chánh điện thì thắp trước bàn thờ; ngoài sân thì ở lư hương đá giữa sân.'],
  ],
  says: ['Nam mô A Di Đà Phật', 'Gió biển mát quá', 'Bóng bồ đề mát ghê'],
});
