// Every footprint below is in the drawing's own coordinates (PDF page rendered at 110 dpi),
// taken from TP-TIRORA Display Management R4 and Profiling Layout R3.
export const FH = 3.8;            // floor-to-floor height (assumed, m)
export const CH = 3.35;           // ceiling height (assumed, m)
export const SCALE = [ { s:.02247, x0:465, y0:96 }, { s:.02206, x0:465, y0:134 } ];
export const X = (f,px)=>(px-SCALE[f].x0)*SCALE[f].s;
export const Z = (f,py)=>(py-SCALE[f].y0)*SCALE[f].s;

// rack rows: [floor, x0,y0,x1,y1, facing, category, type, bay boundaries along the run]
const R=[];
const run=(f,face,cat,type,a,b,cuts)=>{ // cuts along x for N/S faces, along y for E/W faces
  for(let i=0;i<cuts.length-1;i++){
    const r = (face==='N'||face==='S') ? [cuts[i],a,cuts[i+1],b] : [a,cuts[i],b,cuts[i+1]];
    R.push({f,x0:r[0],y0:r[1],x1:r[2],y1:r[3],face,cat,type});
  }
};
// ---------------- GROUND FLOOR ----------------
run(0,'S','grains','hd',106,139,[351,410,455,490]);
run(0,'E','grains','hd',311,340,[150,208,267,325]);
run(0,'W','oil','hd',501,531,[149,188]);
run(0,'S','oil','hd',189,219,[502,561,596,631]);
run(0,'S','handwash','hd',181,210,[706,741,800,857]);
run(0,'W','detergent','hd',830,860,[222,281,340,399,458,517]);
run(0,'S','instant','wall',310,327,[247,307]);
run(0,'E','sweets','wall',213,231,[340,399,458,517,576,635]);
run(0,'E','dryfruit','wall',213,231,[635,694,753,812]);
// gondolas: [x0, x1, endNorth, bay cuts, endSouth, west category, east category]
export const GONDOLAS=[
 {f:0,x0:289,x1:325,n:390,cuts:[411,470,528],s:548,w:'tea',e:'bakery'},
 {f:0,x0:394,x1:432,n:400,cuts:[415,453,512,571,617],s:636,w:'biscuit',e:'noodles'},
 {f:0,x0:485,x1:523,n:400,cuts:[415,453,512,571,617],s:636,w:'cereal',e:'oral'},
 {f:0,x0:572,x1:610,n:269,cuts:[289,348,407,467,512,548],s:566,w:'masala',e:['grooming','skin','skin','skin','skin']},
 {f:0,x0:662,x1:700,n:269,cuts:[289,348,393],s:null,w:'haircare',e:'bath'},
 {f:0,x0:662,x1:700,n:null,cuts:[415,451,487],s:505,w:'haircare',e:'bath'},
 {f:1,x0:526,x1:564,n:306,cuts:[326,382,442],s:460,w:'bags',e:'stationery'},
 {f:1,x0:741,x1:779,n:306,cuts:[326,382,442],s:460,w:'stationery',e:'freshener'},
 {f:1,x0:526,x1:564,n:515,cuts:[532,562,623,684],s:706,w:'handloom',e:'toys'},
 {f:1,x0:631,x1:669,n:515,cuts:[532,562,623,684],s:706,w:'toys',e:'crockery'},
 {f:1,x0:741,x1:779,n:515,cuts:[532,562,623,684],s:706,w:'crockery',e:'pooja'},
 {f:1,x0:526,x1:564,n:761,cuts:[781,842,902],s:920,w:'handloom',e:'steel'},
 {f:1,x0:631,x1:669,n:761,cuts:[781,842,902],s:920,w:'steel',e:'mugs'},
];
const ENDCAT={bags:'bags',tea:'tea',biscuit:'biscuit',cereal:'cereal',masala:'masala',haircare:'haircare',stationery:'stationery',handloom:'handloom',toys:'toys',crockery:'crockery',steel:'steel'};
for(const g of GONDOLAS){
  const mid=(g.x0+g.x1)/2;
  const cat=(c,i)=>Array.isArray(c)?c[i]:c;
  for(let i=0;i<g.cuts.length-1;i++){
    R.push({f:g.f,x0:g.x0,y0:g.cuts[i],x1:mid,y1:g.cuts[i+1],face:'W',cat:cat(g.w,i),type:'gon'});
    R.push({f:g.f,x0:mid,y0:g.cuts[i],x1:g.x1,y1:g.cuts[i+1],face:'E',cat:cat(g.e,i),type:'gon'});
  }
  if(g.n!=null) R.push({f:g.f,x0:g.x0,y0:g.n,x1:g.x1,y1:g.cuts[0],face:'N',cat:ENDCAT[cat(g.w,0)],type:'end'});
  if(g.s!=null) R.push({f:g.f,x0:g.x0,y0:g.cuts[g.cuts.length-1],x1:g.x1,y1:g.s,face:'S',cat:ENDCAT[cat(g.w,0)],type:'end'});
}
// ---------------- FIRST FLOOR ----------------
run(1,'S','plastic','wall',146,163,[342,385,442,500]);
run(1,'E','plastic','wall',308,325,[184,244,304,349]);
run(1,'W','plastic','wall',519,536,[186,230]);
run(1,'S','party','wall',232,249,[537,574,634]);
run(1,'S','baby','wall',236,253,[702,762,822,851]);
run(1,'W','sanitary','wall',851,868,[265,300,360,420]);
run(1,'W','repellent','wall',851,868,[420,480,541]);
run(1,'W','poojasam','wall',851,868,[541,602,662,722]);
run(1,'W','disposable','wall',851,868,[722,782,842,903,964]);
run(1,'N','garment','wall',977,995,[99,135,171,231,291,351,412,472]);
run(1,'N','cleaning','wall',977,995,[472,532,593]);
run(1,'N','mops','wall',977,995,[593,653,713,773,834]);
run(1,'E','garment','wall',62,79,[485,530,565,631,691,752,812,872,964]);
run(1,'S','garment','wall',458,475,[99,158]);
export const RACKS=R;

export const CORNERS=[[0,321,120],[0,520,120],[0,228,326],[1,322,160],[1,519,162],[1,76,471],[1,76,981],[1,853,981]];
export const CHECKOUTS=[[427,741],[498,741],[569,741],[641,741],[641,671]];   // counter centres
export const IMPULSE=[[424,696],[496,696],[567,696],[638,696],[638,625]];
export const CHILLERS=[{x0:722,x1:805,type:'chiller'},{x0:805,x1:860,type:'freezer'}];
const col=(f,list)=>list.map(([x0,y0,x1,y1])=>({f,x0,y0,x1,y1}));
export const PALLETS=[
 ...col(0,[[288,595,327,634],[288,635,327,674],[288,675,327,714],[288,715,327,754],[482,266,521,305],[482,306,521,344]]).map((p,i)=>({...p,cat:i<4?'dryfruit':'grains'})),
 ...col(0,[269,296,322,349,376,402,429,455,482].map(y=>[756,y,781,y+25])).map(p=>({...p,cat:'detergent'})),
 ...col(1,[[402,225,442,265],[402,266,442,305],[402,307,442,346],[402,347,442,387]]).map(p=>({...p,cat:'plastic'})),
 ...col(1,[[628,305,668,345],[628,345,668,384]]).map(p=>({...p,cat:'stationery'})),
 ...col(1,[[741,761,780,800],[741,801,780,841]]).map(p=>({...p,cat:'steel'})),
];
export const DUMPBINS=[...col(1,[[628,384,668,424],[628,424,668,464],[741,841,780,881],[741,881,780,921],[186,455,213,480],[213,455,240,480]])];
export const BROWSERS4=[607,709,802,899].flatMap(y=>[[162,y],[417,y]]);
export const BROWSERS1=[607,709,802,899].flatMap(y=>[[250,y],[325,y]]);
export const TABLES=[[342,486],[445,486]];
export const COLUMNS=[
 ...col(0,[[369,393,392,415],[678,393,701,415],[860,393,870,415],[369,607,392,629],[678,607,701,629],[860,607,870,629],[369,818,392,840],[678,818,701,840],[860,818,870,840],[678,96,701,106],[369,96,392,106],[848,96,870,106],[848,212,870,222],[60,607,71,629],[60,818,82,840],[190,96,212,106],[60,96,82,106]]),
 ...col(1,[[350,661,372,684],[868,438,879,461],[856,253,879,263],[868,657,879,680],[51,657,73,680],[367,873,389,896],[868,873,879,896],[51,873,73,896],[683,438,705,461],[683,657,705,680],[683,873,705,896],[683,134,705,144],[367,134,389,144],[856,134,879,144],[51,134,73,144],[183,134,206,144]]),
];
// walls [floor, x0,y0,x1,y1, kind]  kind: ext | int | glass | half
const W=[];
const w=(f,x0,y0,x1,y1,k='int')=>W.push({f,x0,y0,x1,y1,k});
// ground floor
w(0,60,96,870,106,'ext'); w(0,860,106,870,607,'ext'); w(0,701,607,870,629,'ext'); w(0,691,629,701,818,'ext');
w(0,60,106,71,323,'ext'); w(0,60,409,71,607,'ext');
w(0,303,106,311,310); w(0,213,300,311,310);               // toilet block / store
w(0,190,106,200,258);                                      // stair hall / wash lobby
w(0,245,106,249,136); w(0,245,170,249,246); w(0,245,280,249,300);   // toilet doors
w(0,245,212,303,218);
w(0,203,307,213,840,'ext'); w(0,203,840,213,900,'ext');
w(0,60,552,150,562);                                       // lobby / passage
w(0,213,831,313,837,'glass'); w(0,366,831,369,837,'glass'); w(0,392,831,478,837,'glass'); w(0,550,831,678,837,'glass');
// first floor
w(1,51,134,879,144,'ext'); w(1,868,144,879,1009,'ext'); w(1,51,997,879,1009,'ext'); w(1,51,144,61,1009,'ext');
w(1,183,144,194,450);                                      // stair hall / toilets
w(1,61,445,183,455);                                        // west stair hall: closed to the shop floor, as drawn
w(1,296,144,307,350); w(1,194,344,262,350); w(1,292,344,296,350);
w(1,250,144,257,160); w(1,250,195,257,262); w(1,250,296,257,344); w(1,194,245,257,251);
w(1,194,352,256,355); w(1,194,402,256,406); w(1,194,451,256,454); w(1,194,355,197,451);
export const WALLS=W;
export const LIFTS=[{x0:60,y0:323,x1:144,y1:409,door:'E'},{x0:536,y0:96,x1:631,y1:189,door:'E'}]; // ground-floor coords, shaft spans both floors

export const DEPARTMENTS=[
 // name, floor, stand x, stand y, look-at x, look-at y
 ['Main Entrance',0,332,940,332,700],
 ['Billing Counters',0,450,650,560,745],
 ['Grocery & Staples',0,455,252,360,140],
 ['Oil & Ghee',0,560,262,545,200],
 ['Instant Mix',0,300,375,262,318],
 ['Sweets, Snacks & Farsan',0,268,452,214,480],
 ['Dry Fruits',0,262,655,222,740],
 ['Tea, Coffee & Bakery',0,358,400,316,490],
 ['Biscuits & Cookies',0,362,440,412,540],
 ['Noodles, Jams & Spreads',0,458,440,418,540],
 ['Breakfast Cereals',0,458,440,500,540],
 ['Masala & Spices',0,549,300,592,400],
 ['Personal Care',0,636,300,680,390],
 ['Detergents & Cleaning',0,728,300,850,390],
 ['Hand Wash',0,806,262,790,195],
 ['Chiller & Freezer',0,806,532,785,600],
 ['Toilets (Ground)',0,222,285,225,130],
 ['First Floor Arrival',1,668,285,640,520],
 ['Garments',1,370,560,200,760],
 ['Trial Rooms',1,285,428,215,400],
 ['Kitchen & Plastic',1,362,350,390,165],
 ['Party Supplies',1,600,325,586,240],
 ['Baby Care',1,722,290,790,240],
 ['Bags & Stationery',1,495,330,545,400],
 ['Toys & Handloom',1,600,520,560,630],
 ['Crockery & Pooja',1,710,520,760,630],
 ['Sanitary & Repellents',1,815,300,862,420],
 ['Pooja Samagri & Disposables',1,815,620,862,760],
 ['Steel, Mugs & Cups',1,600,730,640,850],
 ['Mops, Brooms & Cleaning',1,720,945,660,990],
 ['Toilets (First)',1,276,325,276,170],
];
