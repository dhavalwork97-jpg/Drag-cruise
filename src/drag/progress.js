const KEY='dragCruiseProgressV1';
const TITLES=[{credits:0,name:'Street Driver'},{credits:100,name:'Circuit Contender'},{credits:250,name:'Drag Champion'}];
export function createProgress(storage) {
  let saved={credits:0,races:0};
  try {
    const data=JSON.parse(storage.getItem(KEY)||'{}');
    saved={credits:Math.max(0,Number(data.credits)||0),races:Math.max(0,Number(data.races)||0)};
  } catch {}
  function persist(){try{storage.setItem(KEY,JSON.stringify(saved));}catch{}}
  return {
    get credits(){return saved.credits;},
    get races(){return saved.races;},
    get unlocks(){return TITLES.filter(t=>saved.credits>=t.credits).map(t=>t.name);},
    get next(){return TITLES.find(t=>saved.credits<t.credits)||null;},
    reward({completed,won,launch,clean}) {
      const amount=completed?50+(won?35:0)+(launch==='PERFECT'?20:0)+(clean?15:0):0;
      saved.credits+=amount;saved.races++;persist();return amount;
    }
  };
}
