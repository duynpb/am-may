import { makeYardSite } from './yard.js';

export const SITE = makeYardSite({
  id: 'lienhoapq',
  name: 'Chùa Liên Hoa (Phú Quý)',
  plaque: 'LIÊN HOA TỰ',
  front: 'pond',
  slots: { L: 'bell', R: 'bodhi', RL: 'stupa' },
  wall: '#efe0b8',
  ground: '#cdbb8a',
  sky: ['#7fbbe6', '#f1efe2'],
  hill: { h: 10, color: '#8a8f78' },
  trees: 'palm',
  loading: 'Nắng sớm đang lên trên đảo Phú Quý',
  hint: 'qua cầu đá hồ sen, ghé các điểm hai bên sân, rồi vào chánh điện',
  info: 'Chùa Liên Hoa (Phú Quý) ở đảo Phú Quý, Lâm Đồng là ngôi chùa trên đảo Phú Quý, hồ sen và dừa. Qua cổng tam quan là hồ sen có cầu đá; bên trái có gác chuông, bên phải là cây bồ đề, góc sân có tháp nhỏ; cuối sân là chánh điện. (Dựng phỏng theo không khí chùa, không phải bản sao.)',
  tips: [
    ['Cầu đá hồ sen', 'Đi thẳng từ cổng qua cầu đá giữa hồ sen để tới chánh điện.'],
    ['Thắp nhang', 'Trong chánh điện thì thắp trước bàn thờ; ngoài sân thì ở lư hương đá giữa sân.'],
  ],
  says: ['Nam mô A Di Đà Phật', 'Đảo Phú Quý nắng gió', 'Sen nở trong hồ'],
});
