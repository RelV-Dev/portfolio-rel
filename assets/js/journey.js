// The road from Pati to Surabaya: it is drawn as you scroll, and a small sun travels along it.
(() => {
  'use strict';
  const RelV = window.RelV, section = document.querySelector('.road-map');
  if (!section) return;
  const roads = [...section.querySelectorAll('.map-road')], cities = [...section.querySelectorAll('.map-city')], stops = [...section.querySelectorAll('[data-step]')];
  const sun = section.querySelector('.map-sun'), world = section.querySelector('.map-world'), lengths = roads.map(road => road.getTotalLength());
  const first = Object.fromEntries(cities.map(node => [node.dataset.city, stops.findIndex(stop => stop.dataset.city === node.dataset.city)]));
  let last = 0;
  RelV.follow(section, position => {
    const leg = Math.min(roads.length - 1, Math.floor(position)), f = RelV.ease((position - leg - .15) / .7), at = roads[leg].getPointAtLength(lengths[leg] * f);
    roads.forEach((road, i) => { road.style.strokeDashoffset = i < leg ? 0 : i > leg ? 1 : 1 - f; road.classList.toggle('old', i < leg); });
    sun.setAttribute('transform', `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`);
    // The camera leans towards the traveller, closest while it rests in a city.
    const zoom = 1.12 - Math.sin(f * Math.PI) * .12, x = 450 + (450 - at.x) * .34, y = 290 + (290 - at.y) * .3;
    world.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${zoom.toFixed(3)}) translate(-450px,-290px)`;
    const now = Math.round(position); cities.forEach(node => { node.classList.toggle('seen', first[node.dataset.city] <= now); node.classList.toggle('here', stops[now].dataset.city === node.dataset.city); });
    if (now !== last) { last = now; RelV.sound?.note(now + 1, { gain: .09 }); }
  });
})();
