import { makeYardSite } from './yard.js';

export const SITE = makeYardSite({
  id: 'linhquangpq',
  name: 'Chùa Linh Quang (Phú Quý)',
  plaque: 'LINH QUANG TỰ',
  front: 'none',
  slots: { L: 'statue', R: 'bell', RL: 'stupa' },
  wall: '#efe0b8',
  ground: '#cdbb8a',
  sky: ['#7fbbe6', '#f1efe2'],
  hill: { h: 12, color: '#8a8f78' },
  trees: 'palm',
  loading: 'Nắng sớm đang lên trên đảo Phú Quý',
  hint: 'đi vào sân rộng, ghé các điểm hai bên sân, rồi lên chánh điện',
  info: 'Chùa Linh Quang (Phú Quý) ở đảo Phú Quý, Lâm Đồng là ngôi chùa trên đảo Phú Quý, tượng Phật lớn nhìn ra biển. Qua cổng tam quan là sân rộng; bên trái có tượng Phật lớn, bên phải là gác chuông, góc sân có tháp nhỏ; cuối sân là chánh điện. (Dựng phỏng theo không khí chùa, không phải bản sao.)',
  tips: [
    ['Sân chùa', 'Đi thẳng từ cổng vào sân rộng, ghé các điểm hai bên rồi lên chánh điện.'],
    ['Thắp nhang', 'Trong chánh điện thì thắp trước bàn thờ; ngoài sân thì ở lư hương đá giữa sân.'],
  ],
  says: ['Nam mô A Di Đà Phật', 'Phú Quý giữa biển khơi', 'Gió biển mát quá'],
});
