import { finishes } from './finishes.ts';
import { zonePieces } from './zonePieces.ts';
import type { Piece } from './types';
/** Public dimensions are centimetres. Retail prices and seller URLs stay in the owner's workbook. */
export const pieces: Piece[] = [
  ...zonePieces, ...finishes,
  {id:'credo110',name:'Моё Кредо · дуб Вотан',kind:'table',width:110,depth:60,height:75,tone:'#b28c65',frame:'#45433a',form:'fixed',note:'Прямоугольный модуль. Два взрослых на длинной стороне получают по 55 см.'},
  {id:'white4',name:'Белый стул · комплект 4',kind:'chair',width:40,depth:45,height:78,seatHeight:45,tone:'#e7e5dc',frame:'#b39874',form:'shell',note:'Без обивки. Полный габарит продавца 40 × 45 × 78 см. Высота сиденья принята 45 см до обмера.'},
  {id:'artlight',name:'Artstyle · белый подвес',kind:'lamp',width:9,depth:9,height:150,tone:'#e7e1d4',frame:'#8c8070',form:'glass',kelvin:2700,lumens:1055,watts:9,note:'E27. Световой поток и температура относятся к выбранной сменной лампе, подвес регулируется по месту.'},
  {id:'donini135',name:'Donini · дуб Вотан',kind:'table',width:106,lengthOpen:135,depth:66,height:80.6,tone:'#ac8257',frame:'#36342e',form:'extend',note:'Высота 80,6 см. Для короткой стороны и стула без подлокотников.'},
  {id:'grande160',name:'Donini Grande75 · сонома',kind:'table',width:130,lengthOpen:160,depth:75,height:75.1,tone:'#c7ac82',frame:'#3f4038',form:'extend'},
  {id:'astrea2',name:'ASTREA · кресло с подлокотниками',kind:'chair',width:56,depth:46,height:74,seatHeight:45,tone:'#81875d',frame:'#8c684e',form:'arms',note:'Комплект из двух. Сиденье шириной 49 см.'},
  { id: 'fold160', name: 'М Мастер · складные ножки', kind:'table', width:160, depth:80, height:75, tone:'#c9ab7f', frame:'#343630', form:'trestle', note:'Дуб сонома. Складываются опоры. Длина столешницы постоянная.' },
  { id: 'extend160', name: 'Дуб Вотан · раздвижной', kind:'table', width:120, lengthOpen:160, depth:70, height:75, tone:'#aa8053', frame:'#292a26', form:'extend', note:'Две половины столешницы и вставка 40 см.' },
  { id:'chill4', name:'CHILL WOOD · оливковый велюр', kind:'chair', width:40.5, depth:48, height:80, seatHeight:45, tone:'#87906a', frame:'#34372d', form:'upholstered', note:'Ширина сиденья 40 см, глубина 41 см. Полная глубина 48 см принята для примерки. В комплекте 4.' },
  { id:'pad-one',name:'Цельная съёмная подушка',kind:'cushion',width:218,depth:37,height:8,tone:'#a8a589',form:'single',note:'Пошив по обмеру. Плотный ППУ, чехол на молнии и противоскользящее полотно. Высота 45,6 см до нагрузки.' },
  { id:'pad-three',name:'Три подушки в оливковой рогожке',kind:'cushion',width:218,depth:37,height:8,tone:'#8a8b68',form:'segmented',note:'Три съёмных чехла из ARBEN SAVANA OLIVE. В каждой секции около 72,5 × 37 × 8 см пенополиуретана ST3542. Верх на 45,6 см до нагрузки. Крепление и выкройка после обмера.' },
  { id:'base-linen',name:'Текстильная юбка',kind:'skirt',width:217,depth:1.6,height:28,tone:'#c2b9a2',note:'Съёмная полоса на пришивной контактной ленте под кромкой сиденья.' },
  { id:'base-birch',name:'Съёмная панель из фанеры',kind:'panel',width:217,depth:1.2,height:28,tone:'#c6ab83',form:'bench-birch',note:'Две секции длиной около 108,5 см из одного листа берёзовой фанеры 122 × 61 × 1,2 см. На мебельных фиксаторах, с матовой защитой кромок и обеих сторон.' }
];
export const pieceById = Object.fromEntries(pieces.map(p => [p.id, p])) as Record<string, Piece>;
