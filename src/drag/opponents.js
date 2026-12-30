export const DRIVERS = [
  {id:'rookie',name:'Street Rookie',color:0xe7a52c,acceleration:.88,topSpeed:.88,reaction:.42,shift:6200,variance:650,nosAt:3,nosSeconds:.8,body:0},
  {id:'pro',name:'Professional',color:0x23c9d2,acceleration:1,topSpeed:.92,reaction:.22,shift:7250,variance:220,nosAt:4,nosSeconds:2.1,body:1},
  {id:'elite',name:'Elite Racer',color:0xd54b91,acceleration:1.04,topSpeed:.94,reaction:.12,shift:7480,variance:90,nosAt:3,nosSeconds:3.4,body:2}
];
export const DIFFICULTIES = {
  easy:{reactionDelay:.22,shiftError:520,nosScale:.65},
  normal:{reactionDelay:.08,shiftError:220,nosScale:.85},
  hard:{reactionDelay:0,shiftError:60,nosScale:1}
};
export const GRID_OFFSETS = [-5.25,-1.75,1.75,5.25];
export const difficultyConfig = id => DIFFICULTIES[id] || DIFFICULTIES.normal;
