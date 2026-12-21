// id = array index. Ids are saved to disk: append only.
const b=(name,color,solid=true)=>({name,color,solid});
export const BLOCKS=[
 b('Air',null,false), b('Turfmoss',[.30,.55,.42]), b('Loam',[.40,.28,.24]),
 b('Slate',[.40,.43,.50]), b('Dune grit',[.82,.68,.46]), b('Brine',[.18,.42,.62],false),
 b('Driftlog',[.45,.32,.38]), b('Canopy frond',[.20,.45,.36]), b('Emberglass',[1,.66,.25]),
 b('Sawn plank',[.68,.47,.36]), b('Rime',[.86,.91,.95]), b('Bedstone',[.14,.13,.18])];
export const ID={AIR:0,TURF:1,LOAM:2,SLATE:3,DUNE:4,BRINE:5,LOG:6,FROND:7,EMBER:8,PLANK:9,RIME:10,BED:11};
