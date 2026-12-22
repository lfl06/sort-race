// Page logic: controls, drawing and the animation loop.
(() => {
  const $ = (id) => document.getElementById(id);
  const SPEEDS = [15, 60, 120, 240, 600, 1500, 5000]; // operations per second
  const PLACES = ['', '1st', '2nd', '3rd', '4th', '5th'];
  const INK = '#1d1712';
  const COLORS = { compare: '#c44a16', write: '#a86f00' };
  const number = (n) => n.toLocaleString('en');

  let values;
  let race;
  let state = 'ready'; // ready, running, paused, finished
  let previous = 0;
  let owed = 0; // rounds not run yet, including fractions

  const rows = ALGORITHMS.map((algorithm) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <label class="who">
        <input type="radio" name="pick" value="${algorithm.id}">
        <strong>${algorithm.name}</strong>
        <small>${algorithm.idea}<br>${algorithm.cost}</small>
      </label>
      <canvas aria-hidden="true"></canvas>
      <div class="score"><span class="place"></span><span class="count"></span></div>`;
    $('lanes').append(li);
    return { li, canvas: li.querySelector('canvas'), place: li.querySelector('.place'), count: li.querySelector('.count') };
  });
  const picks = [...document.querySelectorAll('[name=pick]')];

  function draw() {
    const max = Math.max(...values);
    race.lanes.forEach((lane, index) => {
      const { li, canvas, place, count } = rows[index];
      const scale = window.devicePixelRatio || 1;
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const pen = canvas.getContext('2d');
      pen.clearRect(0, 0, width, height);
      const slot = width / lane.array.length;
      lane.array.forEach((value, i) => {
        pen.fillStyle = lane.last && lane.last.cells.includes(i) ? COLORS[lane.last.type] : INK;
        const bar = (value / max) * height;
        const left = Math.round(i * slot);
        const right = Math.round((i + 1) * slot);
        pen.fillRect(left, height - bar, Math.max(1, right - left - Math.max(1, Math.round(slot * 0.2))), bar);
      });
      li.className = lane.place === 1 ? 'first' : lane.place ? 'done' : '';
      place.textContent = PLACES[lane.place];
      count.innerHTML = `${number(lane.comparisons)} comparisons<br>${number(lane.writes)} writes`;
    });
  }

  function setState(next) {
    state = next;
    const racing = state === 'running' || state === 'paused';
    $('start').textContent = { ready: 'Start race', running: 'Pause', paused: 'Resume', finished: 'Race again' }[state];
    $('skip').disabled = !racing;
    $('order').disabled = $('size').disabled = racing;
    picks.forEach((pick) => { pick.disabled = racing; });
  }

  function reset(newValues) {
    if (newValues) values = makeArray(Number($('size').value), $('order').value);
    race = new Race(values);
    owed = 0;
    setState('ready');
    $('result').textContent = 'Who wins? Pick a lane.';
    draw();
  }

  function finish() {
    setState('finished');
    const winners = race.lanes.filter((lane) => lane.place === 1);
    const names = winners.map((lane) => lane.algorithm.name).join(' and ');
    const total = number(winners[0].comparisons + winners[0].writes);
    const pick = picks.find((input) => input.checked);
    const guess = !pick ? '' : winners.some((lane) => lane.algorithm.id === pick.value) ? ' You called it.' : ' Not your pick this time.';
    $('result').textContent = `${names} ${winners.length > 1 ? 'tie' : 'wins'} with ${total} operations.${guess}`;
  }

  function frame(now) {
    if (state !== 'running') return;
    // Cap the gap so a tab that was in the background does not jump ahead.
    owed += (Math.min(now - previous, 100) / 1000) * SPEEDS[$('speed').value];
    previous = now;
    for (; owed >= 1 && !race.done; owed--) race.round();
    if (race.done) finish();
    draw();
    requestAnimationFrame(frame);
  }

  $('controls').addEventListener('submit', (event) => {
    event.preventDefault();
    if (state === 'running') return setState('paused');
    if (state === 'finished') reset(false);
    // Bring all five lanes into view for the start.
    if (state === 'ready') $('controls').scrollIntoView();
    setState('running');
    $('result').textContent = 'And they are off.';
    previous = performance.now();
    requestAnimationFrame(frame);
  });

  $('skip').addEventListener('click', () => {
    while (!race.done) race.round();
    finish();
    draw();
  });

  $('fresh').addEventListener('click', () => reset(true));
  $('order').addEventListener('change', () => reset(true));
  $('size').addEventListener('input', () => {
    $('size-out').textContent = $('size').value;
    reset(true);
  });

  const showSpeed = () => { $('speed-out').textContent = `${number(SPEEDS[$('speed').value])} ops/s`; };
  $('speed').addEventListener('input', showSpeed);
  window.addEventListener('resize', draw);

  showSpeed();
  reset(true);
})();
