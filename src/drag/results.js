export function createResults({panel,progress,onAgain,onMenu,onTrack}) {
  const heading=panel.querySelector('h2'),summary=panel.querySelector('.result-summary');
  const table=panel.querySelector('tbody'),reward=panel.querySelector('.result-reward');
  panel.querySelector('[data-action=again]').onclick=onAgain;
  panel.querySelector('[data-action=menu]').onclick=onMenu;
  panel.querySelector('[data-action=track]').onclick=onTrack;
  let awarded=false;
  return {
    reset(){awarded=false;panel.hidden=true;},
    show(race) {
      if(awarded)return;
      awarded=true;
      const rows=race.standings(),p=race.player,position=rows.find(r=>r.isPlayer).position;
      const completed=p.status==='finished',won=completed && position===1;
      const bonusCredits=p.nearMissBonusCredits||0;
      const credits=progress.reward({completed,won,launch:p.launch,clean:completed && !p.falseStart,bonusCredits});
      heading.textContent=!completed?'Game Over':won?'Victory':'Race complete';
      panel.querySelector('[data-action=again]').textContent=completed?'Race Again':'Start New Race';
      panel.querySelector('table').hidden=!completed;
      panel.dataset.outcome=!completed?'failed':won?'win':'loss';
      const winners=rows.filter(r=>r.position===1 && r.status==='finished').map(r=>r.name).join(' / ');
      summary.textContent=completed?'P'+position+' · '+p.finishTime.toFixed(2)+' s · Winner: '+winners:'DNF · '+(p.failure||'Time limit');
      table.replaceChildren();
      rows.forEach(r=>{
        const tr=document.createElement('tr');
        for(const value of [r.position,r.name,r.finishTime===null?'DNF':r.finishTime.toFixed(2)+' s']) {
          const td=document.createElement('td');td.textContent=value;tr.append(td);
        }
        table.append(tr);
      });
      const nearMissText=(p.nearMissCount||0)>0?' · Near misses '+p.nearMissCount+' (+'+bonusCredits+')':'';
      const streakText=progress.winStreak>1?' · Streak '+progress.winStreak+'🔥':'';
      panel.querySelector('.result-stats').textContent=
        'Reaction '+(p.reaction===null?'—':p.reaction.toFixed(3)+' s')+' · Launch '+(p.launch||'—')+
        (p.falseStart?' · False start +0.75 s':'')+
        ' · Best shift '+(p.bestShift||'—')+' · Max '+Math.round(p.maxSpeed*3.6)+' km/h · NOS '+Math.round(p.nosUsed)+'%'+nearMissText;
      reward.textContent='+'+credits+' credits · Balance '+progress.credits+' · '+progress.unlocks.at(-1)+streakText;
      panel.hidden=false;
    }
  };
}
