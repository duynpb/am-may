import { makeYardSite } from './yard.js';

export const SITE = makeYardSite({
  id: 'phathoc',
  name: 'Chùa Phật Học (Phan Thiết)',
  plaque: 'PHẬT HỌC TỰ',
  front: 'none',
  slots: { L: 'bell', R: 'tower', RL: 'bodhi' },
  wall: '#efe0b8',
  ground: '#a8a47a',
  hill: { h: 6, color: '#7a9a58' },
  trees: 'palm',
  loading: 'Nắng sớm đang lên trên phố biển Phan Thiết',
  hint: 'đi vào sân rộng, ghé các điểm hai bên sân, rồi lên chánh điện',
  info: 'Chùa Phật Học (Phan Thiết) ở Phan Thiết, Lâm Đồng là ngôi chùa giữa phố Phan Thiết, có bảo tháp và gác chuông. Qua cổng tam quan là sân rộng; bên trái có gác chuông, bên phải là bảo tháp, góc sân có cây bồ đề; cuối sân là chánh điện. (Dựng phỏng theo không khí chùa, không phải bản sao.)',
  tips: [
    ['Sân chùa', 'Đi thẳng từ cổng vào sân rộng, ghé các điểm hai bên rồi lên chánh điện.'],
    ['Thắp nhang', 'Trong chánh điện thì thắp trước bàn thờ; ngoài sân thì ở lư hương đá giữa sân.'],
  ],
  says: ['Nam mô A Di Đà Phật', 'Giữa phố mà yên tĩnh ghê', 'Tiếng chuông êm tai'],
});
