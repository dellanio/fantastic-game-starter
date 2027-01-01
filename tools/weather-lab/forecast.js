import {createWeather} from '../../.claude/skills/dynamic-weather/assets/allweatherjs/src/weather.js';
import {strokeAt} from '../../.claude/skills/dynamic-weather/assets/allweatherjs/src/weather/lightning.js';

// Cache scalar samples so the lab slider can seek without mutating live weather.
export const period = 72;
const fps = 30;
const climate = createWeather({preset:'clear', hour:16, seed:2885, transition:2, flashes:false});
const cues = new Map([[5,'cloudy'],[12,'rain'],[20,'storm'],[40,'drizzle'],[46,'clear']]);
const events = [{at:22, metres:480},{at:30, metres:820},{at:38, metres:620}];
const frames = Array.from({length:period*fps}, (_,i) => {
  const t = i/fps;
  if (t===46) climate.set({rain:0}, {immediate:true});
  if (cues.has(t)) climate.set(cues.get(t));
  // Compress the post-storm drying period for this short exhibit.
  const s = climate.update((t>=46 ? 7 : 1)/fps);
  const phase = t<5?'clear':t<12?'front':t<20?'rain':t<40?'storm':t<46?'passing':t<70?'drying':'clear';
  const wet = Math.max(0,(s.wetness-.008)/.992);
  return Object.freeze({t,phase,cloud:s.clouds,rain:s.rain,wind:s.wind*2,speed:s.speed,
    fog:Math.min(1,s.fog*5),wet,pools:Math.max(0,(wet-.15)/.85),
    flash:Math.max(...events.map(({at},j)=>strokeAt(t-at,1,j,{}).bolt)),sunlight:1-.91*s.clouds});
});

export function weatherAt(seconds) {
  if (!Number.isFinite(seconds)) throw TypeError('Invalid clock');
  return frames[((Math.floor(seconds*fps)%frames.length)+frames.length)%frames.length];
}

export function thunderBetween(start,end) {
  if (end<=start || end-start>period) return [];
  return events.filter(e=>{
    const arrival=e.at+e.metres/343;
    const next=arrival+period*(1+Math.floor((start-arrival)/period));
    return next<=end;
  });
}
