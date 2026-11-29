import {describe,expect,it} from 'vitest';
import {isTownWalkable,moveAlongStreet,preserveRoadCorridorPosition,TOWN_PLACES,TOWN_RIDE_STOPS,type Point} from '../src/world';
const stage={width:1672,height:941};
const px=(x:number,y:number):Point=>({x:x/16.72,y:y/9.41});
const pixels=(point:Point)=>({x:point.x*16.72,y:point.y*9.41});

describe('visible pavement in the reported walking corners',()=>{
  it('keeps the player on the actual home lane instead of snapping north onto the verge',()=>{
    const start=px(438,377),next=pixels(moveAlongStreet(start,{x:1,y:0},12,stage));
    expect(next.x).toBeCloseTo(450,1);expect(next.y).toBeCloseTo(377,1);
  });
  it('does not treat the planted verge at the old home fork as walkable pavement',()=>{
    const grass=px(520,349);expect(preserveRoadCorridorPosition(grass)).not.toEqual(grass);
  });
  it('preserves the visible apron beside the clothes shop when reopening the world',()=>{
    const apron=px(1320,332);expect(preserveRoadCorridorPosition(apron)).toEqual(apron);
  });
  it('allows straight southward movement across the shop apron without silently changing the input axis',()=>{
    const next=pixels(moveAlongStreet(px(1320,312),{x:0,y:1},20,stage));
    expect(next.x).toBeCloseTo(1320,1);expect(next.y).toBeCloseTo(332,1);
  });
  it('walks through the visible S bend below the clothes-shop planting bed in both directions',()=>{
    const waypoints=[[1300,320],[1285,335],[1255,354],[1195,365],[1120,380],[1081,394]];
    for(const path of [waypoints,[...waypoints].reverse()]){
      let point=px(...path[0] as [number,number]);
      for(const target of path.slice(1)){
        for(let step=0;step<100;step++){
          const at=pixels(point),delta={x:target[0]-at.x,y:target[1]-at.y},remaining=Math.hypot(delta.x,delta.y);
          if(remaining<1)break;
          const next=moveAlongStreet(point,delta,Math.min(3,remaining),stage),after=pixels(next);
          expect(Math.hypot(after.x-at.x,after.y-at.y)).toBeLessThanOrEqual(3.01);
          point=next;
        }
        const at=pixels(point);expect(Math.hypot(at.x-target[0],at.y-target[1])).toBeLessThan(1.1);
      }
    }
  });
  it('keeps the foreground bank roof outside the walking surface',()=>{
    const roof=px(1392,340);expect(preserveRoadCorridorPosition(roof)).not.toEqual(roof);
  });
  it('always recovers persisted and destination positions onto legal pavement',()=>{
    const reportedBlockedCentreline:Point={x:80.94147850701074,y:31.808347845090612};
    const sampledGrid:Point[]=[];
    for(let y=0;y<=100;y+=5)for(let x=0;x<=100;x+=5)sampledGrid.push({x,y});
    const candidates=[
      reportedBlockedCentreline,
      ...Object.values(TOWN_PLACES),
      ...Object.values(TOWN_RIDE_STOPS),
      ...sampledGrid,
    ];
    for(const point of candidates){
      const preserved=preserveRoadCorridorPosition(point);
      expect(isTownWalkable(preserved),`failed to preserve ${JSON.stringify(point)} as ${JSON.stringify(preserved)}`).toBe(true);
    }
  });
});
