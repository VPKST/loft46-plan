import type { Layout, TableSpot } from './types';
function table(x:number,y:number,angle:0|90,model:string, sides:[number,number]=[2,2],ends:[boolean,boolean]=[false,false], bench?:'minus'|'plus'):TableSpot {
  return {x,y,angle,model,sides,ends,bench};
}
export const layouts:Layout[]=[
  {id:'long-supper',name:'Длинный ужин',use:'Ужин',text:'Три стола 110 × 60 см соединены торцами в линию длиной 3,30 м. У всех двенадцати гостей свой край столешницы. От входа к кухне остаётся отдельный путь.',chair:'white4',hallLamp:'tdm-warm',niche:'buffet',entry:'vertical',
    tables:[table(180,420,0,'credo110'),table(290,420,0,'credo110'),table(400,420,0,'credo110')]},
  {id:'window-bench',name:'У окна и у лавки',use:'Ужин',text:'Один большой стол стоит у панорамного окна. Второй развёрнут вдоль деревьев, два места занимает лавка.',niche:'lounge',entry:'vertical',
    tables:[table(200,425,0,'fold160',[2,2],[true,true]),table(565,404,90,'fold160',[2,2],[true,true],'minus')]},
  {id:'parallel',name:'Две параллели',use:'Встреча',text:'Два стола стоят вдоль зала. Между ними удобно передавать материалы через ряд, а дальний стол использует стационарную лавку.',chair:'white4',niche:'work',entry:'horizontal',
    tables:[table(306,400,90,'fold160',[2,2],[true,true]),table(565,404,90,'fold160',[2,2],[true,true],'minus')]},
  {id:'islands',name:'Три компании',use:'Свободное общение',text:'Три самостоятельные группы по четыре места. Гости выбирают окно, центр или лавку. Ниша служит местом для фотографий.',chair:'white4',niche:'portrait',entry:'niche',
    tables:[table(178,428,0,'credo110'),table(418,120,0,'credo110'),table(575,433,90,'credo110',[2,2],[false,false],'minus')]},
  {id:'workshop',name:'Мастерская',use:'Мастер-класс',text:'Две столешницы образуют общий рабочий ряд на восемь человек. Отдельная четвёрка работает у окна; ведущему отведена ниша.',chair:'white4',niche:'work',entry:'vertical',
    tables:[table(425,330,90,'credo110'),table(425,440,90,'credo110'),table(160,427,0,'credo110')]},
  {id:'window-line',name:'Банкет у окна',use:'Ужин',text:'Два модуля соединены в стол 220 × 60 см перед окнами. Четверо сидят у деревьев за отдельным столом. Компактные модули можно вынести по одному.',chair:'white4',niche:'buffet',entry:'horizontal',
    tables:[table(160,420,0,'credo110',[2,2],[true,false]),table(270,420,0,'credo110',[2,2],[false,true]),table(575,428,90,'credo110',[2,2],[false,false],'minus')]},
  {id:'extend-bench',name:'Раздвижной у лавки',use:'Ужин',text:'У лавки стоит раздвижной стол 130–160 см. У окна стол «Семья» вырастает со 150 до 200 см, добавляя два полноценных места у длинных сторон.',niche:'buffet',entry:'vertical',
    tables:[{...table(205,422,0,'family200',[2,2],[true,true]),openSides:[3,3]},table(567,404,90,'grande160',[2,2],[true,true],'minus')]},
  {id:'salon',name:'Зал для разговора',use:'Свободное общение',text:'Посадка распределена между северной группой и столом у окна. Лавка освобождена для разговора, в нише устроена отдельная мягкая группа.',chair:'white4',niche:'lounge',entry:'horizontal',
    tables:[table(457,121,0,'fold160',[2,2],[true,true]),table(244,424,0,'fold160',[2,2],[true,true])]},
  {id:'host',name:'Встреча с ведущим',use:'Мастер-класс',text:'Две группы развёрнуты в сторону ведущего в нише. Стулья у торцов можно развернуть на время презентации.',chair:'white4',niche:'work',entry:'vertical',
    tables:[table(470,116,0,'grande160',[2,2],[true,true]),table(360,425,0,'grande160',[2,2],[true,true])]},
  {id:'angle',name:'Столы углом',use:'Мастер-класс',text:'Два модуля составляют длинную сторону угла; поперечный модуль оставляет внутренний угол свободным для работы. У окна стоит стол для отдельной группы.',chair:'white4',niche:'work',entry:'vertical',
    tables:[table(365,244,90,'credo110',[2,1]),table(365,354,90,'credo110',[2,1]),table(390,439,0,'credo110',[0,2],[false,true]),table(141,429,0,'credo110',[2,1])]},
  {id:'reception',name:'Ужин и фотозона',use:'Свободное общение',text:'Длинная сторона основного стола развёрнута к трём деревьям. Часть гостей сидит на лавке. Зеркало перенесено в нишу, перед ним свободное место для ростового кадра.',chair:'white4',niche:'portrait',entry:'niche',
    tables:[table(575,389,90,'credo110',[2,2],[false,false],'minus'),table(575,499,90,'credo110',[2,2],[false,false],'minus'),table(205,423,0,'credo110')]},
  {id:'four-groups',name:'Четыре небольшие группы',use:'Свободное общение',text:'У четырёх столов гости сидят по трое. Такой зал подходит для коротких встреч и для смены собеседников между заданиями.',chair:'white4',niche:'buffet',entry:'horizontal',
    tables:[table(150,419,0,'credo110',[2,1]),table(382,420,0,'credo110',[1,2]),table(432,117,0,'credo110',[2,1]),table(575,412,90,'credo110',[2,1],[false,false],'minus')]}
];
